import * as THREE from 'three';

// Distinct CC-BY sculpts for distinct tattoo works. Loading is lazy, and a
// failed download leaves the existing artwork and all photo links intact.
const designs={
  'wix-upload-2024-034':{file:'skull-zixi.glb',scale:3.05},
  'wix-upload-2025-024':{file:'skull-goopyar.glb',scale:3.05},
  'wix-upload-2025-014':{file:'skull-cryostatic.glb',scale:3.05},
  'wix-upload-2025-026':{file:'skull-lujan.glb',scale:3.05}
};
const cached=new Map();
function loadDesign(spec) {
  if(!cached.has(spec.file)) {
    const pending=Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/libs/meshopt_decoder.module.js')
    ]).then(async ([{GLTFLoader},{MeshoptDecoder}])=>{
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
      const {scene}=await loader.loadAsync(new URL('../assets/models/'+spec.file,import.meta.url).href);
      const bounds=new THREE.Box3().setFromObject(scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      if(bounds.isEmpty()||!Number.isFinite(size.length())||size.lengthSq()===0)throw new Error('Empty skull model');
      const scale=spec.scale/Math.max(size.x,size.y,size.z);
      scene.scale.setScalar(scale);scene.position.set(-center.x*scale,.15-bounds.min.y*scale,-center.z*scale);
      const template=new THREE.Group();template.add(scene);return template;
    }).catch(error=>{console.warn('Detailed skull unavailable; retaining current sculpture.',error);cached.delete(spec.file);return null;});
    cached.set(spec.file,pending);
  }
  return cached.get(spec.file);
}
export function installUniqueSkull(group,work) {
  const spec=designs[work.id];if(!spec)return;
  const pivot=group.children.find(p=>p.userData.animalCode==='skull');
  if(!pivot||pivot.userData.uniqueSkullRequested)return;
  const original=pivot.children[0];if(!original)return;
  pivot.userData.uniqueSkullRequested=true;
  loadDesign(spec).then(template=>{
    if(!template||original.parent!==pivot||!group.parent)return;
    const skull=template.clone(true);skull.userData.assetSource=spec.file;
    group.userData.animatedParts=group.userData.animatedParts.filter(p=>p.object.parent!==original);
    pivot.remove(original);pivot.add(skull);
  });
}
