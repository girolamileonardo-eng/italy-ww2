// Palazzi con facciate vere: ogni finestra è un modulo dell'atlante, con balconi, cornici, negozi, tetti in coppi e terrazze.
import * as THREE from 'three';
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let AT=null;
function atlante(aniso){if(AT)return AT;const c=cvs(1024,1024),k=cvs(1024,1024),g=c.getContext('2d'),m=k.getContext('2d'),r=rng(77),R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},K=(x,y,w,h,f)=>{m.fillStyle=f;m.fillRect(x,y,w,h)};
 // muro: grigio chiaro con grana; la tinta arriva dalla geometria (canale rosso della maschera)
 R(0,0,1024,1024,'#eeebe5');K(0,0,1024,1024,'#f00');for(let i=0;i<26000;i++){const v=r();g.fillStyle=v<.5?'rgba(90,80,65,.05)':'rgba(255,255,255,.07)';const s=1+r()*4;g.fillRect(r()*1024,r()*1024,s,s)}
 for(let i=0;i<260;i++){g.fillStyle=`rgba(80,70,58,${.015+r()*.03})`;g.beginPath();g.ellipse(r()*1024,r()*1024,8+r()*50,6+r()*26,r()*3,0,7);g.fill()}
 const vetro=(x,y,w,h,luce,tende=1)=>{const q=g.createLinearGradient(x,y,x+w*.5,y+h);q.addColorStop(0,'#5d7180');q.addColorStop(.35,'#33424d');q.addColorStop(1,'#1b242b');R(x,y,w,h,'#222');g.fillStyle=q;g.fillRect(x,y,w,h);K(x,y,w,h,`rgb(0,${luce},255)`);
  if(tende){g.fillStyle='rgba(226,218,200,.5)';const t=w*(.14+r()*.2);g.fillRect(x,y,t,h);g.fillRect(x+w-t,y,t,h);for(let i=0;i<7;i++){g.fillStyle='rgba(120,110,95,.22)';g.fillRect(x+t*i/7,y,1.5,h);g.fillRect(x+w-t*i/7,y,1.5,h)}}
  const o=g.createLinearGradient(x,y,x,y+h*.28);o.addColorStop(0,'rgba(0,0,0,.6)');o.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=o;g.fillRect(x,y,w,h*.28)};
 const infisso=(x,y,w,h,col,ante=2,tr=1)=>{g.strokeStyle=col;g.lineWidth=5;g.strokeRect(x+2.5,y+2.5,w-5,h-5);R(x+w/2-3,y,6,h,col);if(ante>2)for(let i=1;i<ante;i++)R(x+w*i/ante-2.5,y,5,h,col);if(tr)R(x,y+h*.34,w,4,col);K(x,y,6,h,'#000');K(x+w-6,y,6,h,'#000');K(x+w/2-3,y,6,h,'#000')};
 const cornice=(x,y,w,h,s=9)=>{R(x-s,y-s,w+2*s,h+2*s,'#e9e3d6');K(x-s,y-s,w+2*s,h+2*s,'#300');g.fillStyle='rgba(60,50,40,.28)';g.fillRect(x-s,y+h+s,w+2*s,4);g.fillRect(x+w+s,y-s,3,h+2*s);
  // colature sotto il davanzale
  for(let i=0;i<9;i++){const q=g.createLinearGradient(0,y+h+s,0,y+h+s+26+r()*30);q.addColorStop(0,'rgba(70,60,48,.2)');q.addColorStop(1,'rgba(70,60,48,0)');g.fillStyle=q;g.fillRect(x-s+r()*(w+2*s),y+h+s+4,2+r()*5,54)}};
 const persiana=(x,y,w,h,col,ap=1)=>{R(x,y,w,h,col);K(x,y,w,h,'#000');for(let j=5;j<h-4;j+=6){R(x+4,y+j,w-8,2.4,'rgba(0,0,0,.38)');R(x+4,y+j+2.6,w-8,1.4,'rgba(255,255,255,.12)')}g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;g.strokeRect(x+1,y+1,w-2,h-2);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+w,y+4,4,h)};
 const V='#3f5a4c',M='#5b4636',B='#e6e3da',G='#8a9491',cel=(i,f)=>{g.save();m.save();const x=(i%4)*256,y=(i>>2)*256;g.beginPath();g.rect(x,y,256,256);g.clip();m.beginPath();m.rect(x,y,256,256);m.clip();f(x,y);g.restore();m.restore()};
 cel(0,(x,y)=>{cornice(x+84,y+52,88,134);vetro(x+84,y+52,88,134,150);infisso(x+84,y+52,88,134,B);persiana(x+34,y+48,44,142,V);persiana(x+178,y+48,44,142,V)});
 cel(1,(x,y)=>{cornice(x+84,y+52,88,134);vetro(x+84,y+52,88,134,0);infisso(x+84,y+52,88,134,B);persiana(x+84,y+52,44,134,V);persiana(x+178,y+48,44,142,V)});
 cel(2,(x,y)=>{cornice(x+78,y+34,100,222);vetro(x+78,y+34,100,222,210);infisso(x+78,y+34,100,222,B);persiana(x+26,y+32,46,224,V);persiana(x+184,y+32,46,224,V)});
 cel(3,(x,y)=>{cornice(x+84,y+52,88,134);persiana(x+84,y+52,43,134,V);persiana(x+129,y+52,43,134,V)});
 cel(4,()=>{});
 cel(5,(x,y)=>{vetro(x+30,y+48,196,150,190);infisso(x+30,y+48,196,150,G,3,0);R(x+24,y+198,208,8,'#cfcabf')});
 cel(6,(x,y)=>{vetro(x+18,y+26,220,230,230);infisso(x+18,y+26,220,230,G,4,0)});
 cel(7,(x,y)=>{g.fillStyle='#e9e3d6';g.beginPath();g.arc(x+128,y+88,58,Math.PI,0);g.lineTo(x+186,y+214);g.lineTo(x+70,y+214);g.fill();g.save();g.beginPath();g.arc(x+128,y+88,46,Math.PI,0);g.lineTo(x+174,y+202);g.lineTo(x+82,y+202);g.clip();m.save();m.beginPath();m.arc(x+128,y+88,46,Math.PI,0);m.lineTo(x+174,y+202);m.lineTo(x+82,y+202);m.clip();vetro(x+82,y+42,92,160,170);infisso(x+82,y+42,92,160,M);g.restore();m.restore()});
 const zoc=(x,y)=>{R(x,y+214,256,42,'#a39a8a');K(x,y+214,256,42,'#400');for(let i=0;i<4;i++)R(x+i*64,y+214,2,42,'rgba(0,0,0,.25)');R(x,y+212,256,3,'rgba(0,0,0,.25)')};
 const insegna=(x,y,col)=>{R(x+14,y+18,228,34,col);K(x+14,y+18,228,34,'#030');};
 cel(8,(x,y)=>{zoc(x,y);insegna(x,y,'#28413f');vetro(x+18,y+58,150,186,255,0);infisso(x+18,y+58,150,186,'#3a3f42',2,0);for(let i=0;i<11;i++)R(x+30+i*12,y+196-r()*46,9,46,['#b4654a','#c9b27a','#6d8a80','#d8d0bf'][r()*4|0]);vetro(x+180,y+58,58,196,240,0);infisso(x+180,y+58,58,196,'#3a3f42',1,0)});
 cel(9,(x,y)=>{zoc(x,y);insegna(x,y,'#6b3428');vetro(x+18,y+58,220,186,255,0);infisso(x+18,y+58,220,186,M,3,0);for(let i=0;i<6;i++){R(x+34+i*34,y+190,20,4,'#c9b99a');R(x+42+i*34,y+194,4,44,'#8a7558')}});
 cel(10,(x,y)=>{zoc(x,y);R(x+66,y+34,124,222,'#d9d0bd');K(x+66,y+34,124,222,'#200');persiana(x+80,y+76,47,180,M);persiana(x+129,y+76,47,180,M);vetro(x+80,y+48,96,26,200,0);R(x+122,y+160,4,12,'#d8b45a');R(x+130,y+160,4,12,'#d8b45a')});
 cel(11,(x,y)=>{zoc(x,y);cornice(x+32,y+56,192,200,7);R(x+32,y+56,192,200,'#8d9290');K(x+32,y+56,192,200,'#000');for(let j=0;j<200;j+=10){R(x+32,y+56+j,192,3,'rgba(0,0,0,.28)');R(x+32,y+59+j,192,2,'rgba(255,255,255,.2)')}});
 cel(12,(x,y)=>{zoc(x,y);for(const X of[22,136]){g.fillStyle='#d9d0bd';g.fillRect(x+X-7,y+44,112,212);vetro(x+X,y+52,98,204,255,0);infisso(x+X,y+52,98,204,M)}});
 cel(13,(x,y)=>zoc(x,y));
 cel(14,(x,y)=>{cornice(x+100,y+84,56,76,7);vetro(x+100,y+84,56,76,120,0);infisso(x+100,y+84,56,76,B,1,0)});
 cel(15,(x,y)=>{zoc(x,y);cornice(x+84,y+66,88,110);vetro(x+84,y+66,88,110,90);infisso(x+84,y+66,88,110,B);for(let i=0;i<7;i++)R(x+88+i*13,y+66,3,110,'#2b2e30')});
 const t=new THREE.CanvasTexture(c),t2=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=t2.anisotropy=aniso;
 const f=new THREE.MeshLambertMaterial({map:t,vertexColors:true,emissive:0xffcf8a,emissiveIntensity:.03});f.onBeforeCompile=s=>{s.uniforms.uK={value:t2};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vNm;').replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvNm=transformedNormal;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uK;varying vec3 vW,vNm;float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`)
  .replace('#include <color_fragment>',`vec3 mk=texture2D(uK,vMapUv).rgb;vec2 q=vec2(vW.x+vW.z,vW.y);float mac=ns(q*.23)*.6+ns(q*vec2(1.1,.35))*.4;diffuseColor.rgb*=mix(vec3(1.),vColor*(.8+.32*mac),mk.r);`)
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=mk.g*step(.45,hs(floor(vec2(vW.x+vW.z,vW.y)/3.4)));')
  .replace('#include <opaque_fragment>',`{vec3 N=normalize(vNm),V=normalize(vViewPosition),Rr=inverseTransformDirection(reflect(-V,N),viewMatrix);float fr=pow(1.-max(dot(N,V),0.),4.);vec3 oz=vec3(.75,.82,.9);
#ifdef USE_FOG
oz=fogColor;
#endif
outgoingLight=mix(outgoingLight,mix(oz*.35,mix(oz,oz*vec3(.4,.58,.9),smoothstep(0.,.7,Rr.y)),smoothstep(-.08,.06,Rr.y)),mk.b*(.16+.6*fr));}
#include <opaque_fragment>`)};f.customProgramCacheKey=()=>'palazzi';f.userData.k=1.25;
 // coppi
 const cc=cvs(256,256),h=cc.getContext('2d');h.fillStyle='#8a5a44';h.fillRect(0,0,256,256);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const X=i*32,Y=j*32,v=r(),q=h.createLinearGradient(X,0,X+32,0),b=[176+v*36|0,112+v*26|0,84+v*18|0];q.addColorStop(0,'#4f3226');q.addColorStop(.3,`rgb(${b})`);q.addColorStop(.6,`rgb(${b.map(z=>Math.min(255,z+22))})`);q.addColorStop(1,'#53352a');h.fillStyle=q;h.fillRect(X,Y,32,32);h.fillStyle='rgba(30,16,10,.5)';h.fillRect(X,Y+28,32,4);if(r()<.14){h.fillStyle='rgba(95,100,60,.3)';h.fillRect(X,Y,32,30)}}
 const tt=new THREE.CanvasTexture(cc);tt.wrapS=tt.wrapT=1000;tt.colorSpace=THREE.SRGBColorSpace;tt.anisotropy=aniso;
 // ringhiera
 const cr=cvs(128,64),u=cr.getContext('2d');u.fillStyle='#23282a';u.fillRect(0,2,128,6);u.fillRect(0,56,128,4);for(let i=0;i<16;i++)u.fillRect(i*8+2,2,3,58);const tr=new THREE.CanvasTexture(cr);tr.wrapS=1000;tr.colorSpace=THREE.SRGBColorSpace;
 return AT={f,t:new THREE.MeshLambertMaterial({map:tt}),r:new THREE.MeshLambertMaterial({map:tr,alphaTest:.4,side:2}),v:new THREE.MeshLambertMaterial({vertexColors:true})}}
const TINTE=['#e4d2ae','#dcb58c','#cf9d88','#c3cdbd','#e9e3d3','#b4c4cb','#d8b7a2','#d3c394','#e2c9b8'].map(c=>new THREE.Color(c));
export function palazzi(lista,{q={},seme=5,tinte=TINTE,moderno=0,vd=2600}={}){const A=atlante(q.lite?2:6),r=rng(seme);
 const mk=()=>({p:[],n:[],u:[],c:[],i:[]});let F,T,G,X,D;const ZO=new Map(),zona=e=>{const k=Math.floor(e.x/120)+'|'+Math.floor(e.z/120);let z=ZO.get(k);if(!z)ZO.set(k,z={F:mk(),T:mk(),G:mk(),X:mk(),D:mk()});({F,T,G,X,D}=z)};const W0=new THREE.Color(1,1,1);
 // quadrilatero a,b,c,d in senso antiorario
 const quad=(M,P,uv,c)=>{const o=M.p.length/3,[a,b,,d]=P,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;for(let i=0;i<4;i++){M.p.push(...P[i]);M.n.push(nx/l,ny/l,nz/l);M.u.push(...(uv?uv[i]:[0,0]));M.c.push(c.r,c.g,c.b)}M.i.push(o,o+1,o+2,o,o+2,o+3)};
 const CO=h=>new THREE.Color(h),PIE=CO('#d9d1c0'),SCU=CO('#4a4d4e'),CLI=CO('#c9ccc9'),TEN=['#8a4a3c','#3f5f63','#a58a55','#5c6b4c'].map(CO),VER=['#3f5a2c','#4d6a34','#5b7440'].map(CO);
 for(const e of lista){zona(e);const{x,z,h,y}=e,ry=e.ry||0,cs=Math.cos(ry),sn=Math.sin(ry),L=(u,v,w)=>[x+u*cs+w*sn,y+v,z-u*sn+w*cs];
  const box=(M,c,u0,u1,v0,v1,w0,w1,giu=0)=>{const P=(a,b,d)=>L(a,b,d);quad(M,[P(u0,v0,w1),P(u1,v0,w1),P(u1,v1,w1),P(u0,v1,w1)],0,c);quad(M,[P(u1,v0,w0),P(u0,v0,w0),P(u0,v1,w0),P(u1,v1,w0)],0,c);quad(M,[P(u1,v0,w1),P(u1,v0,w0),P(u1,v1,w0),P(u1,v1,w1)],0,c);quad(M,[P(u0,v0,w0),P(u0,v0,w1),P(u0,v1,w1),P(u0,v1,w0)],0,c);quad(M,[P(u0,v1,w1),P(u1,v1,w1),P(u1,v1,w0),P(u0,v1,w0)],0,c);if(giu)quad(M,[P(u0,v0,w0),P(u1,v0,w0),P(u1,v0,w1),P(u0,v0,w1)],0,c)};
  // il lotto è diviso in case accostate, di altezza e colore diversi
  const nc=e.intero||moderno?1:Math.max(1,Math.round(e.l/(11+r()*4)));let u0=-e.l/2;for(let k=0;k<nc;k++){const lu=e.l/nc,u1=u0+lu,pf=3.3,nf=Math.max(2,Math.round(h/pf)+(nc>1?(r()*3|0)-1:0)),fh=pf,H=nf*fh,c=tinte[r()*tinte.length|0],w1=e.p/2-(nc>1?r()*1.1:0),w0=-e.p/2,terr=r()<.4||moderno;
   const uvc=(i)=>{const a=(i%4)/4,b=1-(i>>2)/4,o=.0022;return[[a+o,b-.25+o],[a+.25-o,b-.25+o],[a+.25-o,b-o],[a+o,b-o]]};
   // lati: [inizio, fine, fronte principale?]
   const lati=[[[u0,w1],[u1,w1],1],[[u1,w1],[u1,w0],k==nc-1?1:0],[[u1,w0],[u0,w0],1],[[u0,w0],[u0,w1],k==0?1:0]];
   lati.forEach(([a,b,vis],s)=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(len/3.4)),dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n,ex=dx/len*n,ez=dz/len*n;
    // normale esterna nel piano (u,w)
    const out=[-(b[1]-a[1])/len,(b[0]-a[0])/len];
    const tipo=Array.from({length:n},(_,i)=>{const v=r();return !vis?(v<.35?14:4):s%2?(v<.4?0:v<.6?14:4):(n>2&&(i==0||i==n-1)&&v<.35)?0:v<.42?2:v<.86?0:7}),porta=n>>1;
    for(let j=0;j<nf;j++)for(let i=0;i<n;i++){let t=tipo[i];if(j==0)t=!vis?13:s==0?(i==porta?10:[8,9,8,12,9][r()*5|0]):s==2?(i==porta?10:[15,15,11,13][r()*4|0]):[13,15,13][r()*3|0];else if(moderno)t=vis?(s%2?5:6):4;else if(t==0){const v=r();t=v<.62?0:v<.82?1:3}
     const A0=[a[0]+dx*i,a[1]+dz*i],B0=[a[0]+dx*(i+1),a[1]+dz*(i+1)];quad(F,[L(A0[0],j*fh,A0[1]),L(B0[0],j*fh,B0[1]),L(B0[0],(j+1)*fh,B0[1]),L(A0[0],(j+1)*fh,A0[1])],uvc(t),c);
     const P=(f,o,v)=>L(A0[0]+dx*f+out[0]*o,v,A0[1]+dz*f+out[1]*o),lastra=(M,cc,f0,f1,o0,o1,v0,v1)=>{quad(M,[P(f0,o1,v0),P(f1,o1,v0),P(f1,o1,v1),P(f0,o1,v1)],0,cc);quad(M,[P(f0,o1,v1),P(f1,o1,v1),P(f1,o0,v1),P(f0,o0,v1)],0,cc);quad(M,[P(f0,o0,v0),P(f1,o0,v0),P(f1,o1,v0),P(f0,o1,v0)],0,cc);quad(M,[P(f1,o1,v0),P(f1,o0,v0),P(f1,o0,v1),P(f1,o1,v1)],0,cc);quad(M,[P(f0,o0,v0),P(f0,o1,v0),P(f0,o1,v1),P(f0,o0,v1)],0,cc)};
     const v0=j*fh;
     if(j>0&&(t==2||t==6)){const o=t==6?1.5:1.05,f0=t==6?0:.06,f1=t==6?1:.94;lastra(D,PIE,f0,f1,0,o,v0-.14,v0+.04);const R=(p0,p1,l)=>quad(G,[p0(v0+.04),p1(v0+.04),p1(v0+1.06),p0(v0+1.06)],[[0,0],[l,0],[l,1],[0,1]],W0);R(v=>P(f0,o-.04,v),v=>P(f1,o-.04,v),1.6);if(t!=6||i==0)R(v=>P(f0,0,v),v=>P(f0,o-.04,v),.6);if(t!=6||i==n-1)R(v=>P(f1,o-.04,v),v=>P(f1,0,v),.6);
      if(r()<.3)lastra(D,VER[r()*3|0],f0+.08,f0+.34,o-.34,o-.08,v0+.05,v0+.55+r()*.4)}
     else if(j>0&&(t==0||t==1||t==3))lastra(D,PIE,.3,.7,0,.2,v0+.82,v0+.92);
     if(j==0&&s==0&&(t==8||t==9)&&r()<.6){const cc=TEN[(k+lista.indexOf(e))%4];quad(D,[P(.04,1.5,2.35),P(.96,1.5,2.35),P(.96,.02,2.95),P(.04,.02,2.95)],0,cc);quad(D,[P(.04,1.5,2.1),P(.96,1.5,2.1),P(.96,1.5,2.35),P(.04,1.5,2.35)],0,cc);quad(D,[P(.96,1.48,2.35),P(.04,1.48,2.35),P(.04,.02,2.93),P(.96,.02,2.93)],0,cc)}}
    // marcapiano e cornicione
    if(vis){const S=(o,v0,v1,cc)=>{const q=(f,oo,v)=>L(a[0]+(b[0]-a[0])*f+out[0]*oo,v,a[1]+(b[1]-a[1])*f+out[1]*oo);quad(X,[q(0,o,v0),q(1,o,v0),q(1,o,v1),q(0,o,v1)],0,cc);quad(X,[q(0,o,v1),q(1,o,v1),q(1,0,v1),q(0,0,v1)],0,cc);quad(X,[q(0,0,v0),q(1,0,v0),q(1,o,v0),q(0,o,v0)],0,cc)};S(.12,fh-.12,fh+.1,PIE);S(.3,H-.32,H+.02,PIE)}});
   if(terr){ // terrazza con parapetto, locale scale e macchine
    box(X,PIE,u0,u1,H,H+.9,w1-.25,w1);box(X,PIE,u0,u1,H,H+.9,w0,w0+.25);box(X,PIE,u0,u0+.25,H,H+.9,w0,w1);box(X,PIE,u1-.25,u1,H,H+.9,w0,w1);quad(X,[L(u0,H+.05,w1),L(u1,H+.05,w1),L(u1,H+.05,w0),L(u0,H+.05,w0)],0,CO('#a8917c'));const a=u0+lu*.2+r()*lu*.2;box(X,c,a,a+3.6,H,H+2.7,w0+1.5,w0+5);box(X,PIE,a-.2,a+3.8,H+2.7,H+2.9,w0+1.3,w0+5.2);for(let i=0;i<2+(r()*3|0);i++){const b=u0+1+r()*(lu-3),d=w0+2+r()*(e.p*.4);box(X,CLI,b,b+1,H+.1,H+.95,d,d+.6)}
    if(r()<.6){const b0=u0+1,b1=Math.min(u1-1,b0+6),d1=w1-1.2,d0=d1-4,l=CO('#6b5138');for(const[p,o]of[[b0,d0],[b1,d0],[b0,d1],[b1,d1]])box(X,l,p-.08,p+.08,H,H+2.4,o-.08,o+.08);for(let i=0;i<=8;i++)box(X,l,b0+(b1-b0)*i/8-.05,b0+(b1-b0)*i/8+.05,H+2.4,H+2.52,d0-.3,d1+.3,1);for(let i=0;i<4;i++){const v=b0+.4+i*1.5;box(X,VER[i%3],v,v+.9,H+.05,H+.8+r()*.5,d1-.5,d1+.2)}}}
   else{ // tetto a due falde in coppi
    const s=.55,um=(w0+w1)/2,al=(w1-w0)*.21,uv=(l,m)=>[[0,0],[l/2,0],[l/2,m/2],[0,m/2]],m=Math.hypot((w1-w0)/2+s,al),a0=k==0?u0-s:u0,a1=k==nc-1?u1+s:u1;quad(T,[L(a0,H-.05,w1+s),L(a1,H-.05,w1+s),L(a1,H+al,um),L(a0,H+al,um)],uv(a1-a0,m),W0);quad(T,[L(a1,H-.05,w0-s),L(a0,H-.05,w0-s),L(a0,H+al,um),L(a1,H+al,um)],uv(a1-a0,m),W0);quad(X,[L(a1,H-.06,w1+s),L(a0,H-.06,w1+s),L(a0,H-.06,w0-s),L(a1,H-.06,w0-s)],0,PIE);
    for(const[u,g]of[[u1,1],[u0,0]]){const P=g?[L(u,H-.05,w1),L(u,H-.05,w0),L(u,H+al-.1,um),L(u,H+al-.1,um)]:[L(u,H-.05,w0),L(u,H-.05,w1),L(u,H+al-.1,um),L(u,H+al-.1,um)];quad(X,P,0,c)}
    for(let i=0;i<1+(r()*2|0);i++){const b=u0+1.5+r()*(lu-3.5),d=um+(r()<.5?1:-1)*(1.5+r()*2);box(X,c,b,b+.9,H,H+al+1.1,d-.35,d+.35);box(X,PIE,b-.15,b+1.05,H+al+1.1,H+al+1.22,d-.5,d+.5)}
    if(r()<.5){const b=u0+lu*.5;box(X,SCU,b-.03,b+.03,H+al-.2,H+al+2.2,um-.03,um+.03);for(let i=0;i<3;i++)box(X,SCU,b-.5+i*.1,b+.5-i*.1,H+al+1.4+i*.3,H+al+1.44+i*.3,um-.02,um+.02)}}
   u0=u1}}
 const gr=new THREE.Group(),fine=(M,mt,vd,om)=>{if(!M.i.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(M.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(M.n,3));if(mt.map)g.setAttribute('uv',new THREE.Float32BufferAttribute(M.u,2));if(mt.vertexColors)g.setAttribute('color',new THREE.Float32BufferAttribute(M.c,3));g.setIndex(M.i);g.computeBoundingSphere();const o=new THREE.Mesh(g,mt);o.castShadow=om;o.receiveShadow=true;o.userData.vd=vd;gr.add(o)};
 for(const z of ZO.values()){fine(z.F,A.f,vd,true);fine(z.T,A.t,vd,true);fine(z.X,A.v,vd,false);fine(z.D,A.v,q.lite?230:380,true);fine(z.G,A.r,q.lite?150:260,false)}return{gr,mat:A.f}}
