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

// The dark rose lacks authored normals. Soften UV seams without welding
// across a folded petal or changing a single texture coordinate.
function smoothScan(g){
  if(g.attributes.normal)return;
  g.computeVertexNormals();
  const {position:p,normal:n}=g.attributes;
  const at=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    const key=Math.round(p.getX(i)*32767)*4294967296+
      Math.round(p.getY(i)*32767)*65536+Math.round(p.getZ(i)*32767);
    const j=at.get(key);
    if(j===undefined){at.set(key,i);continue;}
    a.fromBufferAttribute(n,i);b.fromBufferAttribute(n,j);
    if(a.dot(b)<.59)continue;
    a.add(b).normalize();
    n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(j,a.x,a.y,a.z);
  }
  n.needsUpdate=true;
}

// Retain each scan's map, normal and occlusion channels. Work in linear
// colour in the existing material shader to avoid a second full-size RGBA
// canvas, a main-thread readback and a synchronous loop over the photograph.
function printMaterial(base,spec) {
  // The pale scan is authored unlit. Restore its surface shading as well
  // as its normals before adding the same edge lighting as the other scans.
  const m=base.isMeshBasicMaterial?new THREE.MeshStandardMaterial({
    color:base.color,map:base.map,alphaMap:base.alphaMap,alphaTest:base.alphaTest,
    transparent:base.transparent,opacity:base.opacity,side:base.side,
    vertexColors:base.vertexColors,depthWrite:base.depthWrite
  }):base.clone();
  const previous=base.onBeforeCompile;
  const mode=spec.code==='sunflower'?'gold':spec.monochrome?'black':'red';
  const key=base.customProgramCacheKey();
  m.userData.flowerPrint=mode;
  m.flatShading=false;
  if(spec.code==='rose')m.roughness=.649;
  m.customProgramCacheKey=()=>key+'-botanical-'+mode;
  m.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    // Keep variations in the scanned pigment even in the deepest folds.
    const tint=mode==='gold'?
      'diffuseColor.rgb=inkLuma*vec3(.911,.571,.237);':mode==='black'?
      'diffuseColor.rgb=vec3(.94,.952,1.)*(.011+inkLuma*(.102+.416*smoothstep(.321,.96,inkLuma)));':
      `float roseRed=smoothstep(.018,.35,diffuseColor.r-diffuseColor.g);
       float blush=smoothstep(.105,.761,inkLuma)*roseRed;
       diffuseColor.rgb*=mix(vec3(1.174,1.199,.932),vec3(.918,1.18,1.087),roseRed);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(inkLuma*.87),.183*(1.-roseRed));
       diffuseColor.rgb+=vec3(.12,.086,.057)*blush;`;
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float inkLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
        ${tint}`)
      .replace('#include <opaque_fragment>',`
        float fold=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight+=diffuseColor.rgb*(.069+.26*fold*fold);
        #include <opaque_fragment>`);
  };
  return m;
}

function fitRose(scene,spec){
  const tilt=new THREE.Group(),mount=new THREE.Group();
  // The artwork faces +Z. Compensate for the direction of each scan.
  tilt.rotation.set(spec.monochrome?-.074:.088,spec.monochrome?-.102:-.56,
    spec.monochrome?-.115:.024,'YXZ');
  tilt.add(scene);
  const bounds=new THREE.Box3().setFromObject(tilt,true);
  const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  if(!Number.isFinite(size.y)||size.y<=0)throw new Error('Empty rose model');
  const factor=spec.monochrome?3.21/Math.max(size.x,size.y,size.z):3.228/size.y;
  mount.scale.setScalar(factor);
  mount.position.set(-center.x*factor,.013-bounds.min.y*factor,-center.z*factor);
  mount.add(tilt);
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
      scene.traverse(object=>{
        if(!object.isMesh||!object.material)return;
        smoothScan(object.geometry);
        const print=base=>printMaterial(base,spec);
        object.material=Array.isArray(object.material)?object.material.map(print):print(object.material);
      });
      if(spec.code==='rose')return fitRose(scene,spec);
      const bounds=new THREE.Box3().setFromObject(scene), size=bounds.getSize(new THREE.Vector3()), center=bounds.getCenter(new THREE.Vector3());
      if(bounds.isEmpty() || !Number.isFinite(size.y) || size.y<=0) throw new Error('Empty rose model');
      const scale=2.6/size.y;
      scene.scale.setScalar(scale);scene.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      const template=new THREE.Group();template.add(scene);
      return fitSunflower(template);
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
    const slot=original.children.find(o=>o.userData.roseSlot);
    if(slot){
      // The three ink diamonds, their beads and calyx are separate from
      // the red flower. Keep them in the same frame across the GLB swap.
      original.updateMatrix();
      rose.applyMatrix4(original.matrix.clone().invert());
      original.remove(slot);
      original.add(rose);
    }else{
      group.userData.animatedParts=group.userData.animatedParts.filter(part=>part.object.parent!==original);
      pivot.remove(original);pivot.add(rose);
    }
  });
}
