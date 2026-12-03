import * as THREE from 'three';

// A distinct animated butterfly for the corresponding blackwork photograph.
// Load on demand and keep the procedural sculpture if the file cannot load.
let templatePromise;
function loadButterfly() {
  if (!templatePromise) {
    templatePromise=Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/libs/meshopt_decoder.module.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/utils/SkeletonUtils.js')
    ]).then(async ([{GLTFLoader},{MeshoptDecoder},skeleton])=>{
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf=await loader.loadAsync(new URL('../assets/models/butterfly-grey.glb',import.meta.url).href);
      if(!gltf.animations.length)throw new Error('Butterfly animation unavailable');
      const bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      if(bounds.isEmpty()||!Number.isFinite(size.length())||size.lengthSq()===0)throw new Error('Empty butterfly');
      const scale=3.25/Math.max(size.x,size.y,size.z),model=new THREE.Group();
      model.scale.setScalar(scale);model.position.set(-center.x*scale,.4-bounds.min.y*scale,-center.z*scale);model.add(gltf.scene);
      return {scene:model,clip:gltf.animations[0],clone:skeleton.clone};
    }).catch(error=>{console.warn('Detailed butterfly unavailable; retaining current sculpture.',error);templatePromise=undefined;return null;});
  }
  return templatePromise;
}
export function installAnimatedButterfly(group,work){
  if(work.id!=='wix-upload-2025-027')return;
  const pivot=group.children.find(child=>child.userData.animalCode==='butterfly');
  if(!pivot||pivot.userData.detailedButterflyRequested)return;
  const original=pivot.children[0];if(!original)return;
  pivot.userData.detailedButterflyRequested=true;
  loadButterfly().then(template=>{
    if(!template||original.parent!==pivot||!group.parent)return;
    const butterfly=template.clone(template.scene),mixer=new THREE.AnimationMixer(butterfly);
    mixer.clipAction(template.clip).play();
    group.userData.animatedParts=group.userData.animatedParts.filter(part=>part.object.parent!==original);
    pivot.remove(original);pivot.add(butterfly);
    group.userData.detailedButterfly={mixer,previousTime:null};
  });
}
export function updateButterflyAnimation(group,time){
  const state=group.userData.detailedButterfly;if(!state)return;
  const t=Number.isFinite(time)?time:0,dt=state.previousTime===null?0:Math.max(0,Math.min(.1,t-state.previousTime));
  state.previousTime=t;state.mixer.update(dt);
}
