import * as THREE from 'three';
import { noise, tau } from './pet-relief.js?v=2';

const maps=new Map(),materials=new WeakMap();
const clamp=x=>Math.max(0,Math.min(1,x));

// Long, curving filaments follow each sculpted lock, in addition to the
// short guard hairs on the skin. Both ends taper to avoid visible seams.
function strands(n,h,random){
  for(let j=0;j<794;j++){
    const x=n*random(),y=n*random(),bend=3.52*random(),l=n*(.14+.729*random());
    const lift=(random()-.42)*.58;
    for(let k=0;k<l;k++){
      const t=k/l,py=(Math.floor(y)+k)%n;
      const px=x+bend*Math.sin(t*3.74)+2.94*Math.sin(tau*(py+x*.213)/n);
      const a=Math.floor(px),f=px-a,m=lift*Math.sin(t*Math.PI)**.52;
      h[py*n+(a+n)%n]+=(1-f)*m;h[py*n+(a+1+n)%n]+=f*m;
      h[py*n+(a+2+n)%n]-=.37*m;
    }
  }
}

// Rounded, irregular cells of a nose or pad. Distances to the two nearest
// sites give darker channels between the little islands of polished skin.
function papillae(n,h,random){
  const count=21,cell=Array.from({length:count*count},()=>[.16+random()*.68,.16+random()*.68,.78+random()*.21]);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i*count/n,v=j*count/n,x=Math.floor(u),y=Math.floor(v);
    let a=4,b=4,gain=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const s=cell[(y+dy+count)%count*count+(x+dx+count)%count];
      const d=(x+dx+s[0]-u)**2+(y+dy+s[1]-v)**2;
      if(d<a){b=a;a=d;gain=s[2];}else b=Math.min(b,d);
    }
    h[j*n+i]=gain*(.45-.39*a-.52*Math.exp((a-b)*9))-.18+.084*(random()-.5);
  }
}

function tile(name){
  if(maps.has(name))return maps.get(name);
  const n=192,h=new Float32Array(n*n),data=new Uint8Array(n*n*4),hair=name==='wisps';
  (hair?strands:papillae)(n,h,noise(hair?43912:61324));
  const at=(i,j)=>h[(j+n)%n*n+(i+n)%n];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=(y*n+x)*4,value=at(x,y);
    data[k]=255*clamp(.5+value);
    data[k+1]=255*clamp(.5+.86*(at(x+1,y)-at(x-1,y)));
    data[k+2]=255*clamp(.5+.86*(at(x,y+1)-at(x,y-1)));
    data[k+3]=255*clamp(.5+.87*value);
  }
  const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
  t.name='ink-'+name;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.needsUpdate=true;maps.set(name,t);return t;
}

function addGrain(shader,name,scale,axis){
  const hair=name==='wisps',leather=name==='truffle';
  const uv=hair?'tuftFlow':axis==='x'?'vec2(position.z+.23*position.x,position.y-.34*position.x)*petScale':
    'vec2(position.x+.27*position.z,position.y-.46*position.z)*petScale';
  shader.uniforms.petGrain={value:tile(name)};
  if(leather)shader.uniforms.petScale={value:scale};
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec2 vPetUV;\n'+(hair?'attribute vec2 tuftFlow;':'uniform float petScale;'))
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvPetUV='+uv+';');
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nuniform sampler2D petGrain;\nvarying vec2 vPetUV;')
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec4 petDetail=(texture2D(petGrain,vPetUV)-0.5)*${hair?'step(.01,vPetUV.y)':'1.0'};
      diffuseColor.rgb*=1.0+${hair?'1.23':'.46'}*petDetail.r;`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-${hair?'.264':'.377'}*petDetail.a,.154,.95);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 petDx=dFdx(vViewPosition);
      vec3 petDy=dFdy(vViewPosition);
      vec3 petS=cross(petDy,normal),petT=cross(normal,petDx);
      vec3 petU=petS*dFdx(vPetUV.x)+petT*dFdy(vPetUV.x);
      vec3 petV=petS*dFdx(vPetUV.y)+petT*dFdy(vPetUV.y);
      float petLen=max(1e-9,max(dot(petU,petU),dot(petV,petV)));
      normal=normalize(normal+${hair?'.18':'.38'}*(petU*petDetail.g+petV*petDetail.b)*inversesqrt(petLen));`);
}

// Never alter a GLB's shared source material. The paw and the photoreal
// snouts have very different model units and need separate grain scales.
export function petFinish(base,g,motion,code){
  const fur=!!g.attributes.tuftFlow,eye=motion==='pet-eyes'||motion==='muse-eyes';
  const nose=motion==='pet-nose'||/^Nose($|_)/.test(base.name);
  const print=code==='paw';
  if(!fur&&!eye&&!nose&&!print)return base;
  const name=eye?'glaze':fur?'wisps':'truffle',axis=motion==='pet-nose'?'x':'z';
  let scale=1;
  if(nose||print){
    if(!g.boundingBox)g.computeBoundingBox();
    const bounds=g.boundingBox.getSize(new THREE.Vector3());
    scale=(print?4.27:1.32)/Math.max(.001,bounds.x,bounds.z);
  }
  if(!materials.has(base))materials.set(base,new Map());
  const set=materials.get(base),key=name+axis+scale.toFixed(3);
  if(set.has(key))return set.get(key);
  const mat=fur?base.clone():new THREE.MeshPhysicalMaterial({
    vertexColors:true,side:THREE.DoubleSide,metalness:0,
    roughness:eye?.174:print?.599:.374,clearcoat:eye?.624:print?.059:.315,clearcoatRoughness:.218
  });
  mat.name=base.name;
  if(!eye){
    const previousKey=base.customProgramCacheKey();
    mat.userData.petTexture=name;
    mat.onBeforeCompile=function(shader,renderer){
      if(fur)base.onBeforeCompile.call(this,shader,renderer);
      addGrain(shader,name,scale,axis);
    };
    mat.customProgramCacheKey=()=>(fur?previousKey:'pet')+'-'+key;
  }
  set.set(key,mat);return mat;
}
