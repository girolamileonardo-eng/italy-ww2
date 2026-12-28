import assert from 'node:assert/strict';
import {creaMeteo} from './meteo.js';
// Adattatore delle API Three utilizzate: test della logica, non del rendering WebGL.
class BufferAttribute {constructor(array,itemSize){this.array=array;this.itemSize=itemSize;}setUsage(v){this.usage=v;return this;}}
class BufferGeometry {attributes={};setAttribute(k,v){this.attributes[k]=v;}setDrawRange(start,count){this.drawRange={start,count};}dispose(){this.disposed=true;}}
class ShaderMaterial {constructor(options){Object.assign(this,options);}dispose(){this.disposed=true;}}
class Points {constructor(geometry,material){this.geometry=geometry;this.material=material;this.userData={};this.position={set:(x,y,z)=>{this.position.x=x;this.position.y=y;this.position.z=z;}};}}
class Vector2 {x=0;y=0;}
const THREE={BufferAttribute,BufferGeometry,ShaderMaterial,Points,Vector2,DynamicDrawUsage:35048,NormalBlending:1};
for(const [q,limit] of Object.entries({alta:4000,media:1500,leggera:600})){
 const m=creaMeteo(THREE,q),o=m.oggetto,g=o.geometry;
 assert(o instanceof Points);assert.equal(g.attributes.position.array.length,limit*3);assert.equal(g.drawRange.count,0);
 m.imposta({pioggia:.5,neve:.5,nebbia:.6,vento:{x:.5,z:-.3}});
 assert.equal(g.drawRange.count,limit);assert.equal(g.attributes.aTipo.array.filter(x=>x===1).length,limit/2);
 assert.equal(o.userData.nebbia,.6);assert(o.visible&&!o.material.depthWrite);
 const before=g.attributes.position.array.slice();m.aggiorna(.016,{x:10,y:2,z:-20});
 assert.equal(o.position.x,10);assert.notDeepEqual(g.attributes.position.array,before);
 for(let i=0;i<200;i++)m.aggiorna(.05,{x:i*3,y:i*.2,z:-i*2});
 m.aggiorna(.2,{x:1e6,y:500,z:-1e6});
 const a=g.attributes.position.array;
 for(let i=0;i<a.length;i+=3){assert(a[i]>=-45&&a[i]<=45);assert(a[i+1]>=-9&&a[i+1]<=30);assert(a[i+2]>=-45&&a[i+2]<=45);}
 m.imposta({pioggia:0,neve:.25});assert.equal(g.drawRange.count,Math.round(limit*.25));assert(g.attributes.aTipo.array.slice(0,g.drawRange.count).every(v=>v===1));
 m.imposta({pioggia:88,neve:88});assert.equal(g.drawRange.count,limit);m.imposta({pioggia:0,neve:0});assert(!o.visible);assert.equal(g.drawRange.count,0);
 m.aggiorna(NaN,{x:0,y:0,z:0});m.aggiorna(.016,{x:1,y:2,z:3});
 assert.equal(o.position.x,1);o.onBeforeRender({getDrawingBufferSize(v){v.y=1080;}});assert.equal(o.material.uniforms.uSchermo.value,1080);
 o.userData.dispose();assert(g.disposed&&o.material.disposed);
 console.log('OK '+q+': '+limit+' particelle, pioggia/neve miste, vento, nebbia, camera, teletrasporto, spegnimento, dispose');
}
console.log('PASS 3 profili di qualità');
