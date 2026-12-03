import * as THREE from 'three';

// The detailed eagle belongs only to its own photographed tattoo. Load it on
// demand and retain the original sculpture if loading or rig validation fails.
const EAGLE_WORK_ID = 'wix-upload-2025-005';
let eagleTemplatePromise;

function loadEagleTemplate() {
  if (!eagleTemplatePromise) {
    eagleTemplatePromise = Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/utils/SkeletonUtils.js')
    ]).then(async ([{GLTFLoader}, skeleton]) => {
      const gltf = await new GLTFLoader().loadAsync(new URL('../assets/models/golden-eagle.glb', import.meta.url).href);
      // The photographed tattoo is black and grey. Keep the feather detail
      // while converting the source colours to neutral tones for this work.
      const maps=new Map();
      gltf.scene.traverse(object=>{
        if(!object.isMesh || !object.material) return;
        if(object.geometry.attributes.color){
          object.geometry=object.geometry.clone();
          const colors=object.geometry.attributes.color;
          for(let i=0;i<colors.count;i++){
            const gray=.2126*colors.getX(i)+.7152*colors.getY(i)+.0722*colors.getZ(i);
            colors.setXYZ(i,gray,gray,gray);
          }
          colors.needsUpdate=true;
        }
        const adapt=source=>{
          const material=source.clone();
          if(material.map && material.map.image){
            let texture=maps.get(material.map);
            if(!texture){
              const original=material.map, image=original.image, canvas=document.createElement('canvas');
              canvas.width=image.width;canvas.height=image.height;
              const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
              const data=context.getImageData(0,0,canvas.width,canvas.height);
              for(let i=0;i<data.data.length;i+=4){
                const gray=Math.round(.2126*data.data[i]+.7152*data.data[i+1]+.0722*data.data[i+2]);
                data.data[i]=data.data[i+1]=data.data[i+2]=gray;
              }
              context.putImageData(data,0,0);texture=new THREE.CanvasTexture(canvas);
              texture.colorSpace=original.colorSpace;texture.flipY=original.flipY;
              texture.wrapS=original.wrapS;texture.wrapT=original.wrapT;
              texture.repeat.copy(original.repeat);texture.offset.copy(original.offset);
              maps.set(original,texture);
            }
            material.map=texture;
          }
          const gray=.2126*material.color.r+.7152*material.color.g+.0722*material.color.b;
          material.color.setRGB(gray,gray,gray);return material;
        };
        object.material=Array.isArray(object.material)?object.material.map(adapt):adapt(object.material);
      });
      // Face the visitor when the artwork is selected from the map.
      gltf.scene.rotation.y = Math.PI;
      gltf.scene.updateMatrixWorld(true);
      const clips = new Map(gltf.animations.map(clip => [clip.name.toLowerCase(), clip]));
      if (!clips.has('fly') || !clips.has('glide')) throw new Error('Eagle flight clips unavailable');
      const bounds = new THREE.Box3().setFromObject(gltf.scene);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      if (bounds.isEmpty() || !Number.isFinite(size.length()) || size.lengthSq() === 0) {
        throw new Error('Empty eagle model');
      }
      // Both the original bird and this GLB face +Z. Fit its resting wing span
      // to the old bird and keep the center at the original hovering height.
      const scale = 3.4 / Math.max(size.x, size.y, size.z);
      const model = new THREE.Group();
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale, .35-bounds.min.y*scale, -center.z*scale);
      model.add(gltf.scene);
      return {scene:model, clips, clone:skeleton.clone};
    }).catch(error => {
      console.warn('Detailed eagle unavailable; retaining current sculpture.', error);
      eagleTemplatePromise = undefined;
      return null;
    });
  }
  return eagleTemplatePromise;
}

export function installAnimatedEagle(group, work) {
  if (work.id !== EAGLE_WORK_ID) return;
  const pivot = group.children.find(child => child.userData.animalCode === 'raptor');
  if (!pivot || pivot.userData.eagleAssetRequested) return;
  const original = pivot.children[0];
  if (!original) return;
  pivot.userData.eagleAssetRequested = true;
  loadEagleTemplate().then(template => {
    if (!template || original.parent !== pivot || !group.parent) return;
    // SkeletonUtils.clone is required for independent bones when groups are
    // recreated; geometries and embedded textures stay shared in the cache.
    const eagle = template.clone(template.scene);
    const mixer = new THREE.AnimationMixer(eagle);
    const actions = new Map();
    for (const [name,clip] of template.clips) actions.set(name, mixer.clipAction(clip));
    const flying = actions.get('fly');
    flying.play();
    group.userData.animatedParts = group.userData.animatedParts.filter(part => part.object.parent !== original);
    pivot.remove(original);
    pivot.add(eagle);
    group.userData.detailedEagle = {mixer, actions, action:flying, current:'fly', previousTime:null};
  });
}

// Call with the same clock as animateMotif, only for currently visible works.
// The original group/pivot still controls position, hover and tattoo picking.
export function updateEagleAnimation(group, time) {
  const state = group.userData.detailedEagle;
  if (!state) return;
  const t = Number.isFinite(time) ? time : 0;
  const dt = state.previousTime === null ? 0 : Math.max(0, Math.min(.1, t-state.previousTime));
  state.previousTime = t;
  const phase = (Number(group.userData.motionSeed)||0)*1.3;
  const cycle = ((t+phase)%14+14)%14;
  const desired = cycle < 9 ? 'fly' : 'glide';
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
