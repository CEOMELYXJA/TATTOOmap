// Local, bounded movement keeps each encounter linked to its catalogue position.
// Paths differ for land, flying and swimming subjects. The photographs and the
// placement group never move; companions have their own independent pivots.
const winged = new Set(['bird','owl','raptor','dragon','butterfly','moth','insect']);
const land = new Set(['tiger','lion','lioness','cub','cat','dog','pug','gorilla','bear','elk','turtle']);
const crawling = new Set(['snake','scorpion','frog']);
const drifting = new Set(['jellyfish','octopus']);
const swimming = new Set(['fish','betta','anglerfish','seahorse','swordfish']);

// The available four-legged feline and canine models have separate legs.
// They can lower their bodies into a crouched rest and stand up again.
const resting = new Set(['tiger','lion','cub','cat','dog','pug']);
const ease = x => { x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); };
export function animalRest(code,time,phase) {
  if(!resting.has(code)) return 0;
  const cycle=((time+phase*1.3)%38+38)%38;
  return ease((cycle-10)/3)*(1-ease((cycle-25)/3));
}

// Each cycle alternates a calm walk, a faster playful run and a crouched rest.
export function animalRun(code,time,phase) {
  if(!resting.has(code) && code!=='frog' && code!=='elk') return 0;
  const cycle=((time+phase*1.3)%38+38)%38;
  return ease((cycle-27)/2)*(1-ease((cycle-35)/2));
}

// A shared gait clock keeps the feet and body in step without reversing phase.
export function animalStep(time,phase,run,rate=3.2) {
  return time*rate+phase+run*.7*Math.sin(time*.8+phase);
}

// A deterministic continuous path lets the same animal be found even while
// its artwork is outside the visible area. The travel clock pauses smoothly
// for rests, so the body never slides across the ground while sitting.
const roamLimit=84;
const roaming=new Set([...land,...crawling,...winged,...drifting,...swimming]);
const integralEase=u=>u*u*u-.5*u*u*u*u;
function restIntegral(x){
  const period=38, cycles=Math.floor(x/period), t=x-cycles*period;
  let value=0;
  if(t>10&&t<=13)value=3*integralEase((t-10)/3);
  else if(t>13&&t<=25)value=1.5+t-13;
  else if(t>25&&t<=28){const u=(t-25)/3;value=13.5+3*(u-integralEase(u));}
  else if(t>28)value=15;
  return cycles*15+value;
}
export function animalMotionSeed(id){
  let h=0;for(const ch of String(id||''))h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;
  return (h%997)*.016;
}
const hearth=new Set(['wix-upload-2026-035','wix-upload-2026-037','wix-upload-2026-068','wix-upload-2026-071']);
function varied(seed,index,n){
  const v=Math.sin(seed*12.9898+index*78.233+n*37.719)*43758.5453;
  return v-Math.floor(v);
}
function position(out,x,z,vx,vz,rest){
  out.x=x;out.z=z;out.vx=vx;out.vz=vz;out.rest=rest;
  out.speed=Math.sqrt(vx*vx+vz*vz);
  return out;
}
// Secondary flyers depart from the blossom, visit the wider forest and
// glide home. The path and its first derivative meet at both ends.
const floralFlights=new Set(['wix-upload-2024-015','wix-upload-2025-008','wix-upload-2025-028']);
function blossomFlight(x,z,seed,time,index,out){
  const period=96+18*varied(seed,index,3);
  const flight=period-12,local=time%period-6;
  if(local<=0||local>=flight)return position(out,x,z,0,0,1);
  const f=local/flight,a=2*Math.PI*f,s=Math.sin(a*.5),weight=s**4;
  const rate=2*Math.PI/flight,dw=2*s**3*Math.cos(a*.5)*rate;
  const route=seed+.94*Math.floor(time/period),turn=a+route;
  const u=-.93+.46*Math.sin(turn),v=.83*Math.cos(turn);
  const du=.46*Math.cos(turn)*rate,dv=-.83*Math.sin(turn)*rate;
  const ax=Math.asin(x/roamLimit)+u*weight,az=Math.asin(z/roamLimit)+v*weight;
  return position(out,roamLimit*Math.sin(ax),roamLimit*Math.sin(az),
    roamLimit*Math.cos(ax)*(du*weight+u*dw),roamLimit*Math.cos(az)*(dv*weight+v*dw),
    1-ease(weight*26));
}
// Slow just the route on an explicit visit. Wing beats, body lift and the
// rest of the wildlife still use scene time. Keep the accumulated delay so
// the map, the streaming pass and a rebuilt animal share the same point.
const encounters=new Map(),brake=.21,glide=.96;
const portraitSubjects=new Set(['tiger','pug','cat','dog','gorilla','lion','cub','lioness']);
const prideId='wix-upload-2025-036';
export const animalVisitSeconds=8;

function routeTime(encounter,t){
  if(!encounter||t<encounter.start)return t;
  const dt=t-encounter.start,b=Math.min(dt/brake,1);
  const resume=Math.max(0,dt-animalVisitSeconds),u=Math.min(resume/glide,1);
  return encounter.at+encounter.speed*brake*(b-integralEase(b))+
    glide*integralEase(u)+Math.max(0,resume-glide);
}
function routeSpeed(encounter,t){
  if(!encounter||t<encounter.start)return 1;
  const dt=t-encounter.start;
  if(dt<brake)return encounter.speed*(1-ease(dt/brake));
  return ease((dt-animalVisitSeconds)/glide);
}
export function beginAnimalVisit(work,index,t){
  const code=work.models[index];
  if(!Number.isFinite(t)||(!winged.has(code)&&!portraitSubjects.has(code)))return;
  // A tiger and a butterfly can belong to one photograph. Visiting either
  // should leave the other's accumulated route time untouched.
  if(!encounters.has(work.id))encounters.set(work.id,[]);
  if(work.id===prideId)index=0;
  const subjects=encounters.get(work.id),previous=subjects[index];
  subjects[index]={start:t,at:routeTime(previous,t),speed:routeSpeed(previous,t)};
}
function portraitSpeed(pose,rate,encounter,now,workId){
  if(!encounter||rate===1)return pose;
  pose.vx*=rate;pose.vz*=rate;pose.speed*=rate;
  // Settle the feet before resting. Most animals retain their current
  // stance. The drowsy tabby sits and closes its eyes during a visit.
  const dt=now-encounter.start;
  if(workId==='wix-upload-2025-023'){
    const nap=ease((dt-.178)/1.071)*(1-ease((dt-6.86)/1.12));
    pose.rest=Math.max(pose.rest,nap);
  }
  return pose;
}
function wingSpeed(pose,ratio){
  if(ratio<1){
    pose.vx*=ratio;pose.vz*=ratio;pose.speed*=ratio;
    pose.rest=1-(1-pose.rest)*ratio;
  }
  return pose;
}
// A shared path keeps the adult and cub side by side through turns and
// rest. A moving tangent frame lets the cub trot ahead and drop back without
// crossing the adult's legs. Both velocities are derivatives of the path.
function pridePath(homeX,homeZ,travel,seed,rest,cub,out){
  const speed=.055,turn=speed*travel;
  const bearing=Math.atan2(homeZ,homeX)+turn;
  const phase=Math.acos(Math.min(1,Math.max(-1,(Math.hypot(homeX,homeZ)-45)/34)));
  const f=.587,u=phase+turn*f;
  const r=45+34*Math.cos(u),dr=-34*f*Math.sin(u),ddr=-34*f*f*Math.cos(u);
  const c=Math.cos(bearing),s=Math.sin(bearing);
  const length=Math.sqrt(dr*dr+r*r);
  const tx=(c*dr-s*r)/length,tz=(s*dr+c*r)/length;
  let x=r*c,z=r*s,along=speed*length,across=0;
  if(cub){
    const curl=speed*(r*r+2*dr*dr-r*ddr)/(length*length);
    const skip=.773*travel+seed,sway=.641*travel;
    const lead=.201+.397*Math.sin(skip),side=1.842+.175*Math.sin(sway);
    x+=tx*lead-tz*side;z+=tz*lead+tx*side;
    along+=.397*.773*Math.cos(skip)-side*curl;
    across=.175*.641*Math.cos(sway)+lead*curl;
  }
  const vx=tx*along-tz*across,vz=tz*along+tx*across;
  out.course=Math.atan2(-vz,vx);
  return position(out,x,z,vx*(1-rest),vz*(1-rest),rest);
}

export function animalRoamPose(code,homeX,homeZ,index,seed,time,workId,out={}){
  // The bear stays in its heart and the dated scorpion among its petals.
  // Search, streaming and animation must agree on the same location.
  if(workId==='wix-upload-2026-040'||workId==='wix-upload-2024-032')return null;
  if(!roaming.has(code))return null;
  const route=workId===prideId?0:index;
  const now=Number.isFinite(time)?Math.max(0,time):0,phase=route*1.7+(Number(seed)||0);
  const encounter=encounters.get(workId)?.[route];
  const t=encounter?routeTime(encounter,now):now,rate=encounter?routeSpeed(encounter,now):1;
  if(index>0&&winged.has(code)&&floralFlights.has(workId)){
    return wingSpeed(blossomFlight(homeX,homeZ,seed,t,index,out),rate);
  }
  const isResting=resting.has(code), rest=isResting?animalRest(code,t,phase):0;
  const shifted=phase*1.3;
  const travel=isResting?t-(restIntegral(t+shifted)-restIntegral(shifted)):t;
  if(workId===prideId){
    const pose=pridePath(homeX,homeZ,travel,seed,rest,code==='cub',out);
    return portraitSpeed(pose,rate,encounter,now,workId);
  }
  if(index===0&&hearth.has(workId)){
    // Four rest cycles bring the companions back around the fire. Their
    // loops keep a clear central radius and leave the whole forest walkable.
    const cycle=2*Math.PI/(isResting?92:152);
    const a=cycle*travel,wave=.5-.5*Math.cos(a);
    const reach=58+12*varied(seed,0,8);
    const r=8+reach*wave*wave;
    const dr=reach*wave*Math.sin(a);
    const angle=Math.atan2(homeZ,homeX)+a+.43*Math.sin(a)+.12*(Math.sin(2*a+seed)-Math.sin(seed));
    const da=1+.43*Math.cos(a)+.24*Math.cos(2*a+seed);
    const c=Math.cos(angle),s=Math.sin(angle),k=cycle*(1-rest);
    const pose=position(out,c*r,s*r,(dr*c-r*s*da)*k,(dr*s+r*c*da)*k,rest);
    if(winged.has(code))return rate<1?wingSpeed(pose,rate):pose;
    return portraitSpeed(pose,rate,encounter,now,workId);
  }
  // Start companions on different sides of the same clearing. Keep this
  // offset inside the trajectory so streaming, the map and visits agree.
  // Followers and returning pollinators use their own routes above.
  if(index>0){
    homeX+=index===1?2.68:index===2?-2.45:1.54;
    homeZ+=index===1?-1.43:index===2?1.37:2.45;
  }
  const slow=code==='turtle'?.0045:code==='frog'?.016:code==='scorpion'?.009:code==='snake'?.013:
    winged.has(code)?.036:(swimming.has(code)||drifting.has(code))?.012:.040;
  const ax=Math.asin(Math.max(-.999,Math.min(.999,homeX/roamLimit)));
  const az=Math.asin(Math.max(-.999,Math.min(.999,homeZ/roamLimit)));
  const rateX=slow*(.75+.5*varied(seed,index,1)),rateZ=slow*(.65+.5*varied(seed,index,2));
  const tx=ax+travel*rateX,tz=az+travel*rateZ;
  const vx=roamLimit*Math.cos(tx)*rateX*(1-rest),vz=roamLimit*Math.cos(tz)*rateZ*(1-rest);
  const pose=position(out,roamLimit*Math.sin(tx),roamLimit*Math.sin(tz),vx,vz,rest);
  if(rate<1&&portraitSubjects.has(code))return portraitSpeed(pose,rate,encounter,now,workId);
  return rate<1?wingSpeed(pose,rate):pose;
}

// Only compare ground animals. Read one snapshot for every participant, so
// a different loading order cannot make two neighbours chase each other.
const neighbours=[];
export function gatherNeighbours(groups){
  neighbours.length=0;
  for(const group of groups)for(const pivot of group.children){
    const {animalCode:code,locomotion:state}=pivot.userData;
    if(!state||(!land.has(code)&&!crawling.has(code)))continue;
    state.lastX=state.x;state.lastZ=state.z;
    neighbours.push(state);
  }
}

function social(state,pose,visitor,dt,seed,t){
  if(!dt||pose.rest>=1)return;
  let x=0,z=0,closest=36;
  for(const other of neighbours){
    if(other===state||state.family&&other.family)continue;
    const vx=other.lastX-pose.x,vz=other.lastZ-pose.z,d=vx*vx+vz*vz;
    if(d>=closest||d<.0001)continue;
    closest=d;
    const distance=Math.sqrt(d);
    // Approach gently from the side, separating at close range.
    const reach=distance<2.5?-.50*(2.5-distance):.48*Math.sin(Math.PI*(distance-2.5)/3.5);
    const drift=.23*Math.sin(t*.62+seed)*(1-distance/6);
    x=(vx*reach-vz*drift)/distance;
    z=(vz*reach+vx*drift)/distance;
  }
  if(visitor){
    const dx=pose.x-visitor.x,dz=pose.z-visitor.z;
    const d=Math.sqrt(dx*dx+dz*dz);
    if(d>0&&d<3.5){
      const giveWay=.52*ease(1-d/3.5)/Math.max(.44,d);
      x+=dx*giveWay;z+=dz*giveWay;
    }
  }
  const smooth=1-Math.exp(-dt*2.25*(1-pose.rest));
  state.socialX+=(x-state.socialX)*smooth;
  state.socialZ+=(z-state.socialZ)*smooth;
}

const sample={};
export function animateAnimal(group,time,visitorPosition){
  const t=Number.isFinite(time)?time:0,seed=Number(group.userData.motionSeed)||0;
  const angle=group.rotation.y,c=Math.cos(angle),s=Math.sin(angle);
  for(let i=0;i<group.children.length;i++){
    const pivot=group.children[i],code=pivot.userData.animalCode,base=pivot.userData.animalBase;
    if(!base)continue;
    const pollinator=i>0&&winged.has(code)&&floralFlights.has(group.userData.workId);
    const homeX=group.position.x+(pollinator?c*base.x+s*base.z:0);
    const homeZ=group.position.z+(pollinator?c*base.z-s*base.x:0);
    const pose=animalRoamPose(code,homeX,homeZ,i,seed,t,group.userData.workId,sample);
    if(!pose)continue;
    let state=pivot.userData.locomotion;
    if(!state||t<state.time){
      state=pivot.userData.locomotion={x:pose.x,z:pose.z,time:t,step:seed,travelled:0,socialX:0,socialZ:0};
    }
    const elapsed=t-state.time,dt=Math.min(.15,elapsed);
    const family=group.userData.workId===prideId;
    const visit=encounters.get(group.userData.workId)?.[family?0:i];
    const viewing=visit&&portraitSubjects.has(code);
    const speedScale=viewing?routeSpeed(visit,t):1;
    state.still=viewing?ease((t-visit.start)/.458)*(1-speedScale):0;
    if(family){
      state.family=true;
      if(state.direction===undefined)state.direction=pose.course;
      if(i===1){
        const parent=group.children[0].userData.locomotion;
        state.socialX=parent.socialX;state.socialZ=parent.socialZ;
      }else social(state,pose,visitorPosition,dt*speedScale,seed,t);
    }else if(land.has(code)||crawling.has(code))social(state,pose,visitorPosition,dt*speedScale,seed,t);
    const worldX=pose.x+state.socialX,worldZ=pose.z+state.socialZ;
    const dx=worldX-group.position.x,dz=worldZ-group.position.z;
    const vx=elapsed?worldX-state.x:pose.vx,vz=elapsed?worldZ-state.z:pose.vz;
    const distance=elapsed?Math.sqrt(vx*vx+vz*vz):0;
    state.x=worldX;state.z=worldZ;state.time=t;
    state.speed=elapsed?distance/elapsed:pose.speed;
    state.rest=pose.rest;state.run=Math.max(0,Math.min(1,(state.speed-1.8)/2));
    state.travelled+=distance;
    const legLength=(pivot.children[0]?.scale.x||1)*pivot.scale.x;
    const stride=resting.has(code)?1.17/(Math.max(.45,legLength)*(.28+.17*state.run)):code==='gorilla'?Math.PI*2/(1.47*legLength):code==='turtle'?3.2:2.05;
    state.step+=distance*stride;
    pivot.position.x=c*dx-s*dz;pivot.position.z=s*dx+c*dz;
    const ground=group.userData.terrain?group.userData.terrain(worldX,worldZ)-group.position.y:0;
    const aquatic=swimming.has(code)||drifting.has(code);
    const hop=code==='frog'?.21:code==='gorilla'?.011:code==='turtle'?.008:aquatic||winged.has(code)?0:.023+state.run*.058;
    const proximity=visitorPosition?Math.max(0,1-Math.hypot(worldX-visitorPosition.x,worldZ-visitorPosition.z)/6):0;
    const float=winged.has(code)?(.12+proximity*.16)*Math.sin((t+seed+i)*1.4):aquatic?.04*Math.sin(t*1.13+seed):0;
    state.lift=float;
    const bounce=hop*(1-state.rest)*(1-state.still)*Math.max(0,Math.sin(state.step))**2;
    const planted=pivot.userData.planted;
    state.bounce=planted?bounce:0;
    pivot.position.y=base.y+ground+float+(planted?0:bounce);
    const isCocotte=group.userData.detailedCocotte?.pivot===pivot;
    const isYorkshire=group.userData.yorkshireMotion?.pivot===pivot;
    const isEagle=code==='raptor' && Boolean(group.userData.detailedEagle);
    const isHummingbird=code==='bird' && Boolean(group.userData.hummingbirdClock);
    const forwardZ=winged.has(code)||code==='frog'||code==='scorpion'||code==='lioness'||code==='bear'||drifting.has(code);
    const offset=isCocotte||isYorkshire||isHummingbird?Math.PI:isEagle?-Math.PI/2:forwardZ?Math.PI/2:0;
    // Store the travel angle separately from the asset's local forward axis.
    // The first pose uses the tangent, and rest retains the last real heading.
    if(state.speed>.035){
      const desired=Math.atan2(-vz,vx);
      if(state.direction===undefined||elapsed>.6)state.direction=desired;
      else if(dt>0){
        const diff=Math.atan2(Math.sin(desired-state.direction),Math.cos(desired-state.direction));
        const damped=diff*(1-Math.exp(-dt*11));
        state.direction+=Math.sign(diff)*Math.max(Math.abs(damped),Math.abs(diff)-1.27);
      }
    }
    if(state.direction===undefined)state.direction=angle+pivot.rotation.y-offset;
    if(pollinator&&state.speed<=.035&&(!visit||t>=visit.start+animalVisitSeconds)){
      const faceFlower=angle-offset-state.direction;
      state.direction+=Math.atan2(Math.sin(faceFlower),Math.cos(faceFlower))*(1-Math.exp(-dt*1.5));
    }
    state.heading=state.direction-angle+offset;
    const heading=state.heading+pose.rest*(.065+.10*proximity)*Math.sin(.75*t+seed);
    if(planted&&group.userData.terrain){
      const yaw=angle+heading,u=Math.cos(yaw)*.61,v=Math.sin(yaw)*.61,groundAt=group.userData.terrain;
      const rise=(groundAt(worldX+u,worldZ-v)-groundAt(worldX-u,worldZ+v))/1.22;
      const bank=(groundAt(worldX+v,worldZ+u)-groundAt(worldX-v,worldZ-u))/1.22;
      pivot.rotation.set(-bank,heading,rise,'YXZ');
    }else pivot.rotation.y=heading;
  }
}
