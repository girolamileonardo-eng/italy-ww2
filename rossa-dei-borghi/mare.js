// Mare: onde, fondale che si vede vicino a riva, schiuma sulla spiaggia, riflesso di cielo e sole.
import * as THREE from 'three';
// i crateri della bomba: lì il mare non c'è più
export const buchi={c:{value:Array.from({length:8},()=>new THREE.Vector4())},n:{value:0}};
export function mare(livello,suolo,box,q){const[X0,Z0,X1,Z1]=box,w=512,h=Math.round(512*(Z1-Z0)/(X1-X0)),d=new Uint8Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=livello-suolo(X0+(i+.5)/w*(X1-X0),Z0+(j+.5)/h*(Z1-Z0));d[j*w+i]=Math.max(0,Math.min(255,(p+2)*20))}
 const D=new THREE.DataTexture(d,w,h,THREE.RedFormat);D.minFilter=D.magFilter=THREE.LinearFilter;D.unpackAlignment=1;D.needsUpdate=true;
 // onde ripetibili: somma di sinusoidi con numeri interi
 const n=256,N=new Uint8Array(n*n*4),O=[];for(let i=0;i<34;i++){const a=(i*2.399)%6.283,f=2+((i*7)%19);O.push([Math.round(Math.cos(a)*f),Math.round(Math.sin(a)*f),i*1.7,1/Math.pow(f,1.05)])}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){let x=0,y=0,z=0;for(const[a,b,p,k]of O){const t=(a*i+b*j)/n*6.28318+p,c=Math.cos(t)*k;x+=a*c;y+=b*c;z+=Math.sin(t)*k}const o=(j*n+i)*4;N[o]=128+Math.max(-127,Math.min(127,x*15));N[o+1]=128+Math.max(-127,Math.min(127,y*15));N[o+2]=128+Math.max(-127,Math.min(127,z*45));N[o+3]=255}
 const T=new THREE.DataTexture(N,n,n,THREE.RGBAFormat);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.magFilter=THREE.LinearFilter;T.minFilter=THREE.LinearMipmapLinearFilter;T.generateMipmaps=true;T.anisotropy=q.lite?2:6;T.needsUpdate=true;
 const m=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true}),t={value:0};m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uD:{value:D},uO:{value:T},uB:{value:new THREE.Vector4(X0,Z0,1/(X1-X0),1/(Z1-Z0))},uT:t,uCr:buchi.c,nCr:buchi.n});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uD,uO;uniform vec4 uB,uCr[8];uniform int nCr;uniform float uT;varying vec3 vW;')
  .replace('#include <opaque_fragment>',`for(int i=0;i<8;i++){if(i>=nCr)break;if(distance(vW.xz,uCr[i].xy)<uCr[i].z*1.03)discard;}
{vec2 p=vW.xz,u=(p-uB.xy)*uB.zw;float di=length(vViewPosition),pr=20.;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float b=smoothstep(0.,.03,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));pr=mix(20.,texture2D(uD,u).r*12.75-2.,b);if(pr>10.)pr=20.;}
  vec3 a=texture2D(uO,p/31.+uT*vec2(.013,.021)).xyz-.5,b1=texture2D(uO,p.yx/83.+uT*vec2(-.011,.008)).xyz-.5,c=texture2D(uO,p/9.+uT*vec2(-.05,.035)).xyz-.5,e=texture2D(uO,p/420.+uT*.002).xyz-.5;
  float v1=1./(1.+di*di/90000.),v2=1./(1.+di*di/3600.);vec2 g=a.xy*.42*v1+b1.xy*.42*(.35+.65*v1)+c.xy*.3*v2+e.xy*.16;vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(cameraPosition-vW);if(dot(N,V)<.02)N=normalize(N+V*.1);
  float nv=max(dot(N,V),0.),fr=.02+.98*pow(1.-nv,5.);vec3 oz=vec3(.75,.82,.9);
#ifdef USE_FOG
  oz=fogColor;
#endif
  vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 cielo=mix(oz,oz*vec3(.32,.52,.9),smoothstep(0.,.55,R.y));float lu=dot(oz,vec3(.33));
  float pz=max(pr,0.);vec3 ac=mix(vec3(.10,.62,.60),vec3(.012,.20,.30),smoothstep(.3,6.5,pz));ac=mix(ac,vec3(.006,.085,.17),smoothstep(5.,14.,pz));ac*=lu*(.92+.5*(a.z+b1.z));ac+=vec3(.0,.10,.09)*lu*max(0.,a.z+c.z*.6)*2.;
  cielo=mix(cielo,oz*vec3(.42,.6,.88),.45);vec3 co=mix(ac,cielo,clamp(fr*.8,0.,.62));
#if NUM_DIR_LIGHTS>0
  vec3 L=inverseTransformDirection(directionalLights[0].direction,viewMatrix),H=normalize(L+V);float sp=pow(max(dot(N,H),0.),mix(700.,180.,1.-v1));co+=directionalLights[0].color*sp*1.1*step(0.,L.y);
#endif
  float on=sin(pz*5.2-uT*1.5+(a.z+b1.z)*5.),sc=smoothstep(1.5,.1,pz)*smoothstep(.25,.95,on+c.z*1.7)+smoothstep(.4,.0,pz+c.z*.45);sc+=smoothstep(.42,.56,a.z+b1.z*.8+c.z*.25)*.3*v1*v1;sc=clamp(sc,0.,1.);
  co=mix(co,vec3(lu*1.12),sc*.85);outgoingLight=co;diffuseColor.a=max(max(smoothstep(-.05,.35,pz)*mix(.42,.985,smoothstep(.2,4.5,pz)),fr),sc*.9)*smoothstep(-.25,.05,pr);}
  #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'mare';
 return{m,t}}
