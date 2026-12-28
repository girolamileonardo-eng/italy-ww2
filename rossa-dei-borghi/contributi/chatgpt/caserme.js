// Caserme originali: ingressi praticabili, posizioni relative al centro del lotto.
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

const ST={
 caserma_castel_santelia:['cc',-724,1706,16,41,2,12.7,14,'#e1d7bc',0],
 caserma_nepi:['cc',-3076,3261,15,41,2,12,16,'#d7cdb6',1],
 caserma_civita:['cc',3113,-3291,40,47,3,28,18,'#e0dbca',2],
 questura_boniland:['ps',null,null,34,36,5,27,17,'#bfc4c1',3],
 polizia_aeroporto:['ps',null,null,13,16,1,11,9,'#dddeda',4],
 polizia_ferroviaria:['ps',null,null,13,15,1,11,8,'#dcd5c7',5],
 commissariato_santoria:['ps',null,null,23,34,2,18,14,'#eee9df',6],
 posto_stradale:['ps',null,null,21,28,1,15,12,'#d5d3c7',7],
 caserma_vigili_fuoco:['vf',null,null,32,34,2,25,15,'#e5dbc6',8],
 pronto_soccorso:['am',null,null,30,31,2,24,15,'#e7e5df',9]};
const WALL='#e0ded4',STONE='#a5a59c',METAL='#4e5658',FLOOR='#b5b3aa',WOOD='#877660',GLASS='#9cb1b8';
function plate(b,s,x,y,z,w,h,bg){b.box(0,bg,x,y,z,w,h,.10);label(b,s,4,'#f1f2eb',w*.87,h*.55,(u,v)=>[x+u,y+v,z+.057]);}
function frame(b,x,y,z,w,h,bars=false){b.box(3,'#777c7a',x,y,z,w+.14,h+.14,.12);b.box(2,GLASS,x,y,z+.065,w,h,.026);b.box(3,METAL,x,y,z+.09,.045,h,.04);b.box(3,METAL,x,y+.10,z+.09,w,.045,.04);if(bars&&b.q>0){for(let j=0;j<5;j++)b.box(3,METAL,x-w*.4+j*w*.2,y,z+.15,.032,h,.04);b.box(3,METAL,x,y-.25,z+.15,w,.035,.04);}}
function wall(b,x,y,z,w,h,d,c=WALL){b.box(0,c,x,y,z,w,h,d);}
function desk(b,x,z){b.box(1,WOOD,x,.49,z,2.4,.98,.70);b.box(3,'#a5a29a',x,1.02,z,2.53,.1,.79);b.box(1,'#4e585c',x+.6,1.20,z-.1,.28,.37,.11);}
function seat(b,x,z){b.box(1,'#707a79',x,.48,z,.59,.12,.55);b.box(1,'#67716e',x,.82,z-.27,.59,.65,.11);for(const s of [-1,1])b.box(3,METAL,x+s*.23,.23,z,.045,.46,.045);}
function flag(b,x,z,h,eu){b.cyl(3,'#929b9b',x,h/2,z,.035,.045,h,8);const y=h-.56,w=1.35;if(eu){b.box(4,'#274c99',x+w/2,y,z,w,.73,.02);for(let j=0;j<12;j++){const a=j*Math.PI/6;b.sph(4,'#e9cb58',x+w/2+Math.cos(a)*.24,y+Math.sin(a)*.24,z+.02,.029,.029,.012,5,3);}}else for(const [j,c] of ['#27874d','#f2f1e7','#bc3d37'].entries())b.box(4,c,x+w*(j+.5)/3,y,z,w/3,.73,.02);}
function meta(a){const [c,X,Z,w,d,f,bw,bd,col,i]=a,zc=-d*.20,front=zc+bd/2,free=d/2-front;const spots=[];for(let j=0;j<(i===2?8:i===3?6:i===0||i===1?3:2);j++){const n=(i===2?4:i===3?3:3),row=Math.floor(j/n);spots.push({x:-w/2+1.9+(j%n)*2.8,z:Math.min(d/2-3,front+4+row*6),yaw:Math.PI/2});}return {corpo:c==='cc'?'carabinieri':c==='ps'?'polizia':c==='vf'?'pompieri':'ambulanza',x:X,z:Z,ingresso:{x:0,z:front+.35},posti_auto:spots,cella:{x:bw*.36,z:zc-bd*.23},rilascio:{x:0,z:Math.min(d/2-2,front+2.2)}};}
function station(q,name,a){const b=new B(q),g=new THREE.Group(),[c,X,Z,w,d,f,bw,bd,col,i]=a,m=meta(a),zc=-d*.20,front=zc+bd/2,back=zc-bd/2,H=f*3.25,sign=c==='cc'?'CARABINIERI':c==='ps'?'POLIZIA DI STATO':c==='vf'?'VIGILI DEL FUOCO':'PRONTO SOCCORSO',sg=c==='cc'?'#172943':c==='ps'?'#4c8fcb':c==='vf'?'#ad342e':'#467f65';
 b.box(1,FLOOR,0,.06,0,w,.12,d);b.box(1,'#c7c4b8',0,.17,zc,bw,.10,bd);
 // Quattro pareti, frontale con foro di ingresso autentico.
 const door=2.2;wall(b,-(bw+door)/4,H/2,front,(bw-door)/2,H,.24,col);wall(b,(bw+door)/4,H/2,front,(bw-door)/2,H,.24,col);wall(b,0,(H+2.55)/2,front,door,H-2.55,.24,col);
 wall(b,0,H/2,back,bw,H,.25,col);for(const x of [-bw/2,bw/2])wall(b,x,H/2,zc,.24,H,bd,col);
 for(let j=1;j<f;j++)b.box(1,'#b7b6ac',0,j*3.25,zc,bw,.20,bd);
 b.box(1,'#94958d',0,H+.12,zc,bw+.30,.25,bd+.30);if(i===0||i===1||i===2||i===6){
  const A=H+.24,R=i===2?1.6:1.15,X=bw/2+.18,Z=bd/2+.22; b.quad(0,'#956f59',[-X,A,zc+Z],[X,A,zc+Z],[X,A+R,zc],[-X,A+R,zc]);b.quad(0,'#956f59',[X,A,zc-Z],[-X,A,zc-Z],[-X,A+R,zc],[X,A+R,zc]);b.tri(0,col,[X,A,zc+Z],[X,A,zc-Z],[X,A+R,zc]);b.tri(0,col,[-X,A,zc-Z],[-X,A,zc+Z],[-X,A+R,zc]);}
 else if(i===3){b.box(3,'#8e9b9d',0,H+.38,zc,bw*.86,.40,bd*.75);}
 for(let j=0;j<f;j++){const n=Math.max(2,Math.floor(bw/3.3));for(let k=0;k<n;k++){const x=(k-(n-1)/2)*(bw/n);if(j===0&&Math.abs(x)<2)continue;const width=i===3?bw/n*.78:1.35;frame(b,x,j*3.25+1.67,front+.16,width,1.5,j===0);frame(b,x,j*3.25+1.67,back-.18,width,1.5,j===0);}
  if(i===3||i===2||i===8)for(const s of [-1,1])for(let jj=0;jj<3;jj++){b.box(2,GLASS,s*(bw/2+.145),j*3.25+1.65,zc+(jj-1)*bd/3,.045,1.52,bd*.22);}
 }
 plate(b,sign,0,2.85,front+.19,Math.min(bw*.68,9),.48,sg);b.box(3,METAL,0,2.52,front+.21,2.25,.075,.16);for(const s of [-1,1]){b.box(3,METAL,s*1.10,1.28,front+.22,.085,2.55,.13);b.box(4,'#e2ddad',s*1.8,2.34,front+.28,.23,.17,.19);}
 // Piante interne: percorso libero 2m dall'entrata, sedute, bancone, ufficio, armeria chiusa e cella.
 desk(b,-bw*.24,front-bd*.30);for(let j=0;j<3;j++)seat(b,bw*.3,front-1.6-j*.72);
 wall(b,0,1.47,zc-.7,.14,2.94,bd*.48);wall(b,-bw*.26,1.47,zc-bd*.18,bw*.48,2.94,.14);wall(b,bw*.31,1.47,zc-bd*.07,bw*.36,2.94,.14);wall(b,bw*.15,1.47,zc-bd*.27,.14,2.94,bd*.4);
 b.box(3,'#767a71',-bw*.32,1.03,back+.55,1.35,2.06,.7);plate(b,'ARMERIA',-bw*.32,1.77,back+.94,1.18,.24,'#59615f');
 const cz=zc-bd*.21;for(let j=0;j<9;j++)b.box(3,METAL,bw*.19+j*bw*.032,1.48,cz+.91,.035,2.95,.055);b.box(3,METAL,bw*.30,1.48,cz+.91,bw*.27,.045,.045);b.box(1,WOOD,bw*.36,.48,back+.8,1.65,.16,.50);
 // Porte interne, arredo ufficio, telecamera e citofono.
 desk(b,-bw*.29,back+2.2);seat(b,-bw*.29,back+1.3);b.box(3,METAL,bw/2-.6,2.80,front+.28,.16,.13,.26,0,.25,0);b.box(3,METAL,-1.34,1.34,front+.27,.14,.27,.12);
 if(i!==4&&i!==5){flag(b,-w/2+.6,front+1.25,5.2,false);flag(b,-w/2+2.1,front+1.25,5.0,true);}
 // Recinzione, ingresso per pattuglie, cancello scorrevole separato.
 const fence=d/2-.18,gap=4.8;for(const s of [-1,1]){const n=Math.floor((w-gap)/2/.50);for(let j=0;j<=n;j++){const x=s*(gap/2+j*(w-gap)/2/n);b.box(3,METAL,x,1.0,fence,.05,2,.06);}b.box(3,METAL,s*(gap+w)/4,.25,fence,(w-gap)/2,.10,.10);b.box(3,METAL,s*(gap+w)/4,1.85,fence,(w-gap)/2,.07,.07);for(let j=0;j<Math.ceil(d/2);j++)b.box(3,METAL,s*(w/2-.1),.97,-d/2+j*2,.09,1.94,.09);b.box(3,METAL,s*(w/2-.1),1.85,0,.06,.065,d);}
 const gate=new B(q);for(let j=0;j<12;j++)gate.box(3,METAL,-gap/2+j*gap/11,.98,0,.06,1.96,.07);gate.box(3,METAL,0,.15,0,gap,.09,.10);gate.box(3,METAL,0,1.84,0,gap,.08,.08);part(g,gate,'cancello',0,0,fence);
 for(const p of m.posti_auto){for(const x of [-1.22,1.22])b.box(4,'#e4ded0',p.x+x,.13,p.z,.06,.015,4.7);b.box(4,'#e4ded0',p.x,.13,p.z-2.35,2.44,.015,.055);}
 if(i===2||i===8||i===7){const x=w*.31,z=front+3.1;wall(b,x,1.6,z,w*.28,3.2,5.0,'#b7b6ad');b.box(3,'#7d8584',x,1.39,z+2.54,w*.24,2.67,.10);b.box(1,'#9b9b94',x,3.24,z,w*.29,.16,5.2);}
 if(i===2){b.cyl(1,'#777d7c',w*.27,.13,d*.28,3.8,3.8,.14,16);label(b,'H',4,'#ece8d6',2.4,2.4,(u,v)=>[w*.27+u,.21,d*.28+v]);}
 if(i===6){b.box(1,'#a9a69a',w*.39,.10,-d*.40,w*.18,.22,d*.20);for(let j=0;j<3;j++)b.cyl(3,'#737976',w*.39,.65,-d*.47+j*1.4,.07,.07,1.1,8);}
 if(i===8){for(let j=0;j<3;j++)b.box(3,'#7d8584',(j-1)*bw*.27,1.45,front+.20,bw*.22,2.75,.12);}
 g.add(b.mesh('edificio'));g.name=name;return g;
}
function arredo(q,n,i){const b=new B(q);
 if(i===0||i===1){const w=i===0?3.5:2.1;for(const s of [-1,1]){b.box(3,METAL,s*w*.42,.55,0,.065,1.10,.065);b.box(3,METAL,s*w*.42,.07,0,.55,.12,.48);}b.box(4,'#f2eee0',0,.77,0,w,.26,.06);for(let j=0;j<6;j++)b.box(4,'#ca4337',(j-2.5)*w/6,.77,.038,w/12,.26,.02);}
 else if(i===2){b.box(1,'#3f4240',0,.045,0,.45,.09,.45);b.cyl(0,'#e27b34',0,.34,0,.035,.19,.59,12);b.cyl(4,'#efe8d8',0,.36,0,.098,.137,.15,12);}
 else if(i===3){b.box(1,'#676b69',0,.05,0,3.4,.10,.34);for(let j=0;j<12;j++)b.cyl(3,'#aeb4b1',(j-5.5)*.27,.13,0,0,.038,.16,5);}
 else if(i===4){b.box(3,METAL,0,.08,0,.38,.16,.38);b.beam(3,METAL,[0,.15,0],[0,1.32,0],.07,.065);b.box(0,'#717e80',0,1.5,0,.38,.39,.39);b.box(4,'#22282c',0,1.57,.21,.23,.19,.05);}
 else if(i===5){b.beam(3,METAL,[0,0,0],[0,1.85,0],.035);plate(b,'CONTROLLO',0,1.72,.045,1.4,.40,'#506c8d');}
 else if(i===6){wall(b,0,1.2,0,1.7,2.4,1.7,'#ede7d4');b.box(1,'#969b94',0,2.47,0,1.92,.17,1.92);frame(b,0,1.58,.88,1.13,.77);b.box(3,METAL,0,.85,-.88,.63,1.7,.06);}
 else desk(b,0,0);return b.mesh(n);
}
export const MODELLI=Object.fromEntries([...Object.entries(ST).map(([name,a])=>[name,entry(name,(q,n)=>station(q,n,a),a[3],a[4],a[5]*3.25+2,meta(a))]),...['posto_di_blocco','transenna','cono','striscia_chiodata','autovelox','cartello_controllo','garitta','bancone'].map((n,i)=>[n,entry(n,(q,name)=>arredo(q,name,i),[3.5,2.1,.45,3.4,.38,1.4,1.92,2.53][i],[.55,.55,.45,.34,.39,.2,1.92,.79][i],[1.10,1.1,.64,.21,1.7,1.92,2.56,1.39][i])])]);
