// Terreno piatto per la pagina di prova della metropolitana: sostituisce geo.js solo lì. Non modificare.
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const suolo=()=>0,hAt=()=>0;
export const STAZ=[{n:"Castel Sant'Elia",x:-300,z:2045,a:0},{n:'Aeroporto',x:620,z:2480,a:.4}];
