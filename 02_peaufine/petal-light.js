import * as THREE from 'three';

// Carry shell coordinates through indexing. The stem, sepals and anthers
// remain unmasked in the same draw call.
export function mapPetals(geometry,spans){
  const coords=new Uint8Array(geometry.attributes.position.count*4);
  for(const span of spans){
    if(!span.petal)continue;
    const phase=Math.round((span.turn-Math.floor(span.turn))*255);
    for(let i=0;i<span.length;i++){
      const src=span.index.getX(i),n=span.start+i;
      const out=4*(geometry.index?geometry.index.getX(n):n);
      coords[out]=Math.round(span.petal.getX(src)*255);
      coords[out+1]=Math.round(span.petal.getY(src)*255);
      coords[out+2]=Math.round(span.petal.getZ(src)*255);
      coords[out+3]=phase;
    }
  }
  geometry.setAttribute('petalCoord',new THREE.BufferAttribute(coords,4,true));
}

// Fine fibres fan out along the curved petals. Pollen grains have distinct
// diameters and a softly lit edge. Both maps are shared by every flower.
function makeMaps(){
  const size=256,tau=2*Math.PI;
  const fibres=new Uint8Array(size*size),pollen=new Uint8Array(size*size);
  let seed=7143;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size;
    const arc=u+.011*Math.sin(tau*(3*u+v))+.003*Math.sin(tau*(7*u-2*v));
    const rib=Math.cos(tau*13*arc+1.4*Math.sin(tau*(3*u+v)));
    const filament=Math.sin(tau*47*arc+1.6*Math.cos(tau*(8*u+v)));
    const grain=.46*filament+.23*Math.sin(tau*(71*arc+v))+.31*rand()-.155;
    fibres[y*size+x]=Math.round(124+55*grain+47*Math.max(0,rib)**5+22*rib);
  }
  for(let i=0;i<560;i++){
    const cx=Math.floor(rand()*size),cy=Math.floor(rand()*size);
    const radius=.8+1.9*rand(),light=.48+.52*rand();
    for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){
      const d=(x*x+y*y)/(radius*radius);
      if(d>1)continue;
      const k=(cy+y+size)%size*size+(cx+x+size)%size;
      pollen[k]=Math.max(pollen[k],Math.round(255*light*Math.sqrt(1-d)*(.84-.16*y/radius)));
    }
  }
  function map(data,name){
    const tex=new THREE.DataTexture(data,size,size,THREE.RedFormat);
    tex.name=name;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.magFilter=THREE.LinearFilter;
    tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;tex.needsUpdate=true;
    return {value:tex};
  }
  return {petalFilaments:map(fibres,'petal-filaments'),petalPollen:map(pollen,'petal-pollen')};
}

let maps;
const cache=new WeakMap();
export function petalFinish(base){
  if(cache.has(base))return cache.get(base);
  maps??=makeMaps();
  const mat=base.clone();
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-petals-1';
  mat.onBeforeCompile=function(shader,renderer){
    base.onBeforeCompile.call(this,shader,renderer);
    Object.assign(shader.uniforms,maps);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute vec4 petalCoord;
        varying vec4 vPetal;`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPetal=petalCoord;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec4 vPetal;
        uniform sampler2D petalFilaments;
        uniform sampler2D petalPollen;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float tissue=vPetal.z;
        vec2 veinUV=vec2(vPetal.x+vPetal.w,vPetal.y*.72);
        float fibre=(texture2D(petalFilaments,veinUV).r-.5)*tissue;
        float dust=texture2D(petalPollen,vPetal.xy+vec2(vPetal.w,-vPetal.w)).r
          *tissue*(1.0-smoothstep(.23,.78,vPetal.y));
        diffuseColor.rgb*=1.0+.55*fibre;
        diffuseColor.rgb=mix(diffuseColor.rgb,sqrt(max(diffuseColor.rgb,vec3(0.0))),dust*.85);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.24*fibre+.14*dust,.28,.98);`)
      .replace('#include <opaque_fragment>',`
        // Thin tissue transmits the key light, keeping monochrome pigment neutral.
        float transmittedPetal=0.0;
        #if NUM_DIR_LIGHTS > 0
          transmittedPetal=max(0.0,-dot(normal,directionalLights[0].direction));
        #endif
        float thin=tissue*(.14+.86*smoothstep(.30,1.0,vPetal.y));
        outgoingLight+=diffuseColor.rgb*thin*(.12+.52*transmittedPetal)*(1.0+fibre);
        #include <opaque_fragment>`);
  };
  cache.set(base,mat);
  return mat;
}
