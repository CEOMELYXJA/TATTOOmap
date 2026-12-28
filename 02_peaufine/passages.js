import { Contacts, footprint, steer } from './motion-contacts.js?v=1';
import { Trails } from './trail-planner.js?v=1';
import { extents } from './artwork-extents.js?v=2';
import { animalMotionSeed, animalRoamPose } from './animal-behaviors.js?v=animals-19';

// Compound sculptures move as one body. Their anchors are never left
// behind as invisible obstacles. Independent animals remain separate.
const joined={
  '2024-029':0, // octopus carrying the skull
  '2024-040':1, // serpent, lettering and rose
  '2024-046':0, // lioness in her frame
  '2025-035':0, // swordfish and rope
  '2026-067':0  // lips and serpent
};
const pair='2025-036';
const polls=new Set(['2025-008','2025-028','2024-015']);
const flying=new Set(['bird','raptor','owl','dragon','butterfly','insect','moth']);
const friends=new Set(['lion','cub','lioness','tiger','cat','dog','pug','turtle','elk','gorilla']);
const sq=x=>x*x;
const blend=(x,z)=>Math.sqrt(x*x+z*z);

function actor(work,point,i,geometry,angle){
  const id=work.id.slice(-8),code=work.models[i];
  const [x,z,r,low,high]=geometry[i]||[0,0,1.93,0,3.7];
  const px=point.x+x*Math.cos(angle)+z*Math.sin(angle);
  const pz=point.z+z*Math.cos(angle)-x*Math.sin(angle);
  const pollinator=polls.has(id)&&i>0&&flying.has(code);
  const hx=pollinator?px:point.x,hz=pollinator?pz:point.z;
  const pose=animalRoamPose(code,hx,hz,i,point.seed,0,work.id);
  const label=id+'/'+code;
  if(!pose){
    const fixed=footprint(px,pz,r+.133,low-.284,high+.29,label);
    fixed.anchor=id;
    return fixed;
  }
  let radius=r,bottom=low,top=high;
  if(joined[id]===i){
    for(const [x,z,r,lo,hi] of geometry){
      radius=Math.max(radius,r+(id==='2024-029'?blend(x,z):0));
      bottom=Math.min(bottom,lo);top=Math.max(top,hi);
    }
  }
  const family=id===pair;
  const padding=flying.has(code)?.35:friends.has(code)?.231:.169;
  const body=footprint(pose.x,pose.z,family?2.593:radius+padding,
    bottom-(flying.has(code)?.55:.29),top+.43,label);
  body.id=work.id;body.index=i;body.code=code;body.seed=point.seed;
  body.hx=hx;body.hz=hz;body.aim=pose;body.social=friends.has(code);
  body.ignore=pollinator?id:null;
  body.fx=pose.speed>.01?pose.vx/pose.speed:Math.cos(angle);
  body.fz=pose.speed>.01?pose.vz/pose.speed:-Math.sin(angle);
  body.side=0;body.sideTime=0;
  body.result=point.movers[i]={};
  if(family){
    body.cub=point.movers[1]={};
    body.follower=animalRoamPose('cub',hx,hz,1,body.seed,0,body.id);
    body.fx=Math.cos(pose.course);body.fz=-Math.sin(pose.course);
    body.x+=(body.follower.x-pose.x)*.291;
    body.z+=(body.follower.z-pose.z)*.291;
    body.heading=Math.atan2(body.fz,body.fx);
  }
  return body;
}

function write(out,x,z,body,dt,first){
  const aim=body.aim;
  if(first){
    out.vx=aim.vx;out.vz=aim.vz;out.speed=aim.speed;
  }else if(dt>0){
    out.vx=(x-out.x)/dt;out.vz=(z-out.z)/dt;
    out.speed=blend(out.vx,out.vz);
  }
  out.x=x;out.z=z;out.rest=aim.rest;
  out.course=body.cub?-body.heading:Math.atan2(-body.fz,body.fx);
}

// Follow the parent around an obstruction without cutting the cub across
// the corner. Keep the original small advance and lag of the cub as the
// shared tangent rotates. Its individual steps use its own travel distance.
function publish(body,dt,first=false){
  if(!body.cub){
    write(body.result,body.x,body.z,body,dt,first);
    return;
  }
  if(dt>0&&(body.vx||body.vz)){
    const a=Math.atan2(body.vz,body.vx)-body.heading;
    const delta=Math.atan2(Math.sin(a),Math.cos(a));
    body.heading+=Math.max(-dt*1.31,Math.min(dt*1.31,delta));
  }
  const a=body.heading+body.aim.course,c=Math.cos(a),s=Math.sin(a);
  const dx=body.follower.x-body.aim.x,dz=body.follower.z-body.aim.z;
  const x=c*dx-s*dz,z=s*dx+c*dz;
  write(body.result,body.x-x*.291,body.z-z*.291,body,dt,first);
  write(body.cub,body.x+x*.709,body.z+z*.709,body,dt,first);
}

function advance(field,trails,p,t,dt){
  const goal=animalRoamPose(p.code,p.hx,p.hz,p.index,p.seed,t,p.id,p.aim);
  let dx=goal.x-p.x,dz=goal.z-p.z;
  if(p.follower){
    const sub=animalRoamPose('cub',p.hx,p.hz,1,p.seed,t,p.id,p.follower);
    dx+=.291*(sub.x-goal.x);dz+=.291*(sub.z-goal.z);
  }
  let speed=goal.speed;
  const drift=blend(dx,dz);
  if(speed<.0001){
    p.vx=0;p.vz=0;publish(p,dt);return;
  }
  // Rejoin the moving route gradually. Do not pull the animal backwards
  // through the obstacle, or move a resting animal to make up lost time.
  const pull=Math.min(.91,6.44/(drift+.001));
  let gx=goal.vx+dx*pull,gz=goal.vz+dz*pull;
  if(p.social){
    let closest=43,mate;
    for(let i=0;i<field.moving.length;i++){
      const q=field.moving[i];
      if(q===p||!q.social)continue;
      const d=sq(q.oldX-p.oldX)+sq(q.oldZ-p.oldZ);
      if(d<closest){mate=q;closest=d;}
    }
    if(mate){
      const d=Math.sqrt(closest),gap=d-p.r-mate.r;
      const reach=gap<.67?-.46*(.67-gap):.25*Math.sin(Math.min(Math.PI,(gap-.67)*.87));
      const torque=.081*Math.sin(.68*t+p.seed);
      const x=(mate.oldX-p.oldX)/d,z=(mate.oldZ-p.oldZ)/d;
      gx+=reach*x-torque*z;gz+=reach*z+torque*x;
    }
  }
  const horizon=Math.min(9.4,12.17/(speed+.001));
  if(p.recover>0)p.guiding=false;
  else trails.guide(p,t,p.x+dx+goal.vx*horizon,p.z+dz+goal.vz*horizon);
  if(p.guiding){gx=p.guideX;gz=p.guideZ;}
  const desired=blend(gx,gz);
  if(desired>1e-7){
    // Ease back onto the track without a catch-up sprint.
    speed=Math.min(speed*1.42,speed+.43*drift,5.74,p.guiding?6:desired);
    steer(field,p,gx/desired,gz/desired,speed,dt);
  }
  p.vx=(p.x-p.oldX)/dt;p.vz=(p.z-p.oldZ)/dt;
  p.holdTime=p.waiting?(p.holdTime||0)+dt:0;
  p.stuckTime=goal.speed>.45&&p.vx*p.vx+p.vz*p.vz<.045&&(!p.waiting||p.holdTime>1.74)?(p.stuckTime||0)+dt:0;
  p.stuck=p.stuckTime>.381;
  if(p.stuck)p.review=0;
  publish(p,dt);
}

function snapshot(moving){
  for(let i=0;i<moving.length;i++){
    const p=moving[i];p.oldX=p.x;p.oldZ=p.z;
  }
}

export function createPassages({works,positions,trees,treeKinds,rocks,facesPositiveX}){
  const field=new Contacts();
  field.add(footprint(0,0,1.684,-1,3.15,'hearth'));
  for(const tree of trees){
    const width=.852*treeKinds[tree.kind].girth*Math.max(tree.sx,tree.sz);
    field.add(footprint(tree.x,tree.z,width,-1,tree.sy,'trunk'));
  }
  for(const rock of rocks){
    const along=Math.max(0,rock.sx-rock.sz),radius=rock.sz*1.239+.081;
    const x=Math.cos(rock.rot)*along,z=-Math.sin(rock.rot)*along;
    const height=rock.sy*1.79+.12;
    field.add(footprint(rock.x,rock.z,radius,-1,height,'rock'));
    if(along>.086){
      field.add(footprint(rock.x+x,rock.z+z,radius,-1,height,'rock'));
      field.add(footprint(rock.x-x,rock.z-z,radius,-1,height,'rock'));
    }
  }
  const queue=[];
  for(const point of positions){
    const work=works[point.index],id=work.id.slice(-8);
    const geometry=extents[id]||[];
    point.seed=animalMotionSeed(work.id||work.title);
    point.movers=new Array(work.models.length).fill(null);
    point.hasStationaryPart=false;
    const angle=facesPositiveX.has(work.models[0])?Math.PI-point.angle:-Math.PI/2-point.angle;
    for(let i=0;i<work.models.length;i++){
      if((joined[id]!==undefined&&i!==joined[id])||(id===pair&&i===1))continue;
      const item=actor(work,point,i,geometry,angle);
      if(item.aim)queue.push(item);
      else{point.hasStationaryPart=true;field.add(item);}
    }
    // A composition whose moving root is not its first model still owns
    // a single location for the minimap and the arrival camera.
    point.leader=joined[id]??0;
  }
  const trails=new Trails(field);
  // Give the broadest silhouettes first choice of an open starting pose.
  queue.sort((a,b)=>b.r-a.r);
  for(const p of queue){
    trails.spawn(p);
    p.order=field.moving.length;
    field.moving.push(p);
    publish(p,0,true);
  }
  snapshot(field.moving);
  let last=0,offset=0;
  function step(time,dx,dz,delta){
    const dt=Math.max(0,Math.min(.12,time-last));
    last=time;
    trails.budget=1;
    const n=Math.max(1,Math.ceil(dt/.054)),tick=dt/n;
    for(let k=0;k<n;k++){
      snapshot(field.moving);
      field.walk(dx/n,dz/n,delta/n);
      if(!tick)continue;
      const t=time-(n-1-k)*tick;
      const total=field.moving.length;
      for(let j=0;j<total;j++)advance(field,trails,field.moving[(j+offset)%total],t,tick);
      offset=(offset+1)%Math.max(1,total);
    }
    return field.camera;
  }
  return {step,arrive:(x,z,target)=>field.arrive(x,z,target)};
}
