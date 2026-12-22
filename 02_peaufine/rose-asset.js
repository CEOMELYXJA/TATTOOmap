import * as THREE from 'three';

// The scanned rose is unique to the red rose tattoo. Keep the procedural rose
// if the file or a browser decoder cannot be loaded.
const designs={
  'wix-upload-2026-062':{code:'rose',file:'rose-rosa.glb'},
  'wix-upload-2025-002':{code:'sunflower',file:'sunflower-girasol.glb',monochrome:true},
  'wix-upload-2025-037':{code:'rose',file:'rose-tchaikovsky.glb',monochrome:true}
};
// The scanned stem is much taller than the space above the lower blossom.
// Keep the indexed head and its source UVs; the seed disk and leaves belong
// to the composition and must remain in place when the GLB arrives.
export function fitSunflower(template){
  template.updateMatrixWorld(true);
  const v=new THREE.Vector3(),bounds=new THREE.Box3();
  template.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geometry=mesh.geometry,position=geometry.attributes.position;
    const index=geometry.index;
    if(!index)throw new Error('Expected the indexed sunflower scan');
    const keep=new Uint8Array(position.count);
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      keep[i]=v.y>1.481&&(v.y>1.774||v.z>-.041);
    }
    const visible=[];
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
      if(keep[a]&&keep[b]&&keep[c])visible.push(a,b,c);
    }
    if(!visible.length)throw new Error('No sunflower petals');
    bounds.makeEmpty();
    for(const i of visible)bounds.expandByPoint(v.fromBufferAttribute(position,i));
    geometry.setIndex(visible);
    geometry.boundingBox=bounds.clone();
    geometry.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
  });
  const mount=new THREE.Group();
  template.position.set(-.064,-2.003,-.146);
  mount.position.set(.118,2.468,-.141);
  mount.scale.setScalar(2.018);
  mount.rotation.set(.201,-.052,0,'YXZ');
  mount.add(template);
  return mount;
}

const templates=new Map();
function roseTemplate(spec) {
  if (!templates.has(spec.file)) {
    const pending=Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/libs/meshopt_decoder.module.js')
    ]).then(async ([{GLTFLoader},{MeshoptDecoder}])=>{
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
      const {scene}=await loader.loadAsync(new URL('../assets/models/'+spec.file,import.meta.url).href);
      if(spec.monochrome) scene.traverse(object=>{
        if(!object.isMesh||!object.material)return;
        if(object.geometry.attributes.color){
          object.geometry=object.geometry.clone();const colors=object.geometry.attributes.color;
          for(let i=0;i<colors.count;i++){const gray=.2126*colors.getX(i)+.7152*colors.getY(i)+.0722*colors.getZ(i);colors.setXYZ(i,gray,gray,gray);}colors.needsUpdate=true;
        }
        const adapt=material=>{
          const m=material.clone();
          if(m.map&&m.map.image){
            const source=m.map,image=source.image,canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
            const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);const pixels=context.getImageData(0,0,canvas.width,canvas.height);
            for(let i=0;i<pixels.data.length;i+=4){const g=Math.round(.2126*pixels.data[i]+.7152*pixels.data[i+1]+.0722*pixels.data[i+2]);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=g;}context.putImageData(pixels,0,0);
            const map=new THREE.CanvasTexture(canvas);map.colorSpace=source.colorSpace;map.flipY=source.flipY;map.wrapS=source.wrapS;map.wrapT=source.wrapT;map.repeat.copy(source.repeat);map.offset.copy(source.offset);map.needsUpdate=true;m.map=map;
          }
          const g=.2126*m.color.r+.7152*m.color.g+.0722*m.color.b;m.color.setRGB(g,g,g);
          if(spec.code==='sunflower')m.color.multiply(new THREE.Color('#ffce78'));
          return m;
        };
        object.material=Array.isArray(object.material)?object.material.map(adapt):adapt(object.material);
      });
      const bounds=new THREE.Box3().setFromObject(scene), size=bounds.getSize(new THREE.Vector3()), center=bounds.getCenter(new THREE.Vector3());
      if(bounds.isEmpty() || !Number.isFinite(size.y) || size.y<=0) throw new Error('Empty rose model');
      const scale=2.6/size.y;
      scene.scale.setScalar(scale);scene.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      const template=new THREE.Group();template.add(scene);
      return spec.code==='sunflower'?fitSunflower(template):template;
    }).catch(error=>{console.warn('Detailed flower unavailable; retaining current sculpture.',error);templates.delete(spec.file);return null;});
    templates.set(spec.file,pending);
  }
  return templates.get(spec.file);
}
export function installDetailedRose(group,work) {
  const spec=designs[work.id];if(!spec)return;
  const pivot=group.children.find(child=>child.userData.animalCode===spec.code);
  if(!pivot || pivot.userData.roseAssetRequested)return;
  const original=pivot.children[0];if(!original)return;
  pivot.userData.roseAssetRequested=true;
  roseTemplate(spec).then(template=>{
    if(!template || original.parent!==pivot || !group.parent)return;
    const rose=template.clone(true);rose.userData.assetSource=spec.file;
    if(spec.code==='sunflower'){
      const petals=original.children.find(o=>o.userData.sunflowerSlot);
      if(!petals)return;
      original.remove(petals);
      original.add(rose);
      return;
    }
    group.userData.animatedParts=group.userData.animatedParts.filter(part=>part.object.parent!==original);
    pivot.remove(original);pivot.add(rose);
  });
}
