import * as THREE from 'three';

// The sculpt belongs to the purple hummingbird tattoo only. It loads nearby;
// if its textures or geometry cannot be loaded the original bird is retained.
let promise;
function hummingbirdTemplate(){
  if(!promise){
    promise=Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/libs/meshopt_decoder.module.js')
    ]).then(async ([{GLTFLoader},{MeshoptDecoder}])=>{
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
      const {scene}=await loader.loadAsync(new URL('../assets/models/hummingbird.glb',import.meta.url).href);
      const maps=new Map();
      scene.traverse(object=>{
        if(!object.isMesh || !object.material)return;
        const tint=base=>{
          const material=base.clone();
          if(material.map && material.map.image){
            let map=maps.get(material.map);
            if(!map){
              const original=material.map,image=original.image,canvas=document.createElement('canvas');
              canvas.width=image.width;canvas.height=image.height;
              const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
              const pixels=context.getImageData(0,0,canvas.width,canvas.height),data=pixels.data;
              for(let i=0;i<data.length;i+=4){
                const r=data[i],g=data[i+1],b=data[i+2];
                if(g>r*1.06 && g>b*.82){data[i]=Math.min(255,.60*r+.35*g);data[i+1]=g*.46;data[i+2]=Math.min(255,.48*b+.65*g);}
              }
              context.putImageData(pixels,0,0);map=original.clone();map.image=canvas;map.needsUpdate=true;maps.set(original,map);
            }
            material.map=map;
          }
          // The source's very dark base factor and coloured specular map made
          // the bird almost black in the forest. Keep feather detail visible
          // and favour the violet tones of the photographed tattoo.
          material.color.setRGB(1,.72,1);
          if('specularColorMap' in material)material.specularColorMap=null;
          if('specularIntensityMap' in material)material.specularIntensityMap=null;
          if('specularIntensity' in material)material.specularIntensity=.25;
          material.roughness=Math.max(.65,material.roughness);
          material.emissive.setRGB(.03,.014,.045);material.emissiveIntensity=.7;
          return material;
        };
        object.material=Array.isArray(object.material)?object.material.map(tint):tint(object.material);
      });
      const bounds=new THREE.Box3().setFromObject(scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      if(bounds.isEmpty()||!Number.isFinite(size.length())||size.lengthSq()===0)throw new Error('Empty hummingbird');
      const scale=3.25/Math.max(size.x,size.y,size.z),model=new THREE.Group();
      model.scale.setScalar(scale);model.position.set(-center.x*scale,.35-bounds.min.y*scale,-center.z*scale);model.add(scene);return model;
    }).catch(error=>{console.warn('Detailed hummingbird unavailable; retaining current sculpture.',error);promise=undefined;return null;});
  }
  return promise;
}
export function installHummingbird(group,work){
  if(work.id!=='wix-upload-2024-014')return;
  const pivot=group.children.find(child=>child.userData.animalCode==='bird');
  if(!pivot||pivot.userData.hummingbirdRequested)return;
  const original=pivot.children[0];if(!original)return;
  pivot.userData.hummingbirdRequested=true;
  hummingbirdTemplate().then(template=>{
    if(!template||original.parent!==pivot||!group.parent)return;
    const model=template.clone(true),clock={value:0};
    model.traverse(object=>{
      if(!object.isMesh || object.name!=='BODY_WINGS_0')return;
      const animate=base=>{
        const material=base.clone();
        material.onBeforeCompile=shader=>{
          shader.uniforms.hummingbirdTime=clock;
          shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float hummingbirdTime;');
          shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
            float wing= smoothstep(0.04,0.65,abs(position.z));
            float flap=sin(hummingbirdTime*11.0);
            transformed.y += wing*flap*0.24;
            transformed.z *= 1.0-0.10*wing*(0.5+0.5*flap);`);
        };
        material.customProgramCacheKey=()=> 'tattoomap-hummingbird-flap-1';return material;
      };
      object.material=Array.isArray(object.material)?object.material.map(animate):animate(object.material);
    });
    group.userData.animatedParts=group.userData.animatedParts.filter(part=>part.object.parent!==original);
    pivot.remove(original);pivot.add(model);group.userData.hummingbirdClock=clock;
  });
}
export function updateHummingbird(group,time){
  if(group.userData.hummingbirdClock)group.userData.hummingbirdClock.value=Number.isFinite(time)?time:0;
}
