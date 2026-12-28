// Caricatore pigro di PeerJS 1.5.5 locale (nessuna richiesta finché non si apre il multigiocatore)
let prom = null;
export function caricaPeerJS() {
  if (typeof window !== 'undefined' && (window.Peer || window.peerjs?.Peer)) {
    return Promise.resolve(window.Peer || window.peerjs.Peer);
  }
  if (prom) return prom;
  prom = new Promise((ok, err) => {
    const s = document.createElement('script');
    s.src = new URL('./peerjs.min.js', import.meta.url).href;
    s.async = true;
    s.onload = () => {
      const P = window.Peer || window.peerjs?.Peer;
      if (P) ok(P);
      else err(new Error('PeerJS non trovato dopo il caricamento'));
    };
    s.onerror = () => { prom = null; err(new Error('Impossibile caricare PeerJS locale')); };
    document.head.appendChild(s);
  });
  return prom;
}
