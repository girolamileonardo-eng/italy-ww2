// Schermate, HUD in partita, riquadri video, chat e pulsanti voce/video del multigiocatore.
// Stile Barlow Condensed, rosso #c4101f, crema #fff6e6, giallo #ffd34d.
// Tutti i nomi e messaggi sono inseriti esclusivamente con textContent (mai innerHTML).

const PAESI = ['Nepi', "Castel Sant'Elia", 'Civita Castellana'];

function el(tag, attrs = {}, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'cls') e.className = v;
    else if (k === 'txt') e.textContent = v;
    else if (k === 'css') e.style.cssText = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) e.setAttribute(k, String(v));
  }
  for (const f of figli) if (f != null) e.append(f);
  return e;
}

export function creaUI({ mob, az }) {
  // Stili dedicati al multigiocatore (mai sovrapposti a minimappa, barra armi, stelle polizia o tasti touch)
  const st = document.createElement('style');
  st.id = 'mg-style';
  st.textContent = `
#mg-modal{position:fixed;inset:0;z-index:40;display:grid;place-items:safe center;background:rgba(24,8,10,.88);padding:16px;overflow:auto;pointer-events:auto}
#mg-modal[hidden]{display:none!important}
.mg-card{width:min(620px,100%);background:#230d10;border:2px solid #ffd34d;border-radius:12px;padding:18px 20px;color:#fff6e6;font:500 16px/1.4 Barlow,system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.6)}
.mg-card h2{font:800 34px/1 "Barlow Condensed",sans-serif;color:#ffd34d;margin:0 0 10px;display:flex;justify-content:space-between;align-items:center}
.mg-card h3{font:700 20px/1 "Barlow Condensed",sans-serif;color:#ffd34d;margin:14px 0 6px}
.mg-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.mg-in{font:600 18px/1 "Barlow Condensed",sans-serif;background:#3a1418;color:#fff6e6;border:2px solid #ffd34d;border-radius:6px;padding:8px 12px;min-height:44px;min-width:140px}
.mg-btn{font:600 18px/1 "Barlow Condensed",sans-serif;color:#fff6e6;background:rgba(90,22,27,.92);border:1px solid rgba(255,246,230,.35);border-radius:6px;min-height:44px;padding:0 14px;cursor:pointer}
.mg-btn:hover{background:#7d1c23}
.mg-btn.pri{background:#c4101f;border-color:#ffd34d;font-size:20px}
.mg-btn.pri:hover{background:#e01b2b}
.mg-btn.on{background:#ffd34d;color:#240a0c;border-color:#fff6e6}
.mg-err{color:#ff8a8a;font-weight:600;min-height:20px;margin:4px 0}
.mg-cod{font:800 30px/1 "Barlow Condensed",sans-serif;letter-spacing:4px;color:#ffd34d;background:#3a1418;padding:6px 14px;border-radius:8px;border:1px solid #ffd34d}
.mg-plist{display:grid;gap:6px;margin:8px 0}
.mg-pitem{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:rgba(255,246,230,.07);padding:8px 10px;border-radius:8px;border-left:5px solid #57c06a}
.mg-pname{font:700 20px/1 "Barlow Condensed",sans-serif;min-width:96px}
.mg-pmeta{font-size:13px;opacity:.85;margin-right:auto}
.mg-chat{max-height:110px;overflow:auto;background:rgba(0,0,0,.35);border-radius:6px;padding:6px 8px;font-size:14px;margin:6px 0}
.mg-chat div{margin:2px 0;word-break:break-word}
/* HUD in partita: mai sopra minimappa (basso-sx), armi (alto-dx), stelle polizia (#lst), o pulsanti touch */
#mg-hud{position:fixed;inset:0;pointer-events:none;z-index:18;font:600 15px "Barlow Condensed",sans-serif;color:#fff6e6}
#mg-hud[hidden]{display:none!important}
#mg-roster{position:fixed;left:18px;top:146px;display:grid;gap:4px;max-width:210px;pointer-events:auto}
.mg-chip{display:flex;align-items:center;gap:6px;background:rgba(24,10,12,.76);padding:4px 9px;border-radius:6px;border-left:4px solid #57c06a;font-size:16px;text-shadow:0 1px 3px #000}
.mg-chip.parla{outline:2px solid #ffd34d;background:rgba(52,20,24,.92)}
.mg-mic-dot{width:10px;height:10px;border-radius:50%;background:#666;flex:none}
.mg-chip.parla .mg-mic-dot{background:#57c06a;box-shadow:0 0 8px #57c06a}
/* Due pulsanti sempre visibili in partita: microfono e fotocamera (rossi/barrati da spenti) */
#mg-bar{position:fixed;left:238px;bottom:14px;display:flex;gap:8px;align-items:center;pointer-events:auto;z-index:20}
.mg-mbtn{width:48px;height:48px;min-height:48px;padding:0;border-radius:50%;display:grid;place-items:center;border:2px solid rgba(255,246,230,.85);background:#c4101f;color:#fff6e6;cursor:pointer;position:relative;box-shadow:0 3px 10px rgba(0,0,0,.45)}
.mg-mbtn.acceso{background:#2d8a47;border-color:#ffd34d}
.mg-mbtn.small{width:38px;height:38px;min-height:38px;background:rgba(38,12,14,.86);font-size:14px}
.mg-mbtn .slash{position:absolute;width:30px;height:3px;background:#fff6e6;transform:rotate(-45deg);border-radius:2px}
.mg-mbtn.acceso .slash{display:none}
.mg-key{position:absolute;right:2px;bottom:1px;font:700 11px "Barlow Condensed",sans-serif;background:rgba(0,0,0,.65);padding:0 3px;border-radius:3px}
/* Riquadri video: PC 160x120 a destra sotto barra armi (top:232px), telefono 96x72 */
#mg-videos{position:fixed;right:18px;top:232px;display:flex;flex-direction:column;gap:8px;pointer-events:auto;z-index:19}
.mg-vbox{position:relative;width:160px;height:120px;border-radius:8px;overflow:hidden;background:#1e0c0f;border:3px solid #57c06a;box-shadow:0 4px 14px rgba(0,0,0,.5);cursor:grab;user-select:none;touch-action:none}
.mg-vbox.self{width:112px;height:84px;border-color:#ffd34d;align-self:flex-end}
.mg-vbox.big{width:320px;height:240px;z-index:25}
.mg-vbox.parla{box-shadow:0 0 0 3px #ffd34d, 0 0 16px #ffd34d}
.mg-vbox video{width:100%;height:100%;object-fit:cover;display:block}
.mg-vbox.self video{transform:scaleX(-1)}
.mg-vbox .mg-av{position:absolute;inset:0;display:grid;place-items:center;font:800 44px "Barlow Condensed",sans-serif;color:#14080a}
.mg-vbox .mg-vn{position:absolute;left:4px;bottom:4px;background:rgba(16,6,8,.78);padding:1px 6px;border-radius:4px;font-size:14px;max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Avvisi brevi (toast) */
#mg-toasts{position:fixed;left:50%;top:64px;transform:translateX(-50%);display:grid;gap:5px;z-index:22;pointer-events:none}
.mg-toast{background:rgba(38,12,14,.92);border:1px solid #ffd34d;color:#fff6e6;padding:6px 14px;border-radius:7px;font:700 18px "Barlow Condensed",sans-serif;text-align:center}
/* Layout telefono 844x390: non copre minimappa (top:68 left:12), #lto (top:66 center), #ljo (bottom-left), #lbt (bottom-right) */
@media(max-width:920px){
  #mg-roster{left:142px;top:6px;display:flex;flex-wrap:wrap;max-width:calc(100vw - 260px)}
  .mg-chip{font-size:13px;padding:2px 6px}
  #mg-bar{left:142px;bottom:14px;gap:6px}
  .mg-mbtn{width:48px;height:48px;min-height:48px}
  .mg-key{display:none}
  #mg-videos{right:10px;top:76px;gap:5px}
  .mg-vbox{width:96px;height:72px;border-width:2px}
  .mg-vbox.self{width:76px;height:57px}
  .mg-vbox.big{width:192px;height:144px}
  .mg-vbox .mg-av{font-size:28px}
  .mg-vbox .mg-vn{font-size:11px}
}
`;
  document.head.appendChild(st);

  // ---------------- FINESTRA STANZA ----------------
  const modal = el('div', { id: 'mg-modal', hidden: '' });
  const card = el('div', { cls: 'mg-card' });
  modal.appendChild(card);
  document.body.appendChild(modal);

  const titolo = el('h2', { txt: 'Gioca con gli amici' });
  const btnChiudi = el('button', { cls: 'mg-btn', txt: 'Chiudi', onclick: () => apriFinestra(false) });
  titolo.appendChild(btnChiudi);

  const errBox = el('div', { cls: 'mg-err' });

  // Vista pre-stanza (nome, Crea stanza, Entra con codice)
  const vistaFuori = el('div');
  const inpNome = el('input', {
    cls: 'mg-in', id: 'mg-nome', maxlength: '14', placeholder: 'Il tuo nome',
    value: az.getNome?.() || '', 'aria-label': 'Nome giocatore',
  });
  inpNome.addEventListener('keydown', (e) => e.stopPropagation());
  const btnCrea = el('button', {
    cls: 'mg-btn pri', id: 'mg-crea', txt: 'Crea stanza',
    onclick: () => az.creaStanza(inpNome.value),
  });
  const inpCod = el('input', {
    cls: 'mg-in', id: 'mg-cod-in', maxlength: '5', placeholder: 'Codice (5 lettere)',
    value: az.codiceUrl || '', 'aria-label': 'Codice stanza',
    css: 'text-transform:uppercase;width:170px',
  });
  inpCod.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') az.entraStanza(inpCod.value, inpNome.value);
  });
  const btnEntra = el('button', {
    cls: 'mg-btn pri', id: 'mg-entra', txt: 'Entra con il codice',
    onclick: () => az.entraStanza(inpCod.value, inpNome.value),
  });
  const noteTasti = el('p', {
    css: 'font-size:14px;opacity:.85;margin:10px 0 0',
    txt: mob
      ? 'Microfono e fotocamera partono sempre spenti: li accendi tu in partita dai due pulsanti tondi.'
      : 'Microfono e fotocamera partono sempre spenti. Tasti liberi su PC: U accende e spegne il microfono, I accende e spegne la fotocamera. Un colpo solo, senza tenere premuto.',
  });
  vistaFuori.append(
    el('div', { cls: 'mg-row' }, el('label', { txt: 'Nome:', for: 'mg-nome' }), inpNome),
    el('div', { cls: 'mg-row' }, btnCrea),
    el('div', { cls: 'mg-row' }, inpCod, btnEntra),
    noteTasti
  );

  // Vista dentro la stanza
  const vistaDentro = el('div', { hidden: '' });
  const codSpan = el('span', { cls: 'mg-cod', id: 'mg-cod-out', txt: '-----' });
  const btnInvito = el('button', { cls: 'mg-btn', id: 'mg-invito', txt: 'Copia invito', onclick: () => az.copiaInvito() });
  const btnEsci = el('button', { cls: 'mg-btn', id: 'mg-esci', txt: 'Esci dalla stanza', onclick: () => az.esciStanza() });
  const btnGioca = el('button', { cls: 'mg-btn pri', id: 'mg-torna', txt: 'Torna in partita', onclick: () => apriFinestra(false) });

  const plist = el('div', { cls: 'mg-plist', id: 'mg-plist' });

  // Controlli voce/video nella finestra
  const btnMicMod = el('button', { cls: 'mg-btn', id: 'mg-mic-mod', txt: 'Voce: Radio', onclick: () => az.cambiaModVoce() });
  const btnMicSempre = el('button', { cls: 'mg-btn', id: 'mg-mic-sempre', txt: 'Tieni U per parlare', onclick: () => az.toggleMicSempre() });
  const btnFuoco = el('button', { cls: 'mg-btn', id: 'mg-fuoco', txt: 'Fuoco amico: spento', onclick: () => az.toggleFuocoAmico() });
  const btnLatoCam = el('button', { cls: 'mg-btn', id: 'mg-cam-lato', txt: 'Camera: davanti', onclick: () => az.cambiaLatoCam() });
  if (!mob) btnLatoCam.hidden = true;

  // Chat breve
  const chatBox = el('div', { cls: 'mg-chat', id: 'mg-chat' });
  const inpChat = el('input', { cls: 'mg-in', id: 'mg-chat-in', maxlength: '120', placeholder: 'Scrivi un messaggio breve…', css: 'flex:1' });
  inpChat.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && inpChat.value.trim()) {
      az.inviaChat(inpChat.value.trim());
      inpChat.value = '';
    }
  });
  const btnChat = el('button', {
    cls: 'mg-btn', txt: 'Invia',
    onclick: () => { if (inpChat.value.trim()) { az.inviaChat(inpChat.value.trim()); inpChat.value = ''; } },
  });

  vistaDentro.append(
    el('div', { cls: 'mg-row' }, el('span', { txt: 'Stanza:' }), codSpan, btnInvito, btnGioca),
    el('h3', { txt: 'Presenti (max 4)' }),
    plist,
    el('h3', { txt: 'Voce, video e regole' }),
    el('div', { cls: 'mg-row' }, btnMicMod, btnMicSempre, btnLatoCam, btnFuoco),
    el('h3', { txt: 'Messaggi brevi' }),
    chatBox,
    el('div', { cls: 'mg-row' }, inpChat, btnChat),
    el('div', { cls: 'mg-row', css: 'margin-top:12px' }, btnEsci)
  );

  card.append(titolo, errBox, vistaFuori, vistaDentro);

  // ---------------- HUD IN PARTITA ----------------
  const hud = el('div', { id: 'mg-hud', hidden: '' });
  const roster = el('div', { id: 'mg-roster' });
  const bar = el('div', { id: 'mg-bar' });
  const videos = el('div', { id: 'mg-videos' });
  const toasts = el('div', { id: 'mg-toasts' });

  const mkSvg = (d) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('width', '22');
    s.setAttribute('height', '22');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'currentColor');
    s.appendChild(p);
    return s;
  };

  const btnMicHud = el('button', {
    cls: 'mg-mbtn', id: 'mg-btn-mic', 'aria-label': 'Microfono', title: 'Microfono (U)',
    onclick: () => az.toggleMic(),
  },
    mkSvg('M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z'),
    el('span', { cls: 'slash' }),
    el('span', { cls: 'mg-key', txt: 'U' })
  );

  const btnCamHud = el('button', {
    cls: 'mg-mbtn', id: 'mg-btn-cam', 'aria-label': 'Fotocamera', title: 'Fotocamera (I)',
    onclick: () => az.toggleCam(),
  },
    mkSvg('M17 10.5V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.5l4 4v-11l-4 4z'),
    el('span', { cls: 'slash' }),
    el('span', { cls: 'mg-key', txt: 'I' })
  );

  let videoNascostiTutti = false;
  let selfNascosto = false;
  const btnNascondiVid = el('button', {
    cls: 'mg-mbtn small', id: 'mg-btn-hidev', title: 'Nascondi/mostra riquadri video', txt: '👁',
    onclick: () => {
      videoNascostiTutti = !videoNascostiTutti;
      videos.hidden = videoNascostiTutti;
      btnNascondiVid.classList.toggle('acceso', !videoNascostiTutti);
    },
  });
  const btnStanzaHud = el('button', {
    cls: 'mg-mbtn small', id: 'mg-btn-room', title: 'Finestra stanza', txt: '👥',
    onclick: () => apriFinestra(true),
  });
  bar.append(btnMicHud, btnCamHud, btnNascondiVid, btnStanzaHud);
  hud.append(roster, bar, videos, toasts);
  document.body.appendChild(hud);

  // ---------------- RIQUADRI VIDEO TRASCINABILI E INGRANDIBILI ----------------
  const vboxes = new Map(); // key ('self' o peerId) -> { box, vid, av, vn }

  const rendiTrascinabile = (box) => {
    let dr = false, sx = 0, sy = 0, ox = 0, oy = 0, mosso = 0;
    box.addEventListener('pointerdown', (e) => {
      dr = true; mosso = 0;
      sx = e.clientX; sy = e.clientY;
      ox = parseFloat(box.dataset.tx || '0');
      oy = parseFloat(box.dataset.ty || '0');
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', (e) => {
      if (!dr) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      mosso += Math.abs(dx) + Math.abs(dy);
      box.dataset.tx = String(ox + dx);
      box.dataset.ty = String(oy + dy);
      box.style.transform = `translate(${ox + dx}px, ${oy + dy}px)`;
    });
    box.addEventListener('pointerup', () => {
      if (!dr) return;
      dr = false;
      if (mosso < 8) {
        if (box.classList.contains('self')) {
          selfNascosto = !selfNascosto;
          box.hidden = selfNascosto;
        } else {
          box.classList.toggle('big');
        }
      }
    });
  };

  const assicuraVbox = (key, nome, col, isSelf = false) => {
    let rec = vboxes.get(key);
    if (!rec) {
      const box = el('div', { cls: isSelf ? 'mg-vbox self' : 'mg-vbox', 'data-key': key });
      box.style.borderColor = col;
      const av = el('div', { cls: 'mg-av', txt: (nome[0] || '?').toUpperCase() });
      av.style.background = col;
      const vid = el('video', { autoplay: '', playsinline: '', muted: '' });
      vid.hidden = true;
      const vn = el('div', { cls: 'mg-vn', txt: isSelf ? nome + ' (tu)' : nome });
      box.append(av, vid, vn);
      rendiTrascinabile(box);
      videos.appendChild(box);
      rec = { box, vid, av, vn };
      vboxes.set(key, rec);
    }
    rec.vn.textContent = isSelf ? nome + ' (tu)' : nome;
    rec.box.style.borderColor = col;
    rec.av.style.background = col;
    rec.av.textContent = (nome[0] || '?').toUpperCase();
    return rec;
  };

  const impostaStreamVideo = (key, stream, nome = '?', col = '#57c06a', isSelf = false) => {
    if (isSelf && !stream) {
      const rec = vboxes.get('self');
      if (rec) { rec.vid.srcObject = null; rec.box.remove(); vboxes.delete('self'); }
      return;
    }
    const rec = assicuraVbox(key, nome, col, isSelf);
    if (isSelf) rec.box.hidden = selfNascosto;
    if (stream) {
      rec.vid.srcObject = stream;
      rec.vid.hidden = false;
      rec.av.hidden = true;
      rec.vid.play?.().catch(() => {});
    } else {
      rec.vid.srcObject = null;
      rec.vid.hidden = true;
      rec.av.hidden = false;
    }
  };

  const rimuoviVbox = (key) => {
    const rec = vboxes.get(key);
    if (!rec) return;
    rec.vid.srcObject = null;
    rec.box.remove();
    vboxes.delete(key);
  };

  // ---------------- AGGIORNAMENTO UI ----------------
  const chips = new Map(); // num -> { chip, dot, txt }

  const aggiornaLista = (lista, mioNum, capoNum, sonoCapo, codice, media) => {
    const inStanza = lista.length > 0 && mioNum > 0;
    vistaFuori.hidden = inStanza;
    vistaDentro.hidden = !inStanza;
    hud.hidden = !inStanza;
    codSpan.textContent = codice || '-----';
    btnFuoco.hidden = !sonoCapo;

    // Lista nella finestra stanza
    plist.textContent = '';
    const visti = new Set();
    for (const g of lista) {
      visti.add(g.num);
      const item = el('div', { cls: 'mg-pitem' });
      item.style.borderLeftColor = g.col;
      const nomeSpan = el('span', { cls: 'mg-pname', txt: g.nome + (g.num === capoNum ? ' ★' : '') + (g.num === mioNum ? ' (tu)' : '') });
      const statoTxt = `${PAESI[g.fz] || 'Nepi'} · ${g.num === mioNum ? 'locale' : (g.ping ? g.ping + ' ms' : '…')} · ${g.mic ? '🎤' : '🔇'} ${g.cam ? '📹' : '🚫'}`;
      const meta = el('span', { cls: 'mg-pmeta', txt: statoTxt });
      item.append(nomeSpan, meta);

      if (g.num !== mioNum) {
        const rem = media.ottieniRemoto(g.peerId);
        const btnVai = el('button', { cls: 'mg-btn', txt: 'Vai da lui', onclick: () => { az.vaiDa(g.num); apriFinestra(false); } });
        const btnMuto = el('button', {
          cls: rem.muto ? 'mg-btn on' : 'mg-btn',
          txt: rem.muto ? 'Riattiva voce' : 'Silenzia',
          onclick: () => az.toggleMuto(g.peerId),
        });
        const btnNasc = el('button', {
          cls: rem.nascondiVideo ? 'mg-btn on' : 'mg-btn',
          txt: rem.nascondiVideo ? 'Mostra video' : 'Nascondi video',
          onclick: () => az.toggleNascondiVideo(g.peerId),
        });
        const slVol = el('input', {
          type: 'range', min: '0', max: '150', value: String(Math.round((rem.vol ?? 1) * 100)),
          'aria-label': 'Volume ' + g.nome, css: 'width:76px',
        });
        slVol.addEventListener('input', () => az.impostaVolume(g.peerId, Number(slVol.value) / 100));
        item.append(btnVai, slVol, btnMuto, btnNasc);
        // Assicura riquadro video/iniziale per ogni amico
        assicuraVbox(g.peerId, g.nome, g.col, false);
      }
      plist.appendChild(item);

      // Chip nell'HUD compatto
      let ch = chips.get(g.num);
      if (!ch) {
        const dot = el('span', { cls: 'mg-mic-dot' });
        const tx = el('span', { txt: g.nome });
        const chip = el('div', { cls: 'mg-chip' }, dot, tx);
        chip.style.borderLeftColor = g.col;
        roster.appendChild(chip);
        ch = { chip, dot, tx, peerId: g.peerId };
        chips.set(g.num, ch);
      }
      ch.tx.textContent = g.nome + (g.pausa ? ' (pausa)' : '');
      ch.chip.style.borderLeftColor = g.col;
    }

    for (const [num, ch] of chips) {
      if (!visti.has(num)) { ch.chip.remove(); chips.delete(num); }
    }
    for (const [key] of vboxes) {
      if (key === 'self') continue;
      if (!lista.some(g => g.peerId === key)) rimuoviVbox(key);
    }
  };

  const aggiornaControlliMedia = (media, fuocoAmico) => {
    btnMicHud.classList.toggle('acceso', media.micTrasmette);
    btnCamHud.classList.toggle('acceso', media.camAccesa);
    btnMicMod.textContent = 'Voce: ' + (media.modVoce === 'vicinanza' ? 'Vicinanza' : 'Radio');
    btnMicSempre.textContent = media.micSempreAperto ? 'Tasto U: un colpo e resta acceso' : 'Tasto U: solo mentre lo tieni';
    btnMicSempre.classList.toggle('on', media.micSempreAperto);
    btnFuoco.textContent = 'Fuoco amico: ' + (fuocoAmico ? 'acceso' : 'spento');
    btnFuoco.classList.toggle('on', fuocoAmico);
    btnLatoCam.textContent = 'Camera: ' + (media.camLato === 'user' ? 'davanti' : 'dietro');
  };

  const impostaParlaUI = (peerId, parla) => {
    for (const ch of chips.values()) {
      if (ch.peerId === peerId) ch.chip.classList.toggle('parla', !!parla);
    }
    const vb = vboxes.get(peerId);
    if (vb) vb.box.classList.toggle('parla', !!parla);
  };

  const aggiungiChat = (autore, testo, col = '#ffd34d') => {
    const riga = el('div');
    const b = el('strong', { txt: autore + ': ' });
    b.style.color = col;
    const s = el('span', { txt: testo });
    riga.append(b, s);
    chatBox.appendChild(riga);
    chatBox.scrollTop = chatBox.scrollHeight;
    while (chatBox.children.length > 40) chatBox.firstChild.remove();
  };

  const toast = (testo) => {
    const d = el('div', { cls: 'mg-toast', txt: testo });
    toasts.appendChild(d);
    setTimeout(() => d.remove(), 3500);
  };

  const impostaErrore = (testo) => { errBox.textContent = testo || ''; };

  const apriFinestra = (apri) => {
    modal.hidden = !apri;
    if (apri) {
      errBox.textContent = '';
      try { document.exitPointerLock?.(); } catch {}
    }
    az.suFinestra?.(apri);
  };

  return {
    apriFinestra,
    impostaErrore,
    aggiornaLista,
    aggiornaControlliMedia,
    impostaStreamVideo,
    impostaParlaUI,
    aggiungiChat,
    toast,
    get aperta() { return !modal.hidden; },
    pulisciUI() {
      for (const ch of chips.values()) ch.chip.remove();
      chips.clear();
      for (const k of [...vboxes.keys()]) rimuoviVbox(k);
      hud.hidden = true;
      vistaFuori.hidden = false;
      vistaDentro.hidden = true;
    },
  };
}
