// Approximate world-space stride lengths measured at paw contact in the
// normalized GLB rigs, in walk / trot / run order.
const strides={
  tiger:[.81,1.28,2.65],
  coon:[.97,1.53,3.14],
  cat:[1.02,1.60,3.30],
  pug:[1.25,1.98,4.09]
};
const modes=['walk','trot','run','sit','idle'];

function gait(current,speed,rest,canTrot){
  if(rest>.88&&speed<.21)return 'sit';
  if(speed<(current==='idle'?.15:.075))return 'idle';
  if(speed>(current==='run'?2.85:3.24))return 'run';
  if(canTrot&&speed>(current==='trot'?1.13:1.45))return 'trot';
  return 'walk';
}

export function advanceRig(state,time,breed){
  if(!state)return;
  const pose=state.pivot.userData.locomotion;
  if(!pose)return;
  const t=Number.isFinite(time)?time:0;
  const first=state.previousTime===null||t<state.previousTime;
  const dt=first?0:Math.min(.15,Math.max(0,t-state.previousTime));
  const travelled=first?0:Math.max(0,pose.travelled-state.lastDistance);
  state.previousTime=t;
  state.lastDistance=pose.travelled;
  const blend=first?1:1-Math.exp(-dt*8);
  const speed=first?pose.speed:state.filteredSpeed+(pose.speed-state.filteredSpeed)*blend;
  state.filteredSpeed=speed;
  const desired=gait(state.current,speed,pose.rest,state.actions.has('trot'));
  const target=state.actions.get(desired);
  if(!target)return;
  if(desired!==state.current){
    // Carry the contact phase into a new stride without restarting the feet.
    const phase=state.action.time/state.action.getClip().duration;
    if(!target.isScheduled()){
      target.reset().setEffectiveWeight(0).play();
      if(modes.indexOf(state.current)<3&&modes.indexOf(desired)<3)target.time=phase*target.getClip().duration;
    }
    state.current=desired;state.action=target;
  }
  for(let i=0;i<modes.length;i++){
    const action=state.actions.get(modes[i]);
    if(!action||!action.isScheduled())continue;
    const old=action.getEffectiveWeight(),weight=old+((action===target?1:0)-old)*blend;
    if(action!==target&&weight<.001){action.stop();continue;}
    action.setEffectiveWeight(weight);
    if(i<3){
      const length=strides[breed][i]*state.pivot.scale.x;
      // The mixer clock remains real time through blends and idle poses.
      // Only the step cycle advances by distance, including slow starts.
      action.setEffectiveTimeScale(dt>0?travelled*action.getClip().duration/(length*dt):0);
    }else action.setEffectiveTimeScale(1);
  }
  state.mixer.update(dt);
}
