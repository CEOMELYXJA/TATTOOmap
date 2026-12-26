import * as THREE from 'three';
import { lowerJaw, facialFur, faceContour } from './regal-fur.js?v=1';
import { cornea } from './wild-coat.js?v=1';
import { Relief } from './woodland-relief.js?v=2';

const origin=[0,0,0],unit=[1,1,1],tau=Math.PI*2;

// Reuse the old centre of the crowned portrait. The front of a walking
// lion points along positive X. Leave a shallow saddle behind the ears.
function rim(a,y,r=0){
  return [.90+Math.cos(a)*(.326+r),2.319+y-.021*Math.cos(a),Math.sin(a)*(.36+r)];
}
function crest(a){
  const peak=.5+.5*Math.cos(a*8);
  return .155+(.084+.031*Math.cos(4*a)+.021*Math.cos(a))*peak**1.42;
}
function wire(b,points,radius,tone){
  const arc=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),true);
  const g=new THREE.TubeGeometry(arc,points.length,radius,7,true);
  g.userData.constantTint=true;b.add(g,origin,unit,tone);
}
// A lobed velvet cap sits inside the circlet. Its eight seams carry
// raised metal ribs and individual pearls all the way to the cross.
function regalia(b){
  const s=new Relief(),ink=new THREE.Color('#27222a');
  const gold='#af8247',bright='#f1d191',shadow='#674535';
  function cap(a,t){
    const theta=t*1.5708,r=.343*Math.cos(theta)+.082*Math.sin(2*theta);
    const f=1-.062*Math.cos(8*a)*(.28+.72*Math.sin(Math.PI*t));
    return [.90+f*r*Math.cos(a),2.393+.438*Math.sin(theta)-.024*Math.cos(a)*r,
      f*(r+.023*(1-t))*Math.sin(a)];
  }
  s.rows(23,80,(t,u,a)=>{
    const p=cap(-a,t);
    s.point(...p,ink,.81-.28*Math.cos(8*a)+.33*Math.sin(4*Math.PI*t+a)**2);
  });
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    const rail=t=>{
      const p=cap(a,t),r=.025+.009*Math.sin(t*3.1416);
      return [p[0]+r*Math.cos(a),p[1]+.021*t,p[2]+r*Math.sin(a)];
    };
    const path=Array.from({length:10},(_,j)=>[...rail(.13+j*.096),.015+.008*Math.sin(j*.326)]);
    s.branch(path,shadow,22,7);
    for(const d of [-1,1]){
      s.branch(path.map(([x,y,z,w])=>[x-.016*d*Math.sin(a)+.008*Math.cos(a),
        y+.006,z+.016*d*Math.cos(a)+.008*Math.sin(a),w*.42]),gold,19,6);
    }
    for(let j=0;j<9;j++){
      const t=.19+.083*j,[x,y,z]=rail(t),w=.014+.005*Math.sin(2.23*t);
      s.stud(x+.014*Math.cos(a),y+.011*t,z+.014*Math.sin(a),w,w,w,bright,8,5);
    }
  }
  s.stud(.90,2.86,0,.079,.036,.079,shadow,24,6);
  s.stud(.90,2.88,0,.066,.044,.066,gold,18,9);
  // Small flared arms and a contrasting stone in the crossing.
  for(const side of [-1,1]){
    s.branch([[.90,2.979,0,.025],[.90,2.979+.059*side,0,.018],
      [.90,2.979+.102*side,0,.038]],gold,9,9);
    s.branch([[.90,2.981,0,.025],[.90,2.981,.054*side,.016],
      [.90,2.981,.091*side,.034]],gold,9,9);
    s.branch([[.924,2.979,0,.006],[.923,2.979+.043*side,0,.004],[.933,2.979+.095*side,0,.007]],bright,9,5);
    s.branch([[.924,2.979,0,.006],[.921,2.979,.039*side,.004],[.933,2.979,.087*side,.007]],bright,9,5);
  }
  s.stud(.931,2.98,0,.014,.029,.029,'#392d39',12,7);
  s.stud(.94,2.987,-.009,.006,.009,.007,bright,7,4);
  s.finish(b);
}

// Heraldic pendant from the crowned lion photograph. The crescent wraps
// around the outside of the mane and supports the small carved skull.
function pendant(b){
  const s=new Relief(),old='#8e7754',ivory='#ddd1b6',ink='#29252a',rim='#645947';
  const x=1.014,y=1.256;
  for(const side of [-1,1]){
    const curve=[[x,y,0,.025],[1.013,1.266,.166*side,.026],[1.036,1.337,.337*side,.023],
      [1.065,1.489,.414*side,.021],[1.008,1.66,.456*side,.019],[.908,1.81,.523*side,.011]];
    s.branch(curve,old,27,9);
    s.branch(curve.map(([a,b,c,r])=>[a+.019,b,c,r*.33]),ivory,27,6);
    s.branch([[x+.022,y+.063,.078*side,.038],[x+.067,1.33,.158*side,.029],
      [x+.038,1.389,.183*side,.016],[x+.014,1.455,.172*side,.002]],ivory,11,8);
  }
  s.stud(x+.053,y,0,.104,.129,.122,ivory,21,14);
  s.stud(x+.095,y-.102,0,.052,.053,.071,rim,17,8);
  for(const side of [-1,1]){
    s.stud(x+.126,y-.026,.053*side,.031,.042,.045,ink,13,9);
    s.stud(x+.104,y-.059,.082*side,.033,.028,.028,ivory,10,7);
    s.branch([[x+.152,y+.014,.007*side,.013],[x+.144,y+.031,.06*side,.014],
      [x+.118,y+.028,.09*side,.006]],ivory,10,6);
    s.stud(x+.144,y-.068,.013*side,.013,.022,.016,ink,9,6);
    for(let i=0;i<3;i++)s.stud(x+.143-i*.003,y-.123,.011*side*(2*i+1),.014,.023,.009,ivory,7,5);
  }
  s.finish(b);
}

function crown(b){
  regalia(b);
  pendant(b);
  const p=[],ix=[],gold='#bd995e',lit='#ead198',shade='#725239';
  const n=96;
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
    const angle=.276,c=Math.cos(angle),z=Math.sin(angle),k=1.169;
    const pos=(u,y,d)=>[s*(.242+k*(u*c+d*z)),1.432+k*y,.387+k*(d*c-u*z)];
    return {pos};
  }
  const a=cub?.436:.449,c=Math.cos(a),z=Math.sin(a),k=cub?1.02:.956;
  const pos=(u,y,d)=>[1.264+k*(d*c-u*z),2.082+k*y,s*(.186+k*(u*c+d*z))];
  return {pos};
}
function opening(u,cub,portrait){
  return (cub?.754:portrait?.616:.597)-.075*u*u+(cub?.048:.11)*u;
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
      const open=opening(u,cub,portrait),shut=-.607+.04*u*u;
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

function gaze(b,eye,s,cub,grey,portrait=false,variant=''){
  const {pos}=socket(s,cub,portrait),radius=cub?.073:portrait?.066:.062;
  const tint=portrait?'#99afa2':grey?'#b7af8b':cub?'#c38a49':variant==='guardian'?'#ad914e':'#9d995f';
  cornea(eye,s,(u,t)=>{
    const r=Math.sqrt(Math.max(0,1-u*u));
    const angle=t*(t<0?-.04*u*u+.585:opening(u,cub,portrait));
    const y=r*.094*Math.sin(angle)+u*.011;
    return [...arch(pos,u,angle,.089),(.109*u+(portrait?.019:.016))/radius,(y+.004)/radius];
  },tint,cub?.622:portrait?.569:.528,portrait?s>0:s<0);
  const lid=new Relief(),bone=grey?'#ccc6be':cub?'#dab575':'#d7ad79';
  const crease=grey?'#514849':'#663f2b',ridge=grey?'#918b84':cub?'#bb8d56':'#a87744';
  const path=(yOffset,d,slope,thick,first=-1,last=1)=>{
    const a=[];
    for(let j=0;j<=12;j++){
      const u=THREE.MathUtils.lerp(first,last,j/12),r=Math.sqrt(Math.max(.001,1-u*u));
      const angle=slope>0?opening(u,cub,portrait):-.585+.04*u*u;
      const h=.094*r*Math.sin(angle)+u*.011;
      a.push([...pos(.109*u,h+yOffset*(.47+.53*r),d*r*Math.cos(angle)),thick*(.29+.71*r)]);
    }
    return a;
  };
  lid.branch(path(-.002,.091,-1,.007),grey?'#302f31':'#402c26',20,7);
  lid.branch(path(-.017,.083,-1,.011),bone,20,7);
  lid.branch(path(-.034,.059,-1,.006),ridge,19,5);
  lid.branch(path(.027,.078,1,.016),crease,19,6);
  lid.branch(path(.045,.064,1,.024),ridge,19,8);
  lid.branch(path(.049,.083,1,.006,-.64,.937),bone,15,5);
  if(!portrait)lid.branch([[...pos(-.097,-.024,.047),.008],
    [...pos(-.085,-.057,.047),.011],[1.362,1.977,s*.172,.007],[1.377,1.95,s*.215,.002]],crease,14,6);
  lid.finish(b);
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
  lowerJaw(b,cub,variant);
  facialFur(b,cub,variant);
  for(const s of [-1,1]){
    foldedEar(b,s,cub,grey);
    gaze(b,eye,s,cub,grey,false,variant);
    b.ball([1.369+reach,1.873,s*.115],[.172,.118,.159],cream,[.064*s,0,.05]);
    b.path([[1.519+reach,1.851,0],[1.512+reach,1.803,s*.076],
      [1.484+reach,1.784,s*.153],[1.421+reach,1.801,s*.229],[1.357+reach,1.826,s*.256]],.011,dark);
    whiskers(b,s,cub,grey);
    const brow=grey?'#bcb3aa':'#dfb778';
    for(let j=0;j<3;j++){
      b.path([[1.229-j*.009,2.17,s*(.202+.018*j)],[1.204-.018*j,2.203,s*(.256+.024*j)],
        [1.123-j*.009,2.228+.015*j,s*(.337+.035*j)]],.002,brow);
    }
  }
  const nose=new Relief(),leather=new THREE.Color(grey?'#423f40':'#4f3534');
  // A wide upper edge tapers to the narrow tip of the nose.
  nose.rows(14,26,(t,u,a)=>{
    const width=.021+.114*Math.sin(t*2.107)**.743,d=.064*Math.sin(Math.PI*t)**.461;
    const y=1.899+.13*t-.015*Math.sin(a)**2;
    nose.point(1.478+reach+d*Math.cos(a),y,-width*Math.sin(a),leather,.64+.49*t+.086*Math.cos(4*a));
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
export function lionCoat(b,cub,grey,variant) {
  faceContour(b,cub,variant);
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
