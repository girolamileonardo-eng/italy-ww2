// Voce e Video WebRTC per il multigiocatore di "Il Regno dei 3 Comuni"
// Microfono e fotocamera partono sempre spenti, indipendenti fra loro.
// Spegnere la fotocamera ferma davvero la traccia (track.stop()).
// Il gioco e la voce hanno sempre la precedenza sul video.

export function creaMedia({ rete, getAudioGioco, getMuteGioco, getDistanza, suStato, suParla, suVideoRemoto, suAvviso }) {
  let audioStream = null;
  let videoStream = null;
  let micAcceso = false;     // permesso ottenuto e traccia attiva o in attesa di spegnimento 30s
  let micTrasmette = false;  // true mentre sta effettivamente parlando (push-to-talk o sempre aperto)
  let micSempreAperto = true;   // un colpo e resta acceso; false = solo mentre si tiene premuto U
  let camAccesa = false;
  let camLato = 'user';      // 'user' (davanti) o 'environment' (dietro)
  let modVoce = 'radio';     // 'radio' | 'vicinanza'
  let videoRidotto = 0;      // 0 = 320x240@15, 1 = 160x120@8, 2 = sospeso

  let timerStopMic = null;
  let audioCtx = null;       // AudioContext dedicato ai ricevitori / analyser (creato solo al bisogno)

  // Chiamate in uscita: peerId -> MediaConnection
  const callAudioOut = new Map();
  const callVideoOut = new Map();
  // Chiamate in entrata: peerId -> { audioCall, videoCall, audioEl, srcNode, gainNode, analyser, buf, vol, muto, nascondiVideo, parla, videoStream }
  const remoti = new Map();

  // Stato ducking audio gioco (-40% quando qualcuno parla)
  let duckAttivo = false;

  const ottieniRemoto = (peerId) => {
    let r = remoti.get(peerId);
    if (!r) {
      r = {
        audioCall: null, videoCall: null, audioEl: null,
        srcNode: null, gainNode: null, analyser: null, buf: null,
        vol: 1, muto: false, nascondiVideo: false, parla: false, videoStream: null,
      };
      remoti.set(peerId, r);
    }
    return r;
  };

  const assicuraCtx = () => {
    if (!audioCtx && typeof AudioContext !== 'undefined') {
      try { audioCtx = new AudioContext(); } catch {}
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch {}
    }
    return audioCtx;
  };

  const impostaBitrateVideo = (call, maxBps) => {
    const pc = call?.peerConnection;
    if (!pc?.getSenders) return;
    for (const s of pc.getSenders()) {
      if (s.track?.kind !== 'video') continue;
      try {
        const p = s.getParameters();
        if (!p.encodings || !p.encodings.length) p.encodings = [{}];
        p.encodings[0].maxBitrate = maxBps;
        s.setParameters(p).catch(() => {});
      } catch {}
    }
  };

  // ---------------- MICROFONO ----------------
  const fermaMicDelTutto = () => {
    if (timerStopMic) { clearTimeout(timerStopMic); timerStopMic = null; }
    for (const c of callAudioOut.values()) { try { c.close(); } catch {} }
    callAudioOut.clear();
    if (audioStream) {
      for (const tr of audioStream.getTracks()) { try { tr.stop(); } catch {} }
      audioStream = null;
    }
    micAcceso = false;
    micTrasmette = false;
    rete.impostaMediaStato(false, camAccesa);
    suStato?.();
  };

  const chiamaAudioVerso = (peerId) => {
    if (!audioStream || !rete.peer || peerId === rete.peer.id) return;
    if (callAudioOut.has(peerId)) return;
    try {
      const c = rete.peer.call(peerId, audioStream, { metadata: { tipo: 'audio', num: rete.mioNum } });
      if (!c) return;
      callAudioOut.set(peerId, c);
      c.on('close', () => { if (callAudioOut.get(peerId) === c) callAudioOut.delete(peerId); });
      c.on('error', () => { if (callAudioOut.get(peerId) === c) callAudioOut.delete(peerId); });
    } catch {}
  };

  const attivaMic = async () => {
    if (timerStopMic) { clearTimeout(timerStopMic); timerStopMic = null; }
    if (audioStream && audioStream.getAudioTracks().some(t => t.readyState === 'live')) {
      for (const t of audioStream.getAudioTracks()) t.enabled = true;
      micAcceso = true;
      micTrasmette = true;
      for (const pid of rete.conns.keys()) chiamaAudioVerso(pid);
      rete.impostaMediaStato(true, camAccesa);
      suStato?.();
      return true;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      suAvviso?.('Microfono non disponibile su questo browser: puoi comunque ascoltare gli altri.');
      return false;
    }
    try {
      audioStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      micAcceso = true;
      micTrasmette = true;
      for (const pid of rete.conns.keys()) chiamaAudioVerso(pid);
      rete.impostaMediaStato(true, camAccesa);
      suStato?.();
      return true;
    } catch (e) {
      const msg = e?.name === 'NotAllowedError'
        ? 'Permesso microfono negato: continui a giocare e senti gli altri.'
        : 'Microfono non trovato o occupato: continui a giocare e senti gli altri.';
      suAvviso?.(msg);
      return false;
    }
  };

  const spegniMic = (immediato = false) => {
    micTrasmette = false;
    if (audioStream) {
      for (const t of audioStream.getAudioTracks()) t.enabled = false;
    }
    rete.impostaMediaStato(false, camAccesa);
    suStato?.();
    if (immediato) {
      fermaMicDelTutto();
    } else if (audioStream && !timerStopMic) {
      // Dopo 30 secondi di inattività ferma del tutto la traccia
      timerStopMic = setTimeout(() => {
        if (!micTrasmette) fermaMicDelTutto();
      }, 30000);
    }
  };

  let vuoleParlare = false;
  const impostaParla = async (on) => {
    vuoleParlare = on;
    // se il tasto è già stato lasciato mentre si dava il permesso, il microfono non resta aperto
    if (on) { const r = await attivaMic(); if (!vuoleParlare) spegniMic(false); return r; }
    spegniMic(false);
    return false;
  };

  // ---------------- FOTOCAMERA ----------------
  const chiamaVideoVerso = (peerId) => {
    if (!videoStream || !rete.peer || peerId === rete.peer.id) return;
    if (callVideoOut.has(peerId)) return;
    try {
      const c = rete.peer.call(peerId, videoStream, { metadata: { tipo: 'video', num: rete.mioNum } });
      if (!c) return;
      callVideoOut.set(peerId, c);
      const maxBps = videoRidotto ? 90000 : 200000;
      setTimeout(() => impostaBitrateVideo(c, maxBps), 400);
      c.on('close', () => { if (callVideoOut.get(peerId) === c) callVideoOut.delete(peerId); });
      c.on('error', () => { if (callVideoOut.get(peerId) === c) callVideoOut.delete(peerId); });
    } catch {}
  };

  const attivaCam = async () => {
    if (camAccesa && videoStream) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      suAvviso?.('Fotocamera non disponibile su questo browser.');
      return false;
    }
    try {
      const w = videoRidotto ? 160 : 320;
      const h = videoRidotto ? 120 : 240;
      const fps = videoRidotto ? 8 : 15;
      videoStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: w, max: 320 },
          height: { ideal: h, max: 240 },
          frameRate: { ideal: fps, max: 15 },
          facingMode: camLato,
        },
      });
      camAccesa = true;
      for (const pid of rete.conns.keys()) chiamaVideoVerso(pid);
      rete.impostaMediaStato(micTrasmette, true);
      suStato?.();
      return true;
    } catch (e) {
      const msg = e?.name === 'NotAllowedError'
        ? 'Permesso fotocamera negato: si continua a giocare normalmente.'
        : e?.name === 'NotReadableError'
          ? 'Fotocamera già usata da un altro programma.'
          : 'Fotocamera non trovata: si continua a giocare normalmente.';
      suAvviso?.(msg);
      return false;
    }
  };

  const spegniCam = () => {
    for (const c of callVideoOut.values()) { try { c.close(); } catch {} }
    callVideoOut.clear();
    if (videoStream) {
      // Spegnimento reale: la traccia diventa 'ended' e si spegne la spia
      for (const tr of videoStream.getTracks()) { try { tr.stop(); } catch {} }
      videoStream = null;
    }
    camAccesa = false;
    rete.impostaMediaStato(micTrasmette, false);
    suStato?.();
  };

  const cambiaLatoCam = async () => {
    camLato = camLato === 'user' ? 'environment' : 'user';
    if (camAccesa) {
      spegniCam();
      await attivaCam();
    }
  };

  // ---------------- CHIAMATE IN ENTRATA ----------------
  const gestisciChiamata = (call) => {
    const pid = call.peer;
    const tipo = call.metadata?.tipo === 'video' ? 'video' : 'audio';
    const r = ottieniRemoto(pid);
    try { call.answer(); } catch { return; }

    if (tipo === 'audio') {
      if (r.audioCall && r.audioCall !== call) { try { r.audioCall.close(); } catch {} }
      r.audioCall = call;
      call.on('stream', (st) => {
        // Elemento audio per compatibilità Chrome WebRTC (muto se usiamo WebAudio, oppure volume via gain)
        if (!r.audioEl) {
          const el = document.createElement('audio');
          el.autoplay = true;
          el.playsInline = true;
          r.audioEl = el;
        }
        r.audioEl.srcObject = st;
        const ctx = assicuraCtx();
        if (ctx) {
          try {
            r.audioEl.muted = true;
            r.audioEl.play().catch(() => {});
            r.srcNode?.disconnect();
            const src = ctx.createMediaStreamSource(st);
            const an = ctx.createAnalyser();
            an.fftSize = 256;
            const gn = ctx.createGain();
            gn.gain.value = r.muto ? 0 : r.vol;
            src.connect(an);
            an.connect(gn);
            gn.connect(ctx.destination);
            r.srcNode = src;
            r.analyser = an;
            r.gainNode = gn;
            r.buf = new Uint8Array(an.frequencyBinCount);
          } catch {
            r.audioEl.muted = r.muto;
            r.audioEl.volume = r.vol;
            r.audioEl.play().catch(() => {});
          }
        } else {
          r.audioEl.muted = r.muto;
          r.audioEl.volume = r.vol;
          r.audioEl.play().catch(() => {});
        }
      });
      call.on('close', () => {
        if (r.audioCall === call) r.audioCall = null;
        r.parla = false;
      });
    } else {
      if (r.videoCall && r.videoCall !== call) { try { r.videoCall.close(); } catch {} }
      r.videoCall = call;
      call.on('stream', (st) => {
        r.videoStream = st;
        suVideoRemoto?.(pid, r.nascondiVideo ? null : st);
      });
      call.on('close', () => {
        if (r.videoCall === call) {
          r.videoCall = null;
          r.videoStream = null;
          suVideoRemoto?.(pid, null);
        }
      });
    }
  };

  // Chiamato quando entra un nuovo peer o cade un peer
  const suNuovoPeer = (peerId) => {
    if (micAcceso && audioStream) chiamaAudioVerso(peerId);
    if (camAccesa && videoStream) chiamaVideoVerso(peerId);
  };

  const suPeerUscito = (peerId) => {
    const ca = callAudioOut.get(peerId);
    if (ca) { try { ca.close(); } catch {} callAudioOut.delete(peerId); }
    const cv = callVideoOut.get(peerId);
    if (cv) { try { cv.close(); } catch {} callVideoOut.delete(peerId); }
    const r = remoti.get(peerId);
    if (r) {
      try { r.audioCall?.close(); } catch {}
      try { r.videoCall?.close(); } catch {}
      try { r.srcNode?.disconnect(); } catch {}
      if (r.audioEl) r.audioEl.srcObject = null;
      remoti.delete(peerId);
    }
    suVideoRemoto?.(peerId, null);
  };

  // ---------------- AGGIORNAMENTO CONTINUO (voce attiva, vicinanza, ducking, qualità adattiva) ----------------
  let accMs = 0;
  let frames = 0;
  let fpsT = 0;
  let fatica = 0;

  const passo = (dt) => {
    accMs += dt * 1000;
    frames++;
    fpsT += dt;

    // Controllo qualità video adattiva ogni 2 secondi
    if (fpsT >= 2.0) {
      const fps = frames / fpsT;
      frames = 0;
      fpsT = 0;
      if (camAccesa && videoStream) {
        let maxPing = 0;
        for (const g of rete.giocatori.values()) maxPing = Math.max(maxPing, g.ping || 0);
        if (fps < 20 || maxPing > 420) {
          fatica++;
          if (fatica === 2 && videoRidotto === 0) {
            videoRidotto = 1;
            const tr = videoStream.getVideoTracks()[0];
            tr?.applyConstraints?.({ width: { ideal: 160 }, height: { ideal: 120 }, frameRate: { ideal: 8, max: 8 } }).catch(() => {});
            for (const c of callVideoOut.values()) impostaBitrateVideo(c, 90000);
            suAvviso?.('Rete o computer affaticati: qualità video ridotta per lasciare fluido il gioco.');
          } else if (fatica >= 5 && videoRidotto === 1) {
            videoRidotto = 2;
            spegniCam();
            suAvviso?.('Video sospeso automaticamente per dare precedenza al gioco e alla voce.');
          }
        } else {
          fatica = Math.max(0, fatica - 1);
        }
      }
    }

    if (accMs < 80) return; // ~12 Hz per analyser e volume vicinanza
    accMs = 0;

    let qualcunoParla = false;
    for (const [pid, r] of remoti) {
      // Calcola livello vocale
      let parla = false;
      if (r.analyser && r.buf && !r.muto) {
        r.analyser.getByteTimeDomainData(r.buf);
        let sum = 0;
        for (let i = 0; i < r.buf.length; i++) {
          const v = (r.buf[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / r.buf.length);
        parla = rms > 0.025;
      }
      if (parla !== r.parla) {
        r.parla = parla;
        suParla?.(pid, parla);
      }
      if (parla) qualcunoParla = true;

      // Volume (individuale + silenzia + modalità radio/vicinanza 10-150 m)
      let g = r.muto ? 0 : r.vol;
      if (g > 0 && modVoce === 'vicinanza') {
        const dist = getDistanza?.(pid) ?? 0;
        if (dist >= 150) g = 0;
        else if (dist > 10) g *= 1 - (dist - 10) / 140;
      }
      if (r.gainNode && audioCtx) {
        r.gainNode.gain.setTargetAtTime(g, audioCtx.currentTime, 0.05);
      } else if (r.audioEl) {
        r.audioEl.muted = r.muto || g <= 0.001;
        r.audioEl.volume = Math.max(0, Math.min(1, g));
      }
    }

    // Ducking -40% dell'audio del gioco (A.m) quando qualcuno parla
    const A = getAudioGioco?.();
    if (A?.m && A.c && !getMuteGioco?.()) {
      const target = qualcunoParla ? 0.30 : 0.50; // 0.50 è il valore base di game.js, -40% = 0.30
      if (qualcunoParla !== duckAttivo) {
        duckAttivo = qualcunoParla;
        try { A.m.gain.setTargetAtTime(target, A.c.currentTime, 0.08); } catch {}
      }
    }
  };

  const impostaVolume = (peerId, vol) => {
    const r = ottieniRemoto(peerId);
    r.vol = Math.max(0, Math.min(1.5, Number(vol) || 0));
  };
  const impostaMuto = (peerId, muto) => {
    const r = ottieniRemoto(peerId);
    r.muto = !!muto;
  };
  const impostaNascondiVideo = (peerId, nasc) => {
    const r = ottieniRemoto(peerId);
    r.nascondiVideo = !!nasc;
    suVideoRemoto?.(peerId, r.nascondiVideo ? null : r.videoStream);
  };

  const chiudiTutto = () => {
    fermaMicDelTutto();
    spegniCam();
    for (const pid of [...remoti.keys()]) suPeerUscito(pid);
    const A = getAudioGioco?.();
    if (duckAttivo && A?.m && A.c && !getMuteGioco?.()) {
      duckAttivo = false;
      try { A.m.gain.setTargetAtTime(0.50, A.c.currentTime, 0.05); } catch {}
    }
  };

  return {
    attivaMic,
    spegniMic,
    fermaMicDelTutto,
    impostaParla,
    attivaCam,
    spegniCam,
    cambiaLatoCam,
    gestisciChiamata,
    suNuovoPeer,
    suPeerUscito,
    passo,
    impostaVolume,
    impostaMuto,
    impostaNascondiVideo,
    chiudiTutto,
    ottieniRemoto,
    get micAcceso() { return micAcceso; },
    get micTrasmette() { return micTrasmette; },
    get micSempreAperto() { return micSempreAperto; },
    set micSempreAperto(v) { micSempreAperto = !!v; },
    get camAccesa() { return camAccesa; },
    get camLato() { return camLato; },
    get modVoce() { return modVoce; },
    set modVoce(v) { modVoce = v === 'vicinanza' ? 'vicinanza' : 'radio'; },
    get videoStream() { return videoStream; },
    get audioStream() { return audioStream; },
  };
}
