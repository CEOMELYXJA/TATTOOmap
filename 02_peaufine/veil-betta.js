import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

// Wix 2026-074. The blue head and rose-striped veil share a continuous
// swimming wave. Tail lobes use overlapping, curled surfaces, not cards.
const tau=Math.PI*2,origin=[0,0,0],unit=[1,1,1],ink='#332e49';
const current={value:0};
const palette=['#699bad','#cf7997','#86b7c7','#8f7fae','#c66789','#66a0b8','#9c88b1','#78aab9','#b76791'];

function patch(b,rows,cols,point,paint){
  const g=new THREE.BufferGeometry(),p=[],faces=[],colors=[];
  for(let r=0;r<=rows;r++)for(let j=0;j<=cols;j++){
    const t=r/rows,u=j/cols;
    p.push(...point(t,u));
    colors.push(paint(t,u));
    if(r===rows||j===cols)continue;
    const i=r*(cols+1)+j,k=i+cols+1;
    faces.push(i,k,i+1,k,k+1,i+1);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(faces);g.computeVertexNormals();
  const offset=b.colors.length;
  g.userData.constantTint=true;
  b.add(g,origin,unit,ink);
  for(let i=0;i<colors.length;i++)colors[i].toArray(b.colors,offset+3*i);
}

function body(t,a,raise=0){
  const taper=Math.pow(Math.max(0,Math.sin(t*Math.PI)),.67)*(.66+.55*t);
  const h=.203*taper+.046*(1-t);
  return [-.27+.98*t,1.05+.38*t+.053*Math.sin(t*Math.PI)+(h+raise)*Math.cos(a),
    (.146*taper+.033*(1-t)+raise)*Math.sin(a)];
}

function veil(b,index,side=0){
  const fin=side!==0;
  const offset=fin?index*1.07:.62*index;
  const start=fin?.15:-.235;
  const width=fin?.42:1.78,pieces=fin?3:9;
  const wave=(t,v)=>{
    const u=v-.5,tip=THREE.MathUtils.smoothstep(t,.71,1);
    const fringe=.71*Math.sin(5.1*index+5.61*v)+.29*Math.sin(13.07*v+offset);
    const breadth=(fin?.97:1.23)+.204*Math.sin(t*Math.PI)-.529*tip;
    const lane=(index+.5+u*breadth)/pieces;
    const angle=(fin?.32:-.54)+lane*width+.119*Math.sin(5*t+offset)*t
      +.049*tip*Math.cos(offset+2.9*v);
    const round=Math.sin(v*Math.PI);
    const reach=(fin?.742:1.084)*(1+.092*Math.cos(index*2.7)+.094*tip*round+.029*tip*fringe);
    const length=t*reach;
    const fold=round*Math.sin(t*Math.PI),pleat=Math.cos(Math.PI*(v*6+.36*Math.sin(7*t+offset)));
    const x=start-length*Math.cos(angle)-.06*t*Math.sin(t*7+offset);
    const y=(fin?1.18:1.05)-length*Math.sin(angle)-.16*t*t+.027*Math.cos(v*4+index)*t;
    const z=side*(.108+.27*t)+(.048+.135*t)*Math.sin(t*6.4+offset)*t+.062*fold
      +.037*tip*fringe+.014*pleat*t+.022*u*t*t;
    return [x,y,z];
  };
  const base=new THREE.Color(palette[(index+(fin?1:0))%palette.length]);
  const rim=new THREE.Color('#f4d4de'),vein=new THREE.Color('#403669');
  const rows=fin?22:30,cols=fin?10:16;
  patch(b,rows,cols,wave,(t,v)=>{
    const fringe=THREE.MathUtils.smoothstep(t,.77,1);
    const pigment=base.clone().lerp(rim,.067+.415*fringe+.1*Math.sin(Math.PI*v));
    const line=.57*(Math.abs(2*v-1)**5)+.34*Math.exp(-((v-.39)**2)*260);
    const fibre=Math.cos(v*tau*4+.74*Math.sin(t*7.11+index));
    return pigment.lerp(vein,line).multiplyScalar(.83+.14*Math.sin(7*t+offset)+.137*fibre);
  });
  const lace=new Relief();
  // The pale rays fork on the fold and follow both curled lip and tip.
  const trace=(count,at,tone)=>{
    const points=Array.from({length:count+1},(_,i)=>at(i/count));
    lace.branch(points,tone,count,5);
  };
  trace(rows,t=>[...wave(t,.022),.0057-.0042*t],ink);
  trace(rows,t=>[...wave(t,.975),.0035-.0026*t],'#60527b');
  trace(cols,t=>[...wave(1,t),.0026],'#f3cbe0');
  for(const d of [-1,1]){
    trace(rows,t=>[...wave(t,.48+d*(.08+.31*t**1.5)),.0029-.0017*t],d<0?'#484164':'#d9cee1');
    if(!fin)trace(18,t=>[...wave(.37+.63*t,.48+d*(.151+.048*t)),.0026-.0018*t],'#f1c7dc');
  }
  if(!fin&&(index===0||index===3||index===7)){
    const [x,y,z]=wave(1,.12),s=index===0?1:-1;
    lace.branch([[x,y,z,.005],[x-.073,y+.063*s,z+.015,.005],[x-.164,y+.044*s,z+.043,.004],
      [x-.178,y-.044*s,z+.061,.003],[x-.113,y-.069*s,z+.071,.002],[x-.108,y-.031*s,z+.071,.0005]],ink,19,5);
  }
  lace.finish(b);
}

export function buildVeilBetta(b){
  const first=b.positions.length;
  const back=new THREE.Color('#427393'),belly=new THREE.Color('#b7ccd6');
  patch(b,34,40,(t,u)=>body(t,tau*u),(t,u)=>back.clone().lerp(belly,.41-.34*Math.cos(tau*u)+.13*t));
  // Staggered scale fans follow the widening body. Their outer lip is
  // lifted slightly to catch light above the darker crescent underneath.
  for(let j=0;j<12;j++)for(let i=0;i<17;i++){
    const a=(i+.5*(j%2))*tau/17,t=.045+.052*j;
    patch(b,3,6,(d,v)=>{
      const f=(v-.5)*.43;
      const r=.071*d*Math.cos(f*5.1);
      return body(t+.049-r,a+f,.002+.007*d*d);
    },(d,v)=>new THREE.Color('#7eb9c4').lerp(new THREE.Color('#38476b'),d**5*.83)
        .multiplyScalar(.79+.18*Math.sin(i*17+j)+.23*Math.sin(v*Math.PI)));
  }
  for(const span of b.spans)span.surface='betta';
  for(const s of [-1,1]){
    const eye=[.51,1.46,s*.146];
    b.ball(eye,[.07,.071,.028],ink);
    b.ball([.51,1.46,s*.162],[.060,.062,.027],'#8fa3a3');
    b.ball([.52,1.46,s*.18],[.044,.047,.023],'#25263a');
    b.ball([.538,1.486,s*.200],[.014,.013,.006],'#f3f1e0');
    b.path([[.404,1.515,s*.105],[.354,1.41,s*.165],[.397,1.30,s*.144],[.47,1.258,s*.091]],.009,ink);
    b.path([[.702,1.432,s*.016],[.66,1.413,s*.062],[.63,1.402,s*.078]],.007,ink);
    for(let i=0;i<3;i++)veil(b,i,s);
  }
  for(let i=0;i<9;i++)veil(b,i);
  // A pleated dorsal web joins the five coloured spines to the back.
  const plume=(t,u)=>{
    const p=body(.584-.405*u,0,-.013),a=Math.PI*u;
    const crest=.047*Math.sin(a*1.24)+.023*Math.cos(8*a)+.017*Math.sin(13*a);
    const x=.114-.489*u-.12*t*Math.sin(a);
    const y=1.587+.036*u+crest;
    return [p[0]*(1-t)+x*t,p[1]*(1-t)+y*t+.063*t*(1-t),
      .078*t*Math.sin(5*u+3.9*t)+.016*Math.sin(8*a)*t];
  };
  const plumeDark=new THREE.Color('#604976'),plumeLight=new THREE.Color('#f1b1c6');
  patch(b,17,32,plume,(t,u)=>plumeDark.clone().lerp(plumeLight,
    .28+.18*Math.sin(8*Math.PI*u)+.41*t**3));
  const crest=new Relief();
  for(let i=0;i<5;i++){
    const spine=[];
    for(let j=0;j<=17;j++){
      const t=j/17;
      spine.push([...plume(t,i/4),.007-.005*t]);
    }
    crest.branch(spine,i%2?ink:'#ac7996',17,5);
  }
  crest.finish(b);
  for(let j=first+1;j<b.positions.length;j+=3)b.positions[j]+=.52;
}

export function swimMaterial(base){
  const mat=base.clone();
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-veil1';
  mat.onBeforeCompile=function(shader,renderer){
    base.onBeforeCompile.call(this,shader,renderer);
    shader.uniforms.currentTime=current;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float currentTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float trailing=smoothstep(-.55,1.52,-position.x);
        float swell=currentTime*3.2+position.x*3.6+.65*position.y;
        transformed.z+=trailing*(.19*sin(swell)+.047*sin(swell*1.7+position.y*4.0));
        transformed.y+=.062*trailing*sin(.78*swell);`);
  };
  return mat;
}
export function swimVeil(time){current.value=time;}
