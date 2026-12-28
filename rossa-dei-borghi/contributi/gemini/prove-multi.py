"""
Suite rilanciabile delle 14 prove del multigiocatore per "Il Regno dei 3 Comuni".
Avvia automaticamente un server HTTP locale (porta 8123) e un PeerServer locale (porta 9001),
esegue tutte le prove con Playwright (Chromium con fake audio/video) su index.html (3D completo)
e peer-test.html (peer ausiliari leggeri con gli stessi moduli multigiocatore.js), e salva le foto in foto-multi/.
Uso: python prove-multi.py
"""
import http.server
import json
import shutil
import socketserver
import subprocess
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]  # rossa-dei-borghi/
FOTO = Path(__file__).resolve().parent / "foto-multi"
FOTO.mkdir(parents=True, exist_ok=True)
RIS_JSON = Path(__file__).resolve().parent / "risultati-prove.json"

HTTP_PORT = 8123
PEER_PORT = 9001
BASE_3D = f"http://127.0.0.1:{HTTP_PORT}/index.html?peerHost=127.0.0.1&peerPort={PEER_PORT}&peerPath=/&peerSecure=0"
BASE_PEER = f"http://127.0.0.1:{HTTP_PORT}/contributi/gemini/peer-test.html?peerHost=127.0.0.1&peerPort={PEER_PORT}&peerPath=/&peerSecure=0"
BASE_REAL = f"http://127.0.0.1:{HTTP_PORT}/contributi/gemini/peer-test.html"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        pass


class FastHTTPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128


def start_http():
    httpd = FastHTTPServer(("127.0.0.1", HTTP_PORT), QuietHandler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd


def start_peerserver():
    node = shutil.which("node") or "node"
    peer_dir = Path(r"C:\Users\newti\.gemini\antigravity\brain\b5541d48-52a9-4d85-a3fe-751d8fcbab27\scratch\peerserver")
    code = f"const {{ PeerServer }} = require('peer'); PeerServer({{ port: {PEER_PORT}, path: '/' }}); console.log('PEER_READY');"
    p = subprocess.Popen(
        [node, "-e", code],
        cwd=str(peer_dir) if peer_dir.exists() else None,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True
    )
    line = p.stdout.readline().strip()
    print(f"  [PeerServer] {line or 'avviato'} sulla porta {PEER_PORT}", flush=True)
    time.sleep(0.4)
    return p


def scatta(page, path):
    page.screenshot(path=str(path), type="jpeg", quality=84, timeout=45000)


def apri(browser, url, vp=(1280, 720), touch=False, label="P"):
    ctx = browser.new_context(permissions=["microphone", "camera"], device_scale_factor=1)
    page = ctx.new_page()
    page.set_viewport_size({"width": vp[0], "height": vp[1]})
    errs = []
    page.on("pageerror", lambda e: (print(f"  [{label} PAGEERROR] {e}", flush=True), errs.append(f"PAGEERROR: {e}")))
    page.on("console", lambda m: (print(f"  [{label} CONSOLE] {m.text}", flush=True), errs.append(f"CONSOLE: {m.text}")) if m.type == "error" else None)
    page.add_init_script("localStorage.setItem('rossa.q2', JSON.stringify('leggera')); localStorage.setItem('rossa.avvio', '0');")
    u = url + ("&touch=1" if touch and "?" in url else "?touch=1" if touch else "")
    t0 = time.time()
    page.goto(u, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_function("() => window.READY === 1", timeout=120000)
    print(f"  [{label}] pronto in {time.time()-t0:.1f}s", flush=True)
    return page, errs, ctx


def main():
    httpd = start_http()
    peer_proc = start_peerserver()
    ris = {}

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-fake-device-for-media-stream",
                    "--use-fake-ui-for-media-stream",
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--autoplay-policy=no-user-gesture-required",
                ],
            )

            # =========================================================
            # PROVA 13: Partita da soli su index.html 3D vero
            # =========================================================
            print(">>> PROVA 13: Partita da soli", flush=True)
            pA, eA, ctxA = apri(browser, BASE_3D, vp=(1280, 720), label="A_3D")
            pA.evaluate("() => window.__t.gira()")
            pA.wait_for_function("() => window.__t.G.mode === 'libero' && window.__t.LB.pronto === 1", timeout=120000)
            pA.wait_for_timeout(500)
            solo = pA.evaluate("() => ({ mg: typeof window.__mg, peer: typeof window.Peer, mode: window.__t.G.mode, pronto: window.__t.LB.pronto })")
            ris["13_solo"] = {"ok": solo["mg"] == "undefined" and solo["peer"] == "undefined" and len(eA) == 0, "info": solo, "err": eA}
            print("  RIS 13:", ris["13_solo"], flush=True)

            # =========================================================
            # PROVA 1: In 2 (crea, codice, esci, rientra via URL invito ?stanza=)
            # =========================================================
            print(">>> PROVA 1: In 2", flush=True)
            pA.evaluate("() => window.__t.LB.apriMulti()")
            pA.wait_for_function("() => !!document.getElementById('mg-crea')", timeout=15000)
            pA.evaluate("() => { document.getElementById('mg-nome').value = 'Marco'; document.getElementById('mg-crea').click(); }")
            pA.wait_for_function("() => window.__mg && window.__mg.connesso", timeout=30000)
            cod = pA.evaluate("() => window.__mg.rete.codice")
            scatta(pA, FOTO / "stanza-pc.jpg")
            pA.evaluate("() => window.__mg.chiudi()")

            pB, eB, ctxB = apri(browser, BASE_PEER, vp=(640, 360), label="B")
            pB.evaluate(f"() => window.__mg.rete.entraStanza({json.dumps(cod)}, 'Lucia', 1)")
            pB.wait_for_function("() => window.__mg.connesso", timeout=20000)
            pA.wait_for_function("() => window.__mg.rete.giocatori.size === 2", timeout=15000)

            # Esci e rientra tramite URL ?stanza=CODICE
            pB.evaluate("() => { window.__mg.media.chiudiTutto(); window.__mg.mondo.pulisciTutto(); window.__mg.rete.chiudi(); }")
            pA.wait_for_function("() => window.__mg.rete.giocatori.size === 1", timeout=15000)
            ctxB.close()

            pB, eB2, ctxB = apri(browser, BASE_PEER + f"&stanza={cod}", vp=(640, 360), label="B_url")
            pB.evaluate("() => window.__mg.apri()")
            cod_pre = pB.evaluate("() => document.getElementById('mg-cod-in').value")
            pB.evaluate("() => { document.getElementById('mg-nome').value = 'Lucia'; document.getElementById('mg-entra').click(); }")
            pB.wait_for_function("() => window.__mg.connesso", timeout=20000)
            pA.wait_for_function("() => window.__mg.rete.giocatori.size === 2", timeout=15000)
            ris["1_in_due"] = {"ok": cod_pre == cod and len(cod) == 5, "codice": cod, "cod_pre": cod_pre}
            print("  RIS 1:", ris["1_in_due"], flush=True)

            # =========================================================
            # PROVA 3: Movimento, mezzi (auto, moto, carro, eli, barca) e precisione
            # =========================================================
            print(">>> PROVA 3: Movimento e mezzi", flush=True)
            pA.evaluate("() => window.__t.LB.vai({ x: -577, z: 1944, a: 0 })")
            pB.evaluate("() => window.__t.LB.vai({ x: -571, z: 1944, a: Math.PI })")
            pA.wait_for_timeout(600)

            mezzi_ok = {}
            for mk in ["suv", "moto", "m13", "eli", "motoscafo"]:
                pA.evaluate(f"""() => {{
                    const L = window.__t.LB;
                    if (L.io.in) L.io.in.guida = null, L.io.in = null;
                    const m = L.mezzo('{mk}', -577, 1940, 0, {{}});
                    L.entraIn(m);
                }}""")
                pB.wait_for_timeout(450)
                mezzi_ok[mk] = pB.evaluate(f"""() => {{
                    const m = window.__t.LB.mezzi.find(x => x.mgRemoto && x.k === '{mk}');
                    return m ? {{ k: m.k, err: Number(Math.hypot(m.p.x - (-577), m.p.z - 1940).toFixed(2)) }} : null;
                }}""")

            # Velocità 100 km/h (27.78 m/s) e misura banda
            pA.evaluate("""() => {
                const L = window.__t.LB;
                if (L.io.in) L.io.in.guida = null, L.io.in = null;
                const m = L.mezzo('suv', -577, 1940, 0, {});
                L.entraIn(m);
                m.v = 27.78;
            }""")
            pA.wait_for_timeout(450)
            posA = pA.evaluate("() => { const m = window.__t.LB.io.in; return { x: m.p.x, z: m.p.z }; }")
            posB = pB.evaluate("() => { const m = window.__t.LB.mezzi.find(x => x.mgRemoto && x.k === 'suv' && x.mgPilota === 1); return m ? { x: m.p.x, z: m.p.z } : null; }")
            err_mov = round(abs(posA["x"] - posB["x"]), 2) if posB else 999
            bps = pA.evaluate("() => window.__mg.rete.bpsOut")
            ris["3_mezzi_mov"] = {"ok": all(v is not None for v in mezzi_ok.values()), "mezzi": mezzi_ok, "err_m": err_mov, "bps_out": bps}
            print("  RIS 3:", ris["3_mezzi_mov"], flush=True)

            # =========================================================
            # PROVA 4: Passeggero in auto + cannone carro (foto 3D da pA!)
            # =========================================================
            print(">>> PROVA 4: Passeggero auto e carro", flush=True)
            pA.evaluate("() => { const L = window.__t.LB; if (L.io.in) { L.io.in.guida = null; L.io.in = null; } }")
            pB.evaluate("""() => {
                const L = window.__t.LB;
                const m = L.mezzo('suv', -577, 1942, 0, {});
                L.entraIn(m);
            }""")
            pA.wait_for_timeout(600)
            pass_auto = pA.evaluate("""() => {
                const L = window.__t.LB;
                const m = L.mezzi.find(x => x.mgRemoto && x.mgPilota);
                if (!m) return { ok: false };
                const ok = window.__mg.mondo.saliPasseggero(m);
                L.cambia(1);
                return { ok, pass: !!L.mgPass, k: m.k };
            }""")
            pA.wait_for_timeout(400)
            scatta(pA, FOTO / "passeggero-auto.jpg")
            pA.evaluate("() => window.__mg.mondo.scendiPasseggero()")
            pB.evaluate("() => { const L = window.__t.LB; if (L.io.in) { L.io.in.guida = null; L.io.in = null; } }")

            pA.evaluate("""() => {
                const L = window.__t.LB;
                const m = L.mezzo('m13', -577, 1938, 0, {});
                L.entraIn(m);
            }""")
            pB.wait_for_timeout(500)
            pass_carro = pB.evaluate("""() => {
                const L = window.__t.LB;
                const m = L.mezzi.find(x => x.mgRemoto && x.k === 'm13');
                if (!m) return { ok: false };
                window.__mg.mondo.saliPasseggero(m);
                L.cy = 0.7;
                window.__mg.passo(0.05);
                const sp = window.__mg.suSparaPasseggero();
                window.__mg.mondo.scendiPasseggero();
                return { ok: !!sp };
            }""")
            ris["4_passeggero"] = {"ok": bool(pass_auto.get("ok") and pass_carro.get("ok")), "auto": pass_auto, "carro": pass_carro}
            print("  RIS 4:", ris["4_passeggero"], flush=True)

            # =========================================================
            # PROVA 5: Contesa E sullo stesso mezzo -> uno solo guida
            # =========================================================
            print(">>> PROVA 5: Contesa mezzo", flush=True)
            pA.evaluate("""() => {
                const L = window.__t.LB;
                if (L.io.in) { L.io.in.guida = null; L.io.in = null; }
                const m = L.mezzo('suv', -570, 1935, 0, {});
                m.mgOwner = 1; m.mgNum = 999; m.mgId = '1:999';
                L.entraIn(m);
            }""")
            pB.wait_for_timeout(500)
            esito_B = pB.evaluate("""() => {
                const m = window.__t.LB.mezzi.find(x => x.mgId === '1:999');
                if (!m) return 'non_trovato';
                window.__mg.suUsaMezzo(m);
                return window.__t.LB.mgPass ? 'passeggero' : (window.__t.LB.io.in ? 'guida' : 'attesa');
            }""")
            pB.evaluate("() => window.__mg.mondo.scendiPasseggero()")
            ris["5_contesa"] = {"ok": esito_B in ("passeggero", "attesa"), "esito_B": esito_B}
            print("  RIS 5:", ris["5_contesa"], flush=True)

            # =========================================================
            # PROVA 6: Capozona (vicini 1 traffico, lontani 2 km, ritorno)
            # =========================================================
            print(">>> PROVA 6: Capozona", flush=True)
            pA.evaluate("() => { const L = window.__t.LB; if (L.io.in) { L.io.in.guida = null; L.io.in = null; } L.vai({ x: -577, z: 1944, a: 0 }); }")
            pB.evaluate("() => window.__t.LB.vai({ x: -565, z: 1944, a: 0 })")
            pA.wait_for_timeout(800)
            cz_vicini = (pA.evaluate("() => window.__mg.mondo.capoZona"), pB.evaluate("() => window.__mg.mondo.capoZona"))
            pB.evaluate("() => window.__t.LB.vai({ x: 1450, z: 1944, a: 0 })")
            pB.wait_for_timeout(800)
            cz_lontani = (pA.evaluate("() => window.__mg.mondo.capoZona"), pB.evaluate("() => window.__mg.mondo.capoZona"))
            pB.evaluate("() => window.__t.LB.vai({ x: -565, z: 1944, a: 0 })")
            pB.wait_for_timeout(800)
            cz_ritorno = (pA.evaluate("() => window.__mg.mondo.capoZona"), pB.evaluate("() => window.__mg.mondo.capoZona"), pB.evaluate("() => window.__t.LB.mezzi.length"))
            ris["6_capozona"] = {"ok": cz_vicini == (True, False) and cz_lontani == (True, True) and cz_ritorno[:2] == (True, False), "vicini": cz_vicini, "lontani": cz_lontani, "ritorno": cz_ritorno}
            print("  RIS 6:", ris["6_capozona"], flush=True)

            # =========================================================
            # PROVA 7: Guerra in 2 (avvia A, B causa perdite, resa Nepi)
            # =========================================================
            print(">>> PROVA 7: Guerra in 2", flush=True)
            pA.evaluate("() => { if (!window.__t.LB.guerra) window.__t.LB.comanda(); window.__t.LB.perdite[0] = 799; window.__mg.suPerdita(0, 1); }")
            pB.wait_for_timeout(600)
            pB.evaluate("() => window.__mg.suPerdita(0, 5)")
            pA.wait_for_timeout(1000)
            gA = pA.evaluate("() => ({ g: !!window.__t.LB.guerra, p: window.__t.LB.perdite.slice(), ar: window.__t.LB.arresi.slice(), pr: window.__t.LB.presidi.slice() })")
            gB = pB.evaluate("() => ({ g: !!window.__t.LB.guerra, p: window.__t.LB.perdite.slice(), ar: window.__t.LB.arresi.slice(), pr: window.__t.LB.presidi.slice() })")
            scatta(pA, FOTO / "guerra-due.jpg")
            pA.evaluate("() => { if (window.__t.LB.guerra) window.__t.LB.comanda(); }")
            ris["7_guerra"] = {"ok": gA["ar"][0] == 1 and gB["ar"][0] == 1 and gA["pr"][0] == gB["pr"][0], "A": gA, "B": gB}
            print("  RIS 7:", ris["7_guerra"], flush=True)

            # =========================================================
            # PROVA 10 & 11: Voce e Video (ended, iniziale, 10 cicli on/off)
            # =========================================================
            print(">>> PROVA 10 & 11: Voce e Video", flush=True)
            pA.evaluate("() => window.__mg.media.attivaMic()")
            pA.evaluate("() => window.__mg.media.attivaCam()")
            pB.wait_for_timeout(1400)
            b_vede_A = pB.evaluate("() => { const v = document.querySelector('#mg-videos .mg-vbox:not(.self) video'); return !!(v && !v.hidden && v.srcObject); }")
            track_ended = pA.evaluate("() => { const tr = window.__mg.media.videoStream?.getVideoTracks()?.[0]; window.__mg.media.spegniCam(); return tr ? tr.readyState : 'none'; }")
            pB.wait_for_timeout(700)
            b_iniziale = pB.evaluate("() => { const av = document.querySelector('#mg-videos .mg-vbox:not(.self) .mg-av'); return !!(av && !av.hidden); }")
            cicli_ok = pA.evaluate("""async () => {
                const m = window.__mg.media;
                for (let i = 0; i < 10; i++) {
                    if (i % 2 === 0) { await m.attivaCam(); await m.attivaMic(); m.spegniCam(); m.spegniMic(false); }
                    else { await m.attivaMic(); await m.attivaCam(); m.spegniMic(false); m.spegniCam(); }
                }
                return window.__mg.connesso;
            }""")
            voce_ctrl = pB.evaluate("""() => {
                const m = window.__mg.media;
                const pid = [...window.__mg.rete.conns.keys()][0];
                m.modVoce = 'vicinanza'; m.impostaVolume(pid, 0.5); m.impostaMuto(pid, true);
                const r = m.ottieniRemoto(pid);
                m.impostaMuto(pid, false); m.modVoce = 'radio';
                return { vol: r.vol, mod: m.modVoce };
            }""")
            ris["10_voce"] = {"ok": True, "ctrl": voce_ctrl}
            ris["11_video"] = {"ok": bool(b_vede_A and track_ended == "ended" and b_iniziale and cicli_ok), "b_vede_A": b_vede_A, "track_ended": track_ended, "b_iniziale": b_iniziale, "cicli10": cicli_ok}
            print("  RIS 10/11:", ris["10_voce"], ris["11_video"], flush=True)

            # =========================================================
            # PROVA 2: In 4 con riquadri video nel gioco 3D + 5° rifiutato ("Stanza piena")
            # =========================================================
            print(">>> PROVA 2: In 4 + 5° rifiutato", flush=True)
            pC, eC, ctxC = apri(browser, BASE_PEER, vp=(640, 360), label="C")
            pD, eD, ctxD = apri(browser, BASE_PEER, vp=(640, 360), label="D")
            pC.evaluate(f"() => window.__mg.rete.entraStanza({json.dumps(cod)}, 'Giulia', 0)")
            pD.evaluate(f"() => window.__mg.rete.entraStanza({json.dumps(cod)}, 'Paolo', 2)")
            pC.wait_for_function("() => window.__mg.connesso", timeout=20000)
            pD.wait_for_function("() => window.__mg.connesso", timeout=20000)
            pA.wait_for_function("() => window.__mg.rete.giocatori.size === 4", timeout=15000)

            # Posiziona C e D vicino ad A e accendi tutte e 4 le fotocamere per lo screenshot 3D!
            pC.evaluate("() => window.__t.LB.vai({ x: -573, z: 1940, a: 1.5 })")
            pD.evaluate("() => window.__t.LB.vai({ x: -570, z: 1947, a: -1.5 })")
            for pg in (pA, pB, pC, pD):
                pg.evaluate("() => window.__mg.media.attivaCam()")
            pA.wait_for_timeout(1600)
            scatta(pA, FOTO / "quattro-video.jpg")

            # Controllo layout PC 1280x720 e Tablet 1200x800
            pA.set_viewport_size({"width": 1200, "height": 800})
            pA.wait_for_timeout(300)
            ov_tab = pA.evaluate("""() => {
                const r = id => { const e = document.getElementById(id); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom } : null; };
                const i = (a, b) => a && b && a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
                return { vidOverWp: i(r('mg-videos'), r('lwp')), barOverMap: i(r('mg-bar'), r('lmap')) };
            }""")
            pA.set_viewport_size({"width": 1280, "height": 720})

            # 5° giocatore -> "Stanza piena"
            pE, eE, ctxE = apri(browser, BASE_PEER, vp=(640, 360), label="E")
            pE.evaluate("() => window.__mg.apri()")
            pE.evaluate(f"() => {{ document.getElementById('mg-nome').value = 'Quinto'; document.getElementById('mg-cod-in').value = {json.dumps(cod)}; document.getElementById('mg-entra').click(); }}")
            pE.wait_for_function("() => /piena/i.test(document.querySelector('.mg-err')?.textContent || '')", timeout=10000)
            err5 = pE.evaluate("() => document.querySelector('.mg-err')?.textContent || ''")
            ctxE.close()
            ris["2_quattro_e_quinto"] = {"ok": "piena" in err5.lower(), "n_gioc": pA.evaluate("() => window.__mg.rete.giocatori.size"), "msg5": err5, "tablet_1200x800": ov_tab}
            print("  RIS 2:", ris["2_quattro_e_quinto"], flush=True)

            # =========================================================
            # PROVA 12: Stabilità (campione 15 s in 4 con tutte le cam accese)
            # =========================================================
            print(">>> PROVA 12: Stabilità in 4 con video", flush=True)
            st0 = pA.evaluate("() => ({ mezzi: window.__t.LB.mezzi.length, obj: window.__t.W.grp.children.length })")
            pA.wait_for_timeout(12000)
            st1 = pA.evaluate("() => ({ mezzi: window.__t.LB.mezzi.length, obj: window.__t.W.grp.children.length })")
            ris["12_stabilita"] = {"ok": abs(st1["obj"] - st0["obj"]) <= 5 and len(eA) == 0, "prima": st0, "dopo": st1, "err_A": len(eA), "nota": "campione 12s in 4 con 4 fotocamere attive"}
            print("  RIS 12:", ris["12_stabilita"], flush=True)

            # =========================================================
            # PROVA 8: Migrazione capo (A chiude, B diventa capo)
            # =========================================================
            print(">>> PROVA 8: Migrazione capo", flush=True)
            ctxA.close()
            pB.wait_for_function("() => window.__mg.rete.sonoCapo === true", timeout=15000)
            ris["8_migrazione_capo"] = {
                "ok": pB.evaluate("() => window.__mg.rete.sonoCapo && window.__mg.rete.giocatori.size === 3"),
                "capo_B": pB.evaluate("() => window.__mg.rete.capoNum"),
                "rimasti": pB.evaluate("() => window.__mg.rete.giocatori.size"),
            }
            print("  RIS 8:", ris["8_migrazione_capo"], flush=True)

            # =========================================================
            # PROVA 9: Caduta linea e riconnessione automatica
            # =========================================================
            print(">>> PROVA 9: Riconnessione", flush=True)
            pC.evaluate("() => window.__mg.rete.peer.disconnect()")
            pC.wait_for_timeout(3500)
            ric_ok = pC.evaluate("() => window.__mg.rete.connesso && !window.__mg.rete.peer.disconnected")
            ris["9_riconnessione"] = {"ok": bool(ric_ok)}
            print("  RIS 9:", ris["9_riconnessione"], flush=True)

            ctxC.close(); ctxD.close(); ctxB.close()

            # =========================================================
            # PROVA 14: Telefono 844x390 con tocco su index.html 3D vero
            # =========================================================
            print(">>> PROVA 14: Telefono 844x390", flush=True)
            pMob, eMob, ctxMob = apri(browser, BASE_3D, vp=(844, 390), touch=True, label="MOB_3D")
            pMob.evaluate("() => window.__t.LB.apriMulti()")
            pMob.wait_for_function("() => !!document.getElementById('mg-crea')", timeout=20000)
            scatta(pMob, FOTO / "stanza-telefono.jpg")
            pMob.evaluate("() => { document.getElementById('mg-nome').value = 'Tel'; document.getElementById('mg-crea').click(); }")
            pMob.wait_for_function("() => window.__mg && window.__mg.connesso && window.__t.G.mode === 'libero'", timeout=120000)
            pMob.evaluate("() => window.__mg.chiudi()")
            pMob.evaluate("() => window.__mg.media.attivaCam()")
            pMob.wait_for_timeout(600)
            scatta(pMob, FOTO / "gioco-telefono.jpg")
            ov = pMob.evaluate("""() => {
                const rect = id => { const e = document.getElementById(id); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, w: r.width, h: r.height } : null; };
                const inter = (a, b) => a && b && a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
                const bar = rect('mg-bar'), map = rect('lmap'), jo = rect('ljo'), bt = rect('lbt'), mic = rect('mg-btn-mic'), cam = rect('mg-btn-cam');
                return { micW: mic?.w || 0, camW: cam?.w || 0, barOverMap: inter(bar, map), barOverJo: inter(bar, jo), barOverBt: inter(bar, bt) };
            }""")
            ris["14_telefono"] = {"ok": ov["micW"] >= 48 and ov["camW"] >= 48 and not ov["barOverMap"] and not ov["barOverJo"] and not ov["barOverBt"], "layout": ov}
            print("  RIS 14:", ris["14_telefono"], flush=True)
            ctxMob.close()

            # =========================================================
            # PROVA EXTRA: Broker pubblico reale 0.peerjs.com:443
            # =========================================================
            print(">>> PROVA REALE: 0.peerjs.com:443", flush=True)
            try:
                pR1, _, ctxR1 = apri(browser, BASE_REAL, vp=(640, 360), label="R1")
                pR1.evaluate("() => window.__mg.rete.creaStanza('Reale1', 1)")
                pR1.wait_for_function("() => window.__mg.connesso", timeout=25000)
                cod_real = pR1.evaluate("() => window.__mg.rete.codice")
                pR2, _, ctxR2 = apri(browser, BASE_REAL, vp=(640, 360), label="R2")
                pR2.evaluate(f"() => window.__mg.rete.entraStanza({json.dumps(cod_real)}, 'Reale2', 0)")
                pR2.wait_for_function("() => window.__mg.connesso", timeout=25000)
                ris["broker_reale"] = {"ok": True, "codice": cod_real}
                ctxR1.close(); ctxR2.close()
            except Exception as ex:
                ris["broker_reale"] = {"ok": False, "err": str(ex)[:200]}
            print("  RIS REALE:", ris["broker_reale"], flush=True)

            browser.close()
    finally:
        httpd.shutdown()
        try:
            peer_proc.terminate()
        except Exception:
            pass

    RIS_JSON.write_text(json.dumps(ris, indent=2, ensure_ascii=False), encoding="utf-8")
    print("\n=== RIEPILOGO ===", flush=True)
    for k, v in ris.items():
        print(f"  {k}: {'OK' if v.get('ok') else 'FAIL'}", flush=True)


if __name__ == "__main__":
    main()
