import * as THREE from 'three';
import { animalRest, animalRun, animalStep } from './animal-behaviors.js?v=animals-9';

// An individually assigned Yorkshire sculpture for this photographed pet.
// It is loaded only nearby and retains the procedural fallback on failure.
let promise;
function yorkTemplate(){
  if(!promise){
    promise=Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/libs/meshopt_decoder.module.js')
    ]).then(async ([{GLTFLoader},{MeshoptDecoder}])=>{
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
      const {scene}=await loader.loadAsync(new URL('../assets/models/yorkshire.glb',import.meta.url).href);
      // Align the sculpt with the existing dog's forward direction.
      scene.rotation.y=-Math.PI/2;scene.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      if(bounds.isEmpty()||!Number.isFinite(size.length())||size.lengthSq()===0)throw new Error('Empty Yorkshire model');
      const scale=3.25/Math.max(size.x,size.y,size.z),model=new THREE.Group();
      model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);model.add(scene);
      return model;
    }).catch(error=>{console.warn('Detailed Yorkshire unavailable; retaining current sculpture.',error);promise=undefined;return null;});
  }
  return promise;
}
export function installYorkshire(group,work){
  if(work.id!=='wix-upload-2026-068')return;
  const pivot=group.children.find(child=>child.userData.animalCode==='dog');
  if(!pivot||pivot.userData.yorkshireRequested)return;
  const original=pivot.children[0];if(!original)return;
  pivot.userData.yorkshireRequested=true;
  yorkTemplate().then(template=>{
    if(!template||original.parent!==pivot||!group.parent)return;
    const model=template.clone(true),motion={step:{value:0},rest:{value:0},pivot};
    model.traverse(object=>{
      if(!object.isMesh || object.name!=='Object_3')return;
      const adapt=base=>{
        const material=base.clone();
        material.onBeforeCompile=shader=>{
          shader.uniforms.yorkStep=motion.step;shader.uniforms.yorkRest=motion.rest;
          shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float yorkStep;\nuniform float yorkRest;');
          shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
            float leg = 1.0 - smoothstep(-0.68, -0.18, position.z);
            float diagonal = (position.x * position.y >= 0.0) ? 1.0 : -1.0;
            float stride = sin(yorkStep) * diagonal;
            transformed.y += leg * stride * 0.085 * (1.0-yorkRest);
            transformed.z += leg * max(0.0,stride) * 0.035 * (1.0-yorkRest);
            transformed.z -= leg * yorkRest * 0.09;`);
        };
        material.customProgramCacheKey=()=> 'tattoomap-york-gait-1';return material;
      };
      object.material=Array.isArray(object.material)?object.material.map(adapt):adapt(object.material);
    });
    group.userData.animatedParts=group.userData.animatedParts.filter(part=>part.object.parent!==original);
    pivot.remove(original);pivot.add(model);group.userData.yorkshireMotion=motion;
  });
}
export function updateYorkshire(group,time){
  const m=group.userData.yorkshireMotion;if(!m)return;
  const t=Number.isFinite(time)?time:0,phase=Number(group.userData.motionSeed)||0;
  const move=m.pivot.userData.locomotion;const run=animalRun('dog',t,phase);m.step.value=move?.step ?? animalStep(t,phase,run);m.rest.value=move?.rest ?? animalRest('dog',t,phase);
}
