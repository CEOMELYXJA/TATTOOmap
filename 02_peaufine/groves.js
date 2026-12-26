import * as THREE from 'three';

// Use the existing tree locations as the heart of each stand. Broad waves
// control local density, and individual seeds vary age within the same grove.
function stand(x,z) {
  const waves=.23*Math.sin(.12*x+.069*z)+.21*Math.cos(.19*z-.042*x)
    +.14*Math.sin(.23*x-.17*z+Math.cos(z*.08));
  return THREE.MathUtils.clamp(.5+waves,0,1);
}
function sample(x,z,k) {
  const h=Math.sin(12.9898*x+78.233*z+37.719*k)*43758.5453;
  return h-Math.floor(h);
}
export function growTree(p,kind,far=false) {
  const density=stand(p.x,p.z), age=sample(p.x,p.z,1);
  const vigour=.54*age+.23*density+.23*sample(p.x,p.z,2);
  const multiplier=[1.05,.91,1.17,.85][kind];
  const height=(far?23+31*vigour:10+40*vigour)*multiplier;
  const width=.57+.72*vigour;
  p.sy=THREE.MathUtils.clamp(height,far?23:11,far?58:54);
  p.sx*=width;p.sz*=width;
  p.fullness=.83+.32*density+.12*sample(p.x,p.z,3);
  p.kind=kind;
  return p;
}

// Some stands have a single old trunk. Dense pockets add young neighbours.
// The skyline belt remains continuous, including behind the thinner stands.
export function varyStands(trees,primaryCount,canPlant,terrain) {
  const result=trees.filter((p,i)=>i<primaryCount || stand(p.x,p.z)>.31 || sample(p.x,p.z,4)>.77);
  const original=result.length;
  for(let i=0;i<original;i++){
    const p=result[i], density=stand(p.x,p.z);
    if(density<.58 || sample(p.x,p.z,5)>Math.min(.90,(density-.53)*2))continue;
    for(let j=0;j<6;j++){
      const angle=sample(p.x,p.z,j+6)*Math.PI*2;
      const distance=2.7+3.7*sample(p.x,p.z,j+12);
      const x=p.x+distance*Math.cos(angle), z=p.z+distance*Math.sin(angle);
      if(!canPlant(x,z,p.biome))continue;
      if(result.some(q=>(x-q.x)**2+(z-q.z)**2<5.76))continue;
      result.push({x,z,y:terrain(x,z),biome:p.biome,sx:.97,sz:1.02,rot:angle+1.3});
      break;
    }
  }
  return result;
}

// Bucket static instances once. Fine and distant meshes share a single
// set of instances. A cell goes to exactly one detail level per frame.
// Compact the visible buckets only when the camera crosses a visibility edge.
// Bounds include the actual transformed geometry, including leaning branches.
export class GroveVisibility {
  constructor() {
    this.groups=[];
    this.view=new THREE.Frustum();
    this.matrix=new THREE.Matrix4();
    this.lastView=new THREE.Matrix4();
  }
  register(mesh,size=15,reach=Infinity,brush=false,distant=null,split=18) {
    const {geometry,instanceMatrix,instanceColor}=mesh;
    if(!mesh.count)return;
    const bins=new Map(), matrix=new THREE.Matrix4(),box=new THREE.Box3();
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const e=matrix.elements;
      const key=Math.floor(e[12]/size)+','+Math.floor(e[13]/size)+','+Math.floor(e[14]/size);
      let cell=bins.get(key);
      if(!cell){
        cell={bounds:new THREE.Box3(),items:[],visible:null};
        bins.set(key,cell);
      }
      cell.bounds.union(box.copy(geometry.boundingBox).applyMatrix4(matrix));
      cell.items.push(i);
    }
    const transforms=new Float32Array(mesh.count*16);
    const colors=instanceColor?new Float32Array(mesh.count*3):null;
    let cursor=0;
    const cells=[...bins.values()];
    for(const cell of cells){
      cell.offset=cursor;
      for(const i of cell.items){
        for(let j=0;j<16;j++)transforms[cursor*16+j]=instanceMatrix.array[i*16+j];
        if(colors)for(let j=0;j<3;j++)colors[cursor*3+j]=instanceColor.array[i*3+j];
        cursor++;
      }
      cell.count=cell.items.length;
      cell.items=null;
      cell.bounds.expandByScalar(.4);
    }
    instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if(instanceColor)instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    let far=null;
    if(distant){
      far=new THREE.InstancedMesh(distant,mesh.material,mesh.count);
      far.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if(instanceColor)far.instanceColor=instanceColor.clone();
      far.frustumCulled=false;
      far.count=0;
      far.visible=false;
      mesh.parent.add(far);
    }
    this.groups.push({mesh,far,cells,transforms,colors,reach,brush,split});
  }
  // Only an explicit visit opens a line of sight. Cull entire clumps, not
  // fragments: leaves still have their own edges. Keep the source matrices
  // and colours intact, and restore them together on departure.
  clearSight(){
    if(!this.sight)return;
    for(const cell of this.sight.cells){
      cell.excluded=null;cell.visible=null;
    }
    this.sight=null;
    this.dirty=true;
  }
  openSight(eye,target,radius){
    this.clearSight();
    if(!radius)return;
    const offset=target.clone().sub(eye),length=offset.length();
    if(length<.1)return;
    const direction=offset.normalize(),line=new THREE.Ray(eye,direction);
    const corridor=new THREE.Box3().setFromPoints([eye,target]).expandByScalar(radius);
    const box=new THREE.Box3(),matrix=new THREE.Matrix4(),centre=new THREE.Vector3();
    const cells=[];
    for(const group of this.groups){
      if(!group.brush)continue;
      for(const cell of group.cells){
        if(!corridor.intersectsBox(cell.bounds))continue;
        for(let i=cell.offset;i<cell.offset+cell.count;i++){
          matrix.fromArray(group.transforms,i*16);
          box.copy(group.mesh.geometry.boundingBox).applyMatrix4(matrix);
          if(!corridor.intersectsBox(box))continue;
          const depth=box.getCenter(centre).sub(eye).dot(direction);
          const spread=.16+(radius-.16)*THREE.MathUtils.clamp(depth/length,0,1);
          box.expandByScalar(spread);
          if(!line.intersectsBox(box))continue;
          if(!cell.excluded){
            cell.excluded=[];cells.push(cell);cell.visible=null;
          }
          cell.excluded.push(i);
        }
      }
    }
    if(cells.length){
      this.sight={cells,origin:eye.clone(),direction};
      this.dirty=true;
    }
  }
  update(camera) {
    camera.updateMatrixWorld();
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!this.dirty&&this.matrix.equals(this.lastView))return false;
    if(this.sight){
      const {origin,direction}=this.sight,e=camera.matrixWorld.elements;
      const turn=direction.x*e[8]+direction.y*e[9]+direction.z*e[10];
      if(camera.position.distanceToSquared(origin)>12.25||turn>.21)this.clearSight();
    }
    this.dirty=false;
    this.lastView.copy(this.matrix);
    this.view.setFromProjectionMatrix(this.matrix);
    for(const {mesh,far,cells,transforms,colors,reach,split} of this.groups){
      let changed=false;
      for(const cell of cells){
        let visible=this.view.intersectsBox(cell.bounds)?1:0;
        if(visible&&(far||reach!==Infinity)){
          const {x,z}=camera.position,{min,max}=cell.bounds;
          const dx=Math.max(0,min.x-x,x-max.x),dz=Math.max(0,min.z-z,z-max.z);
          const distance2=dx*dx+dz*dz;
          // A metre of hysteresis avoids oscillation at the transition.
          if(distance2>=reach*reach)visible=0;
          else if(far&&distance2>(cell.visible===2?split-1:split)**2)visible=2;
        }
        if(cell.visible!==visible){changed=true;cell.visible=visible;}
      }
      if(!changed)continue;
      mesh.count=0;
      if(far)far.count=0;
      for(const cell of cells){
        if(!cell.visible)continue;
        const dest=cell.visible===2?far:mesh;
        let start=cell.offset;
        const end=cell.offset+cell.count;
        // Copy contiguous visible spans. A normal cell still takes one copy.
        for(let j=0;j<=(cell.excluded?.length||0);j++){
          const stop=cell.excluded?.[j]??end;
          if(stop>start){
            dest.instanceMatrix.array.set(transforms.subarray(start*16,stop*16),dest.count*16);
            if(colors)dest.instanceColor.array.set(colors.subarray(start*3,stop*3),dest.count*3);
            dest.count+=stop-start;
          }
          start=stop+1;
        }
      }
      publish(mesh);
      if(far)publish(far);
    }
    return true;
  }
}
function publish(mesh){
  mesh.visible=mesh.count>0;
  if(!mesh.visible)return;
  upload(mesh.instanceMatrix,mesh.count*16);
  if(mesh.instanceColor)upload(mesh.instanceColor,mesh.count*3);
}
function upload(attribute,length) {
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,length);
  attribute.needsUpdate=true;
}
