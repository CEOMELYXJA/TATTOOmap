import * as THREE from 'three';

// Select a stable mix of growth habits without consuming the scene's random
// sequence. Changing tree species must never move a shrub, tree or tattoo.
export const treeKinds=[
  {name:'broadleaf',girth:1.09,reach:1.13,base:.19,taper:.29,lift:.36,leaf:[1.13,1,1.09],tone:0xfff8cf},
  {name:'birch',girth:.73,reach:.83,base:.23,taper:.18,lift:.68,leaf:[.92,1.21,.95],tone:0xdcffa3},
  {name:'fir',girth:.94,reach:1.17,base:.16,taper:.78,lift:-.07,leaf:[1.22,.97,1.15],tone:0x95cdae},
  {name:'willow',girth:1.03,reach:1.21,base:.28,taper:.44,lift:.17,leaf:[.95,1.62,.91],tone:0xdde69a}
];
export function treeKind(x,z) {
  const n=Math.sin(x*12.9898+z*78.233)*43758.5453;
  const t=n-Math.floor(n);
  return t<.33?0:t<.56?1:t<.84?2:3;
}
export function treeBranch(p,i,kind) {
  const species=treeKinds[kind];
  const jitter=Math.sin(p.x*17.17+p.z*1.19+i*8.32);
  const level=THREE.MathUtils.clamp(((i%6)+.42*jitter)/5,0,1);
  const angle=p.rot+i*2.399963+.17*Math.sin(i*7+p.x);
  const height=Math.max(3.85,p.sy*(species.base+(.89-species.base)*level));
  const span=5.3*p.sx*species.reach*(1-species.taper*level)*(.94+.1*Math.sin(i*3+p.z));
  const lift=span*(species.lift+.10*Math.sin(i*4.35)+.10*level);
  const direction=new THREE.Vector3(Math.cos(angle)*span,lift,Math.sin(angle)*span);
  return {angle,height,direction};
}

// Two small seamless bark maps. Silver birch carries horizontal lenticels,
// while fir has layered rusty ridges running up the trunk.
function barkMap(birch){
  const w=128,h=256,pixels=new Uint8Array(w*h*4);
  const tau=2*Math.PI;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const u=x/w*tau,v=y/h*tau,i=(y*w+x)*4;
    const grain=Math.sin(29*u+47*v)*Math.sin(17*u-91*v);
    const scar=Math.sin(31*v+.7*Math.sin(2*u+v)+.34*Math.sin(6*u-v));
    const slit=Math.sin(6*u+4*v)+Math.sin(3*u-9*v);
    const warp=.064*Math.sin(4*v+2*u)+.032*Math.sin(10*v-5*u);
    const ridges=Math.abs(Math.sin(12*(u+warp)))**.47;
    const value=birch?.81+.05*grain+.04*scar-.11*Math.sin(3*u+v)-(scar>.78 && slit>.7?.55:0):
      .36+.51*ridges+.09*Math.sin(22*u+4*v)+.085*grain;
    const c=THREE.MathUtils.clamp(value,0,1);
    pixels[i]=Math.round(c*(birch?239:141));pixels[i+1]=Math.round(c*(birch?233:91));
    pixels[i+2]=Math.round(c*(birch?213:66));pixels[i+3]=255;
  }
  const map=tile(pixels,w,h);
  map.repeat.set(1,birch?6:4);map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

// A willow grows long interlocking plates, with a dark cleft and a narrow
// raised lip. Integer frequencies keep both edges of the tile continuous.
function willowBark(){
  const w=128,h=256,bytes=new Uint8Array(w*h*4),tau=2*Math.PI;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=tau*x/w,v=tau*y/h,i=(y*w+x)*4;
    const drift=.094*Math.sin(3*u+v)+.063*Math.sin(5*u-2*v)+.014*Math.cos(7*u+5*v);
    const vein=15*(u+drift)+.32*Math.sin(17*u-4*v);
    const cut=1-Math.abs(Math.sin(.5*vein));
    const cleft=cut**4,lip=Math.max(0,Math.sin(vein+.07))*cut**2;
    const flake=Math.sin(28*u+21*drift+v)*Math.cos(18*u-7*v);
    const fibre=Math.sin(47*u+36*drift-2*v)*Math.sin(23*v+7*u);
    const fold=Math.max(0,Math.cos(11*u-3*v+drift*10))**9;
    const c=Math.max(.105,.82-.48*cleft+.38*lip+.075*flake+.073*fibre-.18*fold);
    const warm=9*Math.sin(2*u+v);
    bytes[i]=Math.round(144*c+warm);bytes[i+1]=Math.round(115*c+2);
    bytes[i+2]=Math.round(84*c-warm*.6);bytes[i+3]=255;
  }
  const texture=tile(bytes,w,h);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.repeat.set(1,6);
  return texture;
}
function tile(bytes,w,h){
  const map=new THREE.DataTexture(bytes,w,h);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Lichen is a second, independent tile. Stamp small lobed colonies that
// wrap at both edges. R = coverage, G = pale rim, B = ochre fruiting dots.
function lichenMap(){
  const n=128,bytes=new Uint8Array(n*n*4);
  let state=241777;
  function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
  for(let i=0;i<23;i++){
    const x=random()*n,y=random()*n,span=3+9*random(),phase=6.28*random();
    for(let j=0;j<11;j++){
      const a=phase+2.4*j,offset=span*Math.sqrt(j/11);
      const cx=x+offset*Math.cos(a),cy=y+offset*Math.sin(a),r=span*(.25+.42*random());
      for(let t=Math.floor(cy-r-1);t<=cy+r+1;t++)for(let s=Math.floor(cx-r-1);s<=cx+r+1;s++){
        const dx=s-cx,dy=t-cy,d=r-Math.sqrt(dx*dx+dy*dy)+random()*.9;
        if(d<=0)continue;
        const k=4*((t+n)%n*n+(s+n)%n);
        const cover=Math.round(Math.min(1,d)*(.65+.35*random())*255);
        if(bytes[k]>cover)continue;
        bytes[k]=cover;
        bytes[k+1]=d<1.9?Math.round(cover*(1.-d*.42)):0;
        bytes[k+2]=d>1.3&&random()<.11?cover:0;bytes[k+3]=255;
      }
    }
  }
  return tile(bytes,n,n);
}
function encrust(material,patches){
  material.vertexColors=true;
  material.customProgramCacheKey=()=>'trunk-lichen-1';
  material.onBeforeCompile=shader=>{
    shader.uniforms.lichenTile={value:patches};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vLichen;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float barkHeight=max(0.,position.y)*length(instanceMatrix[1].xyz);
        vec2 barkSeed=fract(instanceMatrix[3].xz*vec2(.357,.571));
        vLichen=vec3(vec2(uv.x*2.,barkHeight*.52)+barkSeed,barkHeight);`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform sampler2D lichenTile;\nvarying vec3 vLichen;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 colony=texture2D(lichenTile,vLichen.xy).rgb;
        float damp=1.-smoothstep(.08,2.6,vLichen.z);
        float cover=colony.r*(.54+.29*damp)*(1.-smoothstep(2.6,7.5,vLichen.z));
        vec3 crust=mix(vec3(.20,.242,.145),vec3(.51,.52,.32),colony.g);
        crust=mix(crust,vec3(.48,.233,.036),colony.b);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.83,.65),damp);
        diffuseColor.rgb=mix(diffuseColor.rgb,crust*(.7+.54*diffuseColor.rgb),cover);`);
  };
  return material;
}
export function trunkMaterials(makeBark){
  function painted(map,bumpScale){
    return new THREE.MeshStandardMaterial({map,roughness:.97,bumpMap:map,bumpScale});
  }
  const limbs=[makeBark(),painted(barkMap(true),.018),painted(barkMap(false),.044),painted(willowBark(),.049)];
  // The photographed bark loads asynchronously. Subscribe the trunk to
  // the same cached textures instead of cloning a still-empty material.
  const patches=lichenMap();
  const stems=limbs.map((m,i)=>encrust(i?m.clone():makeBark(),patches));
  return {limbs,stems};
}

// Retain the branch axis, but spend most of the lower rings on the foot.
// Each buttress narrows and twists into a ridge above the leaf litter.
export function treeTrunk(kind,far=false,touch=false){
  const sides=far?7:touch?15:18,levels=far?3:touch?7:9,top=kind===2?.11:.27;
  const g=new THREE.CylinderGeometry(top,.63,1,sides,levels);
  g.translate(0,.5,0);
  const {position:p,uv}=g.attributes,tint=[];
  const rings=touch?[-.004,.009,.03,.085,.18,.38,.68,1]:[-.004,.006,.018,.043,.085,.17,.32,.52,.76,1];
  const roots=[5,4,6,5][kind],strength=[.7,.41,.51,.82][kind];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),t=p.getY(i),a=Math.atan2(z,x);
    const y=far?t:rings[Math.round(t*levels)],h=Math.max(0,y);
    const base=treeKinds[kind].girth*(1+.034*Math.sin(3*a+6*h));
    if(far){
      const r=base*(1+(1-h)**14*(.31+.17*Math.cos(5*a+kind)));
      p.setXYZ(i,x*r,y,z*r);continue;
    }
    const twist=a+.21*Math.sin(6*h+kind)+.55*h;
    const spur=(.5+.5*Math.cos(roots*twist+kind+.34*Math.sin(3*a)))**2;
    const ridges=.04*Math.sin(7*twist+.8*Math.sin(a*2))+.035*Math.cos(roots*twist);
    const foot=Math.exp(-34*h),collar=Math.exp(-11*h);
    const spread=1+.19*collar+strength*spur*(.38*collar+.62*foot);
    const r=base*spread*(1+ridges)*(.63+(top-.63)*h);
    const distance=Math.hypot(x,z);
    const scale=distance>1e-6?r/distance:0;
    p.setXYZ(i,x*scale,y,z*scale);
    if(i<(sides+1)*(levels+1))uv.setY(i,y);
    const shade=.98-.37*foot-.21*collar*(1-spur)+.86*ridges;
    tint.push(shade,shade+.04*collar,shade-.028*collar);
  }
  if(!far)g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  g.computeVertexNormals();
  // The UV seam has two copies of each vertex, but one lighting normal.
  const normal=g.attributes.normal,n=new THREE.Vector3(),v=new THREE.Vector3();
  for(let row=0;row<=levels;row++){
    const i=row*(sides+1),j=i+sides;
    n.fromBufferAttribute(normal,i).add(v.fromBufferAttribute(normal,j)).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);normal.setXYZ(j,n.x,n.y,n.z);
  }
  return g;
}
export function leafWindow(kind,i) {
  if(kind===2)return [.015,.556,.232,.975];
  if(kind===1)return i%2?[.21,.006,.36,.424]:[.36,.59,.49,.98];
  if(kind===3)return [.69,.575,.834,.99];
  return i%2?[.164,.598,.34,.985]:[.01,.50,.16,1];
}
export function leafShape(kind,scale,angle){
  if(kind===1)return [scale*.93,scale*.95,scale];
  if(kind===2)return [scale*1.02,scale*1.53,scale];
  if(kind===3)return [scale*.71,scale*1.48,scale];
  return [scale*(1.08+.08*Math.cos(angle)),scale,scale];
}
