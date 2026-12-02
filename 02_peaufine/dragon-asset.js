import * as THREE from 'three';

// The detailed crow belongs only to its own photographed tattoo. Load it on
// demand and retain the original sculpture if loading or rig validation fails.
const DRAGON_WORK_ID = 'wix-upload-2026-038';
let dragonTemplatePromise;

function loadDragonTemplate() {
  if (!dragonTemplatePromise) {
    dragonTemplatePromise = Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/utils/SkeletonUtils.js')
    ]).then(async ([{GLTFLoader}, skeleton]) => {
      const gltf = await new GLTFLoader().loadAsync(new URL('../assets/models/shadow-dragon.glb', import.meta.url).href);
      gltf.scene.traverse(object => { if (object.isMesh && object.material && ['Tooth','Tongue'].includes(object.material.name)) object.visible = false; });
      const clips = new Map(gltf.animations.map(clip => [clip.name.toLowerCase(), clip]));
      if (!clips.has('fly')) throw new Error('Crow flight clips unavailable');
      const bounds = new THREE.Box3().setFromObject(gltf.scene);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      if (bounds.isEmpty() || !Number.isFinite(size.length()) || size.lengthSq() === 0) {
        throw new Error('Empty crow model');
      }
      // Both the original bird and this GLB face +Z. Fit its resting wing span
      // to the old bird and keep the center at the original hovering height.
      const scale = 3.8 / Math.max(size.x, size.y, size.z);
      const model = new THREE.Group();
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale, .35-bounds.min.y*scale, -center.z*scale);
      model.add(gltf.scene);
      return {scene:model, clips, clone:skeleton.clone};
    }).catch(error => {
      console.warn('Detailed dragon unavailable; retaining current sculpture.', error);
      dragonTemplatePromise = undefined;
      return null;
    });
  }
  return dragonTemplatePromise;
}

export function installAnimatedDragon(group, work) {
  if (work.id !== DRAGON_WORK_ID) return;
  const pivot = group.children.find(child => child.userData.animalCode === 'dragon');
  if (!pivot || pivot.userData.dragonAssetRequested) return;
  const original = pivot.children[0];
  if (!original) return;
  pivot.userData.dragonAssetRequested = true;
  loadDragonTemplate().then(template => {
    if (!template || original.parent !== pivot || !group.parent) return;
    // SkeletonUtils.clone is required for independent bones when groups are
    // recreated; geometries and embedded textures stay shared in the cache.
    const dragon = template.clone(template.scene);
    const mixer = new THREE.AnimationMixer(dragon);
    const actions = new Map();
    for (const [name,clip] of template.clips) actions.set(name, mixer.clipAction(clip));
    const flying = actions.get('fly');
    flying.play();
    group.userData.animatedParts = group.userData.animatedParts.filter(part => part.object.parent !== original);
    pivot.remove(original);
    pivot.add(dragon);
    group.userData.detailedDragon = {mixer, actions, action:flying, current:'fly', previousTime:null};
  });
}

// Call with the same clock as animateMotif, only for currently visible works.
// The original group/pivot still controls position, hover and tattoo picking.
export function updateDragonAnimation(group, time) {
  const state = group.userData.detailedDragon;
  if (!state) return;
  const t = Number.isFinite(time) ? time : 0;
  const dt = state.previousTime === null ? 0 : Math.max(0, Math.min(.1, t-state.previousTime));
  state.previousTime = t;
  const phase = (Number(group.userData.motionSeed)||0)*1.3;
  const cycle = ((t+phase)%14+14)%14;
  const desired = 'fly';
  if (desired !== state.current) {
    const next=state.actions.get(desired);
    if (next) {
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(.5).play();
      state.action.fadeOut(.5);
      state.action=next;
      state.current=desired;
    }
  }
  state.mixer.update(dt);
}
