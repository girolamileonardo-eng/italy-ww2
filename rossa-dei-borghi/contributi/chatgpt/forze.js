// Mezzi di servizio originali - fronte +X, ruote e porte con pivot.
import * as THREE from 'three';
const L=q=>q==='alta'?2:q==='leggera'?0:1,PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z),C=x=>new THREE.Color(x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MAT=[new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.18}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.89}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.1,transparent:true,opacity:.43,depthWrite:false,side:THREE.DoubleSide}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.45}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,side:THREE.DoubleSide})];
class B{
 constructor(q){this.q=L(q);this.a=Array.from({length:5},()=>({p:[],n:[],c:[]}));}
 geo(k,c,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){const t=g.index?g.toNonIndexed():g,mat=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(1,1,1)),norm=new THREE.Matrix3().getNormalMatrix(mat),p=t.attributes.position,n=t.attributes.normal,b=this.a[k],col=C(c);for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(mat),nn=new THREE.Vector3().fromBufferAttribute(n,i).applyMatrix3(norm).normalize();b.p.push(v.x,v.y,v.z);b.n.push(nn.x,nn.y,nn.z);b.c.push(col.r,col.g,col.b);}if(t!==g)t.dispose();g.dispose();}
 box(k,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){this.geo(k,c,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);}
 tri(k,c,a,b,d){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...d],3));g.computeVertexNormals();this.geo(k,c,g);}
 quad(k,c,a,b,d,e){this.tri(k,c,a,b,d);this.tri(k,c,a,d,e);}
 cyl(k,c,x,y,z,r1,r2,h,n=0,rx=0,ry=0,rz=0){this.geo(k,c,new THREE.CylinderGeometry(r1,r2,h,n||[6,10,16][this.q]),x,y,z,rx,ry,rz);}
 sph(k,c,x,y,z,a,h,d,n=0,m=0){const g=new THREE.SphereGeometry(1,n||[6,10,16][this.q],m||[4,6,9][this.q]);g.scale(a,h,d);this.geo(k,c,g,x,y,z);}
 beam(k,c,A,D,r1,r2=r1,n=0){const a=V(...A),d=V(...D),u=d.clone().sub(a),p=a.clone().add(d).multiplyScalar(.5),e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),u.clone().normalize()));this.cyl(k,c,p.x,p.y,p.z,r2,r1,u.length(),n,e.x,e.y,e.z);}
 mesh(name=''){const g=new THREE.Group();g.name=name;for(let i=0;i<5;i++){const b=this.a[i];if(!b.p.length)continue;const geo=new THREE.BufferGeometry();for(const [n,v] of [['position',b.p],['normal',b.n],['color',b.c]])geo.setAttribute(n,new THREE.Float32BufferAttribute(v,3));geo.computeBoundingBox();geo.computeBoundingSphere();const m=new THREE.Mesh(geo,MAT[i]);m.castShadow=i!==2;m.receiveShadow=true;g.add(m);}return g;}
}
const glyph={A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['111','010','010','010','010','010','111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','11011','10001'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['010','110','010','010','010','010','111'],'2':['01110','10001','00001','00110','01000','10000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],'6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110']};
// Tipo geometrico originale: coordinate u,v in metri, ciascun glifo non e' una texture specchiata.
function label(b,str,k,col,w,h,map,italic=false,cut=false){let total=[...str].reduce((s,c)=>s+(glyph[c]?.[0].length??3)+1,0)-1;let at=-total/2;for(const c of str){let a=glyph[c];if(!a){at+=4;continue;}for(let j=0;j<7;j++){for(let i=0;i<a[j].length;){if(a[j][i]!=='1'){i++;continue;}let end=i+1;while(a[j][end]==='1')end++;let u=(at+i)*w/total,U=(at+end)*w/total,v=(3.5-j-1)*h/7,V=(3.5-j)*h/7;if(cut&&j===3)V-=h/25;const sh=italic?.23:0;b.quad(k,col,map(u+v*sh,v),map(U+v*sh,v),map(U+V*sh,V),map(u+V*sh,V));i=end;}}at+=a[0].length+1;}}
const entry=(name,fn,w,d,h,more={})=>({crea:q=>fn(q??'media',name),larghezza:w,profondita:d,lunghezza:w,altezza:h,...more});
function part(g,b,name,x=0,y=0,z=0){const p=b.mesh(name);p.position.set(x,y,z);g.add(p);return p;}

const CC='#0b1322',PS='#4c8fcb',WHITE='#f0f1ec',RED='#e2341d',TRIM='#20252a',BLUE='#246ed8';
const TYPES={
 cc_berlina:['cc','sedan',4.64,1.86,1.44],cc_suv:['cc','suv',4.53,1.84,1.60],cc_utilitaria:['cc','hatch',3.65,1.64,1.55],cc_fuoristrada:['cc','off',4.33,1.89,1.84],cc_moto:['cc','moto',2.30,.98,1.42],cc_furgone:['cc','van',5.4,2.05,2.3],cc_elicottero:['cc','heli',10.7,2.35,3.35],
 ps_berlina:['ps','sedan',4.64,1.86,1.44],ps_suv:['ps','suv',4.53,1.84,1.60],ps_moto:['ps','moto',2.30,.98,1.42],ps_furgone:['ps','van',5.4,2.05,2.3],ps_stradale:['ps','wagon',4.64,1.86,1.46],ps_supersportiva:['ps','sport',4.52,1.95,1.17],ps_elicottero:['ps','heli',13.2,2.75,4.0],
 polizia_locale:['pl','hatch',3.65,1.64,1.55],ambulanza:['am','van',5.4,2.05,2.3],vigili_fuoco:['vf','truck',7.4,2.48,3.15]};
function style(c){return c==='cc'?[CC,'CARABINIERI','112',RED]:c==='ps'?[PS,'POLIZIA','113',WHITE]:c==='pl'?[WHITE,'POLIZIA LOCALE','',PS]:c==='am'?[WHITE,'AMBULANZA','118','#dc7636']:['#b82727','VIGILI DEL FUOCO','115',WHITE];}
function wheel(q,r,wide){const b=new B(q),n=[10,18,28][b.q];b.cyl(1,'#202124',0,0,0,r,r,wide,n,PI/2);b.cyl(3,'#9b9e9e',0,0,wide*.48,r*.66,r*.66,.035,n,PI/2);b.cyl(3,'#666966',0,0,-wide*.48,r*.66,r*.66,.035,n,PI/2);if(b.q>0){for(const s of [-1,1]){b.cyl(3,'#4e5152',0,0,s*wide*.52,r*.46,r*.46,.018,n,PI/2);for(let j=0;j<(b.q===2?10:5);j++){const a=j*2*PI/(b.q===2?10:5);b.beam(3,'#bfc3c4',[0,0,s*wide*.54],[Math.cos(a)*r*.60,Math.sin(a)*r*.60,s*wide*.54],r*.055,r*.032,4);}b.cyl(3,'#7a7f80',0,0,s*wide*.55,r*.15,r*.15,.022,10,PI/2);}}return b;}
function beacon(g,q,name,x,y,z,c=BLUE){const b=new B(q);b.cyl(1,TRIM,0,.026,0,.105,.113,.052,[6,10,16][b.q]);b.sph(0,c,0,.097,0,.097,.083,.097);part(g,b,name,x,y,z);}
function spot(g,q,x,y,z){const b=new B(q);b.box(1,TRIM,0,.035,0,.15,.07,.15);b.sph(3,'#4e5252',0,.12,0,.085,.085,.085);b.cyl(4,WHITE,.07,.12,0,.069,.069,.025,10,0,0,PI/2);part(g,b,'faro',x,y,z);}
function roofLamps(g,q,body,c,x,y,W){if(c==='cc'){beacon(g,q,'lampeggiante_1',x,y,-W*.28);beacon(g,q,'lampeggiante_2',x,y,W*.28);spot(g,q,x,y,0);body.box(4,WHITE,x-.35,y+.06,0,.20,.10,W*.6);}else{body.box(1,TRIM,x,y+.035,0,.30,.07,W*.78);for(const [j,z] of [-W*.28,W*.28].entries()){const e=new B(q);e.box(0,BLUE,0,.049,0,.24,.098,W*.20);part(g,e,'lampeggiante_'+(j+1),x,y+.03,z);}spot(g,q,x,y,0);}body.beam(1,TRIM,[x-.56,y,0],[x-.80,y+.27,0],.014,.004,5);}
function sidePlane(s,x,y,z){return (u,v)=>[x+s*u,y+v,s*z];} // +Z side reads toward -X; -Z toward +X
function pane(b,c,x0,x1,y0,y1,z,s){const pts=[[x0,y0,s*z],[x1,y0,s*z],[x1,y1,s*z],[x0,y1,s*z]];if(s<0)pts.reverse();b.quad(4,c,...pts);}
function car(q,name,c,kind,l,w,h){
 const b=new B(q),g=new THREE.Group(),[paint,word,num,band]=style(c),r=kind==='truck'?.49:kind==='van'?.36:kind==='off'?.38:.31,half=l/2,W=w/2,xF=l*.31,xR=-l*.30,van=kind==='van'||kind==='truck',high=kind==='suv'||kind==='off'||kind==='hatch'||van,base=r*.65,belly=h*(van?.60:high?.62:.61),hood=h*(kind==='sport'?.44:high?.60:.59),roof=h-.055;
 // Silhouette a sezioni smussate: naso, parafanghi, spalle e portellone; passaruota sagomati.
 const sections=[[-half,.85,belly*.88],[-half+l*.055,.98,belly],[-half+l*.18,1,belly],[-half+l*.38,.99,belly],[-half+l*.62,.99,belly],[half-l*.16,1,hood],[half-l*.05,.95,hood*.92],[half,.78,hood*.80]];
 const sideY=(x)=>{const a=Math.min(Math.abs(x-xF),Math.abs(x-xR));return a<r*1.12?r+Math.sqrt(Math.max(0,(r*1.12)**2-a*a)):.24;};
 const starts=sections.map(a=>a[0]);for(const x of [xF,xR])for(let j=0;j<=[4,8,12][b.q];j++)starts.push(x+r*1.13*Math.cos(j*PI/[4,8,12][b.q]));const xs=[...new Set(starts.map(x=>Math.max(-half,Math.min(half,x))))].sort((a,b)=>a-b);
 function sec(x){for(let i=1;i<sections.length;i++)if(x<=sections[i][0]+1e-6){const A=sections[i-1],D=sections[i],t=(x-A[0])/(D[0]-A[0]);return [W*(A[1]*(1-t)+D[1]*t),A[2]*(1-t)+D[2]*t];}return [W,hood];}
 for(let i=1;i<xs.length;i++){const x0=xs[i-1],x1=xs[i],a=sec(x0),d=sec(x1),y0=Math.min(a[1]-.06,sideY(x0)),y1=Math.min(d[1]-.06,sideY(x1));for(const s of [-1,1]){let p=[[x0,y0,s*a[0]],[x1,y1,s*d[0]],[x1,d[1]-.08,s*d[0]],[x0,a[1]-.08,s*a[0]]];if(s<0)p.reverse();b.quad(0,paint,...p);let f=[[x0,a[1]-.08,s*a[0]],[x1,d[1]-.08,s*d[0]],[x1,d[1],s*d[0]*.89],[x0,a[1],s*a[0]*.89]];if(s<0)f.reverse();b.quad(0,paint,...f);}
  // Cofano e bagagliaio, pavimento centrale, non chiude l'abitacolo.
  if(x1<-(l*.16)||x0>l*.18)b.quad(0,paint,[x0,a[1],-a[0]*.89],[x0,a[1],a[0]*.89],[x1,d[1],d[0]*.89],[x1,d[1],-d[0]*.89]);
 }
 b.box(1,TRIM,0,.26,0,l*.82,.18,w*.80);
 for(const sign of [-1,1]){const x=sign*half;const [z,y]=sec(x);b.box(0,paint,x-sign*.035,(y+base)/2,0,.07,y-base,z*2);b.box(1,TRIM,x+sign*.012,base+.075,0,.12,.17,z*1.95);for(const ss of [-1,1]){b.box(4,sign===1?'#e1e9e9':'#b42b2b',x+sign*.025,y-.15,ss*z*.68,.055,.115,z*.49);b.box(3,'#9faaa9',x+sign*.018,y-.24,ss*z*.68,.04,.055,z*.35);}}
 b.box(1,'#1c2024',half+.014,hood*.65,0,.065,.24,w*.49);for(let j=0;j<5;j++)b.box(3,'#535658',half+.05,hood*.65-.10+j*.05,0,.014,.014,w*.46);
 const rear=van?-l*.43:kind==='wagon'||kind==='suv'||kind==='off'||kind==='hatch'?-l*.37:-l*.24,front=van?l*.26:kind==='sport'?l*.12:l*.19,rr=van?rear+.03:rear+l*.10,fr=front-l*.135,topW=W*.78;
 // Tetto e cristalli reali separati: sedili visibili.
 b.quad(0,(c==='cc'||c==='ps'||c==='pl')?WHITE:paint,[rr,roof,-topW],[rr,roof,topW],[fr,roof,topW],[fr,roof,-topW]);
 b.quad(2,'#83979e',[front,hood,-W*.87],[fr,roof,-topW],[fr,roof,topW],[front,hood,W*.87]);
 b.quad(van?0:2,van?paint:'#82979b',[rear,belly,W*.87],[rr,roof,topW],[rr,roof,-topW],[rear,belly,-W*.87]);
 for(const s of [-1,1]){
  const bottomZ=W*.87,pts=[[rear,belly,s*bottomZ],[front,hood,s*bottomZ],[fr,roof,s*topW],[rr,roof,s*topW]];if(s<0)pts.reverse();b.quad(2,'#8fa5a9',...pts);if(van){const z=s*(W*.87+.004),topZ=s*(topW+.006),A=[rear,belly,z],D=[fr-.28,belly,z],E=[fr-.28,roof,topZ],F=[rr,roof,topZ];const pp=s>0?[A,D,E,F]:[F,E,D,A];b.quad(0,paint,...pp);if(c==='cc'||c==='ps'){for(let j=0;j<2;j++){const x=rear+(fr-rear)*(.27+j*.40);b.box(2,'#75878e',x,(roof+belly)*.5,s*(W*.825),l*.13,(roof-belly)*.68,.016);}}else if(c==='vf'){for(let j=0;j<2;j++){const x=rear+(fr-rear)*(.27+j*.40);b.box(3,'#999d9e',x,(roof+belly)*.5,s*(W*.85),l*.17,(roof-belly)*.72,.05);for(let n=0;n<6;n++)b.box(1,'#686d6e',x,belly+(roof-belly)*(.19+n*.12),s*(W*.88),l*.15,.018,.02);}}}
  for(const [x,xt,yy] of [[rear,rr,belly],[front,fr,hood],[0,0,belly]])b.beam(1,TRIM,[x,yy,s*bottomZ],[xt,roof,s*topW],.025,.022,[4,6,8][b.q]);
  b.beam(1,TRIM,[rear,belly,s*bottomZ],[front,hood,s*bottomZ],.022,.025,5);
  // fascia al limite finestrini: copre il fianco in alto, mai specchiata
  if(c==='cc'){let pp=[[-l*.41,belly-.10,s*(W+.008)],[-l*.30,belly-.055,s*(W+.009)],[l*.43,hood-.06,s*(W+.010)],[l*.24,belly-.11,s*(W+.010)],[-l*.27,belly-.16,s*(W+.011)]];if(s<0)pp.reverse();for(let j=1;j<pp.length-1;j++)b.tri(4,RED,pp[0],pp[j],pp[j+1]);}
  else {pane(b,band,-l*.42,l*.42,belly-.13,belly+.012,W+.012,s);if(c==='ps')for(const [j,col] of ['#278950',WHITE,'#cf3930'].entries())pane(b,col,-l*.35,l*.40,belly-.145-j*.012,belly-.133-j*.012,W+.018,s);}
  label(b,word,4,c==='pl'?PS:c==='am'?'#d6662c':WHITE,l*.47,Math.min(.24,h*.135),sidePlane(s,0,belly-.34,W+.023),c==='ps',c==='ps');
  if(num)label(b,num,4,c==='ps'?PS:WHITE,.24,.10,sidePlane(s,rear+.08,belly+.08,W*.88+.02));
  if(c==='cc'){const x=l*.29,y=belly-.29,Z=s*(W+.023);b.tri(4,RED,[x-.07,y+.075,Z],[x+.07,y+.075,Z],[x,y-.08,Z]);}
  if(c==='ps'){const x=l*.27,y=belly-.29,Z=s*(W+.025);b.quad(4,'#e3e7e5',[x-.075,y-.02,Z],[x+.035,y+.04,Z],[x+.085,y+.01,Z],[x+.01,y-.055,Z]);b.beam(4,'#e3e7e5',[x-.07,y,Z],[x-.13,y+.075,Z],.009,.006,4);}
  b.box(1,TRIM,front-.02,hood+.06,s*(W+.045),.23,.115,.15);b.box(4,'#bbcad0',front-.10,hood+.06,s*(W+.05),.018,.085,.12);
  b.box(4,BLUE,front+.10,hood+.06,s*(W+.06),.018,.037,.06);
  for(const xx of [l*.07,-l*.20])b.box(3,'#989c9b',xx,belly-.20,s*(W+.011),.14,.026,.03);
  // separate porte con pivot cerniera anteriore e pannello interno; carrozzeria esterna resta chiusa.
  const door=new B(q);door.box(1,'#32383a',-.33,0,0,.65,.38,.032);door.box(3,'#626767',-.30,.05,.024,.20,.045,.02);part(g,door,s<0?'porta_as':'porta_ad',front-.10,belly-.28,s*(W*.89));
 }
 for(const s of [-1,1]){
  // biforcazione sul cofano, senza scudetto originale
  const xa=half-.12,xb=front+.05,ya=sec(xa)[1]+.016,yb=sec(xb)[1]+.016,z0=s*w*.18,z1=s*w*.31;
  for(let j=0;j<8;j++){const t=j/8,T=(j+1)/8,a=xa+(xb-xa)*t,d=xa+(xb-xa)*T,z=z0+(z1-z0)*t,Z=z0+(z1-z0)*T;b.quad(4,c==='cc'?RED:band,[a,sec(a)[1]+.026,z],[d,sec(d)[1]+.026,Z],[d,sec(d)[1]+.026,Z+s*.085],[a,sec(a)[1]+.026,z+s*.085]);}
 }
 const rearX=-half-.055,frontX=half+.055;
 for(const x of [rearX,frontX]){b.box(4,WHITE,x,.42,0,.018,.12,.49);label(b,c==='cc'?'CC AZ 281':c==='ps'?'PS B 281':'AB 281',4,'#232a2f',.42,.075,(u,v)=>[x+(x>0?.012:-.012),.42+v,(x>0?-1:1)*u]);}
 label(b,word,4,c==='pl'?PS:c==='am'?'#ce642f':WHITE,Math.min(w*.74,1.3),.12,(u,v)=>[rearX-.012,belly*.81+v,u],c==='ps');
 label(b,c==='cc'?'CARABINIERI':c==='am'?'AMBULANZA':c==='ps'?'POLIZIA':word,4,c==='am'?'#d6662c':WHITE,Math.min(w*.68,1.2),.12,(u,v)=>[l*.37-v,sec(l*.37-v)[1]+.019,c==='am'?u:-u],c==='ps');
 if(c==='ps')for(const s of [-1,1])b.box(4,BLUE,half+.06,hood*.65,s*w*.20,.025,.060,.10);
 // Interiore: due sedute, cruscotto, radio, paletta, grata dietro sedili.
 for(const s of [-1,1]){for(const x of [l*.04,-l*.19]){b.box(1,'#41474a',x,belly-.19,s*w*.23,l*.14,.16,w*.31);b.box(1,'#33393c',x-.15,belly+.08,s*w*.23,.13,.45,w*.31,0,0,-.12);}}
 b.box(1,'#2a3033',front-.10,hood-.04,0,.24,.19,w*.72);b.box(4,'#768c86',front-.22,hood+.025,0,.018,.085,.19);b.box(1,TRIM,front-.25,hood-.12,0,.25,.13,.15);
 if(b.q>0){b.cyl(1,TRIM,front-.23,hood-.02,-w*.22,.14,.14,.03,14,0,0,PI/2);for(let j=0;j<7;j++)b.beam(3,'#686d6e',[-l*.07,belly-.08,-w*.36+j*w*.12],[-l*.07,roof-.045,-w*.36+j*w*.12],.013,.013,4);b.cyl(4,RED,l*.12,belly-.12,-w*.32,.085,.085,.015,10);b.beam(4,WHITE,[l*.12,belly-.12,-w*.32],[l*.30,belly-.12,-w*.32],.013,.013,4);for(const s of [-1,1])b.beam(1,TRIM,[front+.025,hood+.012,s*.08],[front-.06,hood+.035,s*w*.30],.012,.011,4);}
 if(kind==='truck'){b.box(3,'#858d90',-.85,roof+.04,0,l*.56,.09,w*.54);for(let j=0;j<9;j++)b.box(3,'#afb4b2',-l*.35+j*l*.065,roof+.12,0,.055,.045,w*.47);}
 roofLamps(g,q,b,c,fr-.08,roof,w);
 for(const [x,ax] of [[xF,'a'],[xR,'p']])for(const [s,j] of [[-1,'s'],[1,'d']])part(g,wheel(q,r,w*(van?.12:.125)),'ruota_'+ax+j,x,r,s*(W-w*.075));
 g.add(b.mesh('carrozzeria'));g.name=name;return g;
}
function moto(q,name,c,l,w,h){
 const b=new B(q),g=new THREE.Group(),[paint,word,num,band]=style(c),r=.31;
 for(const [x,n] of [[l*.32,'ruota_as'],[-l*.33,'ruota_ps']])part(g,wheel(q,r,.15),n,x,r,0);
 b.beam(3,'#5e6668',[-l*.32,.40,0],[l*.15,.76,0],.09,.07,10);b.sph(0,paint,.07,.81,0,.50,.23,.30);b.sph(0,paint,.44,.96,0,.35,.27,.39);b.box(1,TRIM,-.32,.90,0,.61,.12,.36);b.beam(3,'#b1b8b7',[l*.32,r,0],[.40,1.02,0],.055,.055,10);
 for(const s of [-1,1]){b.box(0,paint,-.60,.70,s*.30,.49,.36,.28);b.box(4,band,-.60,.81,s*.445,.46,.075,.015);label(b,word,4,WHITE,.45,.07,sidePlane(s,-.6,.65,.455),c==='ps');b.beam(3,'#838b89',[.32,1.09,0],[.25,1.09,s*.43],.024,.016,8);b.box(1,TRIM,.26,1.12,s*.43,.14,.085,.08);}
 b.quad(2,'#a4b8c2',[.62,1.10,-.27],[.43,h,-.26],[.43,h,.26],[.62,1.10,.27]);b.box(4,WHITE,.75,.98,0,.045,.12,.25);
 beacon(g,q,'lampeggiante_1',.47,1.05,-.36);beacon(g,q,'lampeggiante_2',-.72,1.01,.26);spot(g,q,.42,.99,0);g.add(b.mesh('carena'));g.name=name;return g;
}
function heli(q,name,c,l,w,h){
 const b=new B(q),g=new THREE.Group(),[paint,word,num,band]=style(c),rad=w*.46;
 b.sph(0,paint,l*.15,h*.42,0,l*.29,h*.31,rad);b.sph(2,'#829b9f',l*.30,h*.49,0,l*.135,h*.23,rad*.92);
 b.beam(0,paint,[-l*.07,h*.49,0],[-l*.47,h*.60,0],rad*.64,rad*.14,12);b.box(0,paint,-l*.45,h*.68,0,.31,h*.40,.12,0,0,-.28);
 for(const s of [-1,1]){b.box(4,band,l*.12,h*.43,s*rad,.38*l,.12,.035);label(b,word,4,WHITE,l*.33,.25,sidePlane(s,l*.12,h*.31,rad+.033),c==='ps');label(b,num,4,WHITE,.32,.14,sidePlane(s,-l*.22,h*.54,rad*.43));
  b.beam(3,'#838a88',[-l*.12,.10,s*w*.47],[l*.31,.10,s*w*.47],.05,.05,8);for(const x of [-l*.06,l*.20])b.beam(3,'#838a88',[x,.13,s*w*.47],[x,h*.23,s*w*.27],.055,.035,8);b.sph(0,paint,l*.07,h*.70,s*w*.20,.56,.30,.27);
 }
 const rotor=new B(q);rotor.cyl(3,'#777c7d',0,.0,0,.15,.15,.25,10);for(let j=0;j<4;j++){const a=j*PI/2;rotor.box(1,'#42474b',Math.cos(a)*l*.24,0,Math.sin(a)*l*.24,l*.48,.055,.18,0,-a,0);}part(g,rotor,'rotore',l*.10,h*.90,0);
 const tail=new B(q);for(let j=0;j<2;j++)tail.box(1,'#434849',0,0,0,.05,.10,w*.77,PI/2*j,0,0);part(g,tail,'rotore_coda',-l*.47,h*.67,-.12);
 spot(g,q,l*.34,h*.18,0);beacon(g,q,'lampeggiante_1',l*.06,h*.75,-w*.38);beacon(g,q,'lampeggiante_2',l*.06,h*.75,w*.38);g.add(b.mesh('fusoliera'));g.name=name;return g;
}
export const MODELLI=Object.fromEntries(Object.entries(TYPES).map(([name,[c,k,l,w,h]])=>[name,entry(name,(q,n)=>(k==='moto'?moto:k==='heli'?heli:car)(q,n,c,...(k==='moto'||k==='heli'?[l,w,h]:[k,l,w,h])),w,w,h,{lunghezza:l,asseFronte:'+X',corpo:c,tipo:k})]));
