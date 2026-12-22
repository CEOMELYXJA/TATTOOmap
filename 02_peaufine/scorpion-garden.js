import { Relief } from './woodland-relief.js?v=2';
import { hue, lerp, line, tau } from './sculpting.js?v=1';
import { FoldedPetals, bloomFrame, petalRing } from './ink-petals.js?v=1';

const night='#211f2b',iron='#453b48',joint='#433e35',sepia='#846642',brass='#b9955a',ivory='#edcc94';
const slate='#485460',mist='#bacbd0',petal='#e9dce4',green='#586449',ochre='#b7a366';
const zero=[0,0,0];

function dahlias(b,part){
  const garden=new FoldedPetals(),s=new Relief();
  const high=bloomFrame([.432,2.606,-.024],-.161,.248,-.127);
  for(const [n,r,w,z,rise,curl,off] of [
    [15,1.006,.234,-.047,-.066,.046,.04],[14,.877,.214,.021,.097,.027,.21],
    [11,.703,.199,.061,.258,.051,.487],[9,.542,.183,.092,.526,.114,.19],
    [7,.423,.161,.128,.699,.233,.41],[5,.323,.146,.17,.791,.433,.01]]){
    petalRing(garden,high,n,off,{length:r,width:w,root:.043,z,rise,curl,sweep:.101,flare:.523,
      cup:.522,power:.76,ridge:.097,tilt:.069,base:slate,tip:r>.904?mist:petal,outline:.508});
  }
  for(let i=0;i<9;i++)garden.blade(high,{angle:i*2.41,length:.236-i*.013,width:.121-i*.006,
    rise:.953,curl:.628,root:.007,z:.214+i*.014,sweep:.092,cup:.614,tilt:.327,base:iron,tip:petal});
  s.stud(...high(0,0,.288),.129,.124,.107,iron,12,8);
  for(let i=0;i<6;i++)garden.blade(high,{angle:i*2.396,length:.156-i*.009,width:.081-i*.004,
    rise:1.132,curl:.918,root:.003,z:.309+i*.009,sweep:.144,cup:.619,tilt:.423,base:slate,tip:'#dcceda'});
  const left=bloomFrame([-1.048,2.237,-.24],-.218,-.771,.196);
  for(let i=0;i<3;i++)petalRing(garden,left,12-i*2,.385*i,{length:.532-.144*i,width:.137-i*.022,root:.011,
    z:.074*i,rise:.167+.25*i,curl:.048,flare:.376,cup:.461,power:.75,base:green,tip:ochre,steps:10});
  const low=bloomFrame([.062,.607,-.01],.764,.141,.193);
  for(let j=0;j<23;j++){
    const a=tau*j/23;
    const d=.713+.163*Math.sin(11.64*j)+.039*Math.sin(4*a);
    garden.blade(low,{angle:a,length:d,width:.117+.021*Math.cos(11*j),root:.057,rise:.277+.25*Math.cos(7.5*j),turnover:.312+.144*Math.cos(7*j),
      curl:.184+.116*Math.cos(19*j),sweep:.214*Math.cos(3*a),bend:.107,flare:.33,power:.751,cup:.618,
      ruffle:.062,tilt:.19*Math.sin(8*a),base:green,tip:j%3?'#d2b873':'#cfbc8b',outline:.52});
  }
  for(let i=0;i<3;i++)petalRing(garden,low,12-2*i,.315*i,{length:.519-.104*i,width:.119,root:.02,
    z:.033*i,rise:.559+.119*i,curl:.39,flare:.629,cup:.654,tilt:.1,base:sepia,tip:'#d9b075',steps:11});
  for(let i=0;i<20;i++){
    const a=i*2.4,w=.165*Math.sqrt(i/20);
    const dx=w*Math.cos(a),dy=w*Math.sin(a);
    const tone=i%2?'#dcc38f':'#b6995d';
    s.stud(...low(dx,dy,.341-w*.408),.052,.044,.052,tone,8,6);
  }
  s.stud(...low(0,0,.148),.221,.156,.144,ochre,11,7);
  s.stud(...left(0,0,.129),.123,.122,.081,ochre,10,6);
  s.branch([[.27,.471,-.131,.032],[-.421,.792,-.176,.034],[-.832,1.242,-.199,.037],
    [-1.01,1.876,-.163,.029],[-1.038,2.213,-.248,.018]],green,26,7);
  s.branch([[-1.039,2.22,-.193,.021],[-.792,2.464,-.204,.024],[-.341,2.535,-.212,.019],
    [.365,2.603,-.128,.028]],green,19,7);
  const foliage=[
    [[-.013,2.372,-.271],2.173,1.254,.256],[[.004,2.443,-.319],1.941,1.212,.233],
    [[-.312,2.182,-.184],3.707,.651,.162],[[-.981,2.201,-.188],1.313,1.014,.111],
    [[-1.014,2.12,-.209],4.426,.956,.112],[[-.989,2.11,-.276],4.609,1.193,.129],
    [[.117,.603,-.129],.484,1.091,.174],[[.119,.671,-.171],1.047,.663,.117],
    [[-.086,.707,-.121],2.953,1.231,.187],[[-.121,.539,-.138],3.402,1.153,.199]
  ];
  for(const [o,a,d,w] of foliage){
    garden.blade(bloomFrame(o),{angle:a,length:d,width:w,rise:.041,tilt:.164,base:iron,tip:'#657971',cup:.483,
      ridge:.15,sweep:.123,bend:.067,power:.798,outline:.521});
    line(s,t=>{
      const l=d*(t+.067*Math.sin(Math.PI*t)),q=.123*d*t*t;
      return [o[0]+l*Math.cos(a)-q*Math.sin(a),o[1]+l*Math.sin(a)+q*Math.cos(a),o[2]+.043*t*d,.013*(1-.94*t)];
    },slate,13,5);
  }
  garden.attach(b,.12);
  s.finish(part('leaf-ribs',0,zero,'forest'));
}

function carapace(s,A,B,r,colour,roundness=.53){
  const c=hue(colour),shade=hue(joint),bright=hue(ivory),mix=c.clone();
  const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1;
  s.rows(9,14,(t,u,a)=>{
    const w=r*(.036+.979*Math.sin(Math.PI*t)**roundness)*(.944+.138*t);
    const cross=w*Math.cos(a),high=w*(.766+.062*Math.sin(a*5))*Math.sin(a);
    const z=lerp(A[2],B[2],t)+high+.145*w;
    mix.copy(c).lerp(shade,.3*t**6+.348*(1-t)**6).lerp(bright,.143*Math.max(0,Math.sin(a)));
    s.point(A[0]+dx*t-dy*cross/L,A[1]+dy*t+dx*cross/L,z,mix,.752+.216*Math.sin(a)+.143*Math.sin(6*t));
  });
}

function markedTail(s,part){
  const path=[[-.612,1.866,.21],[-.813,2.063,.243],[-.877,2.324,.286],
    [-.786,2.597,.354],[-.604,2.735,.424],[-.174,2.472,.424]];
  for(let i=0;i<path.length-1;i++){
    const a=path[i],b=path[i+1],last=i===path.length-2;
    carapace(s,a,b,last?.128:.086-.006*i,last?'#d0b68d':brass,.422);
    s.stud(...b,.055,.056,.052,sepia,10,6);
    s.branch([[...a,.039],[...b,.038]],joint,4,7);
  }
  const tag=new Relief();
  // The numbers sit on the final raised segment immediately before the sting.
  const two=[[.03,.73],[.23,.986],[.79,.969],[.978,.77],[.873,.583],[.048,.032],[.971,.079]];
  const five=[[.949,.967],[.166,.967],[.11,.55],[.747,.616],[.992,.413],[.916,.164],[.576,.023],[.175,.042],[0,.206]];
  const eight=[[.527,.528],[.037,.784],[.209,.996],[.786,.962],[.916,.803],[.527,.528],
    [.049,.347],[.209,.061],[.733,.021],[.992,.251],[.527,.528]];
  const number=(u,v,r=.008)=>[-.39+u*.853+v*.522,2.603-u*.522+v*.853,.538-.172*u*u-2.411*v*v,r];
  for(const [a,d] of [[-.178,two],[-.103,two],[.039,five],[.118,eight]]){
    tag.branch(d.map(([x,y])=>number(a+x*.06,y*.101-.05)),night,d.length*3,5);
  }
  for(const y of [-.024,.024])tag.stud(...number(.0,y).slice(0,3),.012,.012,.009,night,8,5);
  tag.finish(part('time-ink',0,zero,'skull'));
  const sting=new Relief();
  carapace(sting,zero,[-.072,-.176,.034],.088,brass);
  sting.branch([[-.066,-.153,.026,.046],[-.109,-.236,.043,.035],[-.081,-.339,.081,.019],[-.022,-.379,.098,.001]],joint,14,7);
  sting.finish(part('sting',1,path[path.length-1],'scorpion'));
}

function articulatedLeg(s,joints,w){
  for(let i=1;i<joints.length;i++){
    const t=i/(joints.length-1),a=joints[i-1],b=joints[i],r=w*(1.134-.577*t);
    carapace(s,a,b,r*.872,i%2?sepia:brass,.605);
    s.stud(...b,r*.62,r*.562,r*.551,joint,7,5);
    s.branch([[...a,r*.242],[...b,r*.311]],joint,3,5);
  }
  const p=joints[joints.length-1],a=joints[joints.length-2];
  s.branch([[...p,w*.254],[p[0]+.49*(p[0]-a[0]),p[1]-.073,p[2]+.019,.002]],night,5,6);
}

function pedipalp(s,part,side){
  const high=side>0;
  const q=high?[[.285,1.767,.314],[.631,1.865,.269],[.746,2.031,.27],[.964,2.089,.339]]:
    [[.234,1.479,.264],[.131,1.275,.303],[.207,1.094,.362],[.352,1.043,.412]];
  for(let i=1;i<q.length;i++){
    carapace(s,q[i-1],q[i],.058+.013*i,i===3?brass:sepia);
    s.branch([[...q[i-1],.038],[...q[i],.039]],joint,4,6);
    s.stud(...q[i],.069,.063,.069,joint,10,6);
  }
  const [x,y,z]=q[3],a=high?-1.168:.396,co=Math.cos(a),si=Math.sin(a);
  const at=(u,v,w=0)=>[co*u-si*v,si*u+co*v,w];
  const origin=(u,v,w=0)=>{const [dx,dy,dz]=at(u,v,w);return [x+dx,y+dy,z+dz];};
  const hook=new Relief();
  const n=high?.833:1,L=.634*n;
  const body=hue(brass),rim=hue(ivory),mix=body.clone();
  s.rows(23,16,(t,u,b)=>{
    const w=n*.146*(.611+.389*Math.cos(Math.PI*t))*Math.sin(Math.PI*t**.771)**.663;
    const ridge=.209*t*t*n;
    mix.copy(body).lerp(rim,.236+.117*Math.cos(8*b));
    s.point(...origin(t*L,ridge+w*Math.cos(b),w*.839*Math.sin(b)),mix,.68+.327*Math.sin(b));
  });
  line(s,t=>[...origin(t*L,.21*n*t*t,.103*n*Math.sin(Math.PI*t)),.016*(1-t)+.004],sepia,20,6);
  line(s,t=>[...origin(L*(.824+.199*t),n*(.141+.068*t-.016*t*t)),.027*(1-t)+.002],joint,10,6);
  const mobile=(u,v,w,r)=>[...at(u*n,v*n,w*n),r*n];
  hook.branch([mobile(.068,-.038,.001,.064),mobile(.238,-.111,.014,.072),mobile(.409,-.129,.036,.051),
    mobile(.579,-.026,.041,.026),mobile(.609,.041,.046,.002)],sepia,21,10);
  hook.branch([mobile(.136,-.081,.059,.011),mobile(.247,-.084,.08,.014),mobile(.405,-.092,.083,.009),mobile(.553,-.027,.063,.003)],ivory,14,5);
  for(let j=0;j<6;j++){
    const t=j/5;
    hook.branch([mobile(.298+.211*t,-.107+.06*t*t,.076,.018-.006*t),
      mobile(.313+.212*t,-.056+.077*t*t,.069,.002)],joint,5,5);
  }
  hook.finish(part('pincer',side,[x,y,z],'scorpion'));
}

function smallButterfly(part){
  const s=new Relief(),x=1.246,y=3.274,z=.013;
  s.branch([[x-.084,y+.077,z,.009],[x,y,z,.02],[x+.046,y-.084,z,.003]],night,9,7);
  for(const side of [-1,1]){
    const k=side===1?1:.773;
    for(const upper of [0,1]){
      const a=side*.927+(upper?.679:1.817),coat=hue(upper?'#f6c253':'#d39039');
      const pt=(t,u)=>{
        const d=t*k*(upper?.258:.169),w=(u-.5)*k*.157*Math.sin(Math.PI*t)**.613;
        return [x+d*Math.cos(a)-w*Math.sin(a),y+d*Math.sin(a)+w*Math.cos(a),z+.061*t+.028*Math.sin(t*4.833)];
      };
      s.rows(9,6,(t,u)=>s.point(...pt(t,u),coat,.854+.141*u),true);
      for(const u of [0,.336,.627,1])line(s,t=>[...pt(t,u),u===0||u===1?.009:.005],night,11,5);
    }
  }
  s.finish(part('garden-wings',0,zero,'butterfly'));
}

function scorpion(b,part){
  const s=new Relief();
  const body=t=>[-.63+1.064*t,1.876-.31*t-.068*Math.sin(t*Math.PI),.263+.047*Math.sin(t*Math.PI)];
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const t=.183+j*.173,[x,y]=body(t),spread=j-1.547;
      const m=x+.175*spread+.093*side;
      const z=.17+.012*j,d=.351+.104*(j%2);
      articulatedLeg(s,[[x,y,.24],[x+.076*spread,y+side*.181,z],[m,y+side*d,z+.051],
        [m+.131*spread,y+side*(d+.106),z+.119],[m+.177*spread,y+side*(d+.055),z+.16]],.063);
    }
    pedipalp(s,part,side);
  }
  const trunk=hue(sepia);
  s.rows(28,20,(t,u,a)=>{
    const [x,y,z]=body(t),r=.083+.109*Math.sin(Math.PI*t)**.63;
    s.point(x+.306*r*Math.cos(a),y+r*Math.cos(a),z+.674*r*Math.sin(a),trunk,.521+.297*Math.sin(a));
  });
  // Overlapping dorsal plates, two lateral keels and pits in each segment.
  for(let j=0;j<7;j++){
    const t=j*.126,r=.121+.092*Math.sin(3.06*(t+.079));
    carapace(s,body(t-.041),body(t+.173),r,j%2?brass:'#a18758',.416);
    line(s,u=>{
      const a=lerp(.098,3.043,u);
      const [x,y,z]=body(t+.135-.012*Math.sin(a));
      return [x+.287*r*Math.cos(a),y+r*.819*Math.cos(a),z+r*(.674*Math.sin(a)+.113),.009];
    },joint,14,5);
    for(const side of [-1,1]){
      line(s,u=>{
        const [x,y,z]=body(t+u*.135);
        return [x+.035*side,y+side*r*.697,z+r*.686,.011*(1-.51*u)];
      },sepia,7,5);
      for(let k=0;k<3;k++){
        const [x,y,z]=body(t+.024*k);
        s.stud(x+.061*side,y+side*r*.407,z+r*.824,.009,.009,.008,joint,6,4);
      }
    }
  }
  carapace(s,body(.783),body(1.036),.172,sepia);
  for(const sign of [-1,1]){
    s.branch([[.332,1.559+.063*sign,.348,.049],[.433,1.547+.051*sign,.366,.041],
      [.498,1.536+.041*sign,.394,.03],[.512,1.516+.016*sign,.422,.003]],brass,11,8);
    for(let j=0;j<3;j++){
      const w=.033-.008*j,x=.323+.039*j,y=1.566+sign*(.057+.023*j);
      s.stud(x,y,.44-.022*j,w,w,w,night,10,6);
      s.stud(x+.006,y+.008,.44-.022*j+w,.006,.006,.006,ivory,6,4);
    }
  }
  markedTail(s,part);
  s.finish(b);
}

export function scorpionGarden(b,part,code){
  if(code==='scorpion')scorpion(b,part);
  else{dahlias(b,part);smallButterfly(part);}
}
