import * as THREE from 'three';

const seaTime={value:0},maps=new Map(),size=192,tau=2*Math.PI;
const frac=x=>x-Math.floor(x),limit=x=>Math.min(1,Math.max(0,x));
export function moveTides(t){seaTime.value=t;}

// A cellular pigment field and a branching network of radial canals.
// RGB carries height, pigment and pearlescence. Alpha holds the copper
// flecks of the octopus or the optical thickness of the medusa bell.
function tideMap(kind){
  if(maps.has(kind))return maps.get(kind);
  const bytes=new Uint8Array(size*size*4);
  let seed=77777;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const spots=Array.from({length:144},()=>[rnd()*.66+.17,rnd()*.66+.17,.12+.224*rnd(),rnd()]);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=4*(x+y*size),noise=rnd()-.5;
    let height,tone,sheen,layer;
    if(kind==='octopus'){
      const p=u*12+.12*Math.sin(tau*v*4),q=v*12+.105*Math.cos(tau*u*3);
      let best=50,pigment=0;
      for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
        const a=Math.floor(p)+ox,b=Math.floor(q)+oy;
        const [dx,dy,r,pig]=spots[(a+12)%12+12*((b+12)%12)];
        const dist=((p-a-dx)**2+(q-b-dy)**2)/(r*r);
        if(dist<best){best=dist;pigment=pig;}
      }
      const dot=Math.exp(-1.35*best),ring=Math.exp(-3.5*(best-1.15)**2);
      height=.40+.45*dot-.12*ring+.064*noise;
      tone=.52+dot*(pigment-.64)*1.74+.14*ring+.093*noise;
      sheen=.12+.56*ring+.24*dot;
      layer=ring*(.25+.75*pigment)+.175*dot;
    }else{
      const wave=frac(u+.029*Math.sin(v*tau*2)+.012*Math.sin(v*tau*5));
      const branch=.29*Math.sin(v*Math.PI)**2;
      const ridge=Math.min(wave,1-wave);
      const vein=Math.exp(-ridge*ridge*815);
      const forks=Math.exp(-2400*(ridge-branch)**2);
      const fibres=.5+.5*Math.cos(tau*(wave*9+.21*Math.sin(v*tau*3)));
      height=.36+.33*vein+.19*forks+.07*fibres;
      tone=.46+.30*vein+.29*forks+.077*fibres;
      sheen=.23+.28*vein+.22*forks+.22*fibres+.063*noise;
      layer=.14+.43*vein+.29*forks+.16*fibres+.072*noise;
    }
    bytes[i]=255*limit(height);bytes[i+1]=255*limit(tone);
    bytes[i+2]=255*limit(sheen);bytes[i+3]=255*limit(layer);
  }
  const tex=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
  tex.name=kind==='octopus'?'Chromatophores':'Radial canals';
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;maps.set(kind,tex);
  return tex;
}

export function tideFinish(mat,kind){
  if(!kind)return;
  const octopus=kind==='octopus',glass=kind==='medusa-glass';
  const map=tideMap(octopus?'octopus':'jellyfish');
  const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.roughness=octopus?.55:.36;
  if(mat.isMeshPhysicalMaterial){mat.clearcoat=octopus?.074:.23;mat.clearcoatRoughness=.28;}
  if(glass){
    mat.transparent=true;mat.depthWrite=false;mat.forceSinglePass=true;
    mat.side=THREE.FrontSide;mat.roughness=.233;mat.clearcoat=.45;
  }
  mat.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.uniforms.uTideTime=seaTime;shader.uniforms.uTideMap={value:map};
    const movement=octopus?`
      float current=uTideTime*1.41+tidalArm.y;
      float bend=tidalArm.x;
      transformed.x+=bend*(.083*sin(current+position.y*2.32)+.027*sin(2.3*current-position.x));
      transformed.y+=bend*.059*cos(current*1.33+position.x*2.04);
      transformed.z+=bend*.134*sin(current*.89+position.y*2.6);
      vTidePoint=position;
    `:`
      float pulse=sin(uTideTime*2.5-.38*position.y);
      float bell=smoothstep(1.13,1.63,position.y);
      float trail=1.-smoothstep(-1.,1.56,position.y);
      transformed.xz*=1.+.072*bell*pulse;
      transformed.y+=.051*pulse*bell*(1.96-position.y)+.029*sin(uTideTime*2.5-.67*position.y);
      transformed.x+=trail*(.183*sin(uTideTime*1.45+2.93*position.y+1.7*position.z)
        +.068*sin(uTideTime*1.12+3.21*position.x));
      transformed.z+=trail*.116*cos(uTideTime*1.24+1.94*position.y+1.61*position.x);
      vTidePoint=position;
    `;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        uniform float uTideTime;
        ${octopus?'attribute vec2 tidalArm;':''}
        varying vec3 vTidePoint;`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+movement);
    const coords=octopus?`
      vec2 tideUV=vec2(vTidePoint.x+.51*vTidePoint.z,vTidePoint.y-.64*vTidePoint.z)*1.69;
    `:`
      vec2 radial=vec2(vTidePoint.x/.67,vTidePoint.z/.59);
      float azimuth=atan(radial.y,radial.x+.00001)*1.27323954;
      vec2 tideUV=vec2(azimuth,(vTidePoint.y-1.56)*.97);
    `;
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vTidePoint;
        uniform sampler2D uTideMap;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        ${coords}
        vec4 tideTex=texture2D(uTideMap,tideUV);
        float tideClose=1.-smoothstep(4.5,12.5,length(vViewPosition));
        diffuseColor.rgb*=1.+(tideTex.g-.5)*tideClose*${octopus?'1.23':'.76'};
        ${octopus?`diffuseColor.rgb*=1.+vec3(.21,.054,-.085)*tideTex.a*tideClose;`:''}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 tx=dFdx(-vViewPosition),ty=dFdy(-vViewPosition);
        vec3 px=cross(ty,normal),py=cross(normal,tx);
        float detTide=dot(tx,px);
        vec3 tideSlope=dFdx(tideTex.r)*px+dFdy(tideTex.r)*py;
        normal=normalize(normal-.00189*tideClose*sign(detTide)*tideSlope/max(.0000001,abs(detTide)));`)
      .replace('#include <opaque_fragment>',`float tideEdge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        outgoingLight+=${octopus?'vec3(.12,.091,.08)':'vec3(.46,.24,.29)'}*
          (.15+tideEdge*tideEdge)*(.19+tideTex.b)*tideClose;
        ${glass?`
          float tideSkirt=1.-smoothstep(1.565,1.825,vTidePoint.y);
          float bellThickness=clamp(.33+.34*tideTex.a+.39*tideEdge+.35*tideSkirt,.36,.94);
          diffuseColor.a*=mix(.87,bellThickness,tideClose);
          outgoingLight+=vec3(.104,.049,.042)*tideTex.a*tideClose;
        `:''}
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>key+'-tide2-'+kind;
}
