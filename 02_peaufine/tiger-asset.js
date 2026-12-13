import * as THREE from 'three';
import { animalRest, animalRun } from './animal-behaviors.js?v=animals-9';

const tigerWorkId = 'wix-upload-2026-035';
let tigerPromise;
function tigerTemplate() {
  if (!tigerPromise) {
    tigerPromise = Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/utils/SkeletonUtils.js')
    ]).then(async ([{ GLTFLoader }, skeletonUtils]) => {
      const gltf = await new GLTFLoader().loadAsync(new URL('../assets/models/tiger.glb', import.meta.url).href);
      // The original tattoo is black and grey. Convert only this model's
      // embedded colour maps to neutral tones while retaining striped detail.
      const maps = new Map();
      gltf.scene.traverse(object => {
        if (!object.isMesh || !object.material) return;
        if (object.geometry.attributes.color) {
          object.geometry=object.geometry.clone();
          const colors=object.geometry.attributes.color;
          for(let i=0;i<colors.count;i++) {
            const gray=.2126*colors.getX(i)+.7152*colors.getY(i)+.0722*colors.getZ(i);
            colors.setXYZ(i,gray,gray,gray);
          }
          colors.needsUpdate=true;
        }
        const adapt = material => {
          const m=material.clone();
          if (m.name==='Whisker') { m.color.set('#777777'); m.roughness=.85; }
          if (m.map && m.map.image) {
            let converted=maps.get(m.map);
            if (!converted) {
              const source=m.map, image=source.image, canvas=document.createElement('canvas');
              canvas.width=image.width;canvas.height=image.height;
              const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
              const pixels=context.getImageData(0,0,canvas.width,canvas.height);
              for(let i=0;i<pixels.data.length;i+=4) {
                const gray=Math.round(.2126*pixels.data[i]+.7152*pixels.data[i+1]+.0722*pixels.data[i+2]);
                pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=gray;
              }
              context.putImageData(pixels,0,0);
              converted=new THREE.CanvasTexture(canvas);converted.colorSpace=source.colorSpace;converted.flipY=source.flipY;
              converted.wrapS=source.wrapS;converted.wrapT=source.wrapT;converted.repeat.copy(source.repeat);converted.offset.copy(source.offset);
              converted.needsUpdate=true;maps.set(source,converted);
            }
            m.map=converted;
          }
          const gray=m.color.r*.2126+m.color.g*.7152+m.color.b*.0722;m.color.setRGB(gray,gray,gray);
          return m;
        };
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
      console.warn('Detailed tiger unavailable; retaining current sculpture.', error);
      tigerPromise = undefined;
      return null;
    });
  }
  return tigerPromise;
}

export function installAnimatedTiger(group, work) {
  if (work.id !== tigerWorkId) return;
  const pivot = group.children.find(child => child.userData.animalCode === 'tiger');
  if (!pivot || pivot.userData.assetRequested) return;
  pivot.userData.assetRequested = true;
  const original = pivot.children[0];
  if (!original) return;
  tigerTemplate().then(template => {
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
    group.userData.detailedTiger = { mixer, actions, action:idle, current:'idle', previousTime:null, pivot };
  });
}

export function updateTigerAnimation(group, time) {
  const state = group.userData.detailedTiger;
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
