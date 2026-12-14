import * as THREE from 'three';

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
  b.add(g,origin,unit,ink);
  for(let i=0;i<faces.length;i++)colors[faces[i]].toArray(b.colors,offset+3*i);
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
  const start=fin?.15:-.22;
  const width=fin?.40:1.78,pieces=fin?3:9;
  const wave=(t,v)=>{
    const lane=(index+v)/pieces;
    const angle=(fin?.32:-.54)+lane*width+.125*Math.sin(5*t+offset)*t;
    const reach=(fin?.72:1.07)*(1+.078*Math.cos(index*2.7)+.05*Math.sin(v*Math.PI));
    const length=t*reach;
    const fold=Math.sin(v*Math.PI)*Math.sin(t*Math.PI);
    const x=start-length*Math.cos(angle)-.06*t*Math.sin(t*7+offset);
    const y=(fin?1.18:1.05)-length*Math.sin(angle)-.16*t*t+.03*Math.cos(v*4+index)*t;
    const z=side*(.108+.27*t)+(.048+.13*t)*Math.sin(t*6.4+offset)*t+.072*fold;
    return [x,y,z];
  };
  const base=new THREE.Color(palette[(index+(fin?1:0))%palette.length]);
  const rim=new THREE.Color('#e9ccdb'),vein=new THREE.Color('#453c63');
  patch(b,24,8,wave,(t,v)=>{
    const pigment=base.clone().lerp(rim,.10+.29*t*t+.1*Math.sin(Math.PI*v));
    const line=.57*(Math.abs(2*v-1)**5)+.28*Math.exp(-((v-.36)**2)*260);
    return pigment.lerp(vein,line).multiplyScalar(.86+.14*Math.sin(7*t+offset));
  });
  const edge=[];
  for(let j=0;j<=10;j++)edge.push(wave(j/10,.025));
  b.path(edge,.005,ink);
  if(!fin&&(index===0||index===3||index===7)){
    const [x,y,z]=wave(1,.12),s=index===0?1:-1;
    b.path([[x,y,z],[x-.073,y+.063*s,z+.015],[x-.164,y+.044*s,z+.043],
      [x-.178,y-.044*s,z+.061],[x-.113,y-.069*s,z+.071],[x-.108,y-.031*s,z+.071]],.007,ink);
  }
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
  for(let i=0;i<5;i++){
    b.path([[.23,1.504,0],[.135-i*.015,1.616-i*.018,.022],[-.018-i*.036,1.603-i*.024,.041],
      [-.094-i*.034,1.664-i*.015,.072]],.011,i%2?ink:'#a382a7');
  }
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
