// Rossa dei Borghi — precipitazioni procedurali con una sola THREE.Points.
// qualita: alta/media/leggera. pioggia/neve/nebbia: 0..1, vento: -1..1
// oppure {x,z} con componenti -1..1. dt in secondi, posizioneCamera in metri.
// Aggiungere oggetto alla scena una volta; aggiornare ogni frame.
// nebbia attenua le particelle: Claudio integra nebbia scena tramite
// oggetto.userData.nebbia (0..1), senza modificare autonomamente scene.fog.
const LIMITI={alta:4000,media:1500,leggera:600};
const clamp=(v,min=0,max=1)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):min;
const wrap=(v,min,max)=>((v-min)%(max-min)+(max-min))%(max-min)+min;
export function creaMeteo(THREE,qualita='media'){
 const max=LIMITI[qualita]??LIMITI.media;
 const H=12,W=17,YMIN=-5,YMAX=H; // volume più raccolto: stesse gocce, molto più fitte
 const pos=new Float32Array(max*3),tipi=new Float32Array(max),varia=new Float32Array(max);
 let seed=76211;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function nuovo(i){pos[i*3]=(rnd()-.5)*W*2;pos[i*3+1]=YMIN+rnd()*(YMAX-YMIN);pos[i*3+2]=(rnd()-.5)*W*2;varia[i]=rnd();}
 for(let i=0;i<max;i++)nuovo(i);
 const geometria=new THREE.BufferGeometry();
 const pa=new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage);
 const ta=new THREE.BufferAttribute(tipi,1).setUsage(THREE.DynamicDrawUsage);
 geometria.setAttribute('position',pa);geometria.setAttribute('aTipo',ta);
 geometria.setAttribute('aVaria',new THREE.BufferAttribute(varia,1));
 geometria.setDrawRange(0,0);
 const uniforms={uNebbia:{value:0},uSchermo:{value:720},uVento:{value:0},uIntensita:{value:0}};
 const materiale=new THREE.ShaderMaterial({
  uniforms,
  vertexShader:`
    attribute float aTipo;
    attribute float aVaria;
    uniform float uSchermo;
    varying float vTipo;
    varying float vVaria;
    varying float vDist;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.0);
      float depth=max(1.0,-mv.z);
      float dim=mix(0.95,0.13,aTipo)*(0.72+0.65*aVaria);
      gl_PointSize=clamp(dim*uSchermo/depth,2.0,mix(150.0,22.0,aTipo));
      gl_Position=projectionMatrix*mv;
      vTipo=aTipo;vVaria=aVaria;vDist=length(mv.xyz);
    }`,
  fragmentShader:`
    uniform float uNebbia;
    uniform float uVento;
    uniform float uIntensita;
    varying float vTipo;
    varying float vVaria;
    varying float vDist;
    void main(){
      vec2 p=gl_PointCoord-vec2(0.5);
      float alpha;
      vec3 color;
      if(vTipo<0.5){
        float x=p.x+p.y*uVento*0.35;
        float core=1.0-smoothstep(0.004,0.017,abs(x));
        float ends=1.0-smoothstep(0.15,0.49,abs(p.y));
        alpha=core*ends*0.55;
        color=vec3(0.70,0.82,0.93);
      }else{
        float d=length(p);
        alpha=(1.0-smoothstep(0.12,0.48,d))*0.85;
        color=vec3(0.94,0.97,1.0);
      }
      float distFade=(1.0-smoothstep(12.0,24.0,vDist))*smoothstep(0.6,2.0,vDist);
      float fog=exp(-uNebbia*vDist*0.035);
      alpha*=distFade*fog*(0.5+0.5*uIntensita)*(0.7+0.3*vVaria);
      if(alpha<0.015)discard;
      gl_FragColor=vec4(color,alpha);
    }`,
  transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending
 });
 const oggetto=new THREE.Points(geometria,materiale);
 oggetto.name='Meteo procedurale';oggetto.frustumCulled=false;oggetto.visible=false;
 oggetto.userData.nebbia=0;
 const dim=new THREE.Vector2();
 oggetto.onBeforeRender=(renderer)=>{renderer.getDrawingBufferSize(dim);uniforms.uSchermo.value=Math.max(1,dim.y);};
 let stato={pioggia:0,neve:0,nebbia:0,vento:0},n=0,nRain=0,wx=0,wz=0,hasCamera=false,cx=0,cy=0,cz=0,elapsed=0;
 function imposta(v={}){
   if(!v||typeof v!=='object')return;
   for(const k of ['pioggia','neve','nebbia'])if(k in v)stato[k]=clamp(v[k]);
   if('vento'in v)stato.vento=v.vento;
   const w=stato.vento;
   if(w&&typeof w==='object'){wx=clamp(w.x,-1,1);wz=clamp(w.z,-1,1);if(!Number.isFinite(w.x))wx=0;if(!Number.isFinite(w.z))wz=0;}
   else{wx=Number.isFinite(w)?clamp(w,-1,1):0;wz=wx*.3;}
   const sum=stato.pioggia+stato.neve;
   n=Math.round(max*Math.min(1,sum));
   nRain=sum>0?Math.round(n*stato.pioggia/sum):0;
   for(let i=0;i<n;i++)tipi[i]=i<nRain?0:1;
   ta.needsUpdate=true;geometria.setDrawRange(0,n);oggetto.visible=n>0;
   uniforms.uNebbia.value=stato.nebbia;oggetto.userData.nebbia=stato.nebbia;
   uniforms.uVento.value=wx;uniforms.uIntensita.value=Math.min(1,sum);
 }
 function aggiorna(dt,position){
   if(!Number.isFinite(dt)||dt<0||!position||![position.x,position.y,position.z].every(Number.isFinite))return;
   const x=position.x,y=position.y,z=position.z;
   const dx=hasCamera?x-cx:0,dy=hasCamera?y-cy:0,dz=hasCamera?z-cz:0;
   cx=x;cy=y;cz=z;hasCamera=true;oggetto.position.set(x,y,z);
   if(!n)return;
   const step=Math.min(dt,.25);elapsed=(elapsed+step)%3600;
   for(let i=0;i<n;i++){
     const j=i*3,flake=tipi[i]===1,phase=varia[i]*6.283;
     const fall=flake?1.6+varia[i]*1.3:17+varia[i]*9;
     const sway=flake?Math.sin(elapsed*1.1+phase)*1.2:0;
     pos[j]=wrap(pos[j]-dx+(wx*(flake?4:8)+sway)*step,-W,W);
     pos[j+1]=wrap(pos[j+1]-dy-fall*step,YMIN,YMAX);
     pos[j+2]=wrap(pos[j+2]-dz+(wz*(flake?4:8)+(flake?Math.cos(elapsed+phase)*.7:0))*step,-W,W);
   }
   pa.needsUpdate=true;
 }
 // Risorse esplicitamente eliminabili quando si smonta il gioco.
 oggetto.userData.dispose=()=>{geometria.dispose();materiale.dispose();oggetto.visible=false;};
 return {oggetto,imposta,aggiorna};
}

