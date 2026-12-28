// Gugghiland — modelli originali realistici. Rosa cipria, terracotta, pietra e ferro.
import * as THREE from 'three';
const lod=q=>q==='alta'?2:q==='leggera'?0:1;
const TAU=Math.PI*2;
const rand=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
const mix=(a,b,t)=>a+(b-a)*t;
const C=x=>new THREE.Color(x);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const palette={
 plaster:'#c4a79c',stone:'#aaa29a',wood:'#836353',roof:'#80605b',glass:'#c4ced0',detail:'#b4b1a9'
};
let MAT;
function texture(kind){
 if(typeof document==='undefined')return null;
 const n=512,cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d'),r=rand(1237+kind*7919);
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const shade=(v,a=1)=>'rgba('+v+','+v+','+v+','+a+')';
 rect(0,0,n,n,'#e4e0dc');
 if(kind===0){
   for(let i=0;i<18000;i++){const v=r()<.45?90:255;rect(r()*n,r()*n,1+r()*3,1+r()*3,shade(v,.04+r()*.12));}
   for(let i=0;i<85;i++){g.fillStyle=shade(67,.016+r()*.027);g.beginPath();g.ellipse(r()*n,r()*n,8+r()*48,4+r()*32,r()*TAU,0,TAU);g.fill();}
   for(let i=0;i<30;i++){const x=r()*n,y=r()*n;const gr=g.createLinearGradient(x,y,x,y+60);gr.addColorStop(0,'rgba(76,68,59,.08)');gr.addColorStop(1,'rgba(76,68,59,0)');rect(x,y,2+r()*5,30+r()*80,gr);}
 }else if(kind===1){
   rect(0,0,n,n,'#87837f');
   for(let y=-1;y<9;y++)for(let x=-1;x<9;x++){
     const w=86,h=57,X=x*w+(y%2?43:0),Y=y*h,v=165+Math.round(r()*66);
     rect(X+2,Y+2,w-4,h-4,shade(v));rect(X+2,Y+2,w-4,2,shade(244,.38));rect(X+2,Y+h-4,w-4,2,shade(60,.30));
     for(let i=0;i<110;i++)rect(X+3+r()*(w-7),Y+4+r()*(h-9),1+r()*2,1+r(),shade(r()<.5?75:255,.10));
   }
 }else if(kind===2){
   rect(0,0,n,n,'#d7c8b7');
   for(let j=0;j<12;j++){const y=j*n/12,v=173+r()*55|0;rect(0,y,n,n/12-2,shade(v));rect(0,y+n/12-3,n,3,'#63574c');}
   for(let i=0;i<2100;i++){let x=r()*n,y=r()*n;rect(x,y,8+r()*90,.5+r()*1.7,shade(r()<.65?70:255,.06+r()*.16));}
   for(let i=0;i<9;i++){g.strokeStyle='rgba(62,46,34,.18)';g.lineWidth=1.5;g.beginPath();g.ellipse(r()*n,r()*n,14+r()*18,3+r()*5,0,0,TAU);g.stroke();}
 }else if(kind===3){
   rect(0,0,n,n,'#c7c1bc');
   for(let y=-1;y<13;y++)for(let x=-1;x<13;x++){
     const w=46,h=42,X=x*w+(y%2?23:0),Y=y*h,v=152+r()*70|0;
     const gr=g.createLinearGradient(X,Y,X+w,Y);gr.addColorStop(0,shade(v*.72|0));gr.addColorStop(.4,shade(Math.min(255,v+32)));gr.addColorStop(1,shade(v));
     rect(X+1,Y+1,w-2,h-2,gr);rect(X+1,Y+h-3,w-2,2,shade(70,.38));
   }
 }else if(kind===4){
   const gr=g.createLinearGradient(0,0,n,n);gr.addColorStop(0,'#c8d7dc');gr.addColorStop(.27,'#879da7');gr.addColorStop(.55,'#566973');gr.addColorStop(1,'#34414a');rect(0,0,n,n,gr);
   g.fillStyle='rgba(240,246,250,.16)';g.beginPath();g.moveTo(0,32);g.lineTo(n,0);g.lineTo(n,75);g.lineTo(0,180);g.closePath();g.fill();
   g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.moveTo(0,240);g.lineTo(n,125);g.lineTo(n,148);g.lineTo(0,273);g.fill();
   for(let i=0;i<20;i++)rect(r()*n,r()*65,15+r()*65,2+r()*4,shade(250,.06));
 }else{
   rect(0,0,n,n,'#e5e3df');for(let i=0;i<21000;i++){let v=r()<.55?105:255;rect(r()*n,r()*n,.5+r()*2,1+r()*4,shade(v,.10+r()*.17));}
 }
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
function materials(){
 if(MAT)return MAT;
 MAT=Array.from({length:6},(_,i)=>{const t=texture(i),m=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,map:t,roughness:i===4?.23:i===5?.68:.91,metalness:i===4?.22:0,side:THREE.FrontSide});
   if(t&&i!==4){m.bumpMap=t;m.bumpScale=i===1?.055:i===2?.025:i===5?.018:.012;}
   if(i===4){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`vec3 nn=normalize(normal);vec3 vv=normalize(vViewPosition);vec3 rd=inverseTransformDirection(reflect(-vv,nn),viewMatrix);float fres=pow(1.0-max(0.0,dot(nn,vv)),3.0);vec3 sky=mix(vec3(.21,.23,.24),vec3(.69,.78,.85),smoothstep(-.17,.65,rd.y));outgoingLight=mix(outgoingLight,sky,.13+.38*fres);
#include <opaque_fragment>`);};m.customProgramCacheKey=()=> 'vetro-borghi-rosa';}
   return m;});return MAT;
}
class Build{
 constructor(q){this.q=lod(q);this.b=Array.from({length:6},()=>({p:[],n:[],u:[],c:[]}));}
 add(k,col,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,uvx=1,uvy=1){
  const g=geo.index?geo.toNonIndexed():geo;const mat=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz)),normal=new THREE.Matrix3().getNormalMatrix(mat);
  const a=g.getAttribute('position'),n=g.getAttribute('normal'),u=g.getAttribute('uv'),b=this.b[k],c=C(col),p=V(0,0,0),v=V(0,0,0);
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(mat);b.p.push(p.x,p.y,p.z);v.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();b.n.push(v.x,v.y,v.z);b.u.push(u?u.getX(i)*uvx:0,u?u.getY(i)*uvy:0);b.c.push(c.r,c.g,c.b);}
  if(g!==geo)g.dispose();geo.dispose();
 }
 box(k,c,x,y,z,w,h,d,ry=0,rx=0,rz=0,uvx=1,uvy=1){this.add(k,c,new THREE.BoxGeometry(1,1,1),x,y,z,rx,ry,rz,w,h,d,uvx,uvy);}
 quad(k,c,a,b,d,e,ux=1,uy=1){
  const p=[...a,...b,...d,...a,...d,...e],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,ux,0,ux,uy,0,0,ux,uy,0,uy],2));g.computeVertexNormals();this.add(k,c,g);
 }
 tri(k,c,a,b,d){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...d],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));g.computeVertexNormals();this.add(k,c,g);}
 sphere(k,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,n=0,m=0){n=n||[6,10,16][this.q];m=m||[4,6,10][this.q];this.add(k,c,new THREE.SphereGeometry(1,n,m),x,y,z,rx,ry,rz,sx,sy,sz);}
 cyl(k,c,x,y,z,rt,rb,h,n=0,rx=0,ry=0,rz=0){this.add(k,c,new THREE.CylinderGeometry(rt,rb,h,n||[6,12,20][this.q]),x,y,z,rx,ry,rz);}
 beam(k,c,A,B,r1,r2=r1,n=0){const a=V(...A),b=V(...B),d=b.clone().sub(a);const m=a.clone().add(b).multiplyScalar(.5);const e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));this.cyl(k,c,m.x,m.y,m.z,r2,r1,d.length(),n,e.x,e.y,e.z);}
 face(f,u,y,o){return [u*Math.cos(f.a)+(f.d+o)*Math.sin(f.a),y,-u*Math.sin(f.a)+(f.d+o)*Math.cos(f.a)];}
 fb(k,c,f,u,y,o,w,h,d){const p=this.face(f,u,y,o);this.box(k,c,...p,w,h,d,f.a);}
 fq(k,c,f,u,y,o,w,h,tx=1,ty=1){const p=(a,b)=>this.face(f,u+a,y+b,o);this.quad(k,c,p(-w/2,-h/2),p(w/2,-h/2),p(w/2,h/2),p(-w/2,h/2),tx,ty);}
 finish(name){
  const g=new THREE.Group(),mm=materials();
  for(let i=0;i<6;i++){const b=this.b[i];if(!b.p.length)continue;const geo=new THREE.BufferGeometry();for(const [k,v,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.u,2],['color',b.c,3]])geo.setAttribute(k,new THREE.Float32BufferAttribute(v,n));geo.computeBoundingBox();geo.computeBoundingSphere();const m=new THREE.Mesh(geo,mm[i]);m.castShadow=true;m.receiveShadow=true;g.add(m);}
  // Tutti i modelli centrati sul loro ingombro, base esattamente sul terreno.
  const a=new THREE.Box3().setFromObject(g),x=(a.min.x+a.max.x)/2,z=(a.min.z+a.max.z)/2;
  for(const m of g.children){m.geometry.translate(-x,-a.min.y,-z);m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();}
  g.name=name;return g;
 }
}
const faces=(w,d)=>[{a:0,d:d/2,w},{a:Math.PI/2,d:w/2,w:d},{a:Math.PI,d:d/2,w},{a:-Math.PI/2,d:w/2,w:d}];
function roof(b,w,d,base,rise,wall,cover,over=.5,snow=false){
 const X=w/2+over,Z=d/2+over,A=base+rise,l=Math.hypot(X,rise);
 // Tetto col colmo lungo Z, frontone sul fronte +Z.
 b.quad(3,cover,[-X,base,-Z],[-X,base,Z],[0,A,Z],[0,A,-Z],d/2,l/1.5);
 b.quad(3,cover,[0,A,-Z],[0,A,Z],[X,base,Z],[X,base,-Z],d/2,l/1.5);
 b.tri(0,wall,[-w/2,base,d/2],[w/2,base,d/2],[0,A,d/2]);
 b.tri(0,wall,[w/2,base,-d/2],[-w/2,base,-d/2],[0,A,-d/2]);
 b.box(2,'#51453d',0,base-.08,0,w+over*2,.16,d+over*2);
 b.beam(3,cover,[0,A,-Z],[0,A,Z],.11,.11,[6,10,14][b.q]);
 for(const x of [-X,X])b.beam(5,'#625955',[x,base-.04,-Z],[x,base-.04,Z],.095,.095,[5,8,12][b.q]);
 if(snow){
  // Spessore visibile: falda superiore e bordo ondulato, anche sul retro.
  const n=[4,9,16][b.q],r=rand(912);
  for(const s of [-1,1]){
   const A0=[0,A+.17,-Z],A1=[0,A+.17,Z];const edge=[];
   for(let i=0;i<=n;i++){const zz=-Z+2*Z*i/n,xx=X-.02-r()*.23;edge.push([s*xx,base+rise*(1-xx/X)+.13+r()*.055,zz]);}
   for(let i=0;i<n;i++){const p=edge[i],q=edge[i+1],a=[0,A+.17,p[2]],c=[0,A+.17,q[2]];if(s<0)b.quad(0,'#f3f4f3',p,q,c,a);else b.quad(0,'#f3f4f3',a,c,q,p);const low=[p[0],p[1]-.12,p[2]],low2=[q[0],q[1]-.12,q[2]];if(s<0)b.quad(0,'#e3eaed',low,low2,q,p);else b.quad(0,'#dfe7ea',low2,low,p,q);}
  }
 }
}
function windowUnit(b,f,u,y,w,h,{shutter=null,curtain=false,wood='#51463d',trim='#e1d5c6',balcony=false,door=false,flatShutter=false}={}){
 const q=b.q,fw=door?.1:.12;
 b.fq(5,'#383432',f,u,y,.016,w+.13,h+.13);
 b.fq(4,'#aabfc3',f,u,y,.025,w,h);
 // La cornice sporge rispetto alla vetrata, così il vano risulta arretrato.
 if(q===0){b.fq(5,trim,f,u,y,.032,w+.12,.07);b.fq(5,wood,f,u,y,.033,.055,h);return;}
 const rail=q===2?(k,c,x,y,W,H)=>b.fb(k,c,f,x,y,.095,W,H,.14):(k,c,x,y,W,H)=>b.fq(k,c,f,x,y,.06,W,H);
 for(const sign of [-1,1]){rail(5,trim,u+sign*(w/2+.065),y,.13,h+.25);rail(5,trim,u,y+sign*(h/2+.065),w+.13,.13);}
 rail(5,wood,u,y,.065,h);rail(5,wood,u,y+h*.17,w,.05);
 if(curtain){b.fq(5,'#d4c6b7',f,u-w*.37,y,.031,w*.17,h*.92);}
 if(shutter)for(const s of [-1,1]){const xx=u+s*(w/2+.17+w*.24);if(q===1&&flatShutter)b.fq(2,shutter,f,xx,y,.10,w*.46,h+.05);else b.fb(2,shutter,f,xx,y,.13,w*.46,h+.05,.085);if(q===2){for(let j=1;j<8;j++)b.fq(5,'#594044',f,xx,y-h/2+h*j/8,.177,w*.37,.016);}}
 if(!door)b.fb(1,trim,f,u,y-h/2-.13,.15,w+.32,.1,.33);
 if(balcony){const floor=y-h/2-.19;b.fb(1,'#b4a499',f,u,floor,.62,w+1,.18,1.3);
 const edge=1.24;for(let i=0;i<= (q===2?9:5);i++){const x=u-(w+1)*.47+(w+1)*.94*i/(q===2?9:5);b.fb(5,'#3f3939',f,x,floor+.52,edge,.035,1,.045);}
 b.fb(5,'#3f3939',f,u,floor+1,edge,w+1,.048,.045);for(const s of [-1,1])b.fb(5,'#3f3939',f,u+s*(w+1)/2,floor+1,.61,.05,.05,1.24);}
}
function entry(name,fn,w,d,h){return {crea:q=>fn(q??'media',name),larghezza:w,profondita:d,lunghezza:w,altezza:h};}

const HOUSES=[
 [12,10,3,'#c89b99','#844c57','#7c5145',0],
 [14,10.8,4,'#d7b1ab','#95606a','#71524b',1],
 [10.5,9.5,3,'#d0a397','#886264','#80584a',2],
 [15.2,12,4,'#c79a9b','#80505a','#795248',3],
 [13,11.5,3,'#e1b9b0','#8c6067','#80584a',4],
 [16,12,4,'#cdb0a8','#795058','#745348',5]
];
function shallowRoof(b,w,d,H,wall,tile){
 const X=w/2+.52,Z=d/2+.48,A=H+1.25;
 b.quad(3,tile,[-X,H,Z],[X,H,Z],[X,A,0],[-X,A,0],w/2,Math.hypot(Z,1.25)/1.5);
 b.quad(3,tile,[X,H,-Z],[-X,H,-Z],[-X,A,0],[X,A,0],w/2,Math.hypot(Z,1.25)/1.5);
 b.tri(0,wall,[w/2,H,d/2],[w/2,H,-d/2],[w/2,A,0]);b.tri(0,wall,[-w/2,H,-d/2],[-w/2,H,d/2],[-w/2,A,0]);
 b.box(2,'#48382e',0,H-.07,0,w+1,.18,d+.9);
 for(const z of [-Z,Z])b.beam(5,'#625453',[-X,H-.02,z],[X,H-.02,z],.085,.085,[5,8,12][b.q]);
 b.beam(3,tile,[-X,A,0],[X,A,0],.115,.115,[6,9,14][b.q]);
}
function casa(q,name,idx){
 const b=new Build(q),[w,d,f,wall,shutter,tile,seed]=HOUSES[idx],pf=3.1,H=f*pf+.35,r=rand(110+seed);
 b.box(0,wall,0,H/2,0,w,H,d,0,0,0,w/4,H/4);
 b.box(1,'#b4a09a',0,.38,0,w+.08,.76,d+.08,0,0,0,w/2,.7);
 b.box(5,'#cab6aa',0,.78,0,w+.17,.12,d+.17);
 b.box(5,'#d1bdb1',0,H-.31,0,w+.28,.16,d+.28);
 b.box(2,'#4e3b36',0,H-.12,0,w+.46,.2,d+.46);
 b.box(5,'#b3a097',0,pf+.04,0,w+.14,.12,d+.14);
 if(idx===2||idx===4){roof(b,w,d,H,idx===2?1.8:2.1,wall,tile,.52);}
 else if(idx===3||idx===5){
  const X=w/2+.52,Z=d/2+.48,A=H+1.65,R=w*.26;
  b.quad(3,tile,[-X,H,Z],[X,H,Z],[R,A,0],[-R,A,0],w/2,4);
  b.quad(3,tile,[X,H,-Z],[-X,H,-Z],[-R,A,0],[R,A,0],w/2,4);
  b.tri(3,tile,[X,H,Z],[X,H,-Z],[R,A,0]);b.tri(3,tile,[-X,H,-Z],[-X,H,Z],[-R,A,0]);
  b.box(2,'#48382e',0,H-.07,0,w+1,.18,d+.9);
 }else shallowRoof(b,w,d,H,wall,tile);
 if(idx>1&&b.q===2){for(let j=1;j<f;j++)if(idx===3||idx===5)b.box(5,'#c7aea4',0,j*pf+.12,0,w+.12,.12,d+.12);}
 for(const x of [w*.23,-w*.31]){if(b.q===0&&x<0)continue;b.box(0,wall,x,H+1.14,-d*.15,.7,1.85,.64);b.box(1,'#b4a294',x,H+2.10,-d*.15,.85,.16,.79);}
 for(const [side,F] of faces(w,d).entries()){
   const n=Math.max(2,Math.round(F.w/3.3)),step=F.w/n;
   for(let j=0;j<f;j++)for(let i=0;i<n;i++){
     const x=-F.w/2+(i+.5)*step,cy=j*pf+1.75;
     if(j===0&&i===Math.floor(n/2)&&(side===0||side===2)){
       b.fq(5,'#d8c6b5',F,x,1.48,.027,1.65,2.88);
       b.fq(2,'#684b3c',F,x,1.4,.046,1.38,2.7);
       if(b.q>0){for(const s of [-1,1]){b.fb(5,'#c0aa91',F,x+s*.73,1.45,.115,.1,2.9,.13);b.fb(2,'#79614a',F,x+s*.33,1.43,.075,.53,2.3,.04);}b.fb(5,'#b19b7c',F,x,2.9,.13,1.62,.15,.23);b.fb(5,'#dac0a0',F,x+.16,1.35,.13,.035,.16,.04);}
       continue;
     }
     const shop=j===0&&side===0&&(idx%2===1||i===0),ww=shop?Math.min(step-.5,2.1):1.17,hh=shop?2.12:j===0?1.55:1.75;
     const balcon=j>0&&side===0&&i===Math.floor(n/2)&&j===1;
     windowUnit(b,F,x,cy,ww,hh,{shutter:shop?null:shutter,curtain:r()<.25,trim:'#d8c7b5',wood:'#493d37',balcony:balcon,flatShutter:idx===3||idx===5});
     if(shop){b.fq(2,'#78616a',F,x,2.9,.085,ww+.2,.28);if(b.q===2){for(let k=0;k<5;k++)b.fb(5,['#c1a17f','#d3c3a9','#a59882'][k%3],F,x+ww*(k-2)/6,1.25,.04,ww*.12,.32,.035);}}
   }
   if(b.q===2||(b.q===1&&idx!==3&&idx!==5)){for(const u of [-F.w/2+.22,F.w/2-.22])b.fb(5,'#a38b80',F,u,H/2,.045,.052,H-.65,.04);}
 }
 return b.finish(name);
}
function bear(q,name,mode=0){
 const b=new Build(q),s=mode===2?2.0:1,standing=mode===1,bodyY=standing?.94:.68,headY=standing?1.57:1.31;
 const fur=mode===2?'#a89785':'#a66e42',light=mode===2?'#c2af9b':'#dfc4a0',shadow='#805030',nose='#3b2923';
 function ell(c,x,y,z,a,h,d,rx=0,ry=0,rz=0){b.sphere(c===nose||c==='#b87883'||c==='#a96775'?0:5,c,x*s,y*s,z*s,a*s,h*s,d*s,rx,ry,rz,[5,8,14][b.q],[3,5,8][b.q]);}
 ell(fur,0,bodyY,0,.37,.48,.30);ell(light,0,bodyY-.035,.13,.26,.34,.19,0,0,0);
 ell(fur,0,headY,.045,.35,.32,.305);
 for(const sign of [-1,1]){
  ell(fur,sign*.275,headY+.245,.035,.145,.145,.125);
  ell(light,sign*.275,headY+.245,.128,.09,.095,.044);
  if(standing){ell(fur,sign*.29,.83,.02,.145,.36,.15,0,0,sign*.22);ell(fur,sign*.16,.28,.02,.155,.28,.19);}
  else{ell(fur,sign*.29,.66,.095,.15,.33,.15,-.15,0,-sign*.29);ell(fur,sign*.255,.23,.22,.205,.225,.245,-.12,0,-sign*.20);}
  ell(light,sign*.19,standing?.15:.19,standing?.15:.40,.115,.09,.09);
 }
 ell(light,0,headY-.11,.277,.20,.145,.13);
 ell(nose,0,headY-.065,.392,.075,.047,.045);
 if(b.q>0){for(const sign of [-1,1]){b.sphere(0,'#231c19',sign*.127*s,(headY+.027)*s,.298*s,.041*s,.042*s,.032*s,0,0,0,10,6);b.sphere(0,'#ede2c9',sign*.127*s-.009*s,(headY+.038)*s,.319*s,.007*s,.007*s,.004*s,0,0,0,6,4);}}
 else{for(const sign of [-1,1])ell(nose,sign*.125,headY+.025,.30,.029,.035,.024);}
 // Nastro in tessuto rosa antico, senza colori fluo.
 if(mode!==2&&b.q>0){for(const sign of [-1,1])ell('#b87883',sign*.115,headY-.36,.265,.14,.08,.049,0,0,sign*.25);ell('#a96775',0,headY-.36,.303,.065,.067,.042);
 for(const sign of [-1,1])b.box(0,'#af7480',sign*.048*s,(headY-.49)*s,.28*s,.075*s,.19*s,.028*s,0,0,sign*.22);}
 if(b.q===2&&mode!==2){const r=rand(277);for(let i=0;i<180;i++){const a=r()*TAU,t=r()*2-1,k=Math.sqrt(1-t*t);const px=.367*k*Math.cos(a),py=bodyY+.477*t,pz=.298*k*Math.sin(a);const vx=k*Math.cos(a),vz=k*Math.sin(a);const a0=[(px-.012)*s,(py-.012)*s,pz*s],bb=[(px+.012)*s,(py-.009)*s,pz*s],cc=[(px+vx*.024)*s,(py+.029)*s,(pz+vz*.024)*s];b.tri(5,i%3===0?'#97653f':fur,a0,bb,cc);}}
 const g=b.finish(name);if(mode!==2&&typeof document!=='undefined'){const furMesh=g.children.find(m=>m.material===materials()[5]);if(furMesh)furMesh.material=materialePelo();}return g;
}
let PEL;
function materialePelo(){
 if(PEL)return PEL;
 const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d'),r=rand(8249);g.fillStyle='#cec4b4';g.fillRect(0,0,512,512);
 for(let i=0;i<42000;i++){const x=r()*512,y=r()*512,l=2+r()*7;g.strokeStyle=r()<.5?'rgba(75,58,45,.18)':'rgba(255,244,214,.34)';g.lineWidth=.55+r()*.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(r()-.5)*5,y-l*.5,x+(r()-.5)*5,y-l);g.stroke();}
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
 return PEL=new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.025,vertexColors:true,roughness:.98});
}
function grattacielo(q,name,i){
 const b=new Build(q),w=[19,23,17][i],d=[17,19,21][i],H=[56,72,80][i],n=[14,18,20][i],clr=['#bca1ae','#c9aeb6','#a899ad'][i],trim='#807b84';
 b.box(1,'#b7aaa5',0,.45,0,w+1,.9,d+1);
 const tiers=i===0?[[0,0,w,d,H]]:i===1?[[0,0,w,d,H*.78],[0,0,w*.71,d*.72,H*.22]]:[[0,0,w,d,H*.6],[0,0,w*.72,d*.85,H*.4]];
 let y=.9;
 for(const [x,z,W,D,h] of tiers){
  b.box(4,clr,x,y+h/2,z,W,h,D,0,0,0,1,1);
  for(const [side,F] of faces(W,D).entries()){
   const bands=Math.round(n*h/H),num=[3,6,9][b.q];
   for(let j=1;j<=bands;j++){const yy=y+h*j/bands-.06;if(b.q===0&&j%3)continue;b.fq(5,trim,F,0,yy,.15,F.w,.16);}
   for(let j=0;j<=num;j++){const u=-F.w/2+j*F.w/num;b.fb(5,'#96848e',F,u,y+h/2,.12,b.q===2?.20:.14,h,.15);}
   if(b.q>0){for(let j=0;j<bands;j++)for(let k=0;k<num;k++)b.fq(4,['#b8a5b3','#cfacb9','#a4a8ba','#c7b2c0','#a694a8'][(j*7+k*3+side+i)%5],F,-F.w/2+(k+.5)*F.w/num,y+(j+.5)*h/bands,.07,F.w/num-.19,h/bands-.22);}
  }
  y+=h;b.box(5,'#bcacaf',0,y,0,W+.2,.22,D+.2);
 }
 b.box(1,'#999094',0,y+.38,0,w*.32,.76,d*.32);b.box(5,'#b1a3a2',0,y+.95,0,.12,1,.12);
 const f=faces(w,d)[0];b.fb(5,'#b4a5a3',f,0,3.8,.75,w*.64,.22,1.5);b.fb(4,'#a8b7b9',f,0,1.9,.05,w*.55,3.6,.12);
 return b.finish(name);
}
function bastione(b,x,z,r,h,spire=true){
 const n=[6,18,28][b.q],wall='#c5a19a',stone='#b79b91';
 if(b.q>0)b.cyl(1,stone,x,.42,z,r*1.08,r*1.11,.84,n);
 b.cyl(0,wall,x,h*.5,z,r,r,h,n);
 if(b.q>0)b.cyl(1,'#bda69c',x,h-.3,z,r*1.10,r*1.03,.6,n);
 if(spire){
  b.cyl(3,'#76545b',x,h+ r*.78,z,.10,r*1.18,r*1.56,n);
  if(b.q>0)b.cyl(5,'#b8a089',x,h+r*1.58,z,.045,.045,.35,6);
 }else{
  b.cyl(1,'#b79b93',x,h,z,r*1.11,r*1.11,.24,n);
  for(let j=0;j<(b.q===0?6:10);j++){const a=j*Math.PI/(b.q===0?3:5);b.box(1,stone,x+Math.sin(a)*r*.9,h+.42,z+Math.cos(a)*r*.9,.52,.62,.48,a);}
 }
 for(let j=0;j<(b.q===2?3:1);j++)for(let k=0;k<(b.q===0?0:4);k++){const a=k*Math.PI/2+.18;const yy=1.6+(h-3)*(j+.5)/(b.q===2?3:1);b.box(5,'#5d5052',x+Math.sin(a)*r,yy,z+Math.cos(a)*r,.23,1.05,.05,a);if(b.q>0)b.box(1,'#d1b5a6',x+Math.sin(a)*(r+.04),yy-.58,z+Math.cos(a)*(r+.04),.41,.12,.19,a);}
}
function muro(b,x,z,w,d,h,gate=false){
 const stone='#c6a69e',edge='#b7a098';
 if(gate){const gap=Math.min(4,w*.42),W=(w-gap)/2;for(const sign of [-1,1])b.box(0,stone,x+sign*(gap+W)/2,h/2,z,W,h,d);b.box(0,stone,x,(h+3.8)/2,z,gap,h-3.8,d);}
 else b.box(0,stone,x,h/2,z,w,h,d);
 b.box(1,edge,x,h-.18,z,w,.36,d+.16);
 const along=w>=d,N=Math.floor((along?w:d)/(b.q===0?4:1.5));for(let j=0;j<N;j++){const u=-(along?w:d)/2+(j+.5)*(along?w:d)/N;b.box(1,edge,x+(along?u:0),h+.35,z+(along?0:u),along?.72:w,.7,along?d:.72);}
 if(b.q>0&&!gate)b.box(1,edge,x,.23,z,w,.46,d+.09);
}
function castello(q,name){
 const b=new Build(q);muro(b,0,10,24,1.15,7,true);muro(b,0,-10,24,1.15,7);muro(b,-12,0,1.15,20,7);muro(b,12,0,1.15,20,7);
 for(const x of [-12,12])for(const z of [-10,10])bastione(b,x,z,2.4,11,true);
 b.box(0,'#d4aca3',0,6,-1,13,12,10);roof(b,13,10,12,3,'#d4aca3','#805a60',.4);
 if(b.q>0)for(const F of faces(13,10))for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)windowUnit(b,F,i*3,5+j*3,1.1,1.7,{trim:'#d8c0b5'});
 bastione(b,0,-4,2.5,17,true);return b.finish(name);
}
function mura(q,name,i){
 const b=new Build(q);
 if(i===2)bastione(b,0,0,2.1,9,false);
 else if(i===0){muro(b,0,0,12,1.3,6,true);for(const x of [-4.6,4.6])bastione(b,x,0,1.35,8,true);}
 else muro(b,0,0,12,1.3,6);
 return b.finish(name);
}
function fontana(q,name){
 const b=new Build(q),n=[8,16,28][b.q];
 b.cyl(1,'#a99a95',0,.17,0,2.3,2.42,.34,n);
 b.cyl(4,'#98b5b7',0,.38,0,2.04,2.04,.10,n);
 // Anello vasca con interno libero.
 for(let i=0;i<n;i++){const a=i*TAU/n;const c=(i+.5)*TAU/n;const P=(r,y,t)=>[r*Math.sin(t),y,r*Math.cos(t)];const d=(i+1)*TAU/n;
 b.quad(1,'#c7ada2',P(2.05,.65,a),P(2.05,.65,d),P(2.05,.25,d),P(2.05,.25,a));
 b.quad(1,'#cbb5a7',P(2.35,.65,a),P(2.35,.65,d),P(2.05,.65,d),P(2.05,.65,a));
 b.quad(1,'#b7a39a',P(2.35,.25,a),P(2.35,.25,d),P(2.35,.65,d),P(2.35,.65,a));}
 b.cyl(1,'#bca79b',0,.7,0,.62,.85,.85,n);
 const e=(x,y,z,a,h,d)=>b.sphere(1,'#c5ad9b',x,y,z,a,h,d,0,0,0,[4,7,10][b.q],[2,4,6][b.q]);
 e(0,1.43,0,.49,.59,.39);e(0,2.15,.06,.42,.4,.36);e(0,2.04,.36,.25,.18,.17);
 for(const sign of [-1,1]){e(sign*.33,2.44,0,.15,.15,.13);e(sign*.42,1.4,.05,.19,.35,.19);e(sign*.31,1.03,.22,.23,.18,.28);}
 if(b.q>0){for(const sign of [-1,1])b.sphere(5,'#78655a',sign*.16,2.21,.36,.047,.05,.03,0,0,0,6,4);}
 return b.finish(name);
}
function smallShop(q,name,i){
 const b=new Build(q),w=i?4.8:8,d=i?4:6,h=i?3.2:4.7;
 const wall=i?'#d7b6ac':'#caa09a',wood='#77525a';
 b.box(0,wall,0,h/2,0,w,h,d);b.box(1,'#b4a09a',0,.24,0,w+.12,.48,d+.12);
 shallowRoof(b,w,d,h,wall,'#805e54');
 for(const [j,F] of faces(w,d).entries()){
  if(j===0){
   b.fq(5,'#e1cfc0',F,0,1.42,.03,1.4,2.84);b.fq(2,wood,F,0,1.38,.05,1.23,2.76);
   for(const sign of [-1,1])windowUnit(b,F,sign*w*.29,1.7,w*.3,1.8,{trim:'#e2ccbb',wood});
   b.fb(2,wood,F,0,h-.6,.09,w*.85,.45,.12);
   const count=b.q===0?4:12;
   for(let j=0;j<count;j++){let W=w*.87/count;const x=-w*.435+(j+.5)*W;b.box(0,j%2?'#e1c8b9':'#bd9295',x,2.8,d/2+.63,W,.10,1.22,0,-.17);}
  }else windowUnit(b,F,0,1.7,Math.min(w*.3,1.8),1.65,{trim:'#dbc5b5',wood});
 }
 return b.finish(name);
}
function arredo(q,name,i){
 const b=new Build(q),n=[6,10,16][b.q];
 if(i===0){
  b.cyl(1,'#b29b93',0,.19,0,1.14,1.19,.38,n);b.cyl(0,'#615043',0,.39,0,1.04,1.04,.06,n);
  const r=rand(425),count=[6,16,30][b.q];for(let j=0;j<count;j++){
   const a=j*2.39996,rr=.91*Math.sqrt((j+.5)/count),x=rr*Math.sin(a),z=rr*Math.cos(a),h=.22+r()*.19;
   b.beam(5,'#526743',[x,.4,z],[x+.035,.4+h,z],.013,.009,3);
   b.sphere(0,['#ceaaa9','#dfc8b7','#b98d91','#d7aea2'][j%4],x+.035,.4+h,z,.10,.045,.089,0,0,0,[4,5,7][b.q],3);
   if(b.q>0){for(const sign of [-1,1])b.tri(5,'#647951',[x,.47,z],[x+sign*.16,.58,z+.05],[x+.035,.56,z]);}
  }
 }else if(i===1){
  b.cyl(1,'#a49a93',0,.07,0,.24,.31,.14,n);b.cyl(5,'#493f42',0,.45,0,.11,.14,.72,n);
  b.cyl(5,'#403a3a',0,1.84,0,.046,.066,2.4,n);b.cyl(5,'#403a3a',0,3.11,0,.13,.06,.18,n);
  b.cyl(4,'#e1cbb1',0,3.34,0,.20,.14,.38,6);b.cyl(5,'#494144',0,3.61,0,.05,.25,.19,6);
  for(let j=0;j<6;j++){let a=j*TAU/6;b.beam(5,'#4d4444',[.14*Math.sin(a),3.14,.14*Math.cos(a)],[.20*Math.sin(a),3.54,.20*Math.cos(a)],.014,.014,4);}
  b.sphere(5,'#4d4241',0,3.74,0,.055,.07,.055,0,0,0,n,4);
 }else{
  for(const x of [-.78,.78]){b.box(5,'#544547',x,.26,0,.14,.52,.52);b.box(5,'#544547',x,.78,-.19,.11,.70,.09,0,0,0);b.beam(5,'#544547',[x,.75,-.19],[x,.75,.22],.035,.035,n);}
  for(let j=0;j<5;j++)b.box(2,'#9b795f',0,.53,-.25+j*.11,1.95,.07,.095);
  for(let j=0;j<4;j++)b.box(2,'#9b795f',0,.75+j*.115,-.26-j*.018,1.95,.095,.07,0,.16);
 }
 return b.finish(name);
}
export const MODELLI={
 casa_a:entry('casa_a',(q,n)=>casa(q,n,0),13.04,11.84,11.83),
 casa_b:entry('casa_b',(q,n)=>casa(q,n,1),15.04,12.64,14.93),
 casa_c:entry('casa_c',(q,n)=>casa(q,n,2),11.73,11.29,11.83),
 casa_d:entry('casa_d',(q,n)=>casa(q,n,3),16.24,13.75,14.93),
 casa_e:entry('casa_e',(q,n)=>casa(q,n,4),14.23,13.29,11.86),
 casa_f:entry('casa_f',(q,n)=>casa(q,n,5),17.04,13.75,14.93),
 grattacielo_a:entry('grattacielo_a',(q,n)=>grattacielo(q,n,0),20,19,58.35),
 grattacielo_b:entry('grattacielo_b',(q,n)=>grattacielo(q,n,1),24,21,74.35),
 grattacielo_c:entry('grattacielo_c',(q,n)=>grattacielo(q,n,2),18,23,82.35),
 castello:entry('castello',castello,29.66,25.66,21.13),
 porta_mura:entry('porta_mura',(q,n)=>mura(q,n,0),12.39,3.19,10.31),
 tratto_mura:entry('tratto_mura',(q,n)=>mura(q,n,1),12,1.46,6.7),
 torre_mura:entry('torre_mura',(q,n)=>mura(q,n,2),4.66,4.66,9.73),
 orso_in_piedi:entry('orso_in_piedi',(q,n)=>bear(q,n,1),.9,.75,1.96),
 orso_statua:entry('orso_statua',(q,n)=>bear(q,n,2),1.84,1.56,3.38),
 fontana_orso:entry('fontana_orso',fontana,4.84,4.84,2.6),
 negozio_dolci:entry('negozio_dolci',(q,n)=>smallShop(q,n,0),9.04,7.8,6.06),
 chiosco:entry('chiosco',(q,n)=>smallShop(q,n,1),5.84,5.8,4.56),
 aiuola:entry('aiuola',(q,n)=>arredo(q,n,0),2.38,2.38,.86),
 lampione:entry('lampione',(q,n)=>arredo(q,n,1),.62,.62,3.81),
 panchina:entry('panchina',(q,n)=>arredo(q,n,2),1.95,.62,1.15),
 orso_seduto:entry('orso_seduto',(q,n)=>bear(q,n,0),.92,.81,1.69)
};

