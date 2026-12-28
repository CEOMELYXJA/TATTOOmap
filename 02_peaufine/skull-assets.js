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
// Burnish the high points, shade the cavities and leave the original
// base-colour, normal and occlusion maps in place. Once per cached GLB.
export function shadeAnatomy(scene,drift=false){
  const bounds=new THREE.Box3().setFromObject(scene,true);
  const p=new THREE.Vector3(),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  // Bake a continuous wash over the temporal fossa, the lower jaw
  // and the sutures. It remains aligned across the UV islands of the
  // source meshes and needs no running per-fragment contour search.
  const smooth=THREE.MathUtils.smoothstep;
  const sq=t=>t*t,gauss=t=>Math.exp(-t*t);
  scene.traverse(mesh=>{
    if(!mesh.isMesh||mesh.geometry.getAttribute('color'))return;
    const a=mesh.geometry.getAttribute('position'),tone=new Uint8Array(a.count*3);
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).sub(center);
      const x=Math.abs(p.x/size.x),y=p.y/size.y,z=p.z/size.z;
      const eye=((x-.201)/.155)**2+((y-.04-(x-.19)*.26)/.126)**2;
      const nose=(x/.092)**2+((y+.114)/.115)**2;
      const hollow=1-THREE.MathUtils.smoothstep(Math.min(eye,nose),.184,1.122);
      const undercut=1-THREE.MathUtils.smoothstep(z,.155,.409);
      const front=THREE.MathUtils.smoothstep(z,-.093,.118);
      const temple=gauss((x-.395)/.115)*gauss((y+.008)/.174);
      const bone=gauss((x-.243)/.171)*gauss((y-.19)/.133);
      const socket=gauss((Math.min(eye,nose)-1.14)/.367);
      const chin=gauss((y+.317)/.184)*smooth(x,.143,.423);
      const px=p.x/size.x;
      const tint=.093*Math.sin(44*px+7*Math.cos(z*16)+23*y)*Math.cos(23*z-31*y)+
        .052*Math.cos(107*px+84*y+11*Math.sin(z*11));
      const wash=smooth(y,-.493,-.052);
      const stain=gauss((z-.072)/.221)*sq(1-wash);
      const v=1.018+.071*bone+.069*socket+tint-
        front*(.21*undercut+(.39+.477*undercut)*hollow+.28*temple+.253*chin)-.173*stain;
      const level=Math.max(.049,Math.min(1,v));
      const sepia=drift?.057:.119;
      tone[i*3]=Math.round((drift?209:254)*level);
      tone[i*3+1]=Math.round((drift?201:252)*level*(1-sepia*(1-wash)));
      tone[i*3+2]=Math.round((drift?209:247)*level*(1-1.63*sepia*(1-wash)));
    }
    mesh.geometry.setAttribute('color',new THREE.BufferAttribute(tone,3,true));
    mesh.material.vertexColors=true;
  });
}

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
      shadeAnatomy(scene);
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
    const slot=original.children.find(child=>child.userData.anatomicalSlot);
    if(slot){
      original.remove(slot);
      original.add(skull);
      return;
    }
    group.userData.animatedParts=group.userData.animatedParts.filter(p=>p.object.parent!==original);
    pivot.remove(original);pivot.add(skull);
  });
}
