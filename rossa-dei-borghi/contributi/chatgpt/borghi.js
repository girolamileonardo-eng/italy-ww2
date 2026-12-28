// Borghi della Tuscia - architetture originali, non riproduzioni di edifici reali.
// Three.js r160. Cinque materiali globali, geometrie raggruppate; metri, Y verticale, fronte +Z.
import * as THREE from 'three';
const lod=q=>q==='alta'?2:q==='leggera'?0:1, TAU=Math.PI*2;
const rand=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
const C=x=>new THREE.Color(x), V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const hash=(x,y,s=0)=>{let n=Math.imul(x+137,374761393)^Math.imul(y+719,668265263)^Math.imul(s+21,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
function noise(x,y,s){const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*(3-2*u),b=v*v*(3-2*v);return (hash(X,Y,s)*(1-a)+hash(X+1,Y,s)*a)*(1-b)+(hash(X,Y+1,s)*(1-a)+hash(X+1,Y+1,s)*a)*b;}
let MAT;
// Texture RGBA procedurali, nessun asset esterno. Il grigio e' moltiplicato dai colori dei vertici.
function texture(k){
 const N=512,p=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,g=hash(x,y,k),st=noise(x/43,y/38,k+11),fine=noise(x/6,y/5,k+17);
  let a=210;
  if(k===0){ // intonaco a calce: grana, cavillature e aloni
   a=224+18*(st-.5)+25*(fine-.5)+22*(g-.5);
   const vein=Math.abs(noise(x/40,y/55,74)-.52);
   if(vein<.019&&noise(x/80,y/70,23)>.56)a-=35*(1-vein/.019);
   a-=38*Math.max(0,noise(x/92,y/114,19)-.58);
  }else if(k===1){ // blocchi di tufo/peperino, corsi irregolari, giunti erosi
   const rows=6,cols=4,R=Math.floor(v*rows),f=v*rows-R;
   const shift=(R%2)*.5+(hash(R,0,9)-.5)*.24;
   const U=u*cols+shift+.07*(noise(x/29,y/18,5)-.5),J=Math.floor(U),l=U-J;
   const j= Math.min(l,1-l),r=Math.min(f,1-f),edge=Math.min(j*1.1,r)+.033*(fine-.5);
   a=192+43*hash((J%cols+cols)%cols,R%rows,19)+27*(fine-.5)+34*(g-.5)+24*(st-.5);
   if(edge<.029)a=103+24*g;else if(edge<.056)a-=28;else if(edge<.082)a+=10;
   if(g<.027)a-=35;
  }else if(k===2){ // coppi longitudinali sovrapposti, alternanza tegole usurate
   const rows=8,cols=9,R=Math.floor(v*rows),f=v*rows-R, U=u*cols+(R%2)*.06,J=Math.floor(U),l=U-J;
   a=147+78*Math.sin(Math.PI*l)**.65+37*(hash(J%cols,R%rows,42)-.5)+20*(g-.5)+19*(st-.5);
   if(f<.065)a-=42;if(l<.055||l>.945)a-=30;
  }else if(k===3){ // tavole in legno, venature e sfogliature
   const l=(u*9)%1;a=215+23*(hash(Math.floor(u*9),2,8)-.5)+27*(noise(x/2,y/62,44)-.5)+19*(g-.5);
   if(l<.045)a-=60; if(noise(x/6,y/45,4)>.78)a-=20;
  }else a=224+17*(fine-.5)+25*(g-.5); // ferro, vetro scuro, rame: variazioni minime
  const i=(y*N+x)*4;p[i]=p[i+1]=p[i+2]=clamp(a,0,255);p[i+3]=255;
 }
 const t=new THREE.DataTexture(p,N,N,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
function materials(){
 if(MAT)return MAT;
 return MAT=Array.from({length:5},(_,k)=>{const t=texture(k);return new THREE.MeshStandardMaterial({name:['calce','tufo_peperino','coppi','legno','ferro_vetro_rame'][k],color:0xffffff,vertexColors:true,map:t,bumpMap:t,bumpScale:[.035,.065,.045,.02,.008][k],roughness:[.97,.98,.89,.88,.66][k],metalness:k===4?.12:0});});
}

class Build{
 constructor(q){this.q=lod(q);this.b=Array.from({length:5},()=>({p:[],n:[],u:[],c:[]}));}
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
  for(let i=0;i<5;i++){const b=this.b[i];if(!b.p.length)continue;const geo=new THREE.BufferGeometry();for(const [k,v,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.u,2],['color',b.c,3]])geo.setAttribute(k,new THREE.Float32BufferAttribute(v,n));geo.computeBoundingBox();geo.computeBoundingSphere();const m=new THREE.Mesh(geo,mm[i]);m.castShadow=true;m.receiveShadow=true;g.add(m);}
  // Tutti i modelli centrati sul loro ingombro, base esattamente sul terreno.
  const a=new THREE.Box3().setFromObject(g),x=(a.min.x+a.max.x)/2,z=(a.min.z+a.max.z)/2;
  for(const m of g.children){m.geometry.translate(-x,-a.min.y,-z);m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();}
  g.name=name;return g;
 }
}

const faces=(w,d)=>[{a:0,d:d/2,w},{a:Math.PI/2,d:w/2,w:d},{a:Math.PI,d:d/2,w},{a:-Math.PI/2,d:w/2,w:d}];
const PEP='#8a8377', IRON='#494844', COPPER='#76654e', DARK='#493b2c';
const entry=(name,fn,w,d,h)=>({crea:q=>fn(q??'media',name),larghezza:w,profondita:d,lunghezza:w,altezza:h});
function qp(b,k,c,pts,uvs,weather=false){
 const v0=b.b[k].p.length/3,idx=pts.length===4?[0,1,2,0,2,3]:[0,1,2],g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(idx.flatMap(i=>pts[i]),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(idx.flatMap(i=>uvs[i]),2));g.computeVertexNormals();b.add(k,c,g);
 if(weather){for(let j=0;j<idx.length;j++){let y=pts[idx[j]][1],f=.49+.51*clamp(y/1.35);for(let z=0;z<3;z++)b.b[k].c[(v0+j)*3+z]*=f;}}
}
const stoneUV=(u,y)=>[u/2.5,y/2.25];
function wallRect(b,f,k,c,x1,y1,x2,y2,o=0){
 if(x2-x1<.0001||y2-y1<.0001)return;const uvs=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]];
 qp(b,k,c,uvs.map(([x,y])=>b.face(f,x,y,o)),uvs.map(([x,y])=>stoneUV(x,y)),true);
}
function wallTri(b,f,k,c,coords,o=0){qp(b,k,c,coords.map(([x,y])=>b.face(f,x,y,o)),coords.map(([x,y])=>stoneUV(x,y)),true);}
function faceWall(b,f,k,c,H,holes,yCut=0,upperK=k,upperC=c){
 // La muratura non attraversa porte o finestre. Griglia rettangolare solo dove serve.
 const yy=[0,H,.43,1.35,...(yCut?[yCut]:[]),...holes.flatMap(a=>[a.y,a.y+a.h])].filter(y=>y>=0&&y<=H).sort((a,b)=>a-b);
 for(let j=1;j<yy.length;j++){
  const y0=yy[j-1],y1=yy[j],mid=(y0+y1)/2;if(y1-y0<.0001)continue;
  const row=holes.filter(a=>mid>a.y&&mid<a.y+a.h).sort((a,b)=>a.x-b.x);let x=-f.w/2;
  for(const a of row){wallRect(b,f,yCut&&mid>=yCut?upperK:k,yCut&&mid>=yCut?upperC:c,x,y0,a.x-a.w/2,y1);x=a.x+a.w/2;}
  wallRect(b,f,yCut&&mid>=yCut?upperK:k,yCut&&mid>=yCut?upperC:c,x,y0,f.w/2,y1);
 }
}
function frame(b,f,x,y,w,h,shutter,curtain=false,closed=false){
 const q=b.q,depth=q?.20:0,zz=q?-.17:.035,wood='#554737';
 if(q>0){
  // Spallette in pietra tra facciata e vetro arretrato, non semplici adesivi.
  const x1=x-w/2,x2=x+w/2,y1=y-h/2,y2=y+h/2,p=(u,v,o)=>b.face(f,u,v,o);
  b.quad(4,PEP,p(x1,y1,0),p(x1,y1,-depth),p(x1,y2,-depth),p(x1,y2,0));
  b.quad(4,PEP,p(x2,y1,-depth),p(x2,y1,0),p(x2,y2,0),p(x2,y2,-depth));
  b.quad(4,PEP,p(x1,y1,0),p(x2,y1,0),p(x2,y1,-depth),p(x1,y1,-depth));
  b.quad(4,PEP,p(x1,y2,-depth),p(x2,y2,-depth),p(x2,y2,0),p(x1,y2,0));
 }
 b.fq(4,'#59615d',f,x,y,zz,w,h);
 if(q===0){b.fq(3,shutter,f,x-w*.71,y,.05,w*.35,h);b.fq(3,shutter,f,x+w*.71,y,.05,w*.35,h);b.fq(4,PEP,f,x,y-h/2-.06,.05,w+.26,.12);return;}
 const rail=(k,c,u,v,W,H,o=.055,D=.1)=>q===2?b.fb(k,c,f,u,v,o,W,H,D):b.fq(k,c,f,u,v,o,W,H);
 for(const sign of [-1,1]){rail(4,PEP,x+sign*(w/2+.065),y,.13,h+.22);rail(4,'#a39b89',x,y+sign*(h/2+.045),w+.13,.09);}
 for(const s of [-1,1]){b.fq(3,wood,f,x+s*(w/2-.045),y,zz+.018,.09,h);b.fq(3,wood,f,x,y+s*(h/2-.04),zz+.021,w,.08);}
 b.fq(3,wood,f,x,y,zz+.023,.055,h);b.fq(3,wood,f,x,y+h*.14,zz+.025,w,.045);
 if(curtain)b.fq(4,'#b4aa91',f,x-w*.33,y,zz+.009,w*.22,h*.88);
 for(const s of [-1,1]){
  const u=closed?x+s*w*.25:x+s*(w*.72+.10),W=w*.46;
  if(q===2)b.fb(3,shutter,f,u,y,.09,W,h,.075);else b.fq(3,shutter,f,u,y,.095,W,h);
  if(q===2)for(let i=1;i<12;i++)b.fq(4,'#504c3d',f,u,y-h/2+i*h/12,.131,W*.84,.022);
 }
 b.fb(4,'#91897b',f,x,y-h/2-.10,.095,w+.35,.16,.28);
}
function arch(b,f,x,base,w,h,k,c,door=true){
 // Arco a tutto sesto e imbotti: riempimento reale del rettangolo sopra la curva.
 const q=b.q,R=w/2,S=base+h-R,n=[5,9,16][q],o=q?-.18:.039;
 const p=(u,v,z)=>b.face(f,u,v,z),a=(t,r,z)=>p(x+Math.cos(t)*r,S+Math.sin(t)*r,z);
 if(door){
  b.fq(3,'#63503b',f,x,(base+S)/2,o,w,S-base);
  for(let j=0;j<n;j++){let A=j*Math.PI/n,B=(j+1)*Math.PI/n;qp(b,3,'#63503b',[p(x,S,o),a(A,R,o),a(B,R,o)],[[.5,(S-base)/h],[(Math.cos(A)+1)/2,(S+Math.sin(A)*R-base)/h],[(Math.cos(B)+1)/2,(S+Math.sin(B)*R-base)/h]]);}
 }else for(let j=0;j<n;j++){const A=j*Math.PI/n,B=(j+1)*Math.PI/n;b.tri(4,'#3f3c35',p(x,S,o),a(A,R,o),a(B,R,o));}
 if(q>0){
  for(let j=0;j<n;j++){
   const A=j*Math.PI/n,B=(j+1)*Math.PI/n,xa=x+Math.cos(A)*R,xb=x+Math.cos(B)*R,ya=S+Math.sin(A)*R,yb=S+Math.sin(B)*R;
   wallTri(b,f,k,c,[[xb,yb],[xa,ya],[xa,base+h]]);
   wallTri(b,f,k,c,[[xb,yb],[xa,base+h],[xb,base+h]]);
   b.quad(4,PEP,a(A,R,.10),a(B,R,.10),a(B,R,-.22),a(A,R,-.22));
  }
  for(const sign of [-1,1]){const xx=x+sign*R;if(sign<0)b.quad(4,PEP,p(xx,base,.10),p(xx,base,-.22),p(xx,S,-.22),p(xx,S,.10));else b.quad(4,PEP,p(xx,base,-.22),p(xx,base,.10),p(xx,S,.10),p(xx,S,-.22));}
 }
 const T=q?.26:.19;
 for(let j=0;j<n;j++){
  let A=j*Math.PI/n,B=(j+1)*Math.PI/n,cc=j===Math.floor(n/2)?'#aaa091':j%3===0?'#817a6e':PEP;
  b.quad(4,cc,a(A,R+T,.10),a(B,R+T,.10),a(B,R,.10),a(A,R,.10));
  if(q===2){b.quad(4,cc,a(A,R+T,0),a(B,R+T,0),a(B,R+T,.10),a(A,R+T,.10));}
 }
 for(const s of [-1,1]){if(q===2) b.fb(4,PEP,f,x+s*(R+T/2),(base+S)/2,.05,T,S-base,.15);else b.fq(4,PEP,f,x+s*(R+T/2),(base+S)/2,.10,T,S-base);}
 if(door&&q>0){
  b.fq(4,'#3f342a',f,x,(base+S)/2,o+.015,.035,S-base);
  for(let j=1;j<6;j++)b.fq(4,'#4e4031',f,x-w/2+j*w/6,(base+S)/2,o+.018,.012,S-base);
  b.fb(4,'#83745c',f,x+w*.29,base+1.12,o+.045,.055,.16,.075);
 }
 if(door)b.fb(4,'#9b9282',f,x,base+.045,.06,w+.35,.09,.26);
}
function patch(b,f,x,y,rx,ry,r,stone,holes){
 // Scrostatura: bordo frastagliato, blocchi a vista; evita le aperture e gli infissi.
 if(holes.some(h=>Math.abs(x-h.x)<rx+h.w/2+.5&&y+ry>h.y-.19&&y-ry<h.y+h.h+.19))return;
 if(Math.abs(x)+rx>f.w/2-.07)return;
 const n=b.q===2?17:b.q===1?10:6,edge=[];
 for(let i=0;i<n;i++){const a=i*TAU/n,k=.60+r()*.40;edge.push([x+Math.cos(a)*rx*k,Math.max(.03,y+Math.sin(a)*ry*k)]);}
 for(let i=0;i<n;i++)wallTri(b,f,1,stone,[[x,y],edge[i],edge[(i+1)%n]],.006);
}
function roofTuscia(b,w,d,H,rise,k,c,variant,chimney=true){
 // Eave sul prolungamento esatto della falda: timpani coincidono con la superficie del tetto.
 const frontGable=variant%3===2,X=w/2,Z=d/2,ox=.035,oz=.23;
 const roofC=['#9d5a40','#a46d4b','#8c513d','#a66b52'][variant%4];
 if(frontGable){
  const A=H+rise,E=H-rise*ox/X,L=X+ox,D=Z+oz;
  qp(b,2,roofC,[[-L,E,-D],[-L,E,D],[0,A,D],[0,A,-D]],[[0,0],[d/1.8,0],[d/1.8,w/3],[0,w/3]]);
  qp(b,2,roofC,[[0,A,-D],[0,A,D],[L,E,D],[L,E,-D]],[[0,w/3],[d/1.8,w/3],[d/1.8,0],[0,0]]);
  wallTri(b,faces(w,d)[0],k,c,[[-X,H],[X,H],[0,A]]);wallTri(b,faces(w,d)[2],k,c,[[-X,H],[X,H],[0,A]]);
  if(b.q>0){b.beam(2,roofC,[0,A+.028,-D],[0,A+.028,D],.075,.075,[5,7,9][b.q]);for(const x of [-L,L])b.beam(4,COPPER,[x,E-.025,-D],[x,E-.025,D],.06,.06,[5,6,8][b.q]);}
 }else{
  const A=H+rise,E=H-rise*oz/Z,L=X+ox,D=Z+oz;
  qp(b,2,roofC,[[-L,E,D],[L,E,D],[L,A,0],[-L,A,0]],[[0,0],[w/1.8,0],[w/1.8,d/3],[0,d/3]]);
  qp(b,2,roofC,[[L,E,-D],[-L,E,-D],[-L,A,0],[L,A,0]],[[0,0],[w/1.8,0],[w/1.8,d/3],[0,d/3]]);
  wallTri(b,faces(w,d)[1],k,c,[[-Z,H],[Z,H],[0,A]]);wallTri(b,faces(w,d)[3],k,c,[[-Z,H],[Z,H],[0,A]]);
  if(b.q>0){b.beam(2,roofC,[-L,A+.026,0],[L,A+.026,0],.075,.075,[5,7,9][b.q]);for(const z of [-D,D])b.beam(4,COPPER,[-L,E-.035,z],[L,E-.035,z],.07,.07,[5,6,8][b.q]);}
 }
 if(b.q>0){const F=faces(w,d)[0];b.fb(1,'#a3947d',F,0,H-.09,.055,w,.16,.14);b.beam(4,COPPER,[X-.17,H-.03,Z+.10],[X-.17,.27,Z+.10],.038,.038,[4,6,8][b.q]);}
 const cx=-w*.26,cz=-d*.19,cy=H+rise*.78;
 if(chimney)b.box(1,'#aa8e6e',cx,cy+.28,cz,.48,1.0,.48,0,0,0,.4,.7);
 if(chimney)b.box(2,roofC,cx,cy+.84,cz,.68,.12,.65);
}
const CASE=[
 // w,d,piani,tipo,tinta,tufo,persiana,altezza falda
 [6.8,8.5,2,1,'#a87850','#b5804f','#52604b',1.45],
 [9.5,9.4,3,1,'#b09366','#ad8860','#634c37',1.65],
 [7.6,10.2,2,1,'#b18762','#b3855a','#68705b',1.80],
 [7.2,8.8,2,0,'#c7ab79','#aa8050','#59634d',1.44],
 [10.6,9.8,3,0,'#d7c8a9','#b68e64','#77614a',1.60],
 [8.6,9.5,3,0,'#b99b91','#946b51','#68745d',1.75],
 [11.2,10.3,3,0,'#c7a77b','#a67f58','#5e5840',1.90],
];
function casa(q,name,i,custom=null,style=''){
 const [w,d,floors,k,c,stone,shutter,rise]=custom??CASE[i],b=new Build(q),r=rand(6701+i*331),H=floors*3,doorW=style==='nobile'?2.15:i%3===0?1.36:1.55,doorX=style==='nobile'?0:(i%2?.15:-.17)*w;
 const ww=i%2?.88:1.03,wh=1.48;
 for(const [side,F] of faces(w,d).entries()){
  const front=side===0,back=side===2,holes=[],rows=front||back?(front?(w>8.3?3:2):2):0;
  if(front||back)holes.push({x:front?doorX:0,y:.06,w:front?doorW:1.18,h:front?2.55:2.33,door:true});
  if(front&&w>8.3&&!style.includes('bottega')&&style!=='profferlo'&&style!=='nobile'){const hx=doorX>0?-w*.30:w*.30;holes.push({x:hx,y:.91,w:1.02,h:1.10});}
  if(front&&style.includes('bottega')){const hx=doorX>0?-w*.25:w*.25;holes.push({x:hx,y:.45,w:Math.min(3.1,w*.35),h:1.95,shop:true});}
  for(let floor=1;floor<floors;floor++)for(let j=0;j<rows;j++){
   let x=(j-(rows-1)/2)*F.w/(rows+0.15);if(front&&i%3===1&&j===0)x+=.17;
   if(front&&style==='profferlo'&&floor===1&&j===rows-1)holes.push({x:w/2-.8,y:3.0,w:1.18,h:2.33,door:true});else holes.push({x,y:floor*3+.68+(i%2?.07:0),w:style==='nobile'?1.25:ww,h:style==='nobile'?1.72:wh});
  }
  if(!front&&!back&&i%4===2&&side===1&&b.q>0)holes.push({x:-F.w*.30,y:3.72,w:.43,h:.74});
  const actual=b.q?holes:[];
  faceWall(b,F,k,style==='mista'?stone:c,H,actual,style==='mista'?3:0,0,c);
  if(k===0||style==='mista'){const count=b.q===2?(front?13:7):b.q===1?(front?7:4):(front?3:1);
   for(let j=0;j<count;j++){let x=(r()-.5)*(F.w-.7),y=style==='mista'?3.3+r()*(H-3.8):j%3===0?.37+r()*.5:.55+r()*(H-.95),rx=.20+r()*.70,ry=.14+r()*.55;patch(b,F,x,y,rx,ry,r,stone,holes);}
   // Bande di intonaco consunto in basso, tufo emergente in modo irregolare.
   if(style!=='mista')for(let j=0;j<(b.q===0?1:3);j++){const x=(-.38+j*.37)*F.w;patch(b,F,x,.25,.38+r()*.38,.35+r()*.41,r,stone,holes);}
  }
  for(const a of holes){
   if(a.door)arch(b,F,a.x,a.y,a.w,a.h,style==='mista'&&a.y>=3?0:k,style==='mista'&&a.y<3?stone:c);
   else if(a.shop)vetrina(b,F,a,i);else frame(b,F,a.x,a.y+a.h/2,a.w,a.h,shutter,r()<.25,r()<.10);
  }
  if(front&&b.q===2){for(let j=0;j<2;j++){const x=(j===0?-1:1)*(F.w/2-.17);b.fb(1,stone,F,x,.38,.015,.25,.76,.045);}}
 }
 // Sottofondo chiuso, il tetto poggia sui timpani esatti.
 b.box(k,c,0,.035,0,w,.07,d);
 roofTuscia(b,w,d,H,rise,style==='mista'?0:k,c,i);if(style==='profferlo')profferlo(b,w,d);if(style==='nobile')nobile(b,w,d,H);
 return b.finish(name);
}

function vetrina(b,f,a,i){
 const x=a.x,y=a.y+a.h/2,w=a.w,h=a.h,z=b.q?-.12:.04,q=b.q;
 if(q){const p=(u,v,o)=>b.face(f,u,v,o),X=x-w/2,Y=x+w/2,A=a.y,B=a.y+h;
  b.quad(4,PEP,p(X,A,0),p(X,A,-.18),p(X,B,-.18),p(X,B,0));
  b.quad(4,PEP,p(Y,A,-.18),p(Y,A,0),p(Y,B,0),p(Y,B,-.18));
 }
 b.fq(4,'#59635f',f,x,y,z,w,h);
 if(q){b.fq(4,'#777e73',f,x-w*.32,y+h*.09,z+.006,w*.17,h*.79);b.fq(4,'#9b9f8c',f,x+w*.24,y+h*.21,z+.008,w*.08,h*.47);}
 for(const s of [-1,1]){b.fq(3,i===11?'#6a5039':'#5f6552',f,x+s*(w/2-.045),y,z+.024,.09,h);b.fq(3,DARK,f,x,y+s*(h/2-.045),z+.025,w,.09);}
 b.fq(3,DARK,f,x,y,z+.03,.07,h);b.fq(3,DARK,f,x,y+h*.28,z+.03,w,.06);
 if(q){b.fb(4,PEP,f,x,y-h/2-.08,.05,w+.24,.14,.23);b.fb(4,'#aaa292',f,x,y+h/2+.11,.04,w+.18,.17,.12);}
 b.fb(3,i===11?'#786955':'#686752',f,x,y+h/2+.37,.065,w+.27,.31,.10);
}
function profferlo(b,w,d){
 const z=d/2+.73,X0=-w/2+.17,X1=w/2-1.48,W=1.34,R=3,steps=[8,13,18][b.q],dx=(X1-X0)/steps,dy=R/steps;
 for(let j=0;j<steps;j++){const x=X0+(j+.5)*dx,y=(j+1)*dy;
  if(b.q===0){b.quad(1,'#a39882',[x-dx/2,y,z+W/2],[x+dx/2,y,z+W/2],[x+dx/2,y,z-W/2],[x-dx/2,y,z-W/2]);b.quad(1,'#91836e',[x-dx/2,y-dy,z-W/2],[x-dx/2,y-dy,z+W/2],[x-dx/2,y,z+W/2],[x-dx/2,y,z-W/2]);}else b.box(1,'#a39882',x,y-.075,z,dx+.025,.15,W,0,0,0,dx/.5,.45);
  if(b.q>0)b.box(4,'#827c71',x-dx/2+.024,y-dy*.48,z,.055,dy*.96,W-.04);
 }
 const landingX=X1+.68;b.box(1,'#aa9c84',landingX,R-.15,z,1.36,.30,W);
 const ax=X0+(X1-X0)*.70,ar=.78,spring=.83,n=[6,10,16][b.q],heightAt=x=>R*clamp((x-X0)/(X1-X0))-.12;
 const L=ax-ar,U=ax+ar,end=landingX+.68;
 for(const sign of [-1,1]){
  const zz=z+sign*W/2,quad=(a,c,e,g)=>{let uv=[a,c,e,g],pts=uv.map(([x,y])=>[x,y,zz]);if(sign<0){pts.reverse();uv.reverse();}qp(b,1,'#a88e70',pts,uv.map(([x,y])=>stoneUV(x,y)),true);};
  quad([X0,0],[L,0],[L,heightAt(L)],[X0,0.07]);
  quad([U,0],[end,0],[end,R-.12],[U,heightAt(U)]);
  for(let j=0;j<n;j++){const A=Math.PI-j*Math.PI/n,B=Math.PI-(j+1)*Math.PI/n,xa=ax+Math.cos(A)*ar,xb=ax+Math.cos(B)*ar,ya=spring+ar*Math.sin(A),yb=spring+ar*Math.sin(B);quad([xa,ya],[xb,yb],[xb,Math.max(yb,heightAt(xb))],[xa,Math.max(ya,heightAt(xa))]);}
  const ro=ar+.19;
  for(let j=0;j<n;j++){const A=j*Math.PI/n,B=(j+1)*Math.PI/n,pt=(t,r)=>[ax+Math.cos(t)*r,spring+Math.sin(t)*r,zz+sign*.012];let pts=[pt(A,ro),pt(B,ro),pt(B,ar),pt(A,ar)];if(sign<0)pts.reverse();b.quad(4,j%3===0?'#aaa092':PEP,...pts);}
  for(const s of [-1,1])b.box(4,PEP,ax+s*(ar+.095),spring/2,zz+sign*.014,.19,spring,.045);
 }
 for(let j=0;j<n;j++){const A=j*Math.PI/n,B=(j+1)*Math.PI/n,pt=(t,s)=>[ax+Math.cos(t)*ar,spring+Math.sin(t)*ar,z+s*W/2];b.quad(1,'#9a8b76',pt(A,-1),pt(B,-1),pt(B,1),pt(A,1));}
 for(const s of [-1,1])b.box(1,'#a88e70',ax+s*(ar+.14),spring/2,z,.28,spring,W);
 b.box(1,'#9b8b74',landingX,1.4,z,1.23,2.8,W);
 if(b.q>0){
  const zz=z+W/2-.035;for(let j=0;j<=steps;j++){if(j%2&&b.q===1)continue;const x=X0+j*dx,y=(j/steps)*R;b.box(4,IRON,x,y+.48,zz,.038,.92,.038);}
  b.beam(4,IRON,[X0,.95,zz],[X1,R+.95,zz],.037,.037,[5,6,8][b.q]);
  b.box(4,IRON,landingX,R+.95,zz,1.36,.05,.05);b.box(4,IRON,landingX+.65,R+.49,zz,.05,.92,.05);
 }
}
function nobile(b,w,d,H){
 const f=faces(w,d)[0];
 for(const [y,h,dep] of [[H-.11,.14,.28],[H-.29,.17,.21],[H-.45,.11,.15],[3.04,.14,.13],[6.02,.12,.12]])b.fb(4,'#a69b88',f,0,y,dep*.5,w,h,dep);
 if(b.q>0){
  for(const s of [-1,1])for(let j=0;j<12;j++){const y=.37+j*.74;b.fb(4,j%2?'#a99d88':'#9e927e',f,s*(w/2-(j%2?.32:.24)),y,.035,j%2?.64:.48,.68,.07);}
  const x=0,y=6.58,W=2.4;b.fb(4,'#978d7c',f,x,y,.43,W,.20,.86);
  b.fb(4,IRON,f,x,y+.95,.85,W,.05,.05);
  for(let j=0;j<9;j++)b.fb(4,IRON,f,-W/2+j*W/8,y+.49,.85,.036,.90,.04);
  for(const s of [-1,1])b.fb(4,IRON,f,s*W/2,y+.92,.45,.04,.05,.8);
 }
}


function arcoVicolo(q,name){
 const b=new Build(q),R=1.75,S=2.27,H=4.75,w=5.45,d=4.8,X=w/2,Z=d/2,n=[8,14,24][b.q],c='#ac8860';
 // Le due spalle e la volta, larghezza interna 3,50 m: nessuna faccia chiude il varco.
 b.box(1,c,-(R+X)/2,H/2,0,X-R,H,d,0,0,0,.7,2);
 b.box(1,c,(R+X)/2,H/2,0,X-R,H,d,0,0,0,.7,2);
 for(const sign of [-1,1]){
  const z=sign*Z,point=(x,y)=>[sign*x,y,z];
  for(let j=0;j<n;j++){
   const A=Math.PI-j*Math.PI/n,B=Math.PI-(j+1)*Math.PI/n,xa=R*Math.cos(A),xb=R*Math.cos(B),ya=S+R*Math.sin(A),yb=S+R*Math.sin(B);
   qp(b,1,c,[point(xa,ya),point(xb,yb),point(xb,H),point(xa,H)],[stoneUV(xa,ya),stoneUV(xb,yb),stoneUV(xb,H),stoneUV(xa,H)],true);
  }
  const a=(t,r)=>[sign*Math.cos(t)*r,S+Math.sin(t)*r,z+sign*.055];
  for(let j=0;j<n;j++){const A=j*Math.PI/n,B=(j+1)*Math.PI/n;b.quad(4,j===Math.floor(n/2)?'#a69b88':PEP,a(A,R+.27),a(B,R+.27),a(B,R),a(A,R));}
  for(const s of [-1,1])b.box(4,PEP,s*(R+.135),S/2,z+sign*.025,.27,S,.13);
 }
 // Intradosso a botte: normali orientate verso il passaggio.
 for(let j=0;j<n;j++){const A=j*Math.PI/n,B=(j+1)*Math.PI/n,p=(t,z)=>[R*Math.cos(t),S+R*Math.sin(t),z];
  qp(b,1,'#94826c',[p(A,Z),p(B,Z),p(B,-Z),p(A,-Z)],[[j/n*2,0],[(j+1)/n*2,0],[(j+1)/n*2,d/2.5],[j/n*2,d/2.5]]);
 }
 b.box(1,'#ad987f',0,H+.05,0,w,.10,d);
 // Manto superiore poco spiovente, nessuna fessura sul timpano.
 roofTuscia(b,w,d,H+.10,.85,1,c,1,false);
 return b.finish(name);
}
function anello(b,k,c,ri,ro,y0,y1,n){
 const p=(r,y,a)=>[r*Math.sin(a),y,r*Math.cos(a)];
 for(let j=0;j<n;j++){const A=j*TAU/n,B=(j+1)*TAU/n;
  b.quad(k,c,p(ro,y0,A),p(ro,y0,B),p(ro,y1,B),p(ro,y1,A),ro*.7,(y1-y0)*2);
  b.quad(k,c,p(ri,y0,B),p(ri,y0,A),p(ri,y1,A),p(ri,y1,B),ri*.7,(y1-y0)*2);
  b.quad(k,c,p(ro,y1,A),p(ro,y1,B),p(ri,y1,B),p(ri,y1,A)); // superficie superiore
 }
}
function fontana(q,name){
 const b=new Build(q),n=[6,12,16][b.q];
 b.cyl(4,'#817a6e',0,.12,0,1.76,1.90,.24,n);b.cyl(4,'#a09a8b',0,.26,0,1.65,1.73,.18,n);
 anello(b,4,'#92897b',1.40,1.63,.32,.78,n);
 anello(b,4,'#9b9485',1.37,1.68,.78,.91,n);
 b.cyl(4,'#829b93',0,.61,0,1.39,1.39,.025,n);
 // Pilastro ottagonale modanato e una tazza superiore.
 b.cyl(4,'#878073',0,.85,0,.43,.63,.36,8);
 b.cyl(4,'#a69b89',0,1.30,0,.27,.39,.66,8);
 b.cyl(4,'#a39a86',0,1.66,0,.48,.30,.15,8);
 b.cyl(4,'#8e887a',0,1.81,0,.67,.40,.19,n);
 anello(b,4,'#a59b8c',.56,.68,1.87,2.01,n);
 b.cyl(4,'#819c94',0,1.91,0,.55,.55,.025,n);
 b.cyl(4,'#938879',0,2.08,0,.09,.19,.32,8);
 b.sphere(4,'#9b9180',0,2.28,0,.12,.13,.12,0,0,0,[6,8,12][b.q],4);
 // Getti statici sottili, discreti; l'animazione compete al gioco.
 if(b.q>0)for(let j=0;j<4;j++){const a=j*Math.PI/2,A=[Math.sin(a)*.56,1.90,Math.cos(a)*.56],B=[Math.sin(a)*.89,.63,Math.cos(a)*.89];b.beam(4,'#9fb5ac',A,B,.018,.012,[5,6,8][b.q]);}
 return b.finish(name);
}
function pozzo(q,name){
 const b=new Build(q),n=[8,14,24][b.q];
 b.cyl(1,'#998c79',0,.11,0,1.0,1.10,.22,n);
 anello(b,1,'#a48c6c',.66,.94,.22,1.02,n);anello(b,4,'#a39887',.61,1.0,1.02,1.18,n);
 b.cyl(4,'#44483e',0,.26,0,.65,.65,.02,n);
 for(const s of [-1,1]){b.beam(4,IRON,[s*.83,1.17,0],[s*.88,2.48,0],.04,.035,[5,6,8][b.q]);b.beam(4,IRON,[s*.88,2.48,0],[0,2.88,0],.045,.04,[5,6,8][b.q]);}
 b.beam(4,IRON,[-.84,2.45,0],[.84,2.45,0],.045,.045,[5,6,8][b.q]);
 b.cyl(3,'#816c53',0,2.45,0,.17,.17,.39,8,0,0,Math.PI/2);
 if(b.q>0){b.beam(4,'#86795f',[0,2.31,.04],[0,1.28,.04],.012,.012,4);b.cyl(3,'#8c7355',0,1.14,.04,.16,.12,.29,8);}
 return b.finish(name);
}
function panchina(q,name){
 const b=new Build(q);
 for(const x of [-.69,.69]){
  b.box(4,'#8c8375',x,.115,0,.40,.23,.55);
  b.box(4,'#9f9380',x,.32,0,.26,.26,.38);
  b.box(4,'#968c7a',x,.47,0,.39,.13,.47);
 }
 b.box(4,'#a79c8a',0,.59,0,1.98,.17,.52);
 if(b.q>0){b.box(4,'#b0a490',0,.68,0,1.92,.025,.48);for(const x of [-.69,.69])b.box(4,'#817a6c',x,.25,.19,.27,.11,.022);}
 return b.finish(name);
}
function lampione(q,name){
 const b=new Build(q),n=[6,10,16][b.q],dark='#494b46';
 b.cyl(4,'#888171',0,.08,0,.25,.28,.16,n);
 b.cyl(4,dark,0,.40,0,.105,.17,.53,n);b.cyl(4,'#626057',0,.68,0,.10,.135,.12,n);
 b.cyl(4,dark,0,1.88,0,b.q===0?.065:.036,b.q===0?.095:.065,2.35,n);
 b.cyl(4,'#626057',0,3.06,0,.11,.04,.15,n);
 b.cyl(4,'#4e4e45',0,3.17,0,.16,.11,.12,6);
 b.cyl(4,'#b6b09b',0,3.39,0,.22,.14,.36,6);
 b.cyl(4,dark,0,3.65,0,.055,.285,.20,6);
 b.sphere(4,'#55564d',0,3.80,0,.055,.075,.055,0,0,0,6,4);
 if(b.q>0)for(let j=0;j<6;j++){const a=j*TAU/6;b.beam(4,dark,[.14*Math.sin(a),3.21,.14*Math.cos(a)],[.22*Math.sin(a),3.57,.22*Math.cos(a)],.016,.016,5);}
 return b.finish(name);
}
function gerani(q,name){
 const b=new Build(q),n=[8,12,18][b.q],r=rand(5521);
 b.cyl(0,'#9f674d',0,.23,0,.31,.205,.46,n);
 anello(b,0,'#b17b60',.263,.335,.39,.48,n);
 b.cyl(4,'#625442',0,.42,0,.26,.26,.025,n);
 const count=[5,12,22][b.q];
 for(let i=0;i<count;i++){
  const a=i*2.39996,rr=.26*Math.sqrt((i+.5)/count),x=rr*Math.sin(a),z=rr*Math.cos(a),y=.52+r()*.22;
  const X=x*1.35,Z=z*1.35;
  b.beam(4,'#586747',[x,.44,z],[X,y,Z],.009,.007,3);
  const leaf=['#637151','#526648','#697452'][i%3];
  // Foglie lobate, gruppi piccoli, gerani di tonalita' polverosa.
  b.sphere(4,leaf,X,y-.04,Z,.09,.024,.075,0,a,.13,[4,6,8][b.q],3);
  if(i%2===0){const color=['#a76159','#b77b74','#985e56'][i%3];b.sphere(4,color,X,y+.055,Z,.079,.049,.079,0,0,0,[5,7,9][b.q],3);
   if(b.q===2)for(let j=0;j<3;j++){const t=j*TAU/3;b.sphere(4,color,X+Math.sin(t)*.052,y+.075,Z+Math.cos(t)*.052,.035,.021,.036,0,0,0,5,3);}}
 }
 return b.finish(name);
}

export const MODELLI={
 arco_vicolo:entry('arco_vicolo',arcoVicolo,5.52,5.40,5.80),
 fontana_peperino:entry('fontana_peperino',fontana,3.8,3.8,2.41),
 pozzo:entry('pozzo',pozzo,2.2,2.2,2.92),
 panchina_peperino:entry('panchina_peperino',panchina,1.98,.55,.69),
 lampione_ghisa:entry('lampione_ghisa',lampione,.56,.57,3.88),
 vaso_gerani:entry('vaso_gerani',gerani,.75,.79,.83),
 casa_mista_a:entry('casa_mista_a',(q,n)=>casa(q,n,7,[7.8,8.8,2,1,'#c7b38f','#b1875b','#57634d',1.45],'mista'),7.87,9.40,8.03),
 casa_mista_b:entry('casa_mista_b',(q,n)=>casa(q,n,8,[10.4,9.6,3,1,'#c4a59a','#a98159','#64513c',1.74],'mista'),10.59,10.07,11.26),
 casa_profferlo:entry('casa_profferlo',(q,n)=>casa(q,n,9,[9.2,8.6,2,1,'#ab865a','#b28e62','#59614d',1.6],'profferlo'),9.28,10.34,8.15),
 palazzo_nobile:entry('palazzo_nobile',(q,n)=>casa(q,n,10,[11.6,9.7,3,0,'#c9b396','#aa8359','#635441',1.8],'nobile'),11.87,10.88,11.30),
 bottega_a:entry('bottega_a',(q,n)=>casa(q,n,11,[8.8,8.5,2,0,'#d0b183','#a78050','#5d654f',1.65],'bottega_a'),8.99,8.97,8.19),
 bottega_b:entry('bottega_b',(q,n)=>casa(q,n,12,[10.2,9.6,3,0,'#bd9b8f','#9f7756','#705c44',1.73],'bottega_b'),10.27,10.20,11.25),
 casa_tufo_a:entry('casa_tufo_a',(q,n)=>casa(q,n,0),6.87,9.10,8.03),
 casa_tufo_b:entry('casa_tufo_b',(q,n)=>casa(q,n,1),9.57,10.00,11.19),
 casa_tufo_c:entry('casa_tufo_c',(q,n)=>casa(q,n,2),7.93,10.67,8.30),
 casa_intonaco_a:entry('casa_intonaco_a',(q,n)=>casa(q,n,3),7.27,9.40,8.02),
 casa_intonaco_b:entry('casa_intonaco_b',(q,n)=>casa(q,n,4),10.67,10.40,11.15),
 casa_intonaco_c:entry('casa_intonaco_c',(q,n)=>casa(q,n,5),8.79,9.97,11.27),
 casa_intonaco_d:entry('casa_intonaco_d',(q,n)=>casa(q,n,6),11.47,10.90,11.38)
};
