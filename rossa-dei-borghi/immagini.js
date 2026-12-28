// Immagini delle texture: colore di riserva subito (mai nero) e nuovi tentativi se la rete perde un pezzo.
import * as THREE from 'three';
const riserva=c=>{const k=document.createElement('canvas');k.width=k.height=4;const g=k.getContext('2d',{willReadFrequently:true});g.fillStyle=c;g.fillRect(0,0,4,4);return k};
export function immagine(url,colore='#77735a',pronta){const t=new THREE.Texture(riserva(colore));t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;let n=0;
 const prova=()=>{const i=new Image();let fatto=0;const ancora=()=>{if(fatto++)return;if(++n<8)setTimeout(prova,Math.min(15000,600*2**n));else console.warn('immagine non arrivata',url)};
  const ore=setTimeout(ancora,20000);i.onload=()=>{clearTimeout(ore);if(fatto++&&t.userData?.ok)return;t.userData={ok:1};
   // dimensione diversa dalla riserva: la scheda video vuole una texture nuova
   t.dispose();t.image=i;t.needsUpdate=true;pronta?.(t)};i.onerror=()=>{clearTimeout(ore);ancora()};i.src=url+(n?(url.includes('?')?'&':'?')+'r='+n:'')};prova();return t}
