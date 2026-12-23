import * as THREE from 'three';

const origin=[0,0,0],unit=[1,1,1],tau=Math.PI*2;

// Reuse the old centre of the crowned portrait. The front of a walking
// lion points along positive X. Leave a shallow saddle behind the ears.
function rim(a,y,r=0){
  return [.90+Math.cos(a)*(.326+r),2.319+y-.021*Math.cos(a),Math.sin(a)*(.36+r)];
}
function crest(a){
  const peak=.5+.5*Math.cos(a*8);
  return .183+(.151+.04*Math.cos(4*a)+.04*Math.cos(a))*peak**2.7;
}
function wire(b,points,radius,tone){
  const arc=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),true);
  const g=new THREE.TubeGeometry(arc,points.length,radius,7,true);
  g.userData.constantTint=true;b.add(g,origin,unit,tone);
}
function crown(b){
  const p=[],ix=[],gold='#bd995e',lit='#ead198',shade='#725239';
  const n=128;
  // A folded sheet with an inner wall and a bevel along the entire edge.
  for(let i=0;i<n;i++){
    const a=tau*i/n,h=crest(a),flare=.027+h*.126;
    const profile=[[0,-.013],[.008,.017],[.063,.022],[.127,.026],[h-.018,flare],
      [h-.004,flare],[h,flare-.009],[h-.005,flare-.027],[.11,-.009],[.005,-.015]];
    for(let j=0;j<profile.length;j++){
      const [y,r]=profile[j];
      p.push(...rim(a,y,r));
      const k=i*10,l=(i+1)%n*10,next=(j+1)%10;
      ix.push(k+j,k+next,l+j,k+next,l+next,l+j);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  g.computeVertexNormals();g.userData.constantTint=true;
  b.add(g,origin,unit,gold);
  for(const [y,r,tone,w] of [[.017,.019,lit,.012],[.055,.022,shade,.007],[.124,.028,shade,.011],[.14,.03,lit,.008]]){
    wire(b,Array.from({length:64},(_,j)=>rim(j*tau/64,y,r)),w,tone);
  }
  const jewel=new THREE.OctahedronGeometry(1);
  const bead=new THREE.SphereGeometry(1,10,6);bead.userData.constantTint=true;
  for(let i=0;i<8;i++){
    const a=tau*i/8,h=crest(a),turn=[0,-a,0];
    b.add(bead,rim(a,h,.016+h*.126),[.024,.024,.024],lit);
    b.add(jewel,rim(a,.097,.025),[.034,.065,.086],shade,turn);
    b.add(jewel,rim(a,.097,.045),[.027,.048,.064],lit,turn);
    b.add(jewel,rim(a,.097,.059),[.023,.039,.047],i%2?'#918673':'#525157',turn);
    for(const sign of [-1,1]){
      b.path([rim(a,.30*(h/.4),.032+.10*h),
        rim(a+sign*.089,.225*(h/.4),.043),
        rim(a+sign*.198,.16,.037),rim(a+sign*.236,.186,.045)],.007,lit);
      for(let j=0;j<3;j++){
        const c=a+sign*(.212+.074*j);
        b.add(bead,rim(c,.089,.027),[.012,.012,.012],lit);
      }
    }
  }
}

// One tangent frame per eye, shared by the iris, both rims and the
// moving eyelid. The cub has a slightly rounder eye and softer jaw.
function socket(s,cub,portrait){
  if(portrait){
    const angle=.247,c=Math.cos(angle),z=Math.sin(angle),k=1.246;
    const pos=(u,y,d)=>[s*(.259+k*(u*c+d*z)),1.438+k*y,.388+k*(d*c-u*z)];
    return {pos,turn:[0,-Math.PI/2+s*angle,0],scale:v=>v.map(t=>t*k)};
  }
  const a=cub?.59:.622,c=Math.cos(a),z=Math.sin(a),k=cub?1.07:1;
  const pos=(u,y,d)=>[1.222+k*(d*c-u*z),2.074+k*y,s*(.229+k*(u*c+d*z))];
  return {pos,turn:[0,-s*a,0],scale:v=>v.map(t=>t*k)};
}
function arch(pos,u,angle,depth=.096){
  const r=Math.sqrt(Math.max(0,1-u*u));
  return pos(.109*u,r*.094*Math.sin(angle)+u*.011,r*depth*Math.cos(angle));
}

// Three curved poses keep the lid above the cornea throughout a blink.
// The two lids share one draw batch, including a dark embroidered rim.
function lids(cub,amount,portrait=false){
  const p=[],ix=[],colors=[],steps=22,rows=8;
  const rim=new THREE.Color('#302828'),skin=new THREE.Color(cub?'#c89a61':'#a67848');
  for(const s of [-1,1]){
    const base=p.length/3,{pos}=socket(s,cub,portrait);
    for(let j=0;j<=rows;j++)for(let i=0;i<=steps;i++){
      const u=(i/steps*2-1)*.999;
      const open=.715-.14*u*u,shut=-.665+.05*u*u;
      const angle=THREE.MathUtils.lerp(THREE.MathUtils.lerp(open,shut,amount),1.89,j/rows);
      p.push(...arch(pos,u,angle,j===0?.100:.097));
      const tint=j<2?rim:skin;
      colors.push(tint.r,tint.g,tint.b);
      if(i===steps||j===rows)continue;
      const a=base+j*(steps+1)+i,b=a+steps+1;
      if(portrait?s<0:s>0)ix.push(a,b,a+1,b,b+1,a+1);
      else ix.push(a,a+1,b,b,a+1,b+1);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(ix);g.computeVertexNormals();g.userData.constantTint=true;
  return g;
}
export function rigLionLids(mesh,cub,grey,portrait=false){
  const g=mesh.geometry,open=lids(cub,0,portrait);
  const color=open.attributes.color;
  if(g.attributes.position.count!==color.count)throw Error('Inconsistent lion eyelid topology');
  if(grey)for(let i=0;i<color.count;i++){
    const a=.2126*color.getX(i)+.7152*color.getY(i)+.0722*color.getZ(i);
    color.setXYZ(i,a,a*.95,a*.90);
  }
  g.setAttribute('color',color);
  const poses=[lids(cub,.5,portrait),lids(cub,1,portrait)];
  g.morphTargetsRelative=false;
  for(const channel of ['position','normal'])g.morphAttributes[channel]=poses.map(e=>e.attributes[channel]);
  g.computeBoundingSphere();mesh.updateMorphTargets();
}
export function blinkLion(mesh,t){
  const period=5.73,clock=((t+.214*Math.sin(t*.81))%period+period)%period;
  const pulse=(delay,span)=>1-THREE.MathUtils.smoothstep(Math.abs(clock-delay),.018,span);
  const k=Math.max(pulse(.48,.152),pulse(3.79,.124));
  mesh.morphTargetInfluences[0]=1-Math.abs(2*k-1);
  mesh.morphTargetInfluences[1]=Math.max(0,2*k-1);
}

function gaze(b,eye,s,cub,grey,portrait=false){
  const {pos,turn,scale}=socket(s,cub,portrait);
  const pad=(u,y,d,size,tone)=>eye.ball(pos(u,y,d),scale(size),tone,turn);
  pad(0,0,0,[.069,.076,.10],'#242125');
  pad(-.009,0,.050,[.024,.063,.061],grey?'#635e56':'#744222');
  pad(-.009,-.002,.055,[.022,.056,.054],grey?'#b4a89a':'#c17b35');
  // Short streaks of pigment run radially between the limbus and pupil.
  const p=[],ix=[];
  for(let j=0;j<33;j++){
    const a=j*tau/33,r=.047+.006*Math.cos(j*5.71);
    for(const [angle,len,d] of [[a-.055,.029,.076],[a,r,.067],[a+.057,.032,.075]]){
      p.push(...pos(-.009+Math.sin(angle)*len,Math.cos(angle)*len,d));
    }
    ix.push(3*j,3*j+1,3*j+2);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  g.computeVertexNormals();g.userData.constantTint=true;
  eye.add(g,origin,unit,grey?'#e7dec8':'#ecb157');
  pad(-.010,0,.072,[.011,.036,.027],'#1b191c');
  pad(-.028,.025,.081,[.005,.011,.010],'#fff6df');
  pad(.018,-.021,.077,[.003,.004,.004],'#ecd6b2');
  const low=Array.from({length:9},(_,j)=>arch(pos,(j/4-1)*.991,-.635,.092));
  b.path(low,.008,'#382d29');
  b.path(low.map(([x,y,z])=>portrait?[x,y-.016,z-.012]:[x-.013,y-.015,z]),.009,grey?'#c5c0b7':'#e1bf8b');
  b.path([pos(-.113,.026,.008),pos(-.064,.078,.048),pos(.022,.105,.044),pos(.119,.074,-.021)],.023,grey?'#675f58':'#8b5c35');
  b.path([pos(-.088,-.008,.021),pos(-.095,-.067,.042),pos(-.078,-.119,.047)],.013,'#4a3830');
}

function whiskers(b,s,cub,grey){
  const pearl=grey?'#ded6c9':'#eed8ac';
  const root=new THREE.SphereGeometry(1,9,6);root.userData.constantTint=true;
  for(let i=0;i<9;i++){
    const row=Math.floor(i/3),col=i%3;
    const a=.28+.32*col+.14*row;
    const h=1.898-row*.029+.007*Math.cos(i*1.7);
    const x=1.222+(cub?.172:.162)*Math.cos(a),z=.131+.17*Math.sin(a);
    b.add(root,[x,h,s*z],[.008,.006,.008],grey?'#5b5753':'#72492e');
    if(i===4||i===8)continue;
    const length=(cub?.73:1)*(.273+.039*col-.02*row);
    const arc=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,h,s*z),new THREE.Vector3(x+.063,h+.023-row*.008,s*(z+.084)),
      new THREE.Vector3(x+.082-.018*col,h+.061-.044*row,s*(z+length*.72)),
      new THREE.Vector3(x+.053-.044*col,h+.036-.052*row+.018*col,s*(z+length))
    ]);
    const g=new THREE.TubeGeometry(arc,10,.0046,5,false),p=g.attributes.position;
    for(let j=0;j<p.count;j++){
      const t=Math.floor(j/6)/10,c=arc.getPointAt(t),f=1-.91*t;
      p.setXYZ(j,c.x+f*(p.getX(j)-c.x),c.y+f*(p.getY(j)-c.y),c.z+f*(p.getZ(j)-c.z));
    }
    g.userData.constantTint=true;
    b.add(g,origin,unit,pearl);
  }
}
export function lionHead(b,part,cub,variant){
  const grey=variant==='crowned',cream=grey?'#c4bcb2':'#e7c89a',dark='#342b2a';
  if(grey)crown(part('lion-crown',0,origin,'mechanism'));
  const eye=part('lion-eyes',0,origin,'eye');
  const lid=part('lion-lids',0,origin,'lion');
  lid.add(lids(cub,0),origin,unit,'#ffffff');
  b.ball([1.221,1.778,0],[.143,.098,.18],cream);
  b.ball([1.258,1.824,0],[.125,.067,.175],dark);
  for(const s of [-1,1]){
    gaze(b,eye,s,cub,grey);
    b.ball([1.222,1.884,s*.131],[cub?.172:.162,.114,.17],cream,[.11*s,0,.04]);
    b.path([[1.399,1.888,0],[1.384,1.84,s*.064],[1.35,1.815,s*.146],[1.302,1.832,s*.238]],.008,dark);
    whiskers(b,s,cub,grey);
    const brow=grey?'#bcb3aa':'#dfb778';
    for(let j=0;j<3;j++){
      b.path([[1.165-j*.013,2.181,s*(.244+.021*j)],[1.156-.018*j,2.216,s*(.29+.027*j)],
        [1.121-j*.009,2.228+.015*j,s*(.357+.035*j)]],.003,brow);
    }
  }
  // Soft central leather, rolled nostrils, philtrum and paired muzzle pads.
  eye.ball([1.345,1.984,0],[.078,.058,.124],'#392e2f');
  eye.ball([1.373,1.956,0],[.047,.055,.073],'#352b2c');
  for(const s of [-1,1]){
    eye.ball([1.402,1.975,s*.071],[.016,.020,.035],'#181619',[s*.25,.36*s,0]);
    eye.path([[1.39,1.994,s*.086],[1.405,2.009,s*.052],[1.417,1.994,s*.021]],.005,grey?'#766f6b':'#76534a');
  }
  b.path([[1.409,1.957,0],[1.403,1.913,0],[1.393,1.87,0]],.008,dark);
}

export function lionessEyes(b,part){
  const eye=part('lion-eyes',0,origin,'eye');
  const lid=part('lion-lids',0,origin,'lion');
  lid.add(lids(false,0,true),origin,unit,'#ffffff');
  for(const s of [-1,1])gaze(b,eye,s,false,true,true);
  return eye;
}
