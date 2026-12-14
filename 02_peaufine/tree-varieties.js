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
  const map=new THREE.DataTexture(pixels,w,h);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1,birch?6:4);map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
export function trunkMaterials(bark){
  function painted(birch){
    const map=barkMap(birch);
    return new THREE.MeshStandardMaterial({map,roughness:.97,bumpMap:map,bumpScale:birch?.018:.044});
  }
  return [bark,painted(true),painted(false),bark];
}

// Preserve the trunk axis so the original branch sockets stay connected.
// A flared collar gives the species different root silhouettes at eye level.
export function treeTrunk(kind,far=false){
  const g=new THREE.CylinderGeometry(kind===2?.11:.27,.63,1,far?7:13,far?3:7);
  g.translate(0,.5,0);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(z,x);
    const flare=(1-y)**14;
    const radius=treeKinds[kind].girth*(1+flare*(.31+.17*Math.cos(5*a+kind))+.034*Math.sin(3*a+6*y));
    p.setXYZ(i,x*radius,y,z*radius);
  }
  g.computeVertexNormals();return g;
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
