import * as THREE from 'three';

// The topology stays fixed. Solve the extreme poses and their normals once,
// then let the GPU interpolate the position and the light across each fold.
export function rigFlex(mesh,shape){
  const g=mesh.geometry,p=g.attributes.position.array,n=g.attributes.normal.array;
  const target=new THREE.BufferGeometry();
  target.setIndex(g.index);
  g.morphTargetsRelative=true;
  g.morphAttributes.normal=[];
  g.morphAttributes.position=[];
  for(const sign of [-1,1]){
    const pos=new THREE.Float32BufferAttribute(shape(sign).positions,3);
    if(pos.array.length!==p.length)throw new Error('Inconsistent relief topology');
    target.setAttribute('position',pos);
    target.deleteAttribute('normal');
    target.computeVertexNormals();
    const normal=target.attributes.normal;
    for(let k=0;k<p.length;k++){
      pos.array[k]-=p[k];
      normal.array[k]-=n[k];
    }
    g.morphAttributes.position.push(pos);
    g.morphAttributes.normal.push(normal);
  }
  g.computeBoundingSphere();
  mesh.updateMorphTargets();
}
export function flex(mesh,w){
  mesh.morphTargetInfluences[0]=Math.max(0,-w);
  mesh.morphTargetInfluences[1]=Math.max(0,w);
}
