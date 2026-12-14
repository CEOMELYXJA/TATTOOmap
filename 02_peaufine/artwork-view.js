import * as THREE from 'three';

// Do not redirect or fetch a value supplied in a URL. A visit is only an
// exact lookup in the existing catalogue. The shorter year-number also works.
export function linkedWork(works,search){
  const value=new URLSearchParams(search).get('oeuvre');
  if(!value)return -1;
  return works.findIndex(w=>w.id===value||w.id==='wix-upload-'+value);
}
export function rememberWork(work){
  try{
    const link=new URL(location.href);
    if(!/^https?:$/.test(link.protocol))return;
    link.searchParams.set('oeuvre',work.id.replace(/^wix-upload-/,''));
    history.replaceState(history.state,'',link);
  }catch{
    // A restrictive embedded browser may disallow rewriting its address.
  }
}

const sideways=new Set(['tiger','lion','cub','dog','pug','cat','elk','gorilla','turtle']);
const profile=new Set(['betta','seahorse','anglerfish','swordfish','fish','snake']);
function viewingAngle(group,pivot,code){
  const pose=group.rotation.y+pivot.rotation.y;
  if(profile.has(code))return pose-.08;
  const d=group.userData;
  if(d.detailedEagle)return pose+Math.PI;
  if(d.hummingbirdClock)return pose-.12;
  if(sideways.has(code)){
    // Three-quarter view of a quadruped. Two imported rigs face -X.
    const sign=d.detailedCocotte||d.yorkshireMotion?-1:1;
    return pose+sign*.89;
  }
  return pose;
}
function obstacle(dx,dz,s,c,distance,radius){
  const along=s*dx+c*dz;
  if(along<.1||along>distance+radius)return 0;
  const across=Math.abs(c*dx-s*dz);
  if(across>=radius)return 0;
  return 4+10*(1-across/radius);
}

// This runs on an explicit visit only. Walking and looking around always
// belong to the visitor. Never change the camera's field of view.
export function frameArtwork(camera,group,point,work,trees,positions){
  const pivot=group?.children[0];
  const target=pivot?.getWorldPosition(new THREE.Vector3())||new THREE.Vector3(point.x,point.y,point.z);
  target.y+=group?.userData.focusHeight??1.15;
  const code=work.models[0],size=group?.userData.viewExtent;
  const front=pivot?viewingAngle(group,pivot,code):Math.atan2(point.entryX-point.x,point.entryZ-point.z);
  const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
  const width=sideways.has(code)?3.05:Math.max(1.3,size?.x??3.25);
  const height=Math.max(1.05,size?.y??3.25),depth=Math.min(3.25,size?.z??1.4);
  const moving=pivot?.userData.locomotion;
  const radius=Math.max(width/(2*tan*camera.aspect*.76),height/(2*tan*.69));
  const distance=THREE.MathUtils.clamp(radius+.29*depth+(moving ? .38 : 0),moving?3.86:3.09,7.75);

  const nearby=trees.filter(t=>Math.abs(t.x-target.x)<10&&Math.abs(t.z-target.z)<10);
  const others=positions.filter(p=>p!==point&&Math.abs(p.mapX-target.x)<10&&Math.abs(p.mapZ-target.z)<10);
  let best=Infinity,x=point.entryX,z=point.entryZ;
  for(const offset of [0,.29,-.29,.57,-.57,.95,-.95,1.38,-1.38,2.16,-2.16,Math.PI]){
    const s=Math.sin(front+offset),c=Math.cos(front+offset);
    const cx=target.x+s*distance,cz=target.z+c*distance;
    if(Math.max(Math.abs(cx),Math.abs(cz))>89.9)continue;
    let cost=offset*offset;
    cost+=obstacle(-target.x,-target.z,s,c,distance,1.94);
    for(const t of nearby)cost+=obstacle(t.x-target.x,t.z-target.z,s,c,distance,1.22);
    for(const p of others)cost+=obstacle(p.mapX-target.x,p.mapZ-target.z,s,c,distance,1.44);
    if(cost<best){best=cost;x=cx;z=cz;}
    if(cost===0)break;
  }
  return {target,x:THREE.MathUtils.clamp(x,-90,90),z:THREE.MathUtils.clamp(z,-90,90)};
}

const envelope=new THREE.Sphere(new THREE.Vector3(),5.25);
// Preserve the actual trajectory and the contact footprint at all times.
// Use a generous margin for wings and animated limbs before skipping a rig.
export function updateArtworkView(group,view,t){
  const data=group.userData,origin=group.position,angle=group.rotation.y;
  const c=Math.cos(angle),s=Math.sin(angle);
  let inView=false;
  for(const pivot of group.children){
    const p=pivot.position;
    envelope.center.set(origin.x+c*p.x+s*p.z,origin.y+p.y+1.4,origin.z-s*p.x+c*p.z);
    if(view.intersectsSphere(envelope)){inView=true;break;}
  }
  group.visible=inView;
  if(!inView&&t>=data.lastPose&&t-data.lastPose<.105)return;
  for(const update of data.updateAssets)update(group,t);
  data.lastPose=t;
}
