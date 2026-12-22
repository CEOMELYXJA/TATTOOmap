import { Relief, plank } from './woodland-relief.js?v=2';
import { hue, line, tau } from './sculpting.js?v=1';
import { bezel } from './brass-instruments.js?v=1';
import { drive, bolt } from './timing-gears.js?v=1';

const ink='#16151c',shadow='#2e2e37',steel='#727783',nickel='#a9acb1',shine='#e3ded5';
const oxide='#8b5e47',ivory='#eadaca',ruby='#a83d4c',gasket='#3e242b',zero=[0,0,0];
const shape=(x,p)=>Math.sign(x)*Math.abs(x)**p;

// Rounded cast sections. Every slice shares its vertices around the body.
function casting(s,x,y,z,profile,p=.47,n=42){
  const colours=profile.map(e=>hue(e[3]));
  s.rows(profile.length-1,n,(t,u,a)=>{
    const k=Math.round(t*(profile.length-1)),[w,h,d]=profile[k];
    const co=Math.cos(a),si=Math.sin(a);
    s.point(x+w*shape(co,p),y+h*shape(si,p),z+d,colours[k],.812+.216*si+.123*Math.cos(7*a+.49*t));
  });
}
function crankcase(b,s){
  casting(s,0,.68,0,[[0,0,-.808,steel],[.43,.344,-.808,shadow],[.477,.373,-.736,nickel],
    [.515,.401,-.71,steel],[.51,.388,-.676,shadow],[.507,.39,.666,steel],
    [.534,.42,.704,nickel],[.53,.42,.742,shine],[.516,.406,.77,steel],[.49,.382,.781,shadow],
    [.489,.381,.796,steel],[.432,.334,.805,steel],[0,0,.805,ink]],.66);
  for(let i=0;i<10;i++){
    const a=tau*i/10;
    bolt(s,.451*Math.cos(a),.683+.353*Math.sin(a),.793,.05);
  }
  for(const [y,r] of [[.616,.291],[1.761,.183]]){
    bezel(s,0,y,.77,r,[[0,0,ink],[1.22,0,steel],[1.27,.094,nickel],[1.19,.169,shine],
      [1.13,.19,steel],[1.02,.198,shadow],[.998,.27,steel],[1,.593,shadow],[.963,.642,nickel],
      [.716,.685,shine],[.633,.738,steel],[.619,1.044,shadow],[.617,1.07,nickel],[.591,1.097,shine],
      [.504,1.12,steel],[.42,.517/r,steel],[0,.517/r,shadow]],40);
    s.hoop(0,y,.77+r*1.046,r*.612,.018,shine,32,6);
    for(let i=0;i<16;i++){
      const dx=r*Math.cos(tau*i/16),dy=r*Math.sin(tau*i/16);
      s.branch([[.977*dx,y+.977*dy,.77+r*.241,.013],[.948*dx,y+.948*dy,.77+r*.553,.014]],nickel,3,5);
    }
  }
  for(const side of [-1,1]){
    const rot=[0,0,-side*.594];
    plank(b,[side*.544,.887,0],[.554,.932,1.45],shadow,rot);
    plank(b,[side*.609,.997,0],[.574,.715,1.472],steel,rot);
    plank(b,[side*.789,1.265,0],[.632,.199,1.504],nickel,rot);
    // Recessed coolant passages and the oil seal below each head.
    for(const d of [-.153,-.088,.082,.157]){
      const x=.665+.829*d,y=1.129-.559*d;
      s.branch([[side*(x-.142),y-.205,.738,.012],[side*(x-.103),y-.14,.764,.021],
        [side*(x+.099),y+.144,.757,.017]],d>0?shadow:nickel,7,5);
    }
    for(const v of [-1,1]){
      s.branch([[side*.155,1.218,v*.607,.038],[side*.281,1.156,v*.761,.049],
        [side*.368,1.038,v*.828,.041],[side*.529,.971,v*.777,.046]],shadow,14,7);
      s.branch([[side*.151,1.222,v*.64,.013],[side*.278,1.168,v*.807,.012],
        [side*.368,1.046,v*.869,.016],[side*.526,.974,v*.827,.011]],nickel,14,5);
    }
    s.branch([[side*.12,.293,.799,.016],[side*.39,.363,.806,.018],
      [side*.49,.537,.805,.018],[side*.473,.844,.804,.016],
      [side*.351,1.0,.807,.018],[side*.129,1.048,.803,.014]],nickel,27,6);
    for(let j=0;j<3;j++){
      const cy=.529+j*.118;
      s.branch([[side*.247,cy,.815,.013],[side*.436,cy,.828,.02]],shadow,5,6);
    }
    plank(b,[side*.83,1.353,0],[.603,.085,1.566],ink,rot);
    for(let j=0;j<4;j++){
      const z=.502-.334*j;
      s.branch([[side*.66,1.467,z,.025],[side*.51,1.546,z+.037,.024],[side*.404,1.242,z+.051,.025],
        [side*.893,1.09,z+.048,.026],[side*.927,1.01,z,.026]],j%2?oxide:gasket,12,7);
      bolt(s,side*(.532+.115*(j%2)),.982+.133*Math.floor(j/2),.742,.043);
    }
    s.branch([[side*.23,.396,.65,.084],[side*.332,.273,.501,.102],[side*.35,.293,-.593,.1],
      [side*.24,.707,-.765,.089]],steel,15,9);
    for(let j=0;j<4;j++)s.branch([[side*(.51+.085*j),1.332-.064*j,.762,.014],
      [side*(.576+.085*j),1.407-.063*j,.767,.016]],ink,3,6);
  }
  plank(b,[0,.23,0],[.701,.216,1.289],shadow);
  plank(b,[0,.315,0],[.775,.096,1.368],steel);
  plank(b,[0,.357,0],[.814,.035,1.403],nickel);
  for(let j=-2;j<=2;j++)plank(b,[.117*j,.179,0],[.046,.119,1.32],steel);
}

function charger(b,s){
  for(let j=0;j<4;j++){
    plank(b,[0,1.103+j*.068,.613],[.694+j*.048,.045,.291],j%2?shadow:steel);
  }
  plank(b,[0,1.372,0],[1.105,.165,1.489],shadow);
  plank(b,[0,1.469,0],[1.001,.069,1.53],nickel);
  casting(s,0,1.752,0,[[0,0,-.812,ink],[.376,.242,-.812,steel],[.428,.279,-.758,shine],[.462,.294,-.71,steel],
    [.42,.268,-.65,shadow],[.421,.267,.623,shadow],[.463,.284,.687,nickel],[.451,.292,.739,shine],
    [.418,.261,.776,steel],[.385,.233,.782,shadow],[.332,.222,.785,nickel],[.259,.18,.786,steel],[0,0,.786,shadow]],.682);
  for(let j=0;j<9;j++){
    const d=.574-.141*j;
    casting(s,0,1.752,d,[[.413,.269,-.061,ink],[.46,.294,-.045,steel],[.47,.296,-.017,nickel],
      [.469,.294,.013,shine],[.455,.283,.039,steel],[.411,.262,.062,ink]],.682,28);
  }
  for(let j=0;j<12;j++){
    const a=tau*j/12;
    bolt(s,shape(Math.cos(a),.681)*.39,1.752+shape(Math.sin(a),.681)*.24,.771,.037);
  }
  plank(b,[0,2.062,0],[.943,.106,1.346],steel);
  plank(b,[0,2.119,0],[.89,.056,1.314],shadow);
  plank(b,[0,2.172,0],[.961,.102,1.407],nickel);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)bolt(s,side*(.11+.139*i),2.178,.701,.033,nickel);
    s.branch([[side*.451,2.167,.701,.019],[side*.472,2.16,.621,.018],[side*.477,2.168,-.661,.018]],shine,9,6);
  }
}

function headers(s,side){
  for(let j=0;j<4;j++){
    const z=.507-.337*j;
    // Four distinct downpipes merging into a turned collector.
    const points=[[.826,1.027,z],[1.064,1.064,z+.066],[1.217,.921,z+.083],
      [1.163,.693,z+.044],[.979,.609,z-.078],[.924,.563,z-.28]];
    const q=points.map(([x,y,d],i)=>[side*x,y,d,.089+(i===5?.016:0)]);
    s.branch(q,steel,22,12);
    s.branch(q.map(([x,y,d])=>[x+side*.04,y+.059,d+.057,.013]),shine,19,5);
    s.branch([[side*.908,1.061,z+.038,.123],[side*.98,1.063,z+.057,.117]],shadow,3,12);
  }
  s.branch([[side*.826,.681,.448,.098],[side*1.003,.487,.191,.142],
    [side*.986,.48,-.884,.157],[side*1.057,.53,-1.005,.155]],nickel,21,14);
  s.branch([[side*.997,.485,.137,.154],[side*.972,.472,.04,.152]],shadow,4,14);
  const stack=[[1.015,.511,-.89],[1.222,.627,-1.038],[1.259,1.434,-1.024],[1.274,1.789,-.982]];
  s.branch(stack.map(([x,y,z],j)=>[x*side,y,z,j===0?.149:.137]),steel,23,18);
  s.branch(stack.map(([x,y,z])=>[(x+.061)*side,y,z+.115,.019]),shine,20,5);
  s.branch(stack.map(([x,y,z])=>[(x+.133)*side,y,z+.026,.018]),shadow,20,5);
  const rim=[[.136,1.68,steel],[.151,1.741,shine],[.152,1.79,nickel],[.149,1.814,shine],[.126,1.819,nickel],
    [.118,1.792,shadow],[.116,1.729,ink],[0,1.717,ink]];
  s.rows(rim.length-1,22,(t,u,a)=>{
    const [r,y,c]=rim[Math.round(t*(rim.length-1))];
    s.point(1.274*side+r*Math.sin(a),y,-.982+r*Math.cos(a),hue(c));
  });
}

// The horns of the valve covers slope away from the supercharger.
// Raised lettering follows that slant on both sides, read from outside.
function valveCover(s,side){
  const dx=.849*side,dy=-.528,hx=.528*side,hy=.849;
  const xyz=(x,y,z)=>[side*.899+dx*x+hx*y,1.464+dy*x+hy*y,z];
  const sections=[[0,0,-.764,shadow],[.211,.137,-.767,steel],[.286,.157,-.716,shine],
    [.297,.174,-.647,nickel],[.298,.174,-.596,steel],[.303,.18,-.578,shine],[.295,.171,-.539,steel],
    [.295,.171,.537,nickel],[.303,.18,.578,shine],[.296,.174,.609,steel],[.28,.158,.674,shine],
    [.225,.14,.718,nickel],[.201,.112,.739,shadow],[.171,.098,.744,steel],[0,0,.745,shadow]];
  s.rows(sections.length-1,32,(t,u,a)=>{
    const [w,h,z,c]=sections[Math.round(t*(sections.length-1))];
    s.point(...xyz(w*shape(Math.cos(a),.533),h*shape(Math.sin(a),.533),z),hue(c));
  });
  const stripe=(u,v,z,w)=>[...xyz(u,v,z),w];
  for(const sign of [-1,1]){
    for(let j=0;j<3;j++){
      const w=sign*(.165+.033*j),h=.17-.013*j;
      s.branch([stripe(w,h,-.62,.011),stripe(w,h+.006,0,.017),stripe(w,h,.619,.009)],j%2?shadow:shine,7,6);
    }
  }
  // Letter paths traced into a dark inset. No font, canvas or network request.
  const letters=[
    [[0,0],[0,1],[.5,.42],[1,1],[1,0]],
    [[.24,0],[.03,.16],[.03,.84],[.24,1],[.76,1],[.97,.84],[.97,.16],[.76,0],[.24,0]],
    [[0,0],[0,1],[.755,1],[.987,.88],[.987,.595],[.755,.482],[0,.482]],
    [[0,0],[.37,.98],[.631,.98],[1,0]],
    [[0,0],[0,1],[.83,1],[.989,.85],[.989,.571],[.751,.481],[0,.481],[.48,.481],[1,0]]
  ];
  const plaque=hue(ink);
  s.rows(18,4,(t,u)=>s.point(...xyz((u-.5)*.298,.181,.995*(t-.5)),plaque),true);
  for(const [j,outline] of letters.entries()){
    const point=([u,v])=>stripe((.5-v)*.194,.201,side*(.456-.19*j-.143*u),.017);
    const paths=j===3?[outline,[[.206,.393],[.793,.393]]]:[outline];
    for(const path of paths)for(let k=1;k<path.length;k++){
      const A=point(path[k-1]),B=point(path[k]);
      s.branch([A,B],shine,2,6);
      if(k>1)s.stud(...A.slice(0,3),.017,.017,.017,shine,5,3);
    }
  }
  for(let i=-1;i<=1;i++){
    s.branch([stripe(.085*i,-.063,.749,.018),stripe(.085*i,.058,.749,.018)],ink,3,6);
  }
}

function intake(s,part){
  const mouth=new Relief(),tongue=new Relief();
  const rows=[
    // width, height, depth, centre, paint
    [0,0,-.881,2.29,steel],[.324,.142,-.838,2.293,steel],[.47,.194,-.706,2.311,shine],
    [.543,.26,-.423,2.355,steel],[.578,.305,-.121,2.407,nickel],[.607,.325,.143,2.448,steel],
    [.616,.335,.432,2.492,nickel],[.62,.343,.638,2.511,shine],[.62,.34,.777,2.527,steel],
    [.621,.333,.855,2.531,nickel],[.619,.326,.908,2.532,shine],[.605,.302,.941,2.532,shine],
    [.558,.27,.934,2.529,steel],[.537,.247,.899,2.53,shadow],[.522,.222,.874,2.525,gasket],
    [.514,.219,.801,2.521,ink],[.48,.195,.721,2.494,ink],[.351,.102,.51,2.489,ink],[0,0,.49,2.487,ink]
  ];
  const paint=rows.map(e=>hue(e[4]));
  const port=(a,w,h,z,y)=>{
    const x=w*shape(Math.cos(a),.754),height=h*shape(Math.sin(a),.821);
    const lift=(.106*x*x+.037*Math.cos(7*x))*Math.max(0,z+.18);
    return [x,y+height+lift,z+.042*Math.cos(a*2+.087)];
  };
  s.rows(rows.length-1,64,(t,u,a)=>{
    const i=Math.round(t*(rows.length-1));
    s.point(...port(a,...rows[i]),paint[i],.816+.19*Math.cos(4*a+.056*t)+.119*Math.sin(a));
  });
  for(const side of [-1,1]){
    // A swept accent follows the outside of the scoop.
    s.branch([[side*.321,2.202,-.732,.017],[side*.521,2.231,-.381,.036],
      [side*.591,2.307,.113,.042],[side*.618,2.435,.703,.01]],ink,27,7);
    s.branch([[side*.312,2.183,-.719,.012],[side*.488,2.208,-.371,.012],
      [side*.586,2.282,.109,.012],[side*.614,2.414,.688,.003]],shine,27,6);
    for(let i=0;i<3;i++)s.branch([[side*.581,2.474,-.026+i*.131,.014],
      [side*.578,2.533,.025+i*.131,.027],[side*.467,2.648,.127+i*.131,.002]],shadow,12,5);
  }
  for(const side of [1,-1]){
    const upper=side===1,N=upper?10:9;
    const rim=x=>2.532+side*(.24-.158*x*x-.086*(x/.537)**6)+.106*x*x+.038*Math.cos(7*x);
    line(mouth,t=>{const x=.963*(t-.5);return [x,rim(x),.856+.055*x*x,.046];},'#753b3b',34,8);
    for(let i=0;i<N;i++){
      const u=(i+.5)/N,x=.987*(u-.5),y=rim(x);
      const fang=upper&&(i===1||i===8),height=fang?.242:upper?.117+.022*Math.sin(Math.PI*u):.078+.012*Math.cos(3*i);
      const radius=fang?.063:.055;
      const enamel=hue(fang?'#fae9d2':ivory);
      mouth.rows(9,10,(t,v,a)=>{
        const size=radius*(.99+.106*Math.sin(t*5.7))*Math.max(.008,1-t**(fang?1.24:3))**.625;
        mouth.point(x+size*Math.cos(a)-x*t*t*(fang?.086:.043),y-side*height*t,
          .872+.083*x*x+size*.843*Math.sin(a)+.053*Math.sin(t*2.751),enamel,.578+.424*Math.sin(2.028*t)+.141*Math.sin(a));
      });
    }
  }
  mouth.finish(part('scoop-teeth',0,zero,'skull'));
  const tip=(t,d)=>[-.073*t-.149*t*t+.058*Math.sin(6.756*t)+d*.112*(1-.789*t**4),
    2.451+.047*Math.sin(7.722*t)-.089*t+.075*t**8+.028*d*d,.544+1.214*t];
  const red=hue(ruby);
  tongue.rows(36,16,(t,u,a)=>{
    const d=Math.cos(a),[x,y,z]=tip(t,d);
    tongue.point(x,y+Math.sin(a)*(.057-.044*t)*(1-t**12),z,red,.563+.398*t+.138*Math.sin(a));
  });
  line(tongue,t=>{const [x,y,z]=tip(t,.0);return [x,y+(.057-.044*t)*(1-t**12),z,.006*(1-.8*t)];},gasket,28,5);
  tongue.finish(part('scoop-tongue',0,zero,'lips'));
}

export function buildMotor(b,part){
  const cast=new Relief(),alloy=new Relief();
  crankcase(b,cast);
  charger(b,alloy);
  for(const sign of [-1,1]){
    headers(cast,sign);
    valveCover(alloy,sign);
  }
  intake(alloy,part);
  drive(part);
  cast.finish(b);
  alloy.finish(part('polished-alloy',0,zero,'mechanism'));
}
