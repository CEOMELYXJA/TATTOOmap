import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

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
  const a=cub?.522:.546,c=Math.cos(a),z=Math.sin(a),k=cub?1.07:1;
  const pos=(u,y,d)=>[1.262+k*(d*c-u*z),2.087+k*y,s*(.197+k*(u*c+d*z))];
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
      const open=(cub?.766:.715)-.14*u*u,shut=-.665+.05*u*u;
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
  b.path([pos(-.113,cub?.061:.026,.008),pos(-.064,cub?.096:.078,.048),pos(.022,.105,.044),pos(.119,.074,-.021)],cub?.016:.023,grey?'#675f58':'#8b5c35');
  b.path([pos(-.088,-.008,.021),pos(-.095,-.067,.042),pos(-.078,-.119,.047)],.013,'#4a3830');
}

function whiskers(b,s,cub,grey){
  const pearl=grey?'#ded6c9':'#eed8ac';
  const root=new THREE.SphereGeometry(1,9,6);root.userData.constantTint=true;
  for(let i=0;i<9;i++){
    const row=Math.floor(i/3),col=i%3;
    const a=.28+.32*col+.14*row;
    const h=1.898-row*.029+.007*Math.cos(i*1.7);
    const z=.115+.159*Math.sin(a);
    const x=1.369-(cub?.041:0)+.172*Math.sqrt(Math.max(.01,Math.cos(a)**2-((h-1.873)/.118)**2));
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
  const reach=cub?-.041:0;
  // The blended head at the mouth extends to X=1.44. Build the lips
  // over that surface and keep the chin nested into the lower jaw.
  b.ball([1.324+reach,1.723,0],[.181,.114,.19],cream);
  b.ball([1.347+reach,1.789,0],[.145,.045,.174],dark);
  for(const s of [-1,1]){
    foldedEar(b,s,cub,grey);
    gaze(b,eye,s,cub,grey);
    b.ball([1.369+reach,1.873,s*.115],[.172,.118,.159],cream,[.064*s,0,.05]);
    b.path([[1.519+reach,1.851,0],[1.512+reach,1.803,s*.076],
      [1.484+reach,1.784,s*.153],[1.421+reach,1.801,s*.229],[1.357+reach,1.826,s*.256]],.011,dark);
    b.path([[1.35,2.057,s*.155],[1.373,2.011,s*.173],[1.401,1.973,s*.207],
      [1.374,1.931,s*.258]],.012,grey?'#514c4a':'#704329');
    whiskers(b,s,cub,grey);
    const brow=grey?'#bcb3aa':'#dfb778';
    for(let j=0;j<3;j++){
      b.path([[1.207-j*.013,2.168,s*(.217+.021*j)],[1.184-.018*j,2.209,s*(.262+.027*j)],
        [1.123-j*.009,2.228+.015*j,s*(.337+.035*j)]],.003,brow);
    }
  }
  const nose=new Relief(),leather=new THREE.Color(grey?'#423f40':'#4f3534');
  // A wide upper edge tapers to the narrow tip of the nose.
  nose.rows(14,26,(t,u,a)=>{
    const width=.021+.114*Math.sin(t*2.107)**.743,d=.064*Math.sin(Math.PI*t)**.461;
    const y=1.899+.13*t-.015*Math.sin(a)**2;
    nose.point(1.478+reach+d*Math.cos(a),y,width*Math.sin(a),leather,.64+.49*t+.086*Math.cos(4*a));
  });
  nose.stud(1.472+reach,2.008,0,.056,.024,.122,grey?'#554d49':'#644441',18,6);
  nose.finish(eye);
  for(const s of [-1,1]){
    eye.ball([1.524+reach,1.973,s*.073],[.017,.019,.04],'#1c181c',[s*.28,.398*s,0]);
    eye.path([[1.494+reach,1.984,s*.115],[1.525+reach,1.997,s*.082],
      [1.536+reach,1.991,s*.039]],.006,grey?'#908883':'#85635b');
  }
  b.path([[1.518+reach,1.943,0],[1.515+reach,1.894,0],[1.518+reach,1.85,0]],.009,dark);
}

export function lionessEyes(b,part){
  const eye=part('lion-eyes',0,origin,'eye');
  const lid=part('lion-lids',0,origin,'lion');
  lid.add(lids(false,0,true),origin,unit,'#ffffff');
  for(const s of [-1,1])gaze(b,eye,s,false,true,true);
  return eye;
}

// Anchor each lock to a vertex of the actual smooth mane. The tangent
// runs back at the crown and down on either cheek. A rounded central
// ridge catches light above the shaded overlap of the preceding layer.
export function maneLocks(b,first,variant){
  const {start,length}=b.spans[first],locks=new Relief(),grey=variant==='crowned';
  const palette=(grey?['#4f4b49','#645e59','#7a726d','#90877e']:
    ['#542d23','#723920','#8d4c2b','#a96534']).map(c=>new THREE.Color(c));
  const count=globalThis.matchMedia?.('(pointer: coarse)').matches?456:632;
  // Broad sweeps continue through the shaded roots between raised locks.
  for(let j=3*start;j<3*(start+length);j+=3){
    const x=b.positions[j],y=b.positions[j+1],z=b.positions[j+2];
    const a=Math.atan2(z,y-1.82),wave=.089*Math.sin(26*a+7.3*x)+.034*Math.sin(54*a+18*x);
    const light=.812+.16*Math.cos(13*a+3.8*x)+wave+.11*(y-1.62);
    b.colors[j]*=light;b.colors[j+1]*=light;b.colors[j+2]*=light;
  }
  const root=new THREE.Vector3(),normal=root.clone(),tangent=root.clone(),bitangent=root.clone();
  const d=root.clone(),p=root.clone();
  let state=76341;
  const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  for(let i=0;i<count;i++){
    const j=3*(start+Math.floor(length*rand()));
    root.fromArray(b.positions,j);normal.fromArray(b.normals,j);
    const {x,y,z}=root;
    if(x>.705&&y>1.72&&Math.abs(z)<.323)continue;
    if(y<1.26&&Math.abs(z)<.35)continue;
    d.set((x-.48)*1.53,y-1.836,z);
    if(normal.dot(d)<0)normal.negate();
    if(normal.lengthSq()<.44)normal.copy(d).normalize();
    const sweep=THREE.MathUtils.smoothstep(y,1.86,2.46);
    tangent.set(-.319-.734*sweep,-1+.97*sweep,z*.397+.157*Math.sin(8*y));
    tangent.addScaledVector(normal,-normal.dot(tangent));
    if(tangent.lengthSq()<.01)continue;
    tangent.normalize();bitangent.crossVectors(normal,tangent).normalize();
    const len=.212+.173*rand(),width=.039+.051*rand(),curl=(rand()-.5)*.138;
    const tone=palette[Math.floor(4*rand())],depth=.038+.034*rand();
    const arc=(t,w,thickness)=>{
      const drop=len*t*(1-.123*t),bend=curl*t*t;
      const lift=-.032+.086*t+depth*Math.sin(Math.PI*t);
      p.copy(root).addScaledVector(tangent,drop).addScaledVector(bitangent,w+bend)
        .addScaledVector(normal,lift+thickness);
      p.y-=.057*t*t*(1-sweep);
    };
    locks.rows(5,7,(t,u,angle)=>{
      const f=Math.max(.016,(1-t)**.706*(.74+.73*Math.sin(Math.PI*t)));
      const a=angle+.411*t;
      arc(t,width*f*Math.cos(a),depth*f*.55*Math.sin(a));
      locks.point(p.x,p.y,p.z,tone,.57+.272*t+.281*Math.sin(a)+.104*Math.cos(3*a));
    });
    if(i%3===1){
      const path=[];
      for(let k=0;k<6;k++){
        const t=.106+.165*k,f=(1-t)**.706*(.74+.73*Math.sin(Math.PI*t));
        arc(t,width*f*.126,depth*f*.525);
        path.push([p.x,p.y,p.z,.0034*(1-t)+.0004]);
      }
      locks.branch(path,palette[3],6,4);
    }
  }
  // A shorter second row grows beneath each cheek. These strands bridge
  // the soft muzzle into the longer, darker ruff instead of covering the eyes.
  for(const sign of [-1,1]){
    for(let i=0;i<41;i++){
      const a=i/40,x=1.132-.326*a+.036*rand(),y=2.294-.662*a+.03*rand();
      const z=.42*Math.sqrt(Math.max(.091,1-((x-.91)/.43)**2-((y-1.99)/.43)**2));
      const len=.146+.161*rand(),wide=.016+.017*rand(),turn=.086+.089*rand();
      const shade=grey?['#695f5a','#937f70','#b2a498']:['#885132','#a86940','#c28b55'];
      const tint=new THREE.Color(shade[i%3]);
      locks.rows(5,5,(t,u,f)=>{
        const h=wide*(1-t)**.734*(.73+.66*Math.sin(Math.PI*t));
        const X=x-len*t+.052*Math.sin(Math.PI*t),Y=y+(.041-.283*a)*t-.099*t*t+h*Math.cos(f);
        const Z=z+turn*t+.062*Math.sin(Math.PI*t)+h*Math.sin(f);
        locks.point(X,Y,Z*sign,tint,.75+.206*Math.sin(f)+.142*Math.cos(t*3));
      });
    }
  }
  locks.finish(b);
}

// One continuous taper runs out from the haunch. All of the hairs grow
// from the same curled tip, so their roots move with the shaft in each pose.
export function tailBrush(pose,cub,grey){
  const s=new Relief(),fur=grey?'#827973':cub?'#c69b62':'#b58751';
  const tips=grey?['#373635','#514b49','#665f59','#897e75']:
    ['#40291e','#562b1e','#794327','#966037'];
  s.branch([[-.786,1.434,0,.119],[-1.056,1.44,-.024,.091],[-1.262,1.325,-.041,.077],
    [-1.428,1.031,0,.068],[-1.598,.879,.059,.06],[-1.784,.893,.105,.053],
    [-1.922,1.048,.134,.049],[-1.928,1.241,.146,.041]],fur,43,13);
  for(let i=0;i<s.positions.length;i+=3){
    const f=THREE.MathUtils.smoothstep(-s.positions[i],1.51,1.96);
    for(let k=0;k<3;k++)s.colors[i+k]*=1-.55*f;
  }
  s.branch([[-1.928,1.16,.137,.043],[-1.926,1.247,.144,.079],
    [-1.88,1.353,.157,.072],[-1.853,1.442,.166,.032],[-1.871,1.502,.17,.001]],tips[1],16,9);
  for(let j=0;j<27;j++){
    const angle=j*2.39996,f=.5+.5*Math.sin(j*17.2);
    const u=Math.cos(angle),v=Math.sin(angle),r=.062+.026*f;
    const length=.237+.124*f;
    s.branch([[-1.933+.027*u,1.135,.143+.027*v,.019],
      [-1.932+.77*r*u,1.192+.021*f,.141+.77*r*v,.031],
      [-1.904+r*u,1.14+length*.61,.157+r*v,.029],
      [-1.868+.91*r*u,1.14+length*.91,.163+.87*r*v,.017],
      [-1.873+.57*r*u+.027*v,1.158+length,.173+.54*r*v,.001]],
      tips[(j*7)%4],10,6);
  }
  for(let i=0;i<s.positions.length;i+=3){
    const x=s.positions[i]+.80,y=s.positions[i+1]-1.433,z=s.positions[i+2];
    const bend=THREE.MathUtils.smoothstep(-x,.04,1.17);
    const lift=pose*bend*(.098+.057*THREE.MathUtils.smoothstep(y,-.41,.07));
    const a=(cub?.385:.328)*pose*bend,c=Math.cos(a),d=Math.sin(a);
    const u=x*Math.cos(lift)-y*Math.sin(lift);
    s.positions[i]=-.80+u*c-z*d;
    s.positions[i+1]=1.433+y*Math.cos(lift)+x*Math.sin(lift);
    s.positions[i+2]=u*d+z*c;
  }
  return s;
}

// Shape the toes over the low, continuous foot. Thin grooves, exposed pads
// and the short fur at the wrist all stay in the moving limb's own mesh.
export function lionPaw(b,back,cub,grey) {
  const s=new Relief();
  const buff=new THREE.Color(grey?'#b4aaa1':cub?'#d9b884':'#d1a871');
  const warm=new THREE.Color(grey?'#847974':cub?'#be955f':'#b8834e');
  const dark=new THREE.Color(grey?'#554f4a':'#68432d');
  const pad=new THREE.Color(grey?'#463f3d':'#54352c');
  const tmp=new THREE.Color(),smooth=THREE.MathUtils.smoothstep;
  for(let j=0;j<b.positions.length;j+=3){
    const x=b.positions[j],y=b.positions[j+1],z=b.positions[j+2];
    const light=.758+.23*Math.cos(4*y+3*x)+.071*Math.sin(z*41+x*23-6*y);
    const wrist=1-smooth(y,-.91,-.622);
    tmp.fromArray(b.colors,j).multiplyScalar(light).lerp(buff,.59*wrist);
    tmp.lerp(dark,.63*smooth(x,.105,.242)*wrist);
    tmp.toArray(b.colors,j);
  }
  for(let i=0;i<4;i++){
    const outer=i===0||i===3,x=outer?.203:.223,z=(i-1.5)*.066;
    const span=(outer?.099:.111)*(cub?1.056:1);
    s.rows(10,12,(t,u,a)=>{
      const cap=Math.sin(t*Math.PI),r=Math.pow(cap,.81);
      const h=-Math.sin(a),w=Math.cos(a);
      const py=-1.001+h*r*(h>0?.093:.083)-.013*(t-.5);
      tmp.copy(warm).lerp(buff,.32+.42*t).lerp(dark,.52*(Math.abs(w)**8));
      if(h<-.61)tmp.lerp(pad,.87*smooth(-h,.62,.93));
      s.point(x+(t-.5)*span*2,py,z*(.86+.34*t)+.042*r*w,tmp,.836+.173*h);
    });
    // The dividing fur stops just above the soft pad.
    if(i<3){
      const gap=(i-1)*.066;
      s.branch([[.153,-.908,gap,.0006],[.20,-.922,gap,.0038],
        [.243,-.945,gap*1.04,.004],[.281,-.988,gap*1.095,.0015]],grey?'#463e39':'#775132',9,5);
    }
  }
  const heel=back?-.164:.008;
  for(let i=0;i<11;i++){
    const a=(i-5)*.229,y=-.587-.018*Math.sin(i*6.84);
    const dx=-.108*Math.cos(a),dz=.103*Math.sin(a),length=.078+.047*Math.sin(i*4.73)**2;
    s.branch([[heel+.69*dx,y,.68*dz,.024],[heel+dx,y-.038,dz,.023],
      [heel+1.095*dx,y-.064,dz*1.125,.019],
      [heel+1.156*dx+(back?.019:0),y-length,1.17*dz,.0008]],
      i%2?(grey?'#847a73':'#ae804e'):(grey?'#92867e':'#bd965d'),6,5);
  }
  s.finish(b);
}

// A soft change of colour traces the haunch, ribs and paler belly.
export function lionCoat(b,cub,grey) {
  const ivory=new THREE.Color(grey?'#bcb2ab':'#e8c48b'),tmp=new THREE.Color();
  for(let i=0;i<b.positions.length;i+=3){
    const x=b.positions[i],y=b.positions[i+1],z=Math.abs(b.positions[i+2]);
    if(x>.48||y>1.95)continue;
    const thigh=Math.exp(-((x+.724-.133*Math.sin(5*y))**2*12+(y-1.28)**2*9));
    const waist=Math.exp(-((x+.308)**2*17+(y-1.37)**2*7));
    const grain=.037*Math.cos(x*26+y*18)+.026*Math.sin(39*y+x*19);
    const shadow=.912+.20*thigh-.18*waist-.094*z+grain;
    const belly=1-THREE.MathUtils.smoothstep(y,.94,1.242+.038*Math.sin(6*x));
    tmp.fromArray(b.colors,i).multiplyScalar(shadow).lerp(ivory,belly*(cub?.57:.385));
    tmp.toArray(b.colors,i);
  }
}

// Fold the ear back around a darker cup. Its opening faces partly outward
// so the rim reads both in the portrait and when the animal turns.
function foldedEar(b,side,cub,grey){
  const s=new Relief(),size=cub?1.126:.98;
  const point=(u,v,d)=>[.765+.72*d-.694*u,2.314+v,side*(.302+.694*d+.72*u)];
  const rim=new THREE.Color(grey?'#aaa29b':'#cd9b61');
  const shade=new THREE.Color(grey?'#393738':'#523632');
  const blush=new THREE.Color(grey?'#857d78':'#a56755');
  const curve=[[0,.064],[.39,.072],[.64,.099],[.73,.119],[.82,.126],
    [.912,.108],[.984,.066],[1,.024],[.92,-.045],[.71,-.091],[.39,-.121],[0,-.136]];
  s.rows(curve.length-1,26,(t,v,a)=>{
    const j=Math.round(t*(curve.length-1)),[r,d]=curve[j];
    const x=Math.cos(a*side),y=Math.sin(a*side);
    const u=.152*size*r*x*(.926+.112*y)+.034*r*y;
    const c=j<4?shade.clone().lerp(blush,j===1?.69:.23):j<=5?rim:shade;
    s.point(...point(u,.175*size*r*y,d),c,.836+.26*y+.052*Math.cos(a*5));
  });
  for(let k=0;k<14;k++){
    const a=3.28+.206*k,u=.112*Math.cos(a),v=.141*Math.sin(a);
    const len=.45+.19*Math.sin(k*2.1);
    s.branch([[...point(u,v,.092),.012],[...point(.89*u,.86*v,.123),.009],
      [...point(len*u-.015,len*v,.141+.009*Math.cos(k)),.0008]],
      k%3?(grey?'#b1a99f':'#d4ab75'):(grey?'#ded7d0':'#f2d09b'),6,4);
  }
  s.finish(b);
}

// Two relative targets encode the cosine and sine of the counter-rotation
// at the wrist. This keeps the paw rigid even half way through a crouch.
const frontWrist=[-.01,-.83],hindWrist=[-.09,-.80];
export function rigPaw(mesh,back){
  const g=mesh.geometry,[x0,y0]=back?hindWrist:frontWrist,p=g.attributes.position;
  g.morphTargetsRelative=true;
  for(const key of ['position','normal']){
    const v=g.attributes[key],a=new Float32Array(v.count*3),b=new Float32Array(v.count*3);
    for(let i=0;i<v.count;i++){
      const blend=1-THREE.MathUtils.smoothstep(p.getY(i),-.876,-.625);
      if(blend<=0)continue;
      const x=v.getX(i)-(key==='position'?x0:0),y=v.getY(i)-(key==='position'?y0:0);
      a[3*i]=-x*blend;a[3*i+1]=-y*blend;
      b[3*i]=y*blend;b[3*i+1]=-x*blend;
    }
    g.morphAttributes[key]=[new THREE.BufferAttribute(a,3),new THREE.BufferAttribute(b,3)];
  }
  g.computeBoundingSphere();
  mesh.updateMorphTargets();
}

export function plantPaw(obj,back,base,lift){
  const a=obj.rotation.z,[x,y]=back?hindWrist:frontWrist;
  // Only a lifted foot trails its wrist. The soles of the load-bearing
  // paws stay level as the shoulder and haunch settle towards the floor.
  const tilt=a+.83*lift;
  obj.morphTargetInfluences[0]=1-Math.cos(tilt);
  obj.morphTargetInfluences[1]=Math.sin(tilt);
  obj.position.y=base+y*(1-Math.cos(a))-x*Math.sin(a)+lift;
}
