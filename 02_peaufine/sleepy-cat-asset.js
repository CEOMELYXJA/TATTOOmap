import * as THREE from 'three';
import { animalRest, animalRun } from './animal-behaviors.js?v=animals-9';

const sleepyCatWorkId = 'wix-upload-2025-023';
let sleepyCatPromise;
function sleepyCatTemplate() {
  if (!sleepyCatPromise) {
    sleepyCatPromise = Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/utils/SkeletonUtils.js')
    ]).then(async ([{ GLTFLoader }, skeletonUtils]) => {
      const gltf = await new GLTFLoader().loadAsync(new URL('../assets/models/tuxedo-cat.glb', import.meta.url).href);
      // The source's white whisker material creates an overbright bar at small
      // screen sizes. Keep the geometry, but soften that material only.
      gltf.scene.traverse(object => {
        if (!object.isMesh || !object.material) return;
        const soften = material => {
          if (material.name === 'Fur') { const fur=material.clone(); fur.emissive.set('#171717'); fur.emissiveIntensity=.35; return fur; }
          if (material.name !== 'Whisker') return material;
          const adjusted = material.clone();
          adjusted.color.set('#88847e');
          adjusted.roughness = .85;
          return adjusted;
        };
        object.material = Array.isArray(object.material) ? object.material.map(soften) : soften(object.material);
      });
      const rotated = new THREE.Group();
      rotated.rotation.y = Math.PI / 2; // Face the visitor approaching this artwork.
      rotated.add(gltf.scene);
      rotated.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(rotated);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      if (bounds.isEmpty() || !Number.isFinite(size.length()) || size.lengthSq() === 0) throw new Error('Empty long-haired cat model');
      const scale = 2.7 / Math.max(size.x,size.y,size.z);
      const model = new THREE.Group();
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      model.add(rotated);
      return { scene:model, clips:gltf.animations, clone:skeletonUtils.clone };
    }).catch(error => {
      console.warn('Detailed resting cat unavailable; retaining current sculpture.', error);
      sleepyCatPromise = undefined;
      return null;
    });
  }
  return sleepyCatPromise;
}

export function installSleepyCat(group, work) {
  if (work.id !== sleepyCatWorkId) return;
  const pivot = group.children.find(child => child.userData.animalCode === 'cat');
  if (!pivot || pivot.userData.assetRequested) return;
  pivot.userData.assetRequested = true;
  const original = pivot.children[0];
  if (!original) return;
  sleepyCatTemplate().then(template => {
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
    group.userData.detailedSleepyCat = { mixer, actions, action:idle, current:'idle', previousTime:null, pivot, head:cat.getObjectByName('Head'), appliedX:0, appliedZ:0 };
  });
}

export function updateSleepyCat(group, time) {
  const state = group.userData.detailedSleepyCat;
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
  // Ease the head down during rest, in addition to the source sitting clip.
  if(state.head){state.head.rotation.x-=state.appliedX;state.head.rotation.z-=state.appliedZ;}
  state.mixer.timeScale=(desired==='walk'?THREE.MathUtils.clamp(speed/1.7,.25,1.8):desired==='run'?THREE.MathUtils.clamp(speed/3.3,.4,1.8):1);
  state.mixer.update(dt);
  if(state.head){
    state.appliedX=rest*.12;state.appliedZ=rest*.10;
    state.head.rotation.x+=state.appliedX;state.head.rotation.z+=state.appliedZ;
  }
}
