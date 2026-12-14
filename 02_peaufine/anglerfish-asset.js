import * as THREE from 'three';

// Dedicated interpretation of the blackwork anglerfish photograph (2025-013).
// The original water/ground sculpture and interaction pivot remain in place.
const workId='wix-upload-2025-013';
let templatePromise;

function dorsalSpines(){
  const positions=[],indices=[],sides=12,rows=6;
  for(let i=0;i<7;i++){
    const x=-.48+i*.105, height=.15+Math.sin(Math.PI*(i+.7)/7)*.19;
    const base=positions.length/3;
    for(let row=0;row<=rows;row++){
      const t=row/rows, radius=.037*(1-t)+.001;
      for(let k=0;k<=sides;k++){
        const a=k*Math.PI*2/sides;
        const baseY=1.35-.035*Math.sin(Math.PI*i/6);
        positions.push(x-.055*t*t+Math.cos(a)*radius,baseY+height*t,Math.sin(a)*radius*.72);
      }
    }
    for(let row=0;row<rows;row++)for(let k=0;k<sides;k++){
      const a=base+row*(sides+1)+k,b=a+sides+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

function loadAnglerfish(){
  if(!templatePromise) templatePromise=Promise.all([
    import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
    import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/libs/meshopt_decoder.module.js'),
    import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/utils/SkeletonUtils.js')
  ]).then(async ([{GLTFLoader},{MeshoptDecoder},skeleton])=>{
    const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf=await loader.loadAsync(new URL('../assets/models/anglerfish-2025-013.glb',import.meta.url).href);
    if(!gltf.animations.length)throw new Error('Anglerfish swim animation unavailable');
    // Convert the source colour maps to neutral grey, following the linework
    // photograph, while retaining the source texture's shading and relief.
    const grayMaps=new Map();
    const grayscale=original=>{
      if(!original?.image)return original;
      if(grayMaps.has(original))return grayMaps.get(original);
      const image=original.image,canvas=document.createElement('canvas');
      canvas.width=image.width;canvas.height=image.height;
      const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
      const data=context.getImageData(0,0,canvas.width,canvas.height);
      for(let i=0;i<data.data.length;i+=4){
        const value=Math.round(.2126*data.data[i]+.7152*data.data[i+1]+.0722*data.data[i+2]);
        data.data[i]=data.data[i+1]=data.data[i+2]=value;
      }
      context.putImageData(data,0,0);
      const texture=new THREE.CanvasTexture(canvas);
      texture.colorSpace=original.colorSpace;texture.flipY=original.flipY;
      texture.wrapS=original.wrapS;texture.wrapT=original.wrapT;
      texture.repeat.copy(original.repeat);texture.offset.copy(original.offset);texture.rotation=original.rotation;
      texture.center.copy(original.center);grayMaps.set(original,texture);return texture;
    };
    gltf.scene.traverse(object=>{
      if(!object.isMesh||!object.material)return;
      const adapt=original=>{
        const m=original.clone();m.map=grayscale(original.map);m.emissiveMap=grayscale(original.emissiveMap);
        for(const key of ['color','emissive'])if(m[key]){
          const value=.2126*m[key].r+.7152*m[key].g+.0722*m[key].b;m[key].setRGB(value,value,value);
        }
        return m;
      };
      object.material=Array.isArray(object.material)?object.material.map(adapt):adapt(object.material);
    });
    const rotated=new THREE.Group();rotated.rotation.y=Math.PI;rotated.add(gltf.scene);rotated.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(rotated),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    if(box.isEmpty()||!Number.isFinite(size.length())||size.lengthSq()===0)throw new Error('Empty anglerfish');
    const scale=1.9/Math.max(size.x,size.y,size.z),model=new THREE.Group();
    const fitted=new THREE.Group();fitted.scale.setScalar(scale);
    fitted.position.set(-center.x*scale,.95-center.y*scale,-center.z*scale);fitted.add(rotated);model.add(fitted);
    const crest=new THREE.Mesh(dorsalSpines(),new THREE.MeshStandardMaterial({color:'#615e58',roughness:.85}));
    model.add(crest);model.updateMatrixWorld(true);
    const bone=gltf.scene.getObjectByName('Body1_09');if(bone)bone.attach(crest);
    return {scene:model,clip:gltf.animations[0],clone:skeleton.clone};
  }).catch(error=>{console.warn('Detailed anglerfish unavailable; retaining current sculpture.',error);templatePromise=undefined;return null;});
  return templatePromise;
}

export function installAnglerfish(group,work){
  if(work.id!==workId)return;
  const pivot=group.children.find(child=>child.userData.animalCode==='anglerfish');
  if(!pivot||pivot.userData.detailedAnglerfishRequested)return;
  const piece=pivot.children[0];if(!piece)return;
  pivot.userData.detailedAnglerfishRequested=true;
  loadAnglerfish().then(template=>{
    if(!template||piece.parent!==pivot||!group.parent)return;
    const fish=template.clone(template.scene),mixer=new THREE.AnimationMixer(fish);
    mixer.clipAction(template.clip).play();
    // Replace only the fallback fish, its tail and the attached lure. The water and landscape parts,
    // other objects, original artwork association and picking stay untouched.
    const old=piece.children.filter(child=>['fish-body','tail','lantern'].includes(child.userData.motion));
    if(!old.length)return;
    group.userData.animatedParts=group.userData.animatedParts.filter(part=>!old.includes(part.object));
    old.forEach(child=>piece.remove(child));piece.add(fish);
    group.userData.detailedAnglerfish={mixer,previousTime:null};
  });
}
export function updateAnglerfish(group,time){
  const state=group.userData.detailedAnglerfish;if(!state)return;
  const t=Number.isFinite(time)?time:0,dt=state.previousTime===null?0:Math.max(0,Math.min(.1,t-state.previousTime));
  state.previousTime=t;state.mixer.update(dt);
}
