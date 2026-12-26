import * as THREE from 'three';

export const pi=Math.PI;
export const tau=2*pi;
export const smooth=THREE.MathUtils.smoothstep;
export const v=(x,y,z)=>new THREE.Vector3(x,y,z);
export const hue=tone=>new THREE.Color(tone);

export function noise(seed){
  return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
}

// A tapered lock is a narrow, folded tuft, with a round root and a curved
// tip. The wide axis is parallel to the skin, even around a turned cheek.
export function lock(s,root,bend,tip,width,out,tone,depth=.34,steps=5){
  const a=v(...root),b=v(...bend),c=v(...tip),dir=v(...out).normalize();
  const along=v(),wide=v(),normal=v(),p=v(),q=v(),color=hue(tone);
  (s.locks??=[]).push({first:s.positions.length/3,steps});
  s.rows(steps,5,(t,u,r)=>{
    if(u===0){
      along.copy(b).sub(a).multiplyScalar(1-t).addScaledVector(q.copy(c).sub(b),t).normalize();
      wide.crossVectors(dir,along);
      if(wide.lengthSq()<.0001)wide.set(0,0,1).cross(along);
      wide.normalize();
      normal.crossVectors(along,wide);
      p.copy(a).multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t);
    }
    const w=width*(.29+.89*Math.sin(pi*(.095+.902*t)))*(1-t*.56)*(t===1?.026:1);
    q.copy(p).addScaledVector(wide,w*Math.cos(r)).addScaledVector(normal,w*depth*Math.sin(r));
    s.point(q.x,q.y,q.z,color,(.61+.48*t)*(.94+.19*Math.sin(r)));
  });
}

// Stroke a variable-width curve in the local skin chart, then lift every
// sample into 3D. A stripe can run over the brow without cutting through it.
export function stroke(s,chart,points,tone,lift=0,steps=15,across=3,reverse=false){
  const line=new THREE.CatmullRomCurve3(points.map(([a,b,r])=>v(a,b,r)),false,'catmullrom',.48);
  const color=hue(tone),p=v(),d=v();
  s.rows(steps,across,(t,u)=>{
    if(!u){
      line.getPoint(t,p);line.getTangent(t,d);
      d.z=0;d.normalize();
    }
    const f=(reverse?1-2*u:2*u-1),r=f*Math.max(.0004,p.z);
    const [x,y,z]=chart(p.x-d.y*r,p.y+d.x*r,lift+.0025*(1-f*f));
    s.point(x,y,z,color,.87+.12*(1-f*f)+.04*t);
  },true);
}

export function finishLocks(s,b){
  s.finish(b);
  if(s.locks)b.spans[b.spans.length-1].locks=s.locks;
}

// The packed offset accounts for welded organic limbs before the locks.
// Reserve (0,0) for bare skin. Strand coordinates are attached to the
// rest mesh so they follow the same bones and morph targets.
const levels=new WeakMap(),bundles=new WeakMap(),bands=24;

// Keep the whole surface and the outline locks. Sort the finest strands
// to the end of the same index buffer, interleaving different areas of
// the coat. A distant portrait draws a shorter prefix, with no extra mesh.
function stageLocks(g,ranks){
  const ix=g.index.array,counts=new Uint32Array(bands+1);
  for(let k=0;k<ix.length;k+=3)counts[ranks[ix[k]]]+=3;
  if(counts[0]===ix.length)return;
  let end=0;
  for(let j=0;j<counts.length;j++){
    const size=counts[j];
    counts[j]=end;
    end+=size;
  }
  const ordered=new ix.constructor(ix.length);
  for(let k=0;k<ix.length;k+=3){
    const rank=ranks[ix[k]],i=counts[rank];
    counts[rank]+=3;
    ordered[i]=ix[k];ordered[i+1]=ix[k+1];ordered[i+2]=ix[k+2];
  }
  ix.set(ordered);
  levels.set(g,counts);
}

export function tuneTufts(pivot,distance){
  const piece=pivot.children[0];
  if(!piece)return;
  let list=bundles.get(piece);
  if(!list){
    list=[];
    piece.traverse(node=>{
      if(!node.isMesh)return;
      const g=node.geometry,ends=levels.get(g);
      if(ends)list.push({g,ends});
    });
    bundles.set(piece,list);
  }
  const stage=Math.round(bands*(1-smooth(distance,12,37)));
  for(const {g,ends} of list)g.setDrawRange(0,ends[stage]);
}

export function mapLocks(geometry,spans){
  if(spans.some(s=>s.iris)){
    const eye=new Float32Array(geometry.attributes.position.count*3);
    for(const s of spans)if(s.iris)eye.set(s.iris,3*s.packedStart);
    geometry.setAttribute('eyeDisc',new THREE.BufferAttribute(eye,3));
  }
  if(spans.some(s=>s.guard)){
    const flow=new Uint16Array(geometry.attributes.position.count*3);
    const order=new Uint8Array(geometry.attributes.position.count);
    for(const {guard,packedStart} of spans){
      if(!guard)continue;
      for(let i=0;i<guard.uv.length;i++)flow[3*packedStart+i]=65535*guard.uv[i];
      order.set(guard.rank,packedStart);
    }
    geometry.setAttribute('guardFlow',new THREE.BufferAttribute(flow,3,true));
    stageLocks(geometry,order);
    return;
  }
  if(!spans.some(s=>s.locks))return;
  const coords=new Uint16Array(geometry.attributes.position.count*2);
  const ranks=new Uint8Array(geometry.attributes.position.count);
  for(const span of spans){
    if(!span.locks)continue;
    for(const {first,steps,sides=5} of span.locks){
      const offset=span.packedStart+first;
      const order=(offset*.61803398875)%1;
      const rank=sides>5||order<.426?0:1+Math.min(bands-1,Math.floor((order-.426)*bands/.574));
      ranks.fill(rank,offset,offset+(steps+1)*sides);
      const ax=.146+.701*(offset*.387121%1),ay=.043+.261*(offset*.116824%1);
      for(let row=0;row<=steps;row++)for(let j=0;j<sides;j++){
        const i=2*(offset+row*sides+j);
        coords[i]=65535*(ax+.117*Math.cos(j*tau/sides));
        coords[i+1]=65535*(ay+.647*row/steps);
      }
    }
  }
  geometry.setAttribute('tuftFlow',new THREE.BufferAttribute(coords,2,true));
  stageLocks(geometry,ranks);
}

export function scaleShape(s,f){
  for(let i=0;i<s.positions.length;i++)s.positions[i]*=f;
  return s;
}
