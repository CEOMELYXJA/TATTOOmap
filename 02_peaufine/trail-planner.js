// Local detours for tree clusters and blind corners. Each node stores the
// distance to the closest solid, so a small companion can take a gap that
// a lion cannot. This only chooses the heading. The contact solver still
// checks every actual step, including against other moving subjects.
const side=181,center=90,count=side*side;
const offsets=[1,-1,side,-side,side+1,side-1,-side+1,-side-1];
const clamp=n=>Math.max(-89,Math.min(89,n));
const xAt=node=>node%side-center,zAt=node=>Math.floor(node/side)-center;
const square=x=>x*x;

function clearance(solids,above){
  const gap=new Float32Array(count).fill(4);
  for(const q of solids){
    if(q.high<=above)continue;
    const x=q.x+center,z=q.z+center,r=q.r+3.72;
    const west=Math.max(0,Math.ceil(x-r)),east=Math.min(side-1,Math.floor(x+r));
    const north=Math.max(0,Math.ceil(z-r)),south=Math.min(side-1,Math.floor(z+r));
    for(let v=north;v<=south;v++)for(let u=west;u<=east;u++){
      const d=Math.sqrt(square(x-u)+square(z-v))-q.r;
      const k=u+v*side;
      if(d<gap[k])gap[k]=d;
    }
  }
  return gap;
}


// Keep the width of the widest route back to the central clearing.
// A visible opening between trunks can be a dead end for a larger body.
// Flood in descending clearance bands, once, independently of frame rate.
function connected(gap,escape){
  const capacity=new Uint8Array(count),max=80;
  const bins=Array.from({length:max+1},()=>[]);
  let start=0,best=Infinity;
  for(let x=-12;x<=12;x++)for(let z=-12;z<=12;z++){
    const k=center+x+(center+z)*side;
    if(gap[k]<3.45)continue;
    const d=x*x+z*z;
    if(d<best){start=k;best=d;}
  }
  if(!start)return gap;
  const seed=Math.floor(gap[start]*20);
  capacity[start]=seed;bins[seed].push(start);
  for(let w=max;w>0;w--){
    const stack=bins[w];
    while(stack.length){
      const k=stack.pop();
      if(capacity[k]!==w)continue;
      for(let j=0;j<8;j++){
        const q=k+offsets[j];
        if(capacity[q]>=w||Math.abs(xAt(q))>=90||Math.abs(zAt(q))>=90)continue;
        const value=Math.min(w,Math.floor(gap[q]*20));
        if(value<=capacity[q])continue;
        capacity[q]=value;escape[q]=k;bins[value].push(q);
      }
    }
  }
  for(let i=0;i<gap.length;i++)gap[i]=capacity[i]*.05;
  return gap;
}

function open(field,p,x,z,pad){
  const dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz;
  if(d2>39.69)return false;
  for(let j=0;j<field.n;j++){
    const q=field.near[j];
    if(q.fx!==undefined||q===field.camera)continue;
    const u=q.x-p.x,v=q.z-p.z;
    const a=u*dx+v*dz;
    if(a<=0)continue;
    const t=Math.min(1,a/(d2+1e-15));
    if(square(u-t*dx)+square(v-t*dz)<square(p.r+q.r+pad))return false;
  }
  return true;
}

export class Trails{
  constructor(field){
    this.field=field;
    this.retreat=new Int32Array(count);
    this.overhead=new Int32Array(count);
    this.ground=connected(clearance(field.fixed,0),this.retreat);
    this.high=connected(clearance(field.fixed,1.26),this.overhead);
    this.mark=new Uint32Array(count);
    this.parent=new Int32Array(count);
    this.cost=new Float32Array(count);
    this.score=new Float32Array(count);
    this.heap=new Int32Array(12500);
    this.serial=0;
    this.budget=0;
  }
  spawn(p){
    const gap=p.low>1.26?this.high:this.ground;
    const x=Math.round(p.x),z=Math.round(p.z);
    const min=p.r+.211;
    if(gap[x+center+(z+center)*side]>=min&&this.field.clear(p,p.x,p.z,.133))return;
    let best=Infinity,tx=p.x,tz=p.z;
    for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
      const a=x+i,b=z+j;
      if(Math.abs(a)>=90||Math.abs(b)>=90)continue;
      const room=gap[a+center+(b+center)*side];
      if(room<min)continue;
      const score=square(a-p.x)+square(b-p.z)-1.64*(p.fx*i+p.fz*j)-.493*room;
      if(score>=best||!this.field.clear(p,a,b,.118))continue;
      best=score;tx=a;tz=b;
    }
    this.field.place(p,tx,tz);
  }
  push(node){
    const heap=this.heap,v=this.score[node];
    let i=this.length++;
    while(i>0){
      const parent=(i-1)>>1;
      if(this.score[heap[parent]]<=v)break;
      heap[i]=heap[parent];i=parent;
    }
    heap[i]=node;
  }
  pop(){
    const heap=this.heap,top=heap[0],last=heap[--this.length],score=this.score;
    let i=0;
    while(i*2+1<this.length){
      let j=i*2+1;
      if(j+1<this.length&&score[heap[j+1]]<score[heap[j]])j++;
      if(score[last]<=score[heap[j]])break;
      heap[i]=heap[j];i=j;
    }
    heap[i]=last;
    return top;
  }
  plan(p,tx,tz,t){
    const gap=p.low>1.26?this.high:this.ground;
    const x=Math.round(p.x),z=Math.round(p.z),min=p.r+.20;
    let start=-1,best=Infinity;
    for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
      const a=x+i,b=z+j;
      if(Math.abs(a)>=90||Math.abs(b)>=90)continue;
      const k=a+center+(b+center)*side;
      if(gap[k]<min)continue;
      const d=square(a-p.x)+square(b-p.z);
      if(d>=best||!open(this.field,p,a,b,.011))continue;
      best=d;start=k;
    }
    p.pathCount=0;
    if(start<0)return;
    const mark=this.mark,parent=this.parent,cost=this.cost,score=this.score;
    const id=this.serial+=2;
    this.length=0;
    mark[start]=id;parent[start]=-1;cost[start]=0;score[start]=0;
    this.push(start);
    best=Infinity;
    let choice=start;
    // Search work is bounded even when the intended path crosses solid rock.
    for(let j=0;j<1470&&this.length;j++){
      const k=this.pop();
      if(mark[k]===id+1)continue;
      mark[k]=id+1;
      const x=xAt(k),z=zAt(k),d=square(x-tx)+square(z-tz);
      if(d<best){best=d;choice=k;}
      if(d<1.64)break;
      if(cost[k]>96)continue;
      for(let i=0;i<8;i++){
        const q=k+offsets[i];
        if(mark[q]===id+1||gap[q]<min)continue;
        const a=xAt(q),b=zAt(q);
        if(Math.abs(a)>=90||Math.abs(b)>=90)continue;
        const move=cost[k]+(i<4?1:1.4142)+.187/Math.max(.34,gap[q]-p.r);
        if(mark[q]===id&&move>=cost[q])continue;
        cost[q]=move;parent[q]=k;mark[q]=id;
        score[q]=move+1.423*Math.sqrt(square(a-tx)+square(b-tz));
        this.push(q);
      }
    }
    const route=p.path??=new Int32Array(100);
    // A continuous thicket can extend beyond this small search. Follow
    // its open side back to a wider junction before trying the route again.
    if(best>9&&(p.stuck||square(xAt(choice)-p.x)+square(zAt(choice)-p.z)<15)){
      const escape=p.low>1.26?this.overhead:this.retreat;
      let k=start;
      for(let i=0;i<18&&k;i++){
        route[p.pathCount++]=k;
        k=escape[k];
      }
      if(p.pathCount>2){
        for(let i=0,j=p.pathCount-1;i<j;i++,j--){const v=route[i];route[i]=route[j];route[j]=v;}
        p.exitUntil=t+Math.min(6,10/Math.max(p.aim.speed,.8));
        return;
      }
      p.pathCount=0;
    }
    for(let k=choice;k!==-1&&p.pathCount<route.length;k=parent[k])route[p.pathCount++]=k;
  }
  guide(p,t,tx,tz){
    const field=this.field;
    p.guiding=false;
    if(!p.pathCount&&p.review>t)return;
    field.collect(p,6.48);
    if(!(p.review>t)&&!(p.exitUntil>t&&p.pathCount&&p.stuckTime<.36)){
      const x=tx-p.x,z=tz-p.z,d2=x*x+z*z,range=Math.min(1,5.88/Math.sqrt(d2+.0001));
      if(!p.stuck&&(d2<.39||open(field,p,p.x+x*range,p.z+z*range,.19))){
        p.pathCount=0;p.review=t+.19+p.order*.0015;
        return;
      }
      if(this.budget>0){
        this.budget--;
        const gap=p.low>1.26?this.high:this.ground;
        let best=Infinity,goalX=clamp(Math.round(tx)),goalZ=clamp(Math.round(tz));
        // An analytical route can temporarily run through the centre of a
        // boulder. Aim for the nearest exit beyond it, never its solid core.
        for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
          const xx=clamp(Math.round(tx)+i),zz=clamp(Math.round(tz)+j);
          if(gap[xx+center+(zz+center)*side]<p.r+.343)continue;
          const d=i*i+j*j-.42*(p.aim.vx*i+p.aim.vz*j);
          if(d<best){goalX=xx;goalZ=zz;best=d;}
        }
        this.plan(p,goalX,goalZ,t);
        p.review=t+(p.pathCount>1?1.19:.251)+p.order*.001;
      }
    }
    while(p.pathCount>0){
      const n=p.path[p.pathCount-1];
      if(square(xAt(n)-p.x)+square(zAt(n)-p.z)>.319)break;
      p.pathCount--;
      if(!p.pathCount)p.review=Math.min(p.review,t+.033);
    }
    for(let i=Math.max(0,p.pathCount-8);i<p.pathCount;i++){
      const k=p.path[i],x=xAt(k),z=zAt(k);
      if(!open(field,p,x,z,.067))continue;
      p.pathCount=i+1;
      p.guideX=x-p.x;p.guideZ=z-p.z;p.guiding=true;
      return;
    }
    if(p.pathCount){p.pathCount=0;p.review=t+.071;}
  }
}
