// Multigiocatore completo con voce e video per "Il Regno dei 3 Comuni".
// Caricato dinamicamente solo quando il giocatore apre "Gioca con gli amici" o un link ?stanza=CODICE.
import { creaRete, pulisciCodice, pulisciNome, RETE } from './multi-rete.js';
import { creaMedia } from './multi-media.js';
import { creaMondo } from './multi-mondo.js';
import { creaUI } from './multi-ui.js';

export { RETE };

let istanza = null;

export function creaMultigiocatore(ctx) {
  if (istanza) return istanza;
  const { S, C, W, G, LB, mob, store, msg, gira, getA, getTrenoInfo } = ctx;

  const qUrl = new URLSearchParams(location.search);
  const codiceUrl = pulisciCodice(qUrl.get('stanza') || '');

  let ui = null;
  let media = null;
  let mondo = null;

  const aggiornaTuttoUI = () => {
    if (!ui) return;
    ui.aggiornaLista(rete.listaGiocatori(), rete.mioNum, rete.capoNum, rete.sonoCapo, rete.codice, media);
    ui.aggiornaControlliMedia(media, mondo.fuocoAmico);
  };

  const rete = creaRete({
    statoInizialeCapo: () => mondo.statoInizialeCapo(),
    posGiocatore: (num) => mondo.posGiocatore(num),
    suConnesso: async ({ codice, mioNum, capoNum, posVecchia, stato }) => {
      ui.impostaErrore('');
      // Se eravamo nel menu iniziale, entra subito in giro libero
      if (G.mode !== 'libero' && G.mode !== 'drive') {
        await gira();
      }
      if (stato) mondo.applicaStatoIniziale(stato);
      if (posVecchia && Number.isFinite(posVecchia.x) && Number.isFinite(posVecchia.z)) {
        LB.vai?.({ x: posVecchia.x, z: posVecchia.z, a: posVecchia.yaw || 0 });
      }
      ui.toast('Stanza ' + codice + ' connessa' + (mioNum === capoNum ? ' (sei il capo)' : ''));
      aggiornaTuttoUI();
    },
    suErrore: (testo) => {
      ui.impostaErrore(testo);
      ui.toast(testo);
    },
    suStatoRete: (st, testo) => {
      ui.toast(testo);
      if (st === 'caduta') {
        media.chiudiTutto();
        mondo.pulisciTutto();
        ui.pulisciUI();
      }
    },
    suEntra: (g) => {
      mondo.assicuraAmico(g);
      media.suNuovoPeer(g.peerId);
      ui.toast(g.nome + ' è entrato');
      aggiornaTuttoUI();
    },
    suEsce: (g) => {
      media.suPeerUscito(g.peerId);
      mondo.rimuoviAmico(g.num);
      ui.toast(g.nome + ' è uscito');
      aggiornaTuttoUI();
    },
    suNuovoCapo: (nc) => {
      const g = rete.giocatori.get(nc);
      ui.toast(nc === rete.mioNum ? 'Sei diventato il capo della stanza' : (g?.nome || 'Un amico') + ' è il nuovo capo');
      aggiornaTuttoUI();
    },
    suMediaStato: (num, mic, cam) => {
      const g = rete.giocatori.get(num);
      if (g && !cam) ui.impostaStreamVideo(g.peerId, null, g.nome, g.col, false);
      aggiornaTuttoUI();
    },
    suLista: () => aggiornaTuttoUI(),
    suChiamata: (call) => media.gestisciChiamata(call),
    suStatoGioc: (pkt, pid) => mondo.suStatoGioc(pkt, pid),
    suStatoMezzo: (pkt, pid) => mondo.suStatoMezzo(pkt, pid),
    suStatoZona: (pkt, pid) => mondo.suStatoZona(pkt, pid),
    suEvento: (fromNum, ev) => {
      if (ev.t === 'chat' && typeof ev.txt === 'string') {
        const g = rete.giocatori.get(fromNum);
        const testo = ev.txt.slice(0, 120);
        ui.aggiungiChat(g?.nome || 'Amico', testo, g?.col || '#ffd34d');
        ui.toast((g?.nome || 'Amico') + ': ' + testo);
        return;
      }
      mondo.suEvento(fromNum, ev);
    },
  });

  mondo = creaMondo({
    S, L: LB, W, G, C, rete,
    suAvviso: (t) => ui.toast(t),
    getTrenoInfo,
  });

  media = creaMedia({
    rete,
    getAudioGioco: getA,
    getMuteGioco: () => !!G.mute,
    getDistanza: (pid) => mondo.distanzaDaPeer(pid),
    suStato: () => {
      const me = rete.giocatori.get(rete.mioNum);
      ui.impostaStreamVideo('self', media.camAccesa ? media.videoStream : null, me?.nome || 'Tu', me?.col || '#57c06a', true);
      aggiornaTuttoUI();
    },
    suParla: (pid, parla) => ui.impostaParlaUI(pid, parla),
    suVideoRemoto: (pid, stream) => {
      let g = null;
      for (const x of rete.giocatori.values()) if (x.peerId === pid) { g = x; break; }
      ui.impostaStreamVideo(pid, stream, g?.nome || 'Amico', g?.col || '#4aa3ff', false);
    },
    suAvviso: (t) => ui.toast(t),
  });

  ui = creaUI({
    mob,
    az: {
      codiceUrl,
      getNome: () => store?.get('mgNome', '') || '',
      creaStanza: async (nomeRaw) => {
        const nome = pulisciNome(nomeRaw);
        store?.set('mgNome', nome);
        ui.impostaErrore('Creo la stanza…');
        try {
          await rete.creaStanza(nome, LB.io?.fz ?? 1);
        } catch (e) {
          ui.impostaErrore(e?.message || 'Errore creazione stanza');
        }
      },
      entraStanza: async (codRaw, nomeRaw) => {
        const nome = pulisciNome(nomeRaw);
        store?.set('mgNome', nome);
        ui.impostaErrore('Collegamento alla stanza…');
        try {
          await rete.entraStanza(codRaw, nome, LB.io?.fz ?? 1);
        } catch (e) {
          ui.impostaErrore(e?.message || 'Impossibile entrare nella stanza');
        }
      },
      copiaInvito: async () => {
        const u = new URL(location.href);
        u.searchParams.set('stanza', rete.codice);
        try {
          await navigator.clipboard.writeText(u.href);
          ui.toast('Invito copiato: ' + rete.codice);
        } catch {
          ui.toast('Codice stanza: ' + rete.codice);
        }
      },
      esciStanza: () => {
        media.chiudiTutto();
        mondo.pulisciTutto();
        rete.chiudi();
        ui.pulisciUI();
        ui.toast('Sei uscito dalla stanza');
      },
      vaiDa: (num) => {
        if (mondo.vaiDa(num)) ui.toast('Arrivato vicino al tuo amico');
      },
      toggleMic: async () => {
        if (media.micTrasmette) media.spegniMic(false);
        else await media.attivaMic();
      },
      toggleCam: async () => {
        if (media.camAccesa) media.spegniCam();
        else await media.attivaCam();
      },
      cambiaModVoce: () => {
        media.modVoce = media.modVoce === 'radio' ? 'vicinanza' : 'radio';
        aggiornaTuttoUI();
      },
      toggleMicSempre: () => {
        media.micSempreAperto = !media.micSempreAperto;
        if (!media.micSempreAperto && media.micTrasmette) media.spegniMic(false);
        aggiornaTuttoUI();
      },
      cambiaLatoCam: () => media.cambiaLatoCam(),
      toggleFuocoAmico: () => {
        if (!rete.sonoCapo) return;
        mondo.fuocoAmico = !mondo.fuocoAmico;
        aggiornaTuttoUI();
      },
      toggleMuto: (pid) => {
        const r = media.ottieniRemoto(pid);
        media.impostaMuto(pid, !r.muto);
        aggiornaTuttoUI();
      },
      toggleNascondiVideo: (pid) => {
        const r = media.ottieniRemoto(pid);
        media.impostaNascondiVideo(pid, !r.nascondiVideo);
        aggiornaTuttoUI();
      },
      impostaVolume: (pid, v) => media.impostaVolume(pid, v),
      inviaChat: (txt) => {
        const me = rete.giocatori.get(rete.mioNum);
        ui.aggiungiChat(me?.nome || 'Tu', txt, me?.col || '#57c06a');
        rete.broadcastSicuro({ t: 'chat', txt: txt.slice(0, 120) });
      },
      suFinestra: (aperta) => {
        if (!aperta && G.mode === 'libero' && !LB.menu) LB.blocca?.();
      },
    },
  });

  // Tasti liberi su PC: U (microfono push-to-talk / toggle), I (fotocamera on/off)
  let pttGiu = false;
  addEventListener('keydown', (e) => {
    if (!rete.connesso) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    const k = e.key.toLowerCase();
    if (k === 'u' && !e.repeat) {
      if (media.micSempreAperto) {
        if (media.micTrasmette) { media.spegniMic(false); ui.toast('Microfono spento'); }
        else media.attivaMic().then(() => { if (media.micTrasmette) ui.toast('Microfono acceso'); });
      } else {
        pttGiu = true;
        media.impostaParla(true);
      }
    } else if (k === 'i' && !e.repeat) {
      if (media.camAccesa) { media.spegniCam(); ui.toast('Fotocamera spenta'); }
      else media.attivaCam().then(() => { if (media.camAccesa) ui.toast('Fotocamera accesa'); });
    }
  });
  addEventListener('keyup', (e) => {
    if (!rete.connesso) return;
    if (e.key.toLowerCase() === 'u' && pttGiu && !media.micSempreAperto) {
      pttGiu = false;
      media.impostaParla(false);
    }
  });

  // Alla chiusura della pagina ferma subito microfono, fotocamera e connessioni
  const chiudiUscita = () => { media.chiudiTutto(); rete.chiudi(); };
  addEventListener('pagehide', chiudiUscita);
  addEventListener('beforeunload', chiudiUscita);

  istanza = {
    rete,
    media,
    mondo,
    ui,
    apri: () => ui.apriFinestra(true),
    chiudi: () => ui.apriFinestra(false),
    passo: (dt) => {
      if (!rete.connesso) return;
      mondo.passo(dt);
      media.passo(dt);
    },
    // Ganci chiamati da libero.js / game.js
    suUsaMezzo: (m) => {
      if (!rete.connesso) return false;
      if (LB.mgPass) { mondo.scendiPasseggero(); return true; }
      if (LB.mgAttesaMezzo) return true;
      if (m && m.mgRemoto) {
        if (m.mgPilota) {
          return mondo.saliPasseggero(m);
        }
        // Contesa E su mezzo di zona libero: chiede al capozona
        LB.mgAttesaMezzo = { mgId: m.mgId, m };
        rete.broadcastSicuro({ t: 'prendi', mgId: m.mgId });
        return true;
      }
      return false;
    },
    suSparo: (ox, oy, oz, dx, dy, dz, tipo = 'colpo') => {
      if (!rete.connesso || LB.mgNoNet) return;
      rete.broadcastSicuro({ t: 'sparo', ox, oy, oz, dx, dy, dz, tipo });
    },
    suBoom: (x, y, z, r, dan) => {
      if (!rete.connesso || LB.mgNoNet) return;
      rete.broadcastSicuro({ t: 'boom', x, y, z, r, dan });
    },
    suPerdita: (fz, n = 1) => {
      if (!rete.connesso) return;
      if (!rete.sonoCapo && !LB.mgNoNet) rete.broadcastSicuro({ t: 'perdita', fz, n });
    },
    suGuerra: () => {
      if (!rete.connesso) return;
      if (rete.sonoCapo) mondo.inviaStatoGuerra();
    },
    suGustav: (m) => { if (rete.connesso && !LB.mgNoNet) rete.broadcastSicuro({ t: 'gustav', ...m }); },
    suAtomica: (id) => { if (rete.connesso && !LB.mgNoNet) rete.broadcastSicuro({ t: 'atomica', id }); },
    attivo: () => !!rete.connesso,
    ospite: () => rete.connesso && !rete.sonoCapo,
    // V premuto da un ospite: decide il capo della stanza, uguale per tutti
    chiediGuerra: () => {
      if (!rete.connesso || rete.sonoCapo || LB.mgNoNet) return false;
      rete.broadcastSicuro({ t: 'chiedeGuerra' });
      return true;
    },
    figure: () => mondo.figure,
    bersagli: () => mondo.bersagli,
    // colpito un amico: i nemici fanno male davvero, noi solo col fuoco amico acceso
    suFerisciAmico: (n, d, chi) => {
      if (!rete.connesso || LB.mgEco) return;
      const nemico = !!chi && chi !== LB.io && chi.fz >= 0 && chi.fz !== n.fz;
      if (!nemico && (chi !== LB.io || !mondo.fuocoAmico)) return;
      rete.broadcastSicuro({ t: 'dannoGioc', targetNum: n.mgAmico, dan: d, nemico: nemico ? 1 : 0 });
    },
    // soldati e passanti della zona di un altro: il colpo lo conta lui, il premio è di chi ha sparato
    suFerisciOmino: (n, d, chi, mani) => {
      if (!rete.connesso || LB.mgEco || chi !== LB.io && !chi?.plo) return;
      rete.broadcastSicuro({ t: 'dannoOmino', id: n.mgId, dan: d, mani: mani ? 1 : 0 });
      n.hp -= d;
      if (n.hp <= 0 && !n.mgPreso) { n.mgPreso = 1; if (chi === LB.io && n.fz >= 0 && n.fz !== LB.io.fz) { LB.ucc = (LB.ucc || 0) + 1; LB.io.soldi += 50; } }
    },
    suClima: (ora, tempo) => {
      if (!rete.connesso || !rete.sonoCapo) return;
      rete.broadcastSicuro({ t: 'clima', ora, tempo });
    },
    suColpisciMezzo: (m, dan) => {
      if (!rete.connesso || LB.mgNoNet || !m?.mgRemoto) return false;
      rete.broadcastSicuro({ t: 'dannoMezzo', mgId: m.mgId, dan });
      return true;
    },
    suFeritoIo: () => {
      if (!rete.connesso || performance.now() - (LB.mgColpT || -1e9) < 12000) return;
      LB.mgColpT = performance.now();
      rete.broadcastSicuro({ t: 'colpito', num: rete.mioNum });
    },
    suCambiaFz: (fz) => {
      if (!rete.connesso) return;
      rete.impostaFz(fz);
    },
    suSparaPasseggero: () => {
      const ps = LB.mgPass;
      if (!ps) return false;
      if (ps.mezzo?.torre) {
        rete.broadcastSicuro({ t: 'cannonePass', mgId: ps.mgId, tor: ps.mezzo.tor, alz: ps.mezzo.alz, spara: 1 });
        return true;
      }
      return false;
    },
    disegnaMinimappa: (g, p, MK, z, cy) => mondo.disegnaSuMinimappa(g, p, MK, z, cy),
    disegnaMappaGrande: (g, X1, Z1) => mondo.disegnaSuMappaGrande(g, X1, Z1),
    get connesso() { return rete.connesso; },
  };

  LB.mg = istanza;
  window.__mg = istanza;
  return istanza;
}
