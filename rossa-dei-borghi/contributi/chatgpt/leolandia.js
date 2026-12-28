// Leolandia — architettura alpina e vegetazione naturale, senza decorazioni natalizie.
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
function windowUnit(b,f,u,y,w,h,{shutter=null,curtain=false,wood='#51463d',trim='#e1d5c6',balcony=false,door=false}={}){
 const q=b.q,fw=door?.1:.12;
 b.fq(5,'#383432',f,u,y,.016,w+.13,h+.13);
 b.fq(4,'#aabfc3',f,u,y,.025,w,h);
 // La cornice sporge rispetto alla vetrata, così il vano risulta arretrato.
 if(q===0){b.fq(5,trim,f,u,y,.032,w+.12,.07);b.fq(5,wood,f,u,y,.033,.055,h);return;}
 const rail=q===2?(k,c,x,y,W,H)=>b.fb(k,c,f,x,y,.095,W,H,.14):(k,c,x,y,W,H)=>b.fq(k,c,f,x,y,.06,W,H);
 for(const sign of [-1,1]){rail(5,trim,u+sign*(w/2+.065),y,.13,h+.25);rail(5,trim,u,y+sign*(h/2+.065),w+.13,.13);}
 rail(5,wood,u,y,.065,h);rail(5,wood,u,y+h*.17,w,.05);
 if(curtain){b.fq(5,'#d4c6b7',f,u-w*.37,y,.031,w*.17,h*.92);}
 if(shutter)for(const s of [-1,1]){const xx=u+s*(w/2+.17+w*.24);b.fb(2,shutter,f,xx,y,.13,w*.46,h+.05,.085);if(q===2){for(let j=1;j<8;j++)b.fq(5,'#594044',f,xx,y-h/2+h*j/8,.177,w*.37,.016);}}
 if(!door)b.fb(1,trim,f,u,y-h/2-.13,.15,w+.32,.1,.33);
 if(balcony){const floor=y-h/2-.19;b.fb(1,'#b4a499',f,u,floor,.62,w+1,.18,1.3);
 const edge=1.24;for(let i=0;i<= (q===2?9:5);i++){const x=u-(w+1)*.47+(w+1)*.94*i/(q===2?9:5);b.fb(5,'#3f3939',f,x,floor+.52,edge,.035,1,.045);}
 b.fb(5,'#3f3939',f,u,floor+1,edge,w+1,.048,.045);for(const s of [-1,1])b.fb(5,'#3f3939',f,u+s*(w+1)/2,floor+1,.61,.05,.05,1.24);}
}
function entry(name,fn,w,d,h){return {crea:q=>fn(q??'media',name),larghezza:w,profondita:d,lunghezza:w,altezza:h};}

const CHALET=[
 [10.6,9,2,2.95,'#654d3c','#e1ded4',3.65,0],
 [13.2,11,3,2.86,'#755744','#d8d1c5',4.1,1],
 [11.4,10.5,2,3.05,'#70513c','#d9d5cb',4.2,2],
 [15,11.5,3,2.95,'#60483b','#dcd8ce',4.5,3],
 [13.4,12,4,2.78,'#6c4d39','#d4cfc5',4.5,4],
 [11.4,8.5,3,2.9,'#87684e','#e0dcd1',3.75,5]
];
const DARK='#49392d',STONE='#a8a39b',SNOW='#f1f3f2';
function balcone(b,F,y,w,u=0){
 b.fb(2,DARK,F,u,y,.79,w,.22,1.58);
 if(!b.q){b.fq(2,'#674b34',F,u,y+.48,1.50,w,.73);return;}
 const n=Math.max(2,Math.round(w/(b.q===2?.37:.64)));
 for(let i=0;i<=n;i++){const x=u-w/2+w*i/n;b.fb(2,'#73543d',F,x,y+.55,1.48,.10,.9,.13);
 if(b.q===2&&i<n){b.fb(2,'#9b7958',F,x+w/n*.5,y+.51,1.48,.075,.68,.07);}}
 b.fb(2,DARK,F,u,y+1.02,1.48,w+.18,.13,.17);
 for(const sign of [-1,1]){b.fb(2,DARK,F,u+sign*w/2,y+1.02,.76,.14,.12,1.48);b.fb(2,'#705139',F,u+sign*w/2,y+.48,.76,.12,.76,.12);}
 for(let i=0;i<Math.max(2,Math.round(w/2.5));i++){const x=u-w*.43+i*w*.86/(Math.max(2,Math.round(w/2.5))-1);b.fb(2,DARK,F,x,y-.22,.64,.18,.5,1.0);}
}
function chalet(q,name,idx,custom=null){
 const [w,d,f,pf,wood,stucco,rise,seed]=custom??CHALET[idx],H=f*pf+.22,b=new Build(q),r=rand(273+seed);
 b.box(1,STONE,0,.49,0,w+.12,.98,d+.12,0,0,0,w/3,1);
 b.box(0,stucco,0,pf/2,0,w,pf,d,0,0,0,w/3,pf/3);
 if(f>1)b.box(2,wood,0,(pf+H)/2,0,w,H-pf,d,0,0,0,w/4,(H-pf)/2);
 for(let j=1;j<f;j++)b.box(2,DARK,0,j*pf+.12,0,w+.15,.21,d+.15);
 b.box(2,DARK,0,H-.1,0,w+.25,.25,d+.25);
 roof(b,w,d,H,rise,wood,'#5e5e5a',.91,true);
 for(const F of faces(w,d)){
  const front=F.a===0,back=F.a===Math.PI,n=Math.max(2,Math.round(F.w/(idx>=6?4.45:idx===4&&b.q===1?4.05:3.15))),step=F.w/n;
  for(let j=0;j<f;j++)for(let i=0;i<n;i++){
   const x=-F.w/2+(i+.5)*step,y=j*pf+1.67;
   if(j===0&&i===Math.floor(n/2)&&(front||back)){
    b.fq(2,DARK,F,x,1.37,.024,1.46,2.55);b.fq(2,'#87684e',F,x,1.34,.04,1.18,2.36);
    if(b.q){b.fb(2,'#604936',F,x,1.3,.07,1.18,2.32,.08);b.fb(4,'#adb9b8',F,x,2.03,.12,.86,.54,.04);b.fb(5,'#c6ad85',F,x+.41,1.18,.15,.035,.16,.03);}
    continue;
   }
   const wide=j>0&&front,ww=wide?1.26:1.04,hh=1.48;
   windowUnit(b,F,x,y,ww,hh,{trim:j===0?'#ada69b':'#9e7d5e',wood:'#493d31',shutter:j===0?'#675748':null,curtain:r()<.25});
  }
  if(front||back&&idx%2===1){
    for(let j=1;j<f;j++){if(j===f-1||idx%2===0)balcone(b,F,j*pf+.46,F.w-.9);}
  }else if(idx%3===1&&b.q>0){balcone(b,F,pf+.46,Math.min(F.w-1,4.2));}
  if(b.q>0){for(const x of [-F.w/2+.15,F.w/2-.15])b.fb(2,DARK,F,x,(H+pf)/2,.06,.17,H-pf,.13);}
  if((front||back)&&b.q>0){
    const y=H+rise*.37;windowUnit(b,F,0,y,.94,1.2,{trim:'#927458',wood:DARK});
    b.fb(2,DARK,F,0,H+.05,.12,F.w,.17,.22);
  }
 }
 // Camini con cappello innevato, a fianco del colmo.
 b.box(1,'#85827d',w*.15,H+rise*.80,-d*.20,.88,rise*.55+.6,.75);
 b.box(1,'#837f79',w*.15,H+rise*1.075+.36,-d*.20,1.12,.17,.96);
 b.box(0,SNOW,w*.15,H+rise*1.075+.47,-d*.20,1.14,.11,.99);
 // Travi a vista, sottogronda e sporti.
 if(b.q>0)for(const z of [-d/2-.42,d/2+.42]){
  for(const s of [-1,1])b.beam(2,DARK,[s*(w/2+.7),H-.08,z],[0,H+rise-.12,z],.085,.11,[5,8,12][b.q]);
 }
 return b.finish(name);
}
function conifer(q,name,variant=0){
 const b=new Build(q),r=rand(1901+variant*117),h=[9.4,12.3,7.8,11.2][variant],w=[2.5,2.7,1.95,3.15][variant],snow=variant===0;
 b.cyl(2,'#6d5240',0,h*.46,0,.065,.21,h*.92,[5,7,10][b.q]);
 const tiers=[5,7,11][b.q],count=[5,7,9][b.q];
 for(let k=0;k<tiers;k++){
   const t=k/(tiers-.3),y=h*(variant===3?.34+.62*t:.16+.80*t),rad=variant===3?w*Math.pow(Math.sin(Math.PI*(.18+.82*t)),.75):w*Math.pow(1-t,.66);
   for(let j=0;j<count;j++){
     const a=TAU*(j/count+k*.37)+r()*.24,cs=Math.cos(a),sn=Math.sin(a),l=rad*(.8+.28*r()),drop=l*(.12+r()*.16),rise=l*.28,tip=[cs*l,y-drop,sn*l],base=[0,y+.12,0];
     const pts=(u,v,Y)=>[cs*u-sn*v,Y,sn*u+cs*v],c=['#425845','#536b4c','#34523f','#607257'][(j+k)%4];
     const mid=l*.52,wide=l*(.22+r()*.05),up=pts(mid,0,y+rise),left=pts(mid,wide,y-drop*.28),right=pts(mid,-wide,y-drop*.28);
     // Fronde volumetriche irregolari, unite in gruppi di aghi e non con sfere.
     b.tri(5,c,base,left,up);b.tri(5,c,base,up,right);b.tri(5,c,up,left,tip);b.tri(5,c,up,tip,right);
     if(b.q>0){
       b.tri(5,'#324638',base,tip,left);b.tri(5,'#394d3d',base,right,tip);
       const n=b.q===2?3:1;
       for(let m=1;m<=n;m++){const u=l*(.27+.16*m),s=m%2?-1:1,edge=pts(u+s*.07,l*.29*s,y+rise*(.35-m*.08)),endpoint=pts(u+l*.23,l*.14*s,y-drop*.65);
        b.tri(5,c,pts(u,0,y+.05),edge,endpoint);b.tri(5,'#52634d',pts(u,0,y+.05),endpoint,pts(u+l*.18,l*.04*s,y+rise*.4));}
       if(b.q===2&&k<5&&j%2===0)b.beam(2,'#6b5543',base,tip,.037*(1-t),.008,5);
     }
     if(snow&&(b.q===0?j%3===0:j%2===0||k%3===0)){
       const a0=pts(mid,wide*.82,y+.08-drop*.16),b0=pts(mid,-wide*.82,y+.08-drop*.16),p0=pts(mid,0,y+rise+.08),e=pts(l*.87,0,y-drop*.64+.07);
       b.tri(0,SNOW,p0,a0,e);b.tri(0,'#e1e9e9',p0,e,b0);
     }
   }
 }
 b.cyl(5,'#4e634a',0,h*.95,0,0,w*.105,h*.10,[5,7,9][b.q]);
 const g=b.finish(name);const foliage=g.children.find(m=>m.material===materials()[5]);if(foliage){if(!FOL){FOL=materials()[5].clone();FOL.side=THREE.DoubleSide;}foliage.material=FOL;}return g;
}
let FOL;
function chiesa(q,name){
 const b=new Build(q),w=10,d=17,h=7;
 b.box(1,'#a49d92',0,.35,0,w+.18,.7,d+.18);
 b.box(0,'#d7d4ca',0,3.8,0,w,7.6,d);
 roof(b,w,d,7.6,4.0,'#d7d4ca','#77736b',.48,true);
 for(const F of faces(w,d)){if(F.a===0){
  b.fb(1,'#a39c90',F,0,1.5,.15,2.4,3.0,.22);b.fq(2,DARK,F,0,1.43,.27,1.95,2.86);b.fb(5,'#625142',F,.15,1.35,.30,.06,.22,.06);

  b.cyl(4,'#a5b2b4',0,5.1,d/2+.035,.72,.72,.07,[8,16,24][b.q],Math.PI/2);
 } else if(F.a!==Math.PI){for(let i=-1;i<=1;i++)windowUnit(b,F,i*4,4.15,1.05,2.9,{trim:'#a8a297',wood:DARK});}else windowUnit(b,F,0,4.15,1.2,2.8,{trim:'#a8a297',wood:DARK});}
 // Campanile in muratura, fessure e arcate campanarie.
 const X=6.3,Z=3.0,W=3.5,H=13;
 b.box(1,'#b3ada3',X,H/2,Z,W,H,W,0,0,0,2,4);
 for(const F of faces(W,W)){const p=b.face(F,0,H-2,.03);b.box(5,'#423d39',p[0]+X,p[1],p[2]+Z,1.2,2.55,.09,F.a);let c=b.face(F,0,H-2.95,.13);b.box(1,'#bdb8ae',c[0]+X,c[1],c[2]+Z,1.45,.18,.25,F.a);}
 b.box(1,'#aaa59a',X,H,Z,W+.22,.25,W+.22);
 b.cyl(3,'#696966',X,H+1.65,Z,.018,W*.79,3.3,4,0,Math.PI/4);b.cyl(0,SNOW,X,H+1.73,Z,.015,W*.79,3.3,4,0,Math.PI/4);
 b.box(5,'#534e48',X,H+3.9,Z,.08,1.0,.08);b.box(5,'#534e48',X,H+4.0,Z,.57,.07,.07);
 return b.finish(name);
}
const STEEL='#7d8585',STEELD='#4c5758';
function funivia(q,name,i){
 const b=new Build(q);
 if(i===0){
  const w=17,d=20,H=6.5;
  b.box(1,'#aaa9a1',0,.23,0,w,.46,d);b.box(1,'#9b9990',0,1.0,0,w,.25,d);
  // Due blocchi laterali, baia di entrata libera e vano centrale per le cabine.
  for(const sign of [-1,1]){b.box(0,'#ddd9cf',sign*6.3,3,0,4.4,6,d);b.box(2,'#73573f',sign*6.3,5.25,0,4.45,2,d+.04);}
  b.box(1,'#9b9990',0,2.4,-9.6,8.2,4.8,.7);
  roof(b,w,d,H,2.6,'#73573f','#686963',.72,true);
  for(const sign of [-1,1]){b.box(5,STEELD,sign*4.25,3,8.6,.24,6,.24);b.box(5,STEELD,sign*4.25,3,-8.6,.24,6,.24);
   for(let j=0;j<4;j++)windowUnit(b,faces(w,d)[sign===1?1:3],-7.5+j*5,2.8,2.9,2.2,{trim:'#b2a797',wood:'#635447'});
   b.box(2,'#594536',sign*6.3,1.5,10.05,1.4,2.7,.12);b.box(4,'#a8b7ba',sign*6.3,2.85,10.15,2.6,1.15,.10);
  }
  b.box(5,STEEL,0,5.7,0,1.15,.40,19);b.cyl(5,STEELD,0,5.1,-4,2.35,2.35,.24,[8,16,24][b.q]);b.cyl(5,'#b1b1a7',0,5.1,-4,.56,.56,.32,12);
  for(const x of [-3.6,3.6]){b.box(5,'#c6ba9d',x,.99,4,.09,.055,10);}
 }else if(i===1){
  const w=2.4,d=2.1,h=2.35;
  b.box(5,'#6d7777',0,.18,0,w*.84,.24,d*.87);
  b.box(0,'#a9aca5',0,.6,0,w,.72,d);
  b.box(4,'#829ea6',0,1.61,0,w*.96,1.28,d*.96);
  b.box(5,STEELD,0,2.30,0,w,.18,d);b.box(5,'#d4d7d4',0,2.43,0,w*.85,.12,d*.87);
  for(const F of faces(w,d)){for(const u of [-F.w*.47,0,F.w*.47])b.fb(5,STEELD,F,u,1.61,.045,.055,1.35,.065);b.fb(5,'#778180',F,0,.98,.05,F.w,.07,.07);}
  const F=faces(w,d)[0];b.fb(5,STEELD,F,0,1.17,.085,.055,2.06,.08);for(const s of [-1,1])b.fb(5,'#aab0a9',F,s*.13,1.04,.10,.045,.22,.07);
  b.beam(5,STEELD,[0,2.44,0],[0,2.67,0],.09,.09,nSeg(b));b.beam(5,STEELD,[0,2.67,0],[0,3.24,-.24],.075,.075,nSeg(b));b.box(5,STEEL,0,3.25,-.24,.55,.18,.18);
 }else if(i===2){
  b.box(1,'#aaa8a1',0,.35,0,2.6,.7,2.6);
  b.cyl(5,STEEL,0,6.6,0,.3,.62,12,nSeg(b));b.box(5,STEELD,0,12.7,0,6.4,.28,.36);
  for(const x of [-2.7,2.7]){
   b.beam(5,STEEL,[0,11.3,0],[x,12.65,0],.12,.10,nSeg(b));b.box(5,STEELD,x,12.7,0,.28,.26,2.8);
   for(let j=0;j<4;j++)b.cyl(5,'#626767',x,12.94,-1.05+j*.7,.31,.31,.15,[8,12,16][b.q],0,0,Math.PI/2);
  }
  if(b.q>0){for(let j=0;j<24;j++)b.box(5,'#86908f',0,.85+j*.46,.64-j*.012,.37,.045,.10);for(const x of [-.21,.21])b.beam(5,STEELD,[x,.75,.66],[x,12.05,.34],.025,.025,5);}
 }else{
  const w=2.2;b.box(5,STEELD,0,1.07,0,w,.14,.56);b.box(2,'#675d52',0,1.19,0,w*.95,.14,.55);b.box(2,'#675d52',0,1.53,-.25,w*.95,.59,.12,0,-.17);
  for(const s of [-1,1]){b.beam(5,STEEL,[s*1.03,1.12,-.2],[s*1.03,2.03,-.35],.044,.044,nSeg(b));b.beam(5,STEEL,[s*1.03,2.03,-.35],[0,2.38,-.2],.044,.044,nSeg(b));b.beam(5,STEEL,[s*1.05,1.18,.24],[s*1.05,1.75,.34],.034,.034,nSeg(b));}
  b.beam(5,STEEL,[0,2.38,-.2],[0,3.13,-.32],.055,.055,nSeg(b));b.box(5,STEELD,0,3.17,-.32,.37,.11,.14);b.beam(5,STEEL,[1.05,1.75,.34],[-1.05,1.75,.34],.042,.042,nSeg(b));
  b.beam(5,STEELD,[0,1.1,.2],[0,.37,.47],.035,.035,nSeg(b));b.beam(5,STEELD,[-.95,.37,.47],[.95,.37,.47],.04,.04,nSeg(b));
 }
 return b.finish(name);
}
function nSeg(b){return [5,8,12][b.q];}
function bottega(q,name,i){
 const b=new Build(q),w=i?9.5:8.5,d=i?7.2:6.4,h=3.65;
 b.box(1,'#aaa39a',0,.46,0,w+.12,.92,d+.12);b.box(2,'#77583e',0,(h+.9)/2,0,w,h-.9,d);
 roof(b,w,d,h,2.6,'#77583e','#66635f',.75,true);
 for(const F of faces(w,d)){
  if(F.a===0){b.fq(2,DARK,F,0,1.44,.05,1.4,2.85);b.fq(4,'#b1c1c3',F,0,1.85,.075,1.02,1.6);for(const sign of [-1,1])windowUnit(b,F,sign*w*.29,1.7,2.0,1.7,{trim:'#ba9c7d',wood:DARK});b.fb(2,'#b09778',F,0,3.14,.11,w*.78,.35,.15);}
  else windowUnit(b,F,0,1.75,1.5,1.55,{trim:'#b29b7f',wood:DARK});
 }
 if(!i){for(let j=0;j<(b.q===0?2:6);j++){const x=-w*.42+j*.23;b.box(5,['#506d78','#887354','#6a7b67'][j%3],x,1.02,d/2+.24,.095,1.82,.05,0,-.12);}}
 else{b.box(2,DARK,0,3.0,d/2+.5,w*.8,.18,1.0);for(const x of [-w*.37,w*.37])b.box(2,DARK,x,1.48,d/2+.85,.15,2.96,.15);}
 return b.finish(name);
}
function arredi(q,name,i){
 const b=new Build(q),n=nSeg(b),r=rand(7057+i*19);
 if(i===0){
  // Catasta: tronchi reali, disposizione sfalsata e facce di taglio.
  const rows=b.q===0?3:b.q===1?4:5,cols=b.q===0?4:b.q===1?6:8,rad=b.q===0?.27:b.q===1?.19:.14,ln=[5,7,8][b.q];
  for(let j=0;j<rows;j++)for(let k=0;k<cols-j;k++){
   const x=(k-(cols-j-1)/2)*rad*1.95,y=rad+j*rad*1.73,z=(r()-.5)*.10,L=.9+r()*.24;
   b.cyl(2,['#6d5140','#8c6950','#795943'][k%3],x,y,z,rad*.96,rad,L,ln,Math.PI/2);
   if(b.q>0){for(const sign of [-1,1]){b.cyl(5,'#c1a17a',x,y,z+sign*(L/2+.009),rad*.83,rad*.83,.015,ln,Math.PI/2);if(b.q===2)b.cyl(5,'#987454',x,y,z+sign*(L/2+.018),rad*.33,rad*.33,.006,ln,Math.PI/2);}}
  }
 }else if(i===1){
  // Larghezza di modulo esattamente quattro metri, senza estremi eccedenti.
  for(const x of [-1.91,0,1.91]){b.box(2,'#76543d',x,.58,0,.18,1.16,.19);b.box(0,SNOW,x,1.17,0,.18,.035,.19);}
  for(const y of [.44,.94]){b.box(2,'#926d4e',0,y,0,4,.13,.13);b.box(0,SNOW,0,y+.078,0,4,.026,.13);}
 }else if(i===2){
  // Fontana a vasca rettangolare scavata in legno, acqua e beccuccio.
  b.box(2,'#775942',0,.22,0,2.7,.22,.93);
  for(const x of [-1.0,1.0])b.box(2,'#594333',x,.14,0,.22,.28,.84);
  b.box(2,'#947352',0,.53,.42,2.7,.46,.15);b.box(2,'#947352',0,.53,-.42,2.7,.46,.15);
  for(const x of [-1.28,1.28])b.box(2,'#886748',x,.53,0,.15,.46,.74);
  b.box(4,'#92aeb3',0,.49,0,2.39,.05,.67);
  b.box(2,'#745338',-.92,1.12,-.55,.28,2.24,.28);
  b.beam(5,'#858983',[-.92,1.39,-.55],[-.92,1.39,-.16],.037,.037,n);
  b.beam(5,'#858983',[-.92,1.39,-.16],[-.92,1.30,-.16],.036,.036,n);
  b.beam(4,'#abc7c8',[-.92,1.29,-.16],[-.92,.52,-.16],.015,.009,[4,6,8][b.q]);
  for(const x of [-.92])b.box(0,SNOW,x,2.26,-.55,.32,.045,.30);
 }else{
  b.box(1,'#a4a39c',0,.085,0,.47,.17,.47);
  b.cyl(2,'#6e5038',0,1.55,0,.09,.13,2.9,n);
  b.beam(5,STEELD,[0,2.57,0],[0,2.94,.39],.035,.035,n);
  b.cyl(5,STEELD,0,2.81,.39,.17,.15,.10,6);b.cyl(4,'#ddd3b5',0,2.63,.39,.14,.10,.27,6);
  b.cyl(5,STEELD,0,2.98,.39,.02,.25,.23,6);b.cyl(0,SNOW,0,3.01,.39,.015,.25,.23,6);
  for(let j=0;j<6;j++){const a=j*TAU/6;b.beam(5,STEELD,[.10*Math.sin(a),2.49,.39+.10*Math.cos(a)],[.14*Math.sin(a),2.76,.39+.14*Math.cos(a)],.016,.016,4);}
 }
 return b.finish(name);
}
export const MODELLI={
 chalet_a:entry('chalet_a',(q,n)=>chalet(q,n,0),12.61,11.49,10.57),
 chalet_b:entry('chalet_b',(q,n)=>chalet(q,n,1),16.36,14.16,13.73),
 chalet_c:entry('chalet_c',(q,n)=>chalet(q,n,2),13.41,12.99,11.36),
 chalet_d:entry('chalet_d',(q,n)=>chalet(q,n,3),17.01,14.66,14.43),
 chalet_e:entry('chalet_e',(q,n)=>chalet(q,n,4),16.56,15.16,16.70),
 chalet_f:entry('chalet_f',(q,n)=>chalet(q,n,5),13.41,11.66,13.48),
 abete_b:entry('abete_b',(q,n)=>conifer(q,n,1),5.35,5.32,12.3),
 albergo:entry('albergo',(q,n)=>chalet(q,n,6,[30,16,3,3.25,'#785944','#e2ddd0',4.8,20 ]),32.01,18.49,15.65),
 chiesa_montagna:entry('chiesa_montagna',chiesa,13.88,17.96,17.4),
 rifugio:entry('rifugio',(q,n)=>chalet(q,n,7,[12,9,2,2.75,'#71533d','#c9c4b8',3.3,22 ]),15.16,12.16,9.79),
 abete_c:entry('abete_c',(q,n)=>conifer(q,n,2),4.02,3.46,7.8),
 pino:entry('pino',(q,n)=>conifer(q,n,3),6.23,6.21,11.2),
 stazione_funivia:entry('stazione_funivia',(q,n)=>funivia(q,n,0),18.63,21.44,9.27),
 cabina_funivia:entry('cabina_funivia',(q,n)=>funivia(q,n,1),2.57,2.32,3.28),
 pilone_funivia:entry('pilone_funivia',(q,n)=>funivia(q,n,2),6.4,2.8,13.25),
 seggiolino:entry('seggiolino',(q,n)=>funivia(q,n,3),2.2,.9,2.89),
 noleggio_sci:entry('noleggio_sci',(q,n)=>bottega(q,n,0),10.19,7.9,6.42),
 baita_ristoro:entry('baita_ristoro',(q,n)=>bottega(q,n,1),11.19,8.95,6.42),
 catasta_legna:entry('catasta_legna',(q,n)=>arredi(q,n,0),2.19,1.23,1.25),
 staccionata:entry('staccionata',(q,n)=>arredi(q,n,1),4,.19,1.19),
 fontana_legno:entry('fontana_legno',(q,n)=>arredi(q,n,2),2.71,1.19,2.28),
 lampione_montagna:entry('lampione_montagna',(q,n)=>arredi(q,n,3),.47,.88,3.13),
 abete_a:entry('abete_a',(q,n)=>conifer(q,n,0),4.68,4.89,9.4)
};

