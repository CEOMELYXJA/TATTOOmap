// Solid footprints live in the same XZ plane as the paths and the map.
// The fixed grid is expanded once at placement time. One cell lookup then
// covers the largest moving group, its look-ahead and its braking distance.
const size=36,cell=6,reach=9.4,epsilon=.0004;
const zone=x=>Math.min(size-1,Math.max(0,Math.floor(x/cell)+size/2));
const sq=x=>x*x;

export function footprint(x,z,r,low=0,high=10,label=''){
  return {x,z,r,low,high,label,oldX:x,oldZ:z,vx:0,vz:0};
}
function compatible(p,q){
  // Independent subjects on the same tattoo still meet. Only the three
  // pollinators can intentionally alight on their own flower.
  if(p===q||p.ignore&&p.ignore===q.anchor)return false;
  return p.high>q.low&&q.high>p.low;
}

export class Contacts {
  constructor(){
    this.cells=Array.from({length:size*size},()=>[]);
    this.fixed=[];
    this.moving=[];
    this.near=[];
    this.n=0;
    this.camera=footprint(0,0,.318,0,1.968,'visitor');
    this.hasCamera=false;
  }
  add(q){
    const r=q.r+reach;
    const right=zone(q.x+r),top=zone(q.z+r);
    for(let u=zone(q.x-r);u<=right;u++)for(let v=zone(q.z-r);v<=top;v++){
      this.cells[u+size*v].push(q);
    }
    this.fixed.push(q);
  }
  clear(p,x,z,pad=0){
    if(Math.max(Math.abs(x),Math.abs(z))>89.98)return false;
    const cell=this.cells[zone(x)+size*zone(z)];
    for(let j=0;j<2;j++){
      const list=j?this.moving:cell;
      for(let i=0;i<list.length;i++){
        const q=list[i];
        if(!compatible(p,q))continue;
        const dx=x-q.x,dz=z-q.z,r=p.r+q.r+pad;
        if(dx*dx+dz*dz<r*r)return false;
      }
    }
    return true;
  }
  // This is only used before the first frame or after an explicit jump.
  // A visible subject is never teleported to solve a contact.
  place(p,x,z){
    if(this.clear(p,x,z,.046)){p.x=x;p.z=z;return;}
    for(let i=1;i<=225;i++){
      const r=.224*i,steps=8+5*i;
      for(let j=0;j<steps;j++){
        const a=j*6.28318530718/steps+i*.193;
        const u=x+r*Math.cos(a),v=z+r*Math.sin(a);
        if(!this.clear(p,u,v,.047))continue;
        p.x=u;p.z=v;return;
      }
    }
    // A heavily clustered edge can still use a free clearing farther in.
    for(let u=-88;u<=88;u+=2)for(let v=-88;v<=88;v+=2){
      if(this.clear(p,u,v,.047)){p.x=u;p.z=v;return;}
    }
    throw Error('No free space for '+p.label);
  }
  collect(p,look){
    const cell=this.cells[zone(p.x)+size*zone(p.z)];
    const near=this.near;
    let n=0;
    for(let j=0;j<2;j++){
      const list=j?this.moving:cell;
      for(let i=0;i<list.length;i++){
        const q=list[i],dx=q.x-p.x,dz=q.z-p.z,r=p.r+q.r+look;
        if(dx*dx+dz*dz>r*r||!compatible(p,q))continue;
        near[n++]=q;
      }
    }
    if(this.hasCamera&&p!==this.camera&&compatible(p,this.camera))near[n++]=this.camera;
    this.n=n;
  }
  // Intersect the whole requested segment with every solid, advance to the
  // earliest contact and project the remaining travel onto its tangent.
  // A second plane handles corners. A blocked step is discarded.
  slide(p,dx,dz,limit=89.7){
    const near=this.near;
    let x=p.x,z=p.z;
    for(let pass=0;pass<4;pass++){
      dx=Math.max(-limit,Math.min(limit,x+dx))-x;
      dz=Math.max(-limit,Math.min(limit,z+dz))-z;
      const len2=dx*dx+dz*dz;
      if(len2<1e-11)break;
      let time=1,hit=null;
      for(let j=0;j<this.n;j++){
        const q=near[j],hx=x-q.x,hz=z-q.z;
        const closing=-(hx*dx+hz*dz);
        if(closing<=0)continue;
        const gap=hx*hx+hz*hz-sq(p.r+q.r+.039);
        // The conjugate form is stable when already next to a surface.
        const disc=closing*closing-len2*gap;
        if(disc<=0)continue;
        const t=Math.max(0,gap)/(closing+Math.sqrt(disc));
        if(t>=time)continue;
        time=t;hit=q;
      }
      if(!hit){x+=dx;z+=dz;break;}
      const advance=Math.max(0,time-epsilon/Math.sqrt(len2));
      x+=dx*advance;z+=dz*advance;
      dx*=1-advance;dz*=1-advance;
      const nx=x-hit.x,nz=z-hit.z,d=nx*nx+nz*nz;
      if(d<1e-10)break;
      const inward=Math.min(0,(dx*nx+dz*nz)/d);
      dx-=inward*nx;dz-=inward*nz;
    }
    // For two bodies moving simultaneously, check their relative segment
    // as well. A previously accepted step has already cleared our old spot.
    const mx=x-p.x,mz=z-p.z;
    if(mx*mx+mz*mz>1e-10){
      for(let i=0;i<this.n;i++){
        const q=near[i];
        if(q.oldX===q.x&&q.oldZ===q.z)continue;
        const u=p.x-q.oldX,v=p.z-q.oldZ;
        const vx=mx-(q.x-q.oldX),vz=mz-(q.z-q.oldZ);
        const t=Math.max(0,Math.min(1,-(u*vx+v*vz)/(vx*vx+vz*vz+1e-20)));
        if(sq(u+t*vx)+sq(v+t*vz)<sq(p.r+q.r)-1e-8)return;
      }
    }
    p.x=x;p.z=z;
  }
  // Preserve the visitor's chosen angle, adjusting it only when necessary.
  arrive(x,z,target){
    const p=this.camera;
    this.hasCamera=true;
    if(!this.clear(p,x,z,.066)){
      const a=Math.atan2(z-target.z,x-target.x);
      const r=Math.hypot(x-target.x,z-target.z);
      let best=Infinity,bx=x,bz=z;
      for(let i=0;i<56;i++){
        const turn=(i%2===0?1:-1)*Math.ceil(i/2)*.1122;
        for(let j=0;j<9;j++){
          const range=r+.29*j;
          const u=target.x+range*Math.cos(a+turn),v=target.z+range*Math.sin(a+turn);
          const cost=turn*turn+.032*j*j;
          if(cost>=best||!this.clear(p,u,v,.09))continue;
          best=cost;bx=u;bz=v;
        }
      }
      x=bx;z=bz;
    }
    this.place(p,x,z);
    p.oldX=p.x;p.oldZ=p.z;
    p.vx=0;p.vz=0;
    return p;
  }
  walk(dx,dz,dt){
    const p=this.camera;
    p.oldX=p.x;p.oldZ=p.z;
    if(dx||dz){
      this.collect(p,Math.sqrt(dx*dx+dz*dz)+.47);
      this.slide(p,dx,dz,89.98);
    }
    p.vx=dt>0?(p.x-p.oldX)/dt:0;
    p.vz=dt>0?(p.z-p.oldZ)/dt:0;
    return p;
  }
}

// Free path along a candidate heading. Pad the look-ahead slightly, but
// never enlarge a nearby solid through the current location.
function runout(field,p,x,z,distance){
  let range=distance;
  for(let j=0;j<field.n;j++){
    const q=field.near[j],dx=q.x-p.x,dz=q.z-p.z;
    if(p.waiting===q||p.guiding&&q.fx===undefined&&q!==field.camera)continue;
    const ahead=dx*x+dz*z;
    if(ahead<=0)continue;
    const r=p.r+q.r+.041;
    if(ahead>range+r+.28)continue;
    const d=dx*dx+dz*dz;
    const pad=Math.min(.25,Math.max(0,(d-r*r)*.18/r));
    const slack=(r+pad)*(r+pad)-sq(dx*z-dz*x);
    if(slack<=0)continue;
    range=Math.min(range,Math.max(0,ahead-Math.sqrt(slack)));
  }
  return range;
}
const angles=[.34,.68,1.024,1.37,1.74,2.19,2.64,Math.PI];
const cosine=angles.map(Math.cos),sine=angles.map(Math.sin);

// At a crossing the smaller subject gives way before reaching the
// other's path. A stable order breaks ties. Opposing traffic still uses
// the right-hand detour below, and an idle neighbour can be walked around.
function crossingSpeed(field,p,gx,gz,speed){
  let allowed=speed;
  const held=p.waiting;
  p.waiting=null;
  for(let i=0;i<field.n;i++){
    const q=field.near[i];
    if(q.fx===undefined||q.r<p.r||(q.r===p.r&&q.order>=p.order))continue;
    const next=q.aim?Math.sqrt(sq(q.vx)+sq(q.vz)):speed;
    if(next<.19)continue;
    const dx=q.x-p.x,dz=q.z-p.z;
    const vx=q.aim?q.vx:q.fx*speed,vz=q.aim?q.vz:q.fz*speed;
    const cross=gx*vz-gz*vx;
    if(Math.abs(cross)<.38*next)continue;
    const forward=(dx*vz-dz*vx)/cross;
    const when=(dx*gz-dz*gx)/cross;
    if(forward<0)continue;
    const radius=p.r+q.r+.37;
    const dvx=gx*speed-vx,dvz=gz*speed-vz;
    const approach=(dx*dvx+dz*dvz)/(sq(dvx)+sq(dvz)+1e-12);
    if(when< -radius/next)continue;
    if(held!==q){
      if(approach<=0||approach>2.62||when<0)continue;
      if(sq(dx-approach*dvx)+sq(dz-approach*dvz)>sq(radius+.17))continue;
    }
    const clearance=forward-Math.min(1.568*radius,radius*next/Math.abs(cross));
    const pace=speed*Math.min(1,Math.max(0,clearance/Math.max(.73,speed*.526),-.97*when*next/radius));
    if(pace<allowed){p.waiting=q;allowed=pace;}
  }
  return allowed;
}

// Prefer a short detour over stopping at a trunk. Two animals meeting
// head on both prefer their own right. Side memory avoids a zigzag when
// two nearly equivalent passages open on successive frames.
export function steer(field,p,gx,gz,speed,dt){
  const look=Math.min(4.65,1.25+speed*.95);
  field.collect(p,look+1.98);
  if(p.recover>0){
    p.guiding=false;
    p.waiting=null;
    p.recover-=dt;
    gx=p.escapeX;gz=p.escapeZ;
  }else if(p.stuckTime>.63){
    // A slower neighbour can pin a wing between itself and a rock.
    // Choose a free way out and commit to it long enough to turn.
    p.guiding=false;
    p.waiting=null;
    let best=0;
    for(let i=0;i<angles.length;i++){
      for(let j=1;j>=-1;j-=2){
        const c=cosine[i],s=sine[i]*j;
        const x=p.fx*c-p.fz*s,z=p.fz*c+p.fx*s;
        const d=runout(field,p,x,z,look);
        const clearance=d*(1+.154*(gx*x+gz*z)+.081*c);
        if(clearance>best){p.escapeX=x;p.escapeZ=z;best=clearance;}
      }
    }
    if(best>.19){
      gx=p.escapeX;gz=p.escapeZ;
      p.recover=.83+Math.min(.92,.87/speed);
    }
  }else speed=crossingSpeed(field,p,gx,gz,speed);
  if(speed<.003)return;
  p.sideTime-=dt;
  const wantX=gx,wantZ=gz;
  const room=runout(field,p,gx,gz,look);
  if(room<look){
    let best=room/look*2.82+1+.38*(gx*p.fx+gz*p.fz),side=0;
    for(let i=0;i<angles.length;i++){
      const c=cosine[i],s=sine[i];
      for(let j=1;j>=-1;j-=2){
        const x=wantX*c-wantZ*s*j,z=wantZ*c+wantX*s*j;
        const free=runout(field,p,x,z,look);
        const loyal=p.sideTime>0&&p.side===j?.37:0;
        const score=free/look*2.82+c+.38*(x*p.fx+z*p.fz)+loyal+.021*j;
        if(score>best){best=score;side=j;gx=x;gz=z;}
      }
      if(best>2.84+cosine[Math.min(i+1,7)]+.77)break;
    }
    if(side){p.side=side;p.sideTime=.634;}
  }
  const dot=gx*p.fx+gz*p.fz,diff=Math.atan2(gz*p.fx-gx*p.fz,dot);
  const rate=Math.max(-1,Math.min(1,diff*1.99))*dt*(speed>1?3.97:3.14);
  const c=Math.cos(rate),s=Math.sin(rate),fx=p.fx*c-p.fz*s,fz=p.fz*c+p.fx*s;
  p.fx=fx;p.fz=fz;
  const reduced=.12+.88*Math.max(0,gx*fx+gz*fz);
  const gap=runout(field,p,fx,fz,look);
  const stride=speed*dt*reduced*Math.min(1,.247+gap*.892);
  field.slide(p,fx*stride,fz*stride);
}
