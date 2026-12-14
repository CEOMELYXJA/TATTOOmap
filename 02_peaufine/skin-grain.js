import * as THREE from 'three';

// One repeatable height field for irregular skin pores, one for the tighter
// ridges of hands and knuckles. Only create a field when a matching work loads.
const textures=new Map(),size=192,tau=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));
function relief(ridges){
  if(textures.has(ridges))return textures.get(ridges);
  const heights=new Float32Array(size*size),bytes=new Uint8Array(size*size*4);
  let state=314159;
  const rnd=()=>{state=Math.imul(state,1664525)+1013904223|0;return (state>>>0)/4294967296;};
  const cells=Array.from({length:16*12},()=>[.12+rnd()*.76,.15+rnd()*.70,rnd()]);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=i/size,v=j/size;
    const x=16*u+.23*Math.sin(tau*v*3+.74*Math.sin(tau*u));
    const y=12*v+.35*Math.sin(tau*u*2+.35*Math.sin(tau*v*3));
    const noise=rnd()-.5;
    let first=10,second=10,speck=0;
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
      const ix=Math.floor(x)+a,iy=Math.floor(y)+b;
      const [dx,dy,spot]=cells[(ix+16)%16+16*((iy+12)%12)];
      const d=(ix+dx-x)**2+(iy+dy-y)**2;
      if(d<first){second=first;first=d;speck=spot;}
      else if(d<second)second=d;
    }
    const pore=Math.exp(-66*first)*speck;
    const crease=Math.exp(-17*(second-first));
    const arc=.43*Math.sin(tau*u+.36*Math.sin(tau*v))+.09*Math.sin(tau*(2*u+v));
    const line=.5+.5*Math.cos(tau*(21*v+3*arc+.032*Math.cos(7*tau*u)));
    heights[i+j*size]=ridges?.34+.41*line-.14*pore-.10*crease+.073*noise:
      .52+.055*speck-.43*pore-.142*crease+.048*line+.094*noise;
  }
  const h=(x,y)=>heights[(x+size)%size+size*((y+size)%size)];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const off=(x+size*y)*4;
    bytes[off]=clamp(.5+h(x-1,y)-h(x+1,y))*255;
    bytes[off+1]=clamp(.5+h(x,y-1)-h(x,y+1))*255;
    bytes[off+2]=clamp(h(x,y))*255;
    bytes[off+3]=255;
  }
  const texture=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
  texture.name=ridges?'Fingerprint ridges':'Pores and fine creases';
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
  textures.set(ridges,texture);
  return texture;
}

export function skinFinish(material,region){
  if(!region)return;
  const ridges=region==='hand'||region==='knuckle',primate=region==='ape'||region==='knuckle';
  const layer=relief(ridges),previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.uniforms.poreField={value:layer};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vPores;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 surfacePoint=${primate?'position.zyx':'position.xyz'};
        vPores=vec3(surfacePoint.x+.48*surfacePoint.z,surfacePoint.y-.31*surfacePoint.z,position.y);`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform sampler2D poreField;
        varying vec3 vPores;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float reliefWeight=(1.-smoothstep(3.6,10.,length(vViewPosition)))*
          ${region==='knuckle'?'(1.-smoothstep(.26,.43,vPores.z))':'1.'};
        vec3 skinRelief=texture2D(poreField,vPores.xy*${ridges?'4.7':primate?'4.3':'3.25'}).rgb;
        diffuseColor.rgb*=1.+reliefWeight*(skinRelief.b-.5)*${primate?'.63':'.39'};`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.19*reliefWeight*(skinRelief.b-.47),.32,.97);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 poreX=dFdx(-vViewPosition),poreY=dFdy(-vViewPosition);
        vec2 slopeX=dFdx(vPores.xy),slopeY=dFdy(vPores.xy);
        vec3 poreU=poreX*slopeY.y-poreY*slopeX.y;
        vec3 poreV=poreY*slopeX.x-poreX*slopeY.x;
        float invBasis=inversesqrt(max(1e-17,max(dot(poreU,poreU),dot(poreV,poreV))));
        vec2 slope=skinRelief.rg-vec2(.5);
        normal=normalize(normal+reliefWeight*invBasis*(poreU*slope.x+poreV*slope.y)*.48);`);
  };
  material.customProgramCacheKey=()=>key+'-epidermis-'+region;
}
