import * as THREE from 'three';

const tau=Math.PI*2,zero=[0,0,0],unit=[1,1,1];
const ink='#24232a',wood='#785945',endgrain='#a47a56',trim='#c2a47a',bark='#44352e';
const hue=c=>new THREE.Color(c),v=(x,y,z)=>new THREE.Vector3(x,y,z);
function randomness(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

// Narrow bevels catch light along the sawn edges, including the thin shingles.
// Reuse the index buffer for all cut timber and folded metal panels.
const block=new THREE.BoxGeometry(1,1,1,3,3,3);
block.userData.constantTint=true;
const bevelSteps=[-.5,-.456,.456,.5];
const bevelPoint=v=>bevelSteps[Math.round((v+.5)*3)];
for(let i=0;i<block.attributes.position.count;i++){
  const a=block.attributes,p=new THREE.Vector3().fromBufferAttribute(a.position,i);
  p.set(bevelPoint(p.x),bevelPoint(p.y),bevelPoint(p.z));
  const center=p.clone().clampScalar(-.456,.456);
  p.sub(center).normalize();
  a.normal.setXYZ(i,p.x,p.y,p.z);
  p.multiplyScalar(.044).add(center);
  a.position.setXYZ(i,p.x,p.y,p.z);
}
export function plank(b,pos,size,color,rot){b.add(block,pos,size,color,rot);}

// Group small branches, individual needles and cut stones before copying
// them into the indexed artwork. Every landscape has its own silhouette.
export class Relief {
  constructor(){this.positions=[];this.colors=[];this.indices=[];}
  point(x,y,z,c,k=1){
    this.positions.push(x,y,z);this.colors.push(c.r*k,c.g*k,c.b*k);
  }
  rows(n,m,add,open=false){
    const start=this.positions.length/3,cols=open?m+1:m;
    for(let i=0;i<=n;i++)for(let j=0;j<cols;j++){
      add(i/n,j/m,j*tau/m);
      if(i===n||j===m)continue;
      const k=start+i*cols+j,l=start+i*cols+(j+1)%cols;
      this.indices.push(k,l,l+cols,k,l+cols,k+cols);
    }
  }
  branch(path,color,steps=10,sides=6){
    const arc=new THREE.CatmullRomCurve3(path.map(p=>v(...p))),c=hue(color);
    const tangent=v(),a=v(),b=v(),p=v(),q=v();
    let previous=-1,r;
    this.rows(steps,sides,(t,u,theta)=>{
      if(t!==previous){
        arc.getPoint(t,p);arc.getTangent(t,tangent);
        if(previous<0){
          a.set(-tangent.y,tangent.x,0);
          if(a.lengthSq()<.01)a.set(1,0,0);
        }
        b.crossVectors(tangent,a).normalize();a.crossVectors(b,tangent).normalize();
        const k=t*(path.length-1),i=Math.min(Math.floor(k),path.length-2);
        r=THREE.MathUtils.lerp(path[i][3],path[i+1][3],k-i);
        previous=t;
      }
      q.copy(p).addScaledVector(a,Math.cos(theta)*r).addScaledVector(b,Math.sin(theta)*r);
      this.point(q.x,q.y,q.z,c,.87+.11*Math.cos(3*theta+.69*t)+.13*t);
    });
  }
  stone(x,y,z,rx,ry,rz,base,rnd){
    const c=hue(base),pebble=rx<.091,segments=pebble?6:8;
    const yaw=rnd()*tau,d=rnd()*.58-.24,slant=rnd()*.45-.22;
    const cuts=Array.from({length:segments},()=>.745+.34*rnd());
    // Uneven ledges and a pale mineral line along one tilted bedding plane.
    const levels=pebble?[-1,-.58,.45,.92,1]:[-1,-.59,-.17,.14,.244,.32,.771,.948,1];
    const profile=pebble?[0,.86,1,.73,0]:[0,.85,.99,1,.964,.998,.84,.659,0];
    const tone=pebble?[.31,.49,.76,.99,1.07]:[.29,.37,.58,.47,1.061,.673,.823,1.21,1.09];
    const depthScale=ry*(pebble?.72:.735),stretch=rx*(pebble?1:1.06);
    this.rows(levels.length-1,segments,(t,u,a)=>{
      const i=Math.round(t*(levels.length-1)),h=levels[i];
      const round=profile[i]*cuts[Math.round(u*segments)]*(.926+.14*rnd());
      const dx=Math.cos(a+yaw+h*.129)*round,dz=-Math.sin(a+yaw+h*.129)*round;
      const dust=(.794+.37*rnd())*tone[i];
      this.point(x+stretch*(dx+h*slant),y+depthScale*(h+dx*d+slant*dz),z+dz*rz,c,dust);
    });
  }
  stud(x,y,z,rx,ry,rz,color,sides=7,steps=5){
    const c=hue(color);
    this.rows(steps,sides,(t,u,a)=>{
      const r=Math.sin(t*Math.PI),dy=-Math.cos(t*Math.PI);
      this.point(x+rx*r*Math.cos(a),y+ry*dy,z-rz*r*Math.sin(a),c,.91+.13*dy);
    });
  }
  hoop(x,y,z,r,tube,color,count=36,steps=6){
    const c=hue(color);
    this.rows(steps,count,(t,u,a)=>{
      const q=t*tau,l=r+tube*Math.cos(q);
      this.point(x+l*Math.cos(a),y+l*Math.sin(a),z+tube*Math.sin(q),c,.95+.13*Math.cos(q));
    });
  }
  finish(b){
    if(!this.positions.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setIndex(this.indices);g.computeVertexNormals();
    g.userData.constantTint=true;
    const offset=b.colors.length;
    b.add(g,zero,unit,0xffffff);
    for(let j=0;j<this.colors.length;j++)b.colors[offset+j]=this.colors[j];
  }
}

// The painting's conifers have uneven tiers of downturned boughs.
// Each branch carries a folded spine, staggered side sprays and pointed tips.
export function pine(s,x,y,z,h,spread,rnd,tint=0){
  const lean=(rnd()-.5)*h*.064,base=h*.015;
  const dark=hue(['#213b36','#253535','#233432'][tint]);
  const light=hue(['#6a8062','#64756b','#527366'][tint]);
  const mid=dark.clone(),needle=dark.clone();
  s.branch([[x,y,z,base*1.34],[x-.008,y+h*.43,z+.018,base*.75],[x+lean,y+h,z,.003]],bark,13,8);
  const rings=h>1.62?14:h>.79?10:6;
  const boughs=h>.79?6:4,segments=h>.79?4:2;
  for(let i=0;i<rings;i++){
    const t=i/rings,a0=i*2.377+rnd()*.36;
    const f=.099+.901*t;
    for(let j=0;j<boughs;j++){
      const a=a0+tau*(j+.4*rnd())/boughs,dx=Math.cos(a),dz=Math.sin(a);
      const length=spread*(1-.85*t)*(.827+.537*rnd()),sag=h*.047*(1-.25*t);
      const ox=x+lean*f*f,oy=y+h*f+.036*h*rnd(),oz=z+.014;
      mid.copy(dark).lerp(light,.08+.33*rnd()+t*.12);
      const wing=length*.185;
      let previous;
      for(let k=0;k<=segments;k++){
        const u=k/segments;
        const ax=ox+length*u*dx,az=oz+length*u*dz;
        const ay=oy-sag*(Math.sin(1.95*u)+.46*u)+u*u*h*.034;
        const w=(1-u)*wing,n=s.positions.length/3;
        s.point(ax-w*dz,ay,az+w*dx,mid,.65);
        s.point(ax,ay+Math.abs(w)*.48,az,mid,1.13);
        s.point(ax+w*dz,ay,az-w*dx,mid,.81);
        if(k)s.indices.push(previous,previous+1,n,previous+1,n+1,n,previous+1,previous+2,n+1,previous+2,n+2,n+1);
        previous=n;
        if(k===segments)continue;
        for(const side of [-1,1]){
          const r=.25+.13*rnd(),e=side*length*(.16+.102*rnd())*(1.12-u);
          const tx=ax+dx*length*r-dz*e,tz=az+dz*length*r+dx*e;
          const ty=ay+(.02+.06*rnd())*h*(.63-u*.37)-sag*.654;
          needle.copy(mid).lerp(light,.19+.28*rnd());
          const p=s.positions.length/3,bw=length*(.061+.045*rnd());
          s.point(ax-dz*bw,ay,az+dx*bw,mid,.6);
          s.point(ax+dz*bw,ay,az-dx*bw,mid,.86);
          s.point((ax+tx)*.5,(ay+ty)*.5+.018*h,(az+tz)*.5,needle,.96);
          s.point(tx,ty,tz,needle,1.27);
          s.indices.push(p,p+2,p+1,p,p+3,p+2,p+1,p+2,p+3);
        }
      }
    }
  }
}

export function fullMoon(b,x,y,z,r){
  const shell=new Relief(),rnd=randomness(293);
  const basalt=hue('#7e7370'),lunar=hue('#e8d9b7'),rim=hue('#fff1ce'),c=lunar.clone();
  const craters=Array.from({length:23},(_,i)=>{
    const a=i*2.4,rad=.87*Math.sqrt(rnd());
    return [Math.cos(a)*rad,Math.sin(a)*rad,i<6?.093+.124*rnd():.025+.047*rnd()];
  });
  shell.rows(48,76,(t,u,a)=>{
    const dx=Math.cos(a)*Math.sin(t*Math.PI),dy=-Math.cos(t*Math.PI),dz=-Math.sin(a)*Math.sin(t*Math.PI);
    const variation=.5+.24*Math.sin(13*dx+6*dy)*Math.cos(11*dy-6*dz)+.17*Math.sin(22*dx+17*dy);
    c.copy(lunar).lerp(basalt,variation*.53);
    let radius=1;
    if(dz>.14)for(const [cx,cy,rr] of craters){
      const d=((dx-cx)**2+(dy-cy)**2)/(rr*rr);
      if(d>2.4)continue;
      const floor=Math.exp(-2.11*d),edge=Math.exp(-12*(d-1)**2);
      radius+=rr*(.12*edge-.21*floor);
      c.lerp(basalt,.79*floor).lerp(rim,.46*edge);
    }
    shell.point(x+dx*radius*r,y+dy*radius*r,z+dz*radius*r,c,.928+.12*rnd());
  });
  shell.finish(b);
}

const stones=['#746f65','#806d5a','#54555a','#52655e','#988571'];
function valley(b,part,rnd,mill){
  const woods=mill?
    [[-1.134,.193,-.59,2.36,.334],[-.75,.284,-.731,2.58,.406],[-.50,.31,-.833,1.91,.34],
     [.85,.25,-.752,1.85,.337],[1.165,.22,-.514,2.238,.35]]:
    [[-1.014,.62,-.357,1.91,.401],[-.776,.704,-.758,1.398,.296],[.624,.772,-.497,2.189,.502],
     [1.128,.4,-.19,1.699,.345],[.336,.738,-.817,1.236,.279]];
  const trees=new Relief(),s=new Relief();
  for(const tree of woods)pine(trees,...tree,rnd,1);
  if(!mill)for(const [x,h] of [[-.468,.84],[-.269,.61],[.184,.695]])pine(trees,x,.828,-.911,h,.17,rnd,2);
  trees.finish(b);
  const sand=hue('#494742'),moss=hue('#56634e'),c=sand.clone();
  const length=mill?2.188:2.019;
  const course=t=>(mill?.135:.22)*Math.sin(t*7.46+.32);
  const width=t=>(mill?.161:.135)+.32*t+.137*t*t+.048*Math.sin(t*11.3);
  const drop=(t,a,span)=>1-THREE.MathUtils.smoothstep(t,a,a+span);
  const waterline=t=>mill?
      .149+.146*(1-t)+.233*drop(t,.295,.15)+.105*drop(t,.53,.104):
      .122+.476*(1-t)+.241*drop(t,.59,.121)+.172*drop(t,.194,.137);
  s.rows(18,65,(t,u,a)=>{
    const dx=Math.cos(a)*1.40,dz=-Math.sin(a)*1.053;
    const r=Math.sin(t*Math.PI)*(.978+.047*rnd()),rise=1-Math.cos(t*Math.PI);
    const h=.059+.061*rise+(mill?.116:.183)*Math.abs(dx)*r*(1.1-.38*dz)*t;
    c.copy(sand).lerp(moss,.76*t);
    s.point(dx*r,h-.11*(1-t),dz*r,c,.72+.21*rnd());
  });
  // The rock on either bank meets the falling stream, leaving a deep open
  // channel in the middle. Larger outcrops break up the near bank.
  for(const side of [-1,1]){
    for(let i=0;i<17;i++){
      const t=i/17,z=-.874+t*length;
      const edge=width(t)+.065+.068*rnd(),level=waterline(t);
      const x=side*edge+course(t),rock=.126+.097*rnd();
      const size=mill?.52:.81;
      s.stone(x,level*.837,z,rock*.924,level*.392+.09*size,rock,stones[(i+1)%5],rnd);
      if(mill&&side<0&&z<.51)continue;
      const cliff=.155+.119*rnd(),rise=level*.539+(i%5===1?.108:.063)*size;
      s.stone(x+side*(.182+cliff*.47),rise,z+.029,cliff*1.33,rise+.081,cliff,stones[i%5],rnd);
      if(i%2===0)s.stone(x+side*.31,rise*1.58,z+.025,cliff*.861,rise*.37+.074,cliff*.847,stones[(i+2)%5],rnd);
      if(i%3===0)s.stone(side*(1.03+.068*rnd()),.112+level*.332,z*.757,cliff*1.31,.147+level*.40,cliff*1.061,stones[(i+3)%5],rnd);
      for(let j=0;j<3;j++){
        const d=.038+.041*rnd();
        s.stone(x+side*d,level+.064,z+.082*j,d,.728*d,d,stones[(i+j)%5],rnd);
      }
    }
  }
  const lip=(t,u)=>(.061*Math.cos(14*u)-.139*u*u)*Math.pow(t,13);
  for(let i=0;i<=15;i++){
    const cross=i/7.5-1,x=cross*width(1)+course(1);
    s.stone(x,.061+.045*rnd(),-.883+length+lip(1,cross),.068+.045*rnd(),.048+.064*rnd(),.073,stones[i%5],rnd);
  }
  // The vertical cut exposes dark mineral seams under the running water.
  s.rows(7,37,(t,u)=>{
    const x=(u*2-1)*width(t)+course(t);
    s.point(x,waterline(t)-.062,-.874+t*length+lip(t,u*2-1),sand,.83);
  },true);
  for(const end of [0,1])s.rows(4,26,(t,u)=>{
    const x=(u*2-1)*width(end)+course(end);
    s.point(x*(.97+t*.03),t*(waterline(end)-.018),-.874+end*length+lip(end,u*2-1),sand,.48+.35*t);
  },true);
  s.finish(part('riverbed',0,zero));
  const water=new Relief(),depth=hue('#214349'),foam=hue('#d2e5d8'),edge=hue('#66928e');
  const at=(t,cross)=>{
    const dx=width(t)*cross;
    return [dx+course(t),waterline(t)+.011*Math.sin(t*64+dx*9),-.874+t*length+lip(t,cross)];
  };
  water.rows(57,22,(t,u)=>{
    const cross=u*2-1,[x,y,z]=at(t,cross);
    const wave=.5+.5*Math.sin(t*79+2.41*Math.cos(8*x));
    const mist=Math.min(1,4.39*(waterline(t-.02)-waterline(t+.02)));
    c.copy(depth).lerp(edge,.134+wave*.53).lerp(foam,Math.pow(wave,13)*.43+.115*Math.abs(cross)+mist*(.49+.203*rnd()));
    water.point(x,y,z,c,.92+.17*rnd());
  },true);
  for(let j=0;j<43;j++){
    const fall=j<23,start=fall?(mill?.49:.539)+.09*rnd():rnd()*.934;
    const cross=(rnd()-.5)*1.916,span=fall?.131+.102*rnd():.034+.055*rnd();
    const path=Array.from({length:7},(_,k)=>{
      const t=Math.min(.997,start+span*k/6),[x,y,z]=at(t,cross+.031*Math.sin(37*t+j));
      return [x,y+.012,z,.0006+(fall?.009:.005)*Math.sin(Math.PI*k/6)];
    });
    water.branch(path,foam,9,4);
    if(fall){
      const [x,y,z]=at(mill?.643:.714,cross);
      water.stud(x,y+.012+.019*rnd(),z+.028*rnd(),.021,.011,.032,'#d6e7df',5,4);
    }
  }
  water.finish(part('current',0,zero));
}

function canoe(b){
  const h=new Relief(),cedar=hue('#7c5337'),light=hue('#ae8560'),shade=cedar.clone();
  const point=(t,u)=>{
    const x=(t-.5)*1.062,w=Math.pow(Math.sin(Math.PI*t),.72);
    return [x+.025,.161+.118*Math.pow(2*t-1,4)+.137*u*u,1.054+.138*x+.157*w*u];
  };
  h.rows(24,15,(t,u)=>{
    const q=2*u-1;
    shade.copy(cedar).lerp(light,.36*q*q+.14*Math.cos(t*51));
    h.point(...point(t,q),shade);
  },true);
  for(const side of [-1,1])h.branch(Array.from({length:19},(_,j)=>[...point(j/18,side),.011]),endgrain,24);
  for(let i=0;i<7;i++){
    const t=.158+i*.113;
    h.branch(Array.from({length:7},(_,j)=>[...point(t,j/3-1),.009]),bark,9);
    if(i===1||i===5)h.branch([[...point(t,-1),.021],[...point(t,1),.021]],trim,4);
  }
  h.finish(b);
}

function timberMill(b,part){
  const cottage=new Relief();
  plank(b,[-.642,.789,.015],[1.022,.86,.81],wood);
  for(let i=0;i<11;i++){
    const x=-1.117+.095*i;
    plank(b,[x,.83,.434],[.089,.847,.047],i%3?wood:'#89634c');
    if(i%2===0)cottage.branch([[x,.424,.462,.003],[x+.009,.794,.462,.006],[x,1.21,.462,.003]],bark,6);
  }
  for(let i=0;i<6;i++){
    const y=1.25+.067*i;
    plank(b,[-.64,y,.013],[.925-.157*i,.068,.779],i%2?wood:bark);
  }
  for(const side of [-1,1]){
    const angle=-side*.697;
    for(let i=0;i<6;i++){
      const x=-.642+side*(.037+i*.105),y=1.706-.088*i;
      plank(b,[x,y,.032],[.15,.054,.998],i%2?'#55473e':'#625247',[0,0,angle]);
      for(let j=0;j<4;j++){
        plank(b,[x,y+.024,-.319+.237*j],[.147,.019,.223],(i+j)%2?'#66564a':'#594c48',[0,0,angle]);
      }
    }
    b.rod([-.643,1.755,.545],[-.643+side*.642,1.215,.545],.027,.032,endgrain);
  }
  plank(b,[-.64,1.242,.49],[1.16,.052,.068],bark);
  for(const x of [-1.111,-.206])plank(b,[x,.818,.46],[.052,.839,.057],bark);
  plank(b,[-.88,.699,.474],[.218,.511,.051],bark);
  for(let i=0;i<4;i++)plank(b,[-.958+.052*i,.698,.50],[.043,.475,.016],wood);
  b.ball([-.814,.712,.522],[.024,.024,.021],trim);
  for(const [x,y,w] of [[-.526,.976,.198],[-.64,1.434,.131]]){
    plank(b,[x,y,.468],[w+.044,w+.045,.061],ink);
    plank(b,[x,y,.503],[w,w,.018],'#ce9c60');
    plank(b,[x,y,.521],[.016,w,.014],bark);plank(b,[x,y,.52],[w,.016,.014],bark);
  }
  const rnd=randomness(44);
  for(let i=0;i<13;i++)cottage.stone(-1.15+i*.089,.41,.479,.108,.077,.055,stones[i%5],rnd);
  cottage.finish(b);
  const wheel=part('mill-wheel',1,[.038,.73,.497]),pins=new Relief();
  b.rod([.038,.741,.07],[.038,.741,.675],.067,.056,bark);
  for(const side of [-1,1])for(const r of [.392,.322])pins.hoop(0,0,side*.106,r,.022,bark,54,8);
  for(let i=0;i<16;i++){
    const a=tau*i/16,dx=Math.cos(a),dy=Math.sin(a);
    if(i%2===0)wheel.rod([0,0,0],[.377*dx,.377*dy,0],.027,.019,endgrain);
    plank(wheel,[.386*dx,.386*dy,0],[.097,.026,.263],i%2?wood:endgrain,[0,0,a]);
    for(const side of [-1,1])pins.stud(.352*dx,.352*dy,.133*side,.015,.015,.014,trim);
  }
  pins.finish(wheel);
  wheel.rod([0,0,-.139],[0,0,.146],.089,.095,wood);
  wheel.ball([0,0,.149],[.053,.055,.031],ink);
}

function branchingTree(b){
  const s=new Relief(),rnd=randomness(390);
  const base=2.028;
  const stem=[[.018,base-.043,.028,.119],[-.023,2.16,.02,.102],[-.032,2.283,-.027,.079],
    [.026,2.461,-.038,.063],[-.022,2.581,-.104,.048],[.07,2.83,-.056,.023],[.14,3.08,.01,.002]];
  s.branch(stem,bark,30,12);
  for(let j=0;j<8;j++){
    const a=j/8*tau;
    s.branch(stem.map(([x,y,z,r],i)=>[x+Math.cos(a+.34*i)*r,y,z+Math.sin(a+.34*i)*r,
      (.009+.002*Math.sin(a*4))*r/.114]),j%2?wood:ink,21,5);
  }
  for(let j=0;j<13;j++){
    const side=j%2?1:-1,x=(.222+.383*rnd())*side,z=.111+.051*Math.sin(j*3.7);
    const toe=[x*.71,1.99-.071*rnd(),z,.017];
    s.branch([[.012,2.14,.03,.041],[x*.32,2.015,z,.035],toe,
      [x,1.965-.076*rnd(),.132,.001]],j%2?bark:ink,12,6);
    s.branch([toe,[x*.76,1.924,z+.035,.007],[x*.867,1.87,.133,.001]],ink,6,5);
  }
  function twig(start,dir,r,depth){
    const end=start.clone().add(dir),mid=start.clone().lerp(end,.51);
    mid.y-=Math.abs(dir.x)*.19;mid.x+=(rnd()-.5)*.05;
    s.branch([[...start.toArray(),r],[...mid.toArray(),r*.72],[...end.toArray(),r*.36]],depth<2?ink:bark,depth>1?7:4,depth>1?6:4);
    if(depth===0){
      for(let j=0;j<4;j++){
        const u=rnd()*.23+.73,q=start.clone().lerp(end,u);
        const length=.019+.023*rnd();
        const dx=(rnd()-.5)*.061,dz=(rnd()-.5)*.053;
        const n=s.positions.length/3,l=.008+.012*rnd(),color=hue(j%2?'#4d4948':'#34363c');
        s.point(q.x,q.y,q.z,color,.67);
        s.point(q.x+dx*.5-l,q.y+length*.46,q.z+dz*.5,color,.89);
        s.point(q.x+dx*.5+l,q.y+length*.46,q.z+dz*.5+.014,color,1.04);
        s.point(q.x+dx,q.y+length,q.z+dz,color,1.22);
        s.indices.push(n,n+1,n+2,n+1,n+3,n+2);
      }
      return;
    }
    for(const sign of [-1,1]){
      const v1=dir.clone().multiplyScalar(.685+rnd()*.115);
      const angle=sign*(.48+rnd()*.38);
      v1.applyAxisAngle(v(0,0,1),angle);
      v1.y+=.016;v1.z+=.18*dir.length()*(rnd()-.5);
      twig(end,v1,r*.55,depth-1);
    }
  }
  for(let i=0;i<9;i++){
    const side=i%2===0?1:-1,k=2+Math.floor(i/3);
    const y=stem[k][1],dx=side*(.27+.075*rnd()-.045*(k-2));
    twig(v(stem[k][0],y,stem[k][2]),v(dx,.075+.022*i,.15*Math.cos(i*2.32)),.047-(k-2)*.011,4);
  }
  s.finish(b);
}

function sacredCells(b){
  const s=new Relief(),z=.093,r=.123;
  const ring=(cx,cy,r,depth,color=ink,w=.012)=>{
    const pts=Array.from({length:7},(_,i)=>[cx+r*Math.cos(tau*i/6),cy+r*Math.sin(tau*i/6),depth,w]);
    for(let i=0;i<6;i++)s.branch([pts[i],pts[i+1]],color,2,6);
  };
  // The open central cell holds the small branching formula. Surrounding
  // hexagons contain differently shaded facets in the original ink design.
  for(let col=-3;col<=3;col++)for(let row=-2;row<=2;row++){
    const x=col*r*1.54,y=1.591+(row+.5*(Math.abs(col)%2))*r*1.795;
    if(y>1.98||y<1.062+Math.abs(x)*.316||Math.hypot(x,y-1.714)<.275)continue;
    ring(x,y,r,z,ink,.010);
    const face=Array.from({length:6},(_,k)=>[Math.cos(k*tau/6)*r*.793,Math.sin(k*tau/6)*r*.793]);
    for(let j=0;j<3;j++){
      const i=j*2;
      b.poly([[0,0],face[i],face[i+1],face[(i+2)%6]],.034,[x,y,z-.016],['#9b9385','#423c43','#695e60'][j]);
    }
  }
  ring(0,1.706,.233,z-.056,ink,.009);
  const formula=[[-.157,1.737],[-.072,1.675],[.016,1.76],[.119,1.694],[.136,1.806],[-.064,1.806]];
  for(const [x,y]of formula)b.ball([x,y,.082],[.024,.024,.023],ink);
  for(const [a,d]of [[0,1],[1,2],[2,3],[2,4],[2,5]])s.branch([[...formula[a],.082,.009],[...formula[d],.082,.009]],ink,3);
  for(const side of [-1,1]){
    const chain=[[.593,2.035],[.779,1.948],[.779,1.472],[.665,1.372],[.665,1.18],[.318,1.043],[.318,.962]];
    for(let j=1;j<chain.length;j++)s.branch([chain[j-1],chain[j]].map(([x,y])=>[x*side,y,.02,.011]),ink,3);
  }
  const nodes=[[0,.571]];
  for(const radial of [.248,.51])for(let j=0;j<6;j++){
    const a=tau*j/6+Math.PI/2;
    nodes.push([radial*Math.cos(a),.571+radial*Math.sin(a)]);
  }
  for(let i=0;i<nodes.length;i++){
    const [x,y]=nodes[i];
    s.hoop(x,y,.041,i>6?.094:.103,.008,i>6?ink:'#5f5655');
    for(let j=i+1;j<nodes.length;j++){
      if(i===0||j-i===6||j-i===3||i>6||i<=6&&j<=6){
        const depth=.022+(j%3)*.007;
        s.branch([[x,y,depth,.006],[...nodes[j],depth,.006]],ink,2,5);
      }
    }
  }
  s.finish(b);
}

export const landscapeFrames=new Set(['wix-upload-2024-004','wix-upload-2024-010','wix-upload-2024-030']);

export function landscape(b,part,workId,code){
  if(workId==='wix-upload-2024-004'){
    if(code==='moon')fullMoon(b,.209,2.784,-.604,.423);
    else if(code==='windmill')timberMill(b,part);
    else{valley(b,part,randomness(78),true);canoe(part('canoe',0,zero));}
  }else if(workId==='wix-upload-2024-010'){
    valley(b,part,randomness(92),false);
    fullMoon(part('moonstone',0,zero),-.192,2.718,-.72,.472);
  }else if(workId==='wix-upload-2024-030'){
    if(code==='geometry')sacredCells(b);
    else branchingTree(b);
  }
}
