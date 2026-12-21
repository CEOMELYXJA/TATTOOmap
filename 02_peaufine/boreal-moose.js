import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

const tau=2*Math.PI,zero=[0,0,0],axis=[1.025,2.089,0];
const hue=c=>new THREE.Color(c),smooth=THREE.MathUtils.smoothstep;
const umber='#5d4136',mid='#815d49',pale='#a78064',mane='#432e2c',dark='#2b2427';
const ash='#a49282',black='#211e21',ivory='#ead0a5';
function random(seed){
  return ()=>{seed=Math.imul(1664525,seed)+1013904223;return (seed>>>0)/4294967296;};
}

// Loft sections along the spine or a leg. The varying centre line places
// the shoulder hump, narrow wrists and the drooping lip in the same skin.
function loft(s,sections,horizontal=false,arcs=20,density=3,coat=0){
  const count=sections.length-1,colors=sections.map(p=>hue(p[5]));
  const c=new THREE.Color(),tip=hue('#b59475'),tuck=hue('#271d20');
  let last,section=new Float32Array(5);
  s.rows(count*density,arcs,(t,u,a)=>{
    const k=t*count,i=Math.min(count-1,Math.floor(k)),f=k-i;
    if(t!==last){
      for(let j=0;j<5;j++)section[j]=blend(sections[Math.max(0,i-1)][j],sections[i][j],sections[i+1][j],sections[Math.min(count,i+2)][j],f);
      last=t;
    }
    const [at,centre,z,r,w]=section,cy=Math.cos(a),dz=Math.sin(a);
    const across=centre+r*cy;
    c.copy(colors[i]).lerp(colors[i+1],f);
    if(coat){
      c.lerp(tip,coat*.36*Math.max(0,cy)**2);
      c.lerp(tuck,coat*.54*Math.max(0,-cy)**1.6);
    }
    const tone=.959+.051*Math.cos(13*a+t*3)+.022*Math.cos(19*a+t*15);
    if(horizontal)s.point(at,across,z+dz*w,c,tone);
    else s.point(across,at,z-dz*w,c,tone);
  });
}
function blend(p,a,b,q,t){
  return a+.5*t*(b-p+t*((2*p-5*a+4*b-q)+t*(3*a-3*b+q-p)));
}

function tuft(s,x,y,z,dx,dy,dz,r,c){
  const p=s.positions.length/3,coat=hue(c);
  const d=Math.max(.001,Math.hypot(dx,dy)),nx=-dy*r/d,ny=dx*r/d;
  s.point(x+nx,y+ny,z,coat,.77);
  s.point(x-nx,y-ny,z,coat,.67);
  s.point(x+dx*.37,y+dy*.37,z+dz*.41+(z>0?r:-r),coat,1.22);
  s.point(x+dx*.86+nx*.25,y+dy*.86+ny*.25,z+dz*.93,coat,1.07);
  s.point(x+dx,y+dy,z+dz,coat,.81);
  s.indices.push(p,p+1,p+2,p,p+2,p+3,p+2,p+1,p+3,p+1,p+4,p+3);
}

function barrel(b,rnd){
  const s=new Relief();
  loft(s,[[-1.216,1.393,0,.071,.028,mid],[-1.15,1.468,0,.267,.207,umber],
    [-.973,1.496,0,.389,.367,mid],[-.728,1.47,0,.432,.43,mid],
    [-.377,1.415,0,.444,.396,umber],[-.105,1.44,0,.502,.423,umber],
    [.19,1.483,0,.557,.434,umber],[.428,1.53,0,.612,.457,mane],
    [.612,1.566,0,.607,.43,mane],[.826,1.565,0,.51,.344,umber],
    [1.034,1.53,0,.336,.259,mane],[1.102,1.48,0,.104,.099,mane],
    [1.11,1.46,0,0,0,mane]],true,38,4,.92);
  loft(s,[[1.256,.796,0,.204,.225,mane],[1.451,.742,0,.372,.356,mane],
    [1.692,.79,0,.402,.364,mane],[1.88,.871,0,.368,.321,umber],
    [2.023,.916,0,.327,.296,umber],[2.159,1.001,0,.263,.275,mid],
    [2.269,1.072,0,.189,.179,mid],[2.323,1.117,0,.063,.045,mid]],false,30,4,.42);
  // Short tail, dark brisket and a comb of coarse guard hairs at the withers.
  s.branch([[-1.043,1.69,0,.07],[-1.193,1.634,0,.095],[-1.242,1.446,0,.065],[-1.217,1.382,0,.006]],mane,15,10);
  for(let i=0;i<342;i++){
    const t=rnd(),x=-.211+1.183*t,z=(rnd()-.5)*.322;
    const y=1.921+.214*smooth(t,.01,.638)-.056*Math.abs(z)/.166-.034*Math.sin(t*4.2);
    const h=.063+.088*rnd();
    tuft(s,x,y,z,-h,.089*rnd()+.068*rnd(),z*.261,.019+.026*rnd(),i%6?mane:mid);
  }
  for(const side of [-1,1]){
    for(let j=0;j<127;j++){
      const t=rnd(),x=.88+.23*t+.04*rnd(),z=(.21+.097*rnd())*side;
      const y=1.521+t*.517;
      tuft(s,x,y,z,-.081-.056*rnd(),-.106-.076*rnd(),side*.025,.018+.019*rnd(),j%6?umber:mid);
    }
    for(let j=0;j<89;j++){
      const t=rnd(),x=-.94+1.694*t,y=1.107+.174*(.51-t)**2+.022*rnd();
      tuft(s,x,y,side*(.107+.102*rnd()),-.074*rnd(),-.086-.084*rnd(),side*.019,.023,j%3?mane:umber);
    }
  }
  s.finish(b);
}

function leg(b,side,front){
  const s=new Relief(),z=side*(front?.284:.269);
  const x=front?.699:-.875;
  const sections=front?
    [[.089,.736,z,.043,.046,black],[.192,.665,z,.076,.071,ash],[.32,.653,z,.063,.059,ash],
     [.556,.668,z,.066,.061,ash],[.686,.663,z,.088,.077,pale],[.799,.631,z,.096,.078,mid],
     [.924,.587,z,.114,.092,umber],[1.059,.558,z,.15,.128,mane],[1.242,.589,z,.216,.169,mane],
     [1.533,.592,z*.875,.238,.19,umber],[1.728,.568,z*.776,.163,.144,umber],
     [1.851,.564,z*.702,.052,.032,mane]]:
    [[.082,-.831,z,.052,.059,black],[.167,-.894,z,.081,.08,ash],[.267,-.936,z,.062,.059,ash],
     [.528,-.988,z,.067,.065,ash],[.651,-.994,z,.106,.078,pale],[.785,-.896,z,.116,.087,mid],
     [.956,-.782,z,.167,.144,umber],[1.114,-.729,z,.266,.172,umber],[1.332,-.838,z*.946,.321,.198,mid],
     [1.566,-.855,z*.897,.302,.187,mid],[1.781,-.85,z*.799,.19,.108,mid],[1.85,-.823,z*.761,.093,.058,mid]];
  loft(s,sections,false,19,4,.44);
  // Two separate toes flare at the soil. Small rear dewclaws sit above the heel.
  for(const i of [-1,1]){
    const dz=i*.051;
    loft(s,[[.009,x+.047,z+dz,.128,.047,black],[.024,x+.042,z+dz,.141,.05,dark],
      [.064,x+.04,z+dz,.137,.051,'#493b33'],[.121,x+.007,z+dz*.862,.097,.046,dark],
      [.158,x-.014,z+dz*.619,.058,.033,black],[.17,x-.03,z+dz*.5,.023,.014,black]],false,13,2);
    s.branch([[x-.081,.227,z+dz,.021],[x-.105,.205,z+dz,.024],[x-.128,.17,z+dz,.006]],dark,6,6);
  }
  s.finish(b);
}

function muzzle(s){
  // A broad brow falls into a long arched nose. The upper lip protrudes
  // beyond the lower jaw and the nostrils look slightly forwards.
  loft(s,[[.827,2.206,0,.056,.054,mane],[.97,2.188,0,.226,.223,umber],
    [1.115,2.198,0,.339,.308,mid],[1.27,2.192,0,.326,.288,mid],
    [1.41,2.152,0,.262,.223,pale],[1.53,2.073,0,.223,.177,pale],
    [1.658,2.002,0,.207,.172,pale],[1.824,1.93,0,.206,.206,'#95725a'],
    [1.938,1.875,0,.179,.21,'#84665a'],[2.013,1.844,0,.111,.169,'#705249'],
    [2.044,1.825,0,.049,.094,'#60463f'],[2.041,1.822,0,.009,.007,mane]],true,36,4,.85);
  loft(s,[[1.088,1.951,0,.121,.173,mane],[1.292,1.906,0,.124,.186,umber],
    [1.539,1.826,0,.104,.149,mid],[1.742,1.723,0,.081,.144,ash],
    [1.857,1.689,0,.059,.113,mid],[1.908,1.69,0,.017,.042,umber]],true,25,4,.94);
  for(const side of [-1,1]){
    const path=[
      [1.401,1.916,side*.159,.006],[1.547,1.866,side*.152,.011],
      [1.684,1.795,side*.138,.017],[1.804,1.743,side*.117,.014],[1.899,1.711,side*.091,.003]
    ];
    s.branch(path,black,15,6);
    const nostril=hue('#261e22'),rim=hue('#966f58'),c=new THREE.Color();
    s.rows(9,18,(t,u,a)=>{
      const radius=.108*Math.sin(t*Math.PI*.5),dy=.605*radius*Math.sin(a),dx=radius*Math.cos(a);
      const raised=.019*Math.exp(-((t-.758)**2)/.012);
      c.copy(nostril).lerp(rim,smooth(t,.54,.85));
      s.point(1.914+dx,1.901+dy+.309*dx,side*(.206+raised-.245*dx-.017*t*t),c,.91+.23*Math.sin(a));
    });
    for(let j=0;j<10;j++){
      const x=1.773+j*.022,y=1.862-.043*Math.sin(.385*j);
      s.stud(x,y,side*(.173+.033*Math.sin(j*.362)),.006,.005,.005,mane,5,3);
    }
    // Brow, high cheek ridge and the long pale cheek line in the tattoo.
    s.branch([[1.094,2.294,side*.252,.029],[1.236,2.347,side*.269,.052],
      [1.344,2.339,side*.244,.041],[1.443,2.257,side*.207,.008]],umber,14,8);
    s.branch([[1.082,2.096,side*.253,.022],[1.244,2.141,side*.294,.031],
      [1.439,2.067,side*.196,.017],[1.673,1.965,side*.166,.004]],'#bf9870',14,7);
    s.branch([[1.365,2.182,side*.227,.009],[1.447,2.137,side*.207,.015],
      [1.562,2.093,side*.173,.002]],umber,11,6);
  }
}

function eyes(s,side){
  // Concentric, tilted cornea with an amber iris, horizontal pupil and
  // two small reflected highlights under the raised upper lid.
  const point=(x,y,h)=>[1.323+.881*x+.472*h,2.252+y+.12*x,side*(.26-.472*x+.881*h)];
  const bands=[[0,.061,black],[.245,.06,black],[.398,.059,'#432919'],
    [.559,.055,'#b77935'],[.671,.046,'#6d451f'],[.725,.04,black],[.908,.023,'#211819'],
    [.978,.017,'#453129'],[1.065,-.013,umber]];
  const c=bands.map(b=>hue(b[2]));
  s.rows(bands.length-1,30,(t,u,a)=>{
    const i=Math.round(t*(bands.length-1)),[r,h]=bands[i];
    s.point(...point(.111*r*Math.cos(a),.091*r*Math.sin(a),h),c[i],1-.37*Math.sin(a));
  });
  s.stud(...point(.002,.008,.061),.048,.026,.029,'#0e1015',13,7);
  s.stud(...point(.028,.034,.063),.017,.016,.015,'#fff7d9',8,6);
  s.stud(...point(-.029,-.024,.06),.007,.007,.007,'#bfdbdd',7,4);
  for(const sign of [-1,1]){
    const line=Array.from({length:9},(_,i)=>{
      const a=i*Math.PI/8,w=Math.sin(a);
      return [...point(.104*Math.cos(a),sign*.074*w,.02+.005*w),.005+(sign>0?.011:.005)*w];
    });
    s.branch(line,sign>0?black:mid,15,6);
  }
}

function ear(s,side,rnd){
  const c=hue(umber),inside=hue('#a87566'),fur=hue('#684939');
  const rim=[];
  const point=(t,u)=>{
    const r=Math.sin(t*Math.PI)**.79;
    return [.999-.244*t+.055*r*u*u,2.277+.216*t+.106*r*u,side*(.201+.394*t-.043*u*r)];
  };
  s.rows(17,14,(t,v)=>{
    const u=2*v-1;
    c.copy(inside).lerp(fur,smooth(Math.abs(u),.46,.91));
    s.point(...point(t,u),c,.62+.34*t+.35*u*u);
  },true);
  for(let i=0;i<=24;i++)rim.push([...point(i/24,1),.013+.021*Math.sin(i*Math.PI/24)]);
  for(let i=23;i>=0;i--)rim.push([...point(i/24,-1),.01+.013*Math.sin(i*Math.PI/24)]);
  s.branch(rim,mane,42,6);
  for(let i=0;i<28;i++){
    const t=rnd()*.733+.141,u=-.671+.69*rnd();
    tuft(s,...point(t,u),-.041*rnd(),.037*rnd(),side*.061,.008,i%3?pale:ash);
  }
}

function antler(s,side,rnd){
  // A continuous cupped palm joins the beam. Tines rise off its two edges
  // at different heights, with polished tips and raised longitudinal ridges.
  const brown=hue('#856246'),tip=hue('#dabe8e'),c=new THREE.Color();
  const beam='#906341';
  s.branch([[1.114,2.404,side*.157,.103],[1.161,2.506,side*.293,.081],
    [1.123,2.531,side*.491,.067],[1.049,2.61,side*.739,.08]],beam,19,10);
  const point=(t,q)=>{
    const width=.047+.274*Math.sin(t*Math.PI*.826)**.836;
    const x=1.123-.422*t+q*width;
    return [x,2.506+.062*t+.322*t*t+.171*t*q+.055*t*q*q+.018*Math.sin(15*t+2*q),side*(.457+.869*t+.046*q)];
  };
  s.rows(27,22,(t,u,a)=>{
    const q=Math.cos(a),h=Math.sin(a)*(.063-.033*t);
    const [x,y,z]=point(t,q);
    c.copy(brown).lerp(tip,.49*t+.061*q);
    s.point(x,y+h,z,c,.844+.101*Math.sin(24*q+4*t)+.192*Math.sin(a));
  });
  for(let i=0;i<7;i++){
    const q=i/3.6-.844;
    const path=Array.from({length:10},(_,j)=>{
      const t=.063+.91*j/9,[x,y,z]=point(t,q+.042*Math.sin(t*5+i));
      return [x,y+(.063-.033*t)*Math.sqrt(1-q*q),z,.001+.009*Math.sin(t*Math.PI)];
    });
    s.branch(path,i%2?'#bc9368':'#a57551',14,5);
  }
  function prong(source,dx,dy,dz,r){
    const [x,y,z]=source;
    let a=[x,y,z,r],b=[x+dx*.538,y+.39*dy,z+side*dz*.64,r*.623];
    const end=[x+dx,y+dy,z+side*dz,.004];
    const near=[x+dx*.857,y+.826*dy,z+side*dz*.89,r*.174];
    s.branch([a,b,near],r>.061?beam:'#9e774e',10,8);
    s.branch([near,[x+dx*.962,y+.901*dy,z+side*dz*.973,r*.112],end],ivory,5,7);
  }
  for(const i of [0,1,2,3]){
    const t=.093+.218*i+.033*rnd();
    prong(point(t,1),.136+.087*rnd(),.128+.17*rnd(),.102,.052);
  }
  for(let i=0;i<5;i++){
    const q=i*.468-.951;
    prong(point(.946+.048*rnd(),q),q*.187-.049,.186+.171*rnd()+.039*q,.157+.135*rnd(),.061);
  }
  for(let i=0;i<4;i++)prong(point(.273+.176*i,-1),-.168-.068*rnd(),.162+.087*rnd(),.101,.045);
}

export function buildMoose(body,part){
  const rng=random(47);
  barrel(body,rng);
  const face=new Relief(),gaze=new Relief(),rack=new Relief();
  muzzle(face);
  // Bell under the chin, in a dark guard-hair fringe.
  face.branch([[1.244,1.926,0,.101],[1.262,1.766,0,.077],[1.219,1.592,0,.099],[1.192,1.435,0,.037],
    [1.163,1.396,0,.001]],mane,19,11);
  for(const side of [-1,1]){
    eyes(gaze,side);ear(face,side,rng);antler(rack,side,rng);
    for(let i=0;i<91;i++){
      const t=rng();
      tuft(face,1.221+.072*rng(),1.903-.392*t,side*(.055+.041*rng()),
        -.079*rng(),-.065-.136*rng(),side*.016,.016,i%4?mane:umber);
    }
    for(let i=0;i<121;i++){
      const t=rng(),x=1.014+.164*rng();
      tuft(face,x,2.092+.229*t,side*(.213+.076*rng()),-.114*rng(),-.094-.079*rng(),side*.024,.019,i%4?umber:mid);
    }
    leg(part('moose-front',side,zero),side,true);
    leg(part('moose-hind',side,zero),side,false);
  }
  face.finish(part('moose-head',0,axis));
  gaze.finish(part('moose-eyes',0,axis,'eye'));
  rack.finish(part('moose-rack',0,axis,'skull'));
}

export function rigMoose(mesh,motion){
  const g=mesh.geometry,leg=motion==='moose-hind'||motion==='moose-front';
  const [x,y,z]=axis;
  if(!leg)g.translate(-x,-y,-z);
  if(!leg&&motion!=='moose-eyes')return;
  const p=g.attributes.position,forward=new Float32Array(p.count*3);
  g.morphTargetsRelative=true;
  if(leg){
    const flex=new Float32Array(p.count*3),front=motion==='moose-front';
    for(let i=0;i<p.count;i++){
      const height=p.getY(i),f=1-smooth(height,.174,1.47);
      forward[i*3]=f;
      flex[i*3]=(front?.13:-.111)*Math.exp(-(((height-.636)/.231)**2))-.06*(1-smooth(height,.104,.367));
      flex[i*3+1]=.164*f;
    }
    g.morphAttributes.position=[new THREE.BufferAttribute(forward,3),new THREE.BufferAttribute(flex,3)];
    g.computeBoundingBox();g.boundingBox.setFromBufferAttribute(p);
    g.boundingBox.expandByVector(new THREE.Vector3(.51,.169,0));
    g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
  }else{
    for(let i=0;i<p.count;i++){
      const midline=2.252-y+.12*(p.getX(i)+x-1.323);
      forward[3*i+1]=(midline-p.getY(i))*.991;
    }
    g.morphAttributes.position=[new THREE.BufferAttribute(forward,3)];
  }
  mesh.updateMorphTargets();
}

export function poseMoose(obj,motion,side,t,state){
  const step=(state?.travelled||0)/1.636;
  if(motion==='moose-front'||motion==='moose-hind'){
    // During stance the planted foot retreats by the exact ground distance.
    // Swing eases the carpus and hock in opposite directions over the trail.
    const u=step+(side>0?.5:0)+(motion==='moose-front'?.37:0);
    const cycle=u-Math.floor(u),stance=.562,span=stance*1.636;
    const swing=Math.max(0,(cycle-stance)/(1-stance));
    obj.morphTargetInfluences[0]=cycle<stance?span*.5-1.636*cycle:span*(smooth(swing,0,1)-.5);
    obj.morphTargetInfluences[1]=Math.sin(Math.PI*swing)**2;
    return;
  }
  const nod=.029*Math.cos(step*tau*2+.7);
  obj.rotation.set(.026*Math.sin(t*.86),.094*Math.sin(t*.692)+.031*Math.sin(t*1.287),nod+.045*Math.sin(t*1.284));
  if(motion==='moose-eyes'){
    const f=t%8.97;
    obj.morphTargetInfluences[0]=Math.max(Math.exp(-(((f-1.467)/.091)**2)),Math.exp(-(((f-6.383)/.084)**2)));
  }
}
