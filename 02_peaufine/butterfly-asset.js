import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

// 2025-027 has a pair of turned tips on its hindwings. Measure the distal
// point on each decoded wing and inherit all four weights of that vertex.
// This preserves the animation clip and the texture coordinates of the wing.
function appendScrolls(scene){
  const wings=[];
  scene.traverse(mesh=>{
    if(mesh.isSkinnedMesh&&(mesh.name==='Object_216'||mesh.name==='Object_222'))wings.push(mesh);
  });
  for(const mesh of wings){
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
    if(!position||!skinIndex||!skinWeight)continue;
    let tip=0;
    for(let i=1;i<position.count;i++)if(position.getZ(i)<position.getZ(tip))tip=i;
    const end=new THREE.Vector3().fromBufferAttribute(position,tip);
    const side=Math.sign(end.x);
    if(!side||end.z>-.91)continue;
    const scroll=new Relief(),spine=[],trim=[];
    // The outward axis on this pair of wings points up and away from the body.
    for(let i=0;i<=42;i++){
      const t=i/42,a=t*7.734,u=(1-.81*t)*.21;
      const drop=1-(1-Math.min(1,t/.366))**2;
      const x=.21-u*Math.cos(a)-.031*t,z=-.357*drop-u*Math.sin(a);
      const centre=[end.x+side*.43*x,end.y+.887*x,end.z+z];
      const radius=.043*(1-.945*t);
      spine.push([...centre,radius]);
      trim.push([centre[0]+side*.761*radius,centre[1]-.463*radius,centre[2]+.001,radius*.288]);
    }
    scroll.branch(spine,'#322831',42,9);
    scroll.branch(trim,'#ddc1a4',42,5);
    const g=new THREE.BufferGeometry(),n=scroll.positions.length/3;
    g.setIndex(scroll.indices);
    g.setAttribute('position',new THREE.Float32BufferAttribute(scroll.positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(scroll.colors,3));
    const joints=new Uint16Array(n*4),weights=new Float32Array(n*4);
    for(let i=0;i<n;i++)for(let j=0;j<4;j++){
      joints[4*i+j]=skinIndex.getComponent(tip,j);
      weights[4*i+j]=skinWeight.getComponent(tip,j);
    }
    g.setAttribute('skinIndex',new THREE.BufferAttribute(joints,4));
    g.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4));
    g.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.474,side:THREE.DoubleSide});
    material.name='Scroll';
    const ornament=new THREE.SkinnedMesh(g,material);
    ornament.bindMode=mesh.bindMode;ornament.bind(mesh.skeleton,mesh.bindMatrix);
    ornament.name='Hindwing curl';ornament.frustumCulled=false;
    mesh.add(ornament);
  }
}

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
      appendScrolls(gltf.scene);
      const scale=2.35/Math.max(size.x,size.y,size.z),model=new THREE.Group();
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
    // Tip the dotted surface towards the visitor at rest. Hinge at the
    // thorax, not the feet, so the two curls stay inside the frame.
    const perch=new THREE.Group();
    perch.position.y=1.226;butterfly.position.y-=perch.position.y;
    perch.add(butterfly);
    pivot.remove(original);pivot.add(perch);
    group.userData.detailedButterfly={mixer,pivot,perch,previousTime:null};
  });
}
export function updateButterflyAnimation(group,time){
  const state=group.userData.detailedButterfly;if(!state)return;
  const t=Number.isFinite(time)?time:0,dt=state.previousTime===null?0:Math.max(0,Math.min(.1,t-state.previousTime));
  state.previousTime=t;state.mixer.update(dt);
  const rest=state.pivot.userData.locomotion?.rest||0;
  const pitch=.073+(.942+.074*Math.sin(2.18*t))*rest;
  state.perch.rotation.x+=(pitch-state.perch.rotation.x)*(1-Math.exp(-8*dt));
}
