import * as THREE from 'three';

// Reserve the densest silhouettes for broad visible shapes, not tiny highlights.
const spheres=[[14,10],[22,16],[36,24]].map(([u,v])=>new THREE.SphereGeometry(1,u,v));
export function roundForm(radii) {
  const span=Math.max(...radii);
  return spheres[span<.045?0:span<.17?1:2];
}

// Place the loops on the fillet itself. The middle of each face stays flat.
export function softBox() {
  const box=new THREE.BoxGeometry(1,1,1,5,5,5);
  const p=box.attributes.position,n=box.attributes.normal;
  const steps=[-.5,-.455,-.41,.41,.455,.5];
  const coordinate=x=>steps[Math.round((x+.5)*5)];
  const v=new THREE.Vector3(),centre=new THREE.Vector3();
  for(let i=0;i<p.count;i++) {
    v.set(coordinate(p.getX(i)),coordinate(p.getY(i)),coordinate(p.getZ(i)));
    centre.copy(v).clampScalar(-.41,.41);
    v.sub(centre).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
    v.multiplyScalar(.09).add(centre);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  return box;
}

// Lathed profiles close both ends and soften the shoulders of tapered stems,
// pen strokes and ornament details without moving their attachment points.
export function roundedStem(base,tip,length) {
  const r=Math.max(base,tip);
  const a=Math.min(base*.43,length*.17), b=Math.min(tip*.43,length*.17);
  const y=length*.5;
  const points=[new THREE.Vector2(0,-y)];
  if(base>0) {
    points.push(new THREE.Vector2(base-a,-y),
      new THREE.Vector2(base-.293*a,-y+.293*a),new THREE.Vector2(base,-y+a));
  }
  if(tip>0) {
    points.push(new THREE.Vector2(tip,y-b),
      new THREE.Vector2(tip-.293*b,y-.293*b),new THREE.Vector2(tip-b,y));
  }
  points.push(new THREE.Vector2(0,y));
  return new THREE.LatheGeometry(points,r<.024?10:r<.08?16:28);
}

export function stroke(points,radius) {
  const path=points.map(p=>new THREE.Vector3(...p));
  const closed=path.length>3 && path[0].distanceToSquared(path[path.length-1])<1e-10;
  if(closed) path.pop();
  const curve=new THREE.CatmullRomCurve3(path,closed);
  const segments=Math.max(10,path.length*(radius<.013?3:5));
  const sides=radius<.012?7:radius<.04?12:16;
  const tube=new THREE.TubeGeometry(curve,segments,radius,sides,closed);
  if(closed || radius<.012) return tube;
  // Round off exposed strokes such as tails and tendrils. The existing end
  // rings are shared with the cap so there is no crease at either end.
  const pos=tube.attributes.position, norm=tube.attributes.normal;
  const xyz=Array.from(pos.array), normals=Array.from(norm.array), index=Array.from(tube.index.array);
  const radial=new THREE.Vector3(),point=new THREE.Vector3();
  for(const end of [0,1]){
    const start=end*segments*(sides+1), centre=curve.getPointAt(end);
    const axis=tube.tangents[end*segments].clone().multiplyScalar(end?1:-1);
    let previous=start;
    const rings=radius<.04?3:5;
    for(let step=1;step<=rings;step++){
      const angle=Math.PI*.5*step/rings, first=xyz.length/3;
      for(let j=0;j<=sides;j++){
        radial.fromBufferAttribute(norm,start+j).multiplyScalar(Math.cos(angle)).addScaledVector(axis,Math.sin(angle));
        point.copy(centre).addScaledVector(radial,radius);
        xyz.push(point.x,point.y,point.z);normals.push(radial.x,radial.y,radial.z);
        if(j===sides) continue;
        const a=previous+j,b=first+j;
        if(end) index.push(a,b,a+1); else index.push(a,a+1,b);
        if(step<rings){
          if(end) index.push(b,b+1,a+1); else index.push(b,a+1,b+1);
        }
      }
      previous=first;
    }
  }
  tube.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  tube.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  tube.deleteAttribute('uv');
  tube.setIndex(index);
  return tube;
}

// Builders paint and sculpt expanded triangles in place. Re-index only after
// those edits, within each part, preserving split normals and colour seams.
export function packGeometry(batch) {
  const {positions:p,normals:n,colors:c,spans}=batch;
  const count=p.length/3;
  const corners=spans.reduce((total,s)=>total+(s.faces?.count??s.length),0);
  const indices=new Uint32Array(corners);
  let used=0,cursor=0;
  for(const span of spans) {
    const {start,length,index,vertices,faces}=span;
    if(faces){
      // Shells painted per vertex never need to be expanded to triangles.
      // Copying toward the start also accommodates earlier compressed parts.
      span.packedStart=used;
      if(used!==start){
        p.copyWithin(used*3,start*3,(start+length)*3);
        n.copyWithin(used*3,start*3,(start+length)*3);
        c.copyWithin(used*3,start*3,(start+length)*3);
      }
      for(let j=0;j<faces.count;j++)indices[cursor++]=used+faces.getX(j);
      used+=length;
      continue;
    }
    const lookup=index?new Uint32Array(vertices):null;
    for(let i=0;i<length;i++) {
      const src=(start+i)*3, key=index?index.getX(i):0;
      const previous=lookup?lookup[key]-1:-1;
      if(previous>=0) {
        const q=previous*3;
        if(p[src]===p[q]&&p[src+1]===p[q+1]&&p[src+2]===p[q+2]&&
           n[src]===n[q]&&n[src+1]===n[q+1]&&n[src+2]===n[q+2]&&
           c[src]===c[q]&&c[src+1]===c[q+1]&&c[src+2]===c[q+2]) {
          indices[cursor++]=previous;
          continue;
        }
      }
      const dst=used*3;
      for(let k=0;k<3;k++) {
        p[dst+k]=p[src+k];n[dst+k]=n[src+k];c[dst+k]=c[src+k];
      }
      indices[cursor++]=used++;
      if(lookup) lookup[key]=used;
    }
  }
  p.length=n.length=c.length=used*3;
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  result.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  result.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  if(used<corners) result.setIndex(new THREE.BufferAttribute(used<65535?new Uint16Array(indices):indices,1));
  result.computeBoundingSphere();
  return result;
}
