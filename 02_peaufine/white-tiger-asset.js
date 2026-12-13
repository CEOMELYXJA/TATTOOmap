import * as THREE from 'three';
import { animalRest, animalRun } from './animal-behaviors.js?v=animals-9';

const whiteTigerWorkId = 'wix-upload-2025-015';
let whiteTigerPromise;
function whiteTigerTemplate() {
  if (!whiteTigerPromise) {
    whiteTigerPromise = Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/utils/SkeletonUtils.js')
    ]).then(async ([{ GLTFLoader }, skeletonUtils]) => {
      const gltf = await new GLTFLoader().loadAsync(new URL('../assets/models/white-tiger.glb', import.meta.url).href);
      // Preserve this model's pale coat and soften the whiskers under forest light.
      gltf.scene.traverse(object=>{
        if(!object.isMesh || !object.material) return;
        const adapt=m=>{if(m.name!=='Whisker')return m;const copy=m.clone();copy.color.set('#777777');copy.roughness=.85;return copy;};
        object.material=Array.isArray(object.material)?object.material.map(adapt):adapt(object.material);
      });
      const rotated = new THREE.Group();
      rotated.rotation.y = Math.PI / 2; // GLB faces +Z; the existing cat faces +X.
      rotated.add(gltf.scene);
      rotated.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(rotated);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      if (bounds.isEmpty() || !Number.isFinite(size.length()) || size.lengthSq() === 0) throw new Error('Empty black cat model');
      const scale = 3.25 / Math.max(size.x,size.y,size.z);
      const model = new THREE.Group();
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      model.add(rotated);
      return { scene:model, clips:gltf.animations, clone:skeletonUtils.clone };
    }).catch(error => {
      console.warn('Detailed white tiger unavailable; retaining current sculpture.', error);
      whiteTigerPromise = undefined;
      return null;
    });
  }
  return whiteTigerPromise;
}

export function installWhiteTiger(group, work) {
  if (work.id !== whiteTigerWorkId) return;
  const pivot = group.children.find(child => child.userData.animalCode === 'tiger');
  if (!pivot || pivot.userData.assetRequested) return;
  pivot.userData.assetRequested = true;
  const original = pivot.children[0];
  if (!original) return;
  whiteTigerTemplate().then(template => {
    if (!template || original.parent !== pivot || !group.parent) return;
    const cat = template.clone(template.scene);
    const mixer = new THREE.AnimationMixer(cat);
    const clips = new Map(template.clips.map(clip => [clip.name.toLowerCase(), clip]));
    if (!clips.has('idle') || !clips.has('walk') || !clips.has('run') || !clips.has('sit')) return;
    const actions = new Map();
    for (const [name,clip] of clips) actions.set(name,mixer.clipAction(clip));
    const idle = actions.get('idle'); idle.play();
    // Keep the animated pivot and other works intact, releasing only the old
    // procedural cat's detached body and leg animation references.
    group.userData.animatedParts = group.userData.animatedParts.filter(part => part.object.parent !== original);
    pivot.remove(original);
    pivot.add(cat);
    group.userData.detailedWhiteTiger = { mixer, actions, action:idle, current:'idle', previousTime:null, pivot };
  });
}

export function updateWhiteTiger(group, time) {
  const state = group.userData.detailedWhiteTiger;
  if (!state) return;
  const t = Number.isFinite(time) ? time : 0;
  const dt = state.previousTime === null ? 0 : Math.max(0,Math.min(1,t-state.previousTime));
  state.previousTime = t;
  const phase = group.children.indexOf(state.pivot)*1.7 + (Number(group.userData.motionSeed)||0);
  const motion=state.pivot.userData.locomotion;
  const rest=motion?.rest ?? animalRest('cat',t,phase);
  const speed=motion?.speed ?? 0;
  const desired=speed<.12 ? (rest>.9?'sit':'idle') : speed>2.7?'run':'walk';
  if (desired !== state.current) {
    const next = state.actions.get(desired);
    if (next) {
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(.45).play();
      state.action.fadeOut(.45);
      state.action = next;
      state.current = desired;
    }
  }
  state.mixer.timeScale=(desired==='walk'?THREE.MathUtils.clamp(speed/1.7,.25,1.8):desired==='run'?THREE.MathUtils.clamp(speed/3.3,.4,1.8):1);
  state.mixer.update(dt);
}
