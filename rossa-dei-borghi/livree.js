// Livree delle forze dell'ordine, disegnate su tela e proiettate sulla carrozzeria (nessuno stemma ufficiale).
// Tavola 2048x1024: in alto i due fianchi, sotto il cofano, il tetto e il baule visti dall'alto.
import * as THREE from 'three';
const C={};
export function livrea(c,o){const k=c+o.L+'|'+o.H;return C[k]??=(()=>{const W=2048,H=1024,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),X=1024/o.L,Y=512/o.H,Z=512/o.W,cc=c=='cc',ci=o.cint;
 // un fianco: x in metri dal centro verso il muso, y da terra
 const fianco=dx=>{g.save();g.beginPath();g.rect(dx>0?0:1024,0,1024,512);g.clip();const px=x=>dx>0?(x+o.L/2)*X:1024+(o.L/2-x)*X,py=y=>512-y*Y,poli=(col,P)=>{g.fillStyle=col;g.beginPath();P.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](px(x),py(y)));g.closePath();g.fill()};
  const testo=(t,x,y,h,l,col,f,it)=>{g.save();g.translate(px(x),py(y));g.transform(1,0,it?-.2:0,1,0,0);g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font=f.replace('#',Math.round(h*Y*1.38));const w=g.measureText(t).width;g.scale(l*X/w,1);g.fillText(t,0,h*Y*.05);if(it){g.globalCompositeOperation='destination-out';g.fillRect(-w,-h*Y*.02,w*2,h*Y*.055)}g.restore()};
  if(c=='am'){poli('#f04a18',[[-o.L/2,ci-.42],[-o.L/2,ci-.14],[o.pa-.1,ci-.16],[o.L/2-.1,ci-.28],[o.pa,ci-.42]]);poli('#f2c500',[[-o.L/2,ci-.13],[-o.L/2,ci-.07],[o.pa,ci-.09],[o.pa,ci-.14]]);testo('AUTOMEDICA',.02,ci-.285,.15,1.5,'#ffffff','800 #px Arial,Helvetica,sans-serif');testo('118',o.pp+.02,ci-.05,.1,.26,'#111111','800 #px Arial,Helvetica,sans-serif')}
  else if(cc){ // fascia rossa sottile sotto i vetri, che si assottiglia verso il muso; tetto bianco
   poli('#d3202b',[[-o.L/2,ci-.15],[-o.L/2,ci-.09],[o.pa-.15,ci-.115],[o.L/2-.12,ci-.24],[o.pa-.1,ci-.14]]);
   testo('CARABINIERI',.02,ci-.27,.135,1.5,'#f6f6f2','700 #px Arial,Helvetica,sans-serif');testo('112',o.pp-.02,ci-.045,.085,.2,'#f6f6f2','700 #px Arial,Helvetica,sans-serif');
  }else{ // fascia bianca larga con la scritta inclinata
   poli('#f4f6f6',[[-o.L/2,ci-.17],[-o.L/2,ci-.05],[o.pa-.1,ci-.1],[o.L/2-.1,ci-.25],[o.pa-.05,ci-.2]]);
   testo('POLIZIA',.02,ci-.3,.165,1.15,'#f6f8f8','800 #px Arial,Helvetica,sans-serif',1);testo('113',o.pp-.02,ci-.125,.085,.2,'#1f5d9e','700 #px Arial,Helvetica,sans-serif');}
  g.restore()};
 fianco(1);fianco(-1);
 // dall'alto: x verso il muso a destra, z verso il basso
 g.save();g.translate(0,512);const qx=x=>(x+o.L/2)*X,qz=z=>(z+o.W/2)*Z;const t0=o.pp*.8-(o.coda||0)*.2,t1=.42;
 g.fillStyle='#f3f4f1';g.fillRect(qx(t0),qz(-o.W/2),qx(t1)-qx(t0),512);
 const co=o.pa-.02,sc=(t,x,h,l,col,rot,it)=>{g.save();g.translate(qx(x),qz(0));g.rotate(rot);g.transform(1,0,it?-.18:0,1,0,0);g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font=`700 ${Math.round(h*X*1.38)}px Arial,Helvetica,sans-serif`;const w=g.measureText(t).width;g.scale(l*Z/w,1);g.fillText(t,0,0);g.restore()};
 if(c=='am'){g.fillStyle='#f04a18';for(const s of[-1,1]){g.beginPath();g.moveTo(qx(.85),qz(s*.72));g.lineTo(qx(o.L/2-.15),qz(s*.5));g.lineTo(qx(o.L/2-.15),qz(s*.36));g.lineTo(qx(.85),qz(s*.52));g.fill()}sc('118',co,.2,.6,'#111111',Math.PI/2)}
 else if(cc){g.strokeStyle='#d3202b';g.lineWidth=.045*Z;for(const s of[-1,1]){g.beginPath();g.moveTo(qx(.85),qz(s*.62));g.lineTo(qx(o.L/2-.2),qz(s*.42));g.stroke()}sc('CARABINIERI',co,.13,1.02,'#f6f6f2',Math.PI/2)}
 else{g.fillStyle='#f4f6f6';for(const s of[-1,1]){g.beginPath();g.moveTo(qx(.85),qz(s*.72));g.lineTo(qx(o.L/2-.15),qz(s*.5));g.lineTo(qx(o.L/2-.15),qz(s*.4));g.lineTo(qx(.85),qz(s*.58));g.fill()}sc('POLIZIA',co,.16,.95,'#f6f8f8',Math.PI/2,1)}
 g.restore();
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return{k,t,L:o.L,W:o.W,H:o.H}})()}
