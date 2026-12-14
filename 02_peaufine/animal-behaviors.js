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
export function animalRoamPose(code,homeX,homeZ,index,seed,time,workId){
  // The framed plush and its rainbow form a single animated sculpture.
  // Search, streaming and animation must agree on the same location.
  if(workId==='wix-upload-2026-040')return null;
  if(!roaming.has(code))return null;
  const t=Number.isFinite(time)?Math.max(0,time):0, phase=index*1.7+(Number(seed)||0);
  const isResting=resting.has(code), rest=isResting?animalRest(code,t,phase):0;
  const shifted=phase*1.3;
  const travel=isResting?t-(restIntegral(t+shifted)-restIntegral(shifted)):t;
  const slow=code==='turtle'?.0045:code==='frog'?.016:code==='scorpion'?.009:code==='snake'?.013:
    winged.has(code)?.036:(swimming.has(code)||drifting.has(code))?.012:.040;
  const ax=Math.asin(Math.max(-.999,Math.min(.999,homeX/roamLimit)));
  const az=Math.asin(Math.max(-.999,Math.min(.999,homeZ/roamLimit)));
  const varied=(n)=>{const v=Math.sin(seed*12.9898+index*78.233+n*37.719)*43758.5453;return v-Math.floor(v);};
  const rateX=slow*(.75+.5*varied(1)),rateZ=slow*(.65+.5*varied(2));
  const tx=ax+travel*rateX,tz=az+travel*rateZ;
  const vx=roamLimit*Math.cos(tx)*rateX*(1-rest),vz=roamLimit*Math.cos(tz)*rateZ*(1-rest);
  return {x:roamLimit*Math.sin(tx),z:roamLimit*Math.sin(tz),vx,vz,speed:Math.hypot(vx,vz),rest};
}
export function animateAnimal(group,time,visitorPosition) {
  const t=Number.isFinite(time)?time:0,seed=Number(group.userData.motionSeed)||0;
  for(let i=0;i<group.children.length;i++){
    const pivot=group.children[i],code=pivot.userData.animalCode,base=pivot.userData.animalBase;
    if(!base)continue;
    const pose=animalRoamPose(code,group.position.x,group.position.z,i,seed,t,group.userData.workId);
    if(!pose)continue;
    let state=pivot.userData.locomotion;
    if(!state)state=pivot.userData.locomotion={x:pose.x,z:pose.z,time:t,step:seed,socialX:0,socialZ:0};
    const elapsed=Math.max(0,t-state.time),dt=Math.min(.1,elapsed);
    // Nearby land animals gently circle one another instead of colliding.
    let targetX=0,targetZ=0;
    if(land.has(code)||crawling.has(code)){
      let closest=36,friend=null;
      for(const other of group.parent?.children || []){
        if(other===group||other.userData.artIndex===undefined)continue;
        for(const child of other.children){
          const companion=child.userData.locomotion;
          if(!companion||!(land.has(child.userData.animalCode)||crawling.has(child.userData.animalCode)))continue;
          const d=(companion.x-pose.x)**2+(companion.z-pose.z)**2;
          if(d<closest){closest=d;friend=companion;}
        }
      }
      if(friend){const a=Math.atan2(friend.z-pose.z,friend.x-pose.x)+Math.sin(t*.7+seed)*.45;
        const reach=.6*(1-Math.sqrt(closest)/6)*(1-pose.rest);targetX=Math.cos(a)*reach;targetZ=Math.sin(a)*reach;}
    }
    const socialBlend=1-Math.exp(-dt*2);
    state.socialX+=(targetX-state.socialX)*socialBlend;state.socialZ+=(targetZ-state.socialZ)*socialBlend;
    const worldX=pose.x+state.socialX,worldZ=pose.z+state.socialZ;
    const dx=worldX-group.position.x,dz=worldZ-group.position.z,angle=group.rotation.y;
    const localX=Math.cos(angle)*dx-Math.sin(angle)*dz,localZ=Math.sin(angle)*dx+Math.cos(angle)*dz;
    const vx=worldX-state.x,vz=worldZ-state.z,distance=Math.hypot(vx,vz);
    state.time=t;state.x=worldX;state.z=worldZ;state.speed=elapsed>0?distance/elapsed:pose.speed;
    state.rest=pose.rest;state.run=Math.max(0,Math.min(1,(state.speed-1.8)/2));
    state.step+=distance*(code==='turtle'?3.2:2.05);
    pivot.position.x=localX;pivot.position.z=localZ;
    const ground=group.userData.terrain?group.userData.terrain(worldX,worldZ)-group.position.y:0;
    const hop=code==='frog'?.13:code==='turtle'?.008:(swimming.has(code)||drifting.has(code))?0:.025+state.run*.09;
    pivot.position.y=base.y+ground+hop*(1-state.rest)*Math.pow(Math.max(0,Math.sin(state.step)),2)+(swimming.has(code)||drifting.has(code)?.04*Math.sin(t*1.13+seed):0);
    if(state.speed>.05){
      // The procedural animal usually faces +X or +Z, but some replacement
      // GLBs were authored facing the opposite axis. Only apply an override
      // after that specific asset has actually replaced its fallback model.
      const isCocotte=group.userData.detailedCocotte?.pivot===pivot;
      const isYorkshire=group.userData.yorkshireMotion?.pivot===pivot;
      const isEagle=code==='raptor' && Boolean(group.userData.detailedEagle);
      const isHummingbird=code==='bird' && Boolean(group.userData.hummingbirdClock);
      const forwardZ=winged.has(code)||code==='frog'||code==='scorpion'||code==='lioness'||code==='bear'||drifting.has(code);
      const offset=isCocotte||isYorkshire||isHummingbird?Math.PI:isEagle?-Math.PI/2:forwardZ?Math.PI/2:0;
      // A lagging turn can point backwards even when the position moves
      // forward. Align every moving frame with its actual displacement.
      state.heading=Math.atan2(-vz,vx)-angle+offset;
      pivot.rotation.y=state.heading;
    }
  }
}
