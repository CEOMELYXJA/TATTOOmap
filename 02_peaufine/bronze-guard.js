import { rigFlex } from './relief-motion.js?v=1';
import { Relief } from './woodland-relief.js?v=2';
import { hue, line, tau, lerp, gauss, contour } from './sculpting.js?v=1';
import { bezel } from './brass-instruments.js?v=1';

const night='#15141a',iron='#383138',shadow='#4b3431',oxhide='#694136',bloom='#a36042';
const brass='#ba7e54',gold='#d3a66d',light='#f1d29a',black='#202028',steel='#867974';
const crimson='#aa2330',red='#de3630',wine='#671620',wool='#44282a',zero=[0,0,0];

// Coordinates are shared by the cap, ear cutouts, cheek guards and trim.
// The arc above each eye is cut through the metal to reveal the dark lining.
function brow(a){return 2.478+.161*Math.cos(a)-.048*Math.cos(2*a);}
function helm(s,trim){
  const paint=hue(brass),lining=hue(black);
  const cap=(a,t,d=0)=>{
    const theta=t*Math.PI*.5,rad=Math.cos(theta)*(.623+d+.012*Math.sin(t*Math.PI));
    return [rad*Math.sin(a),brow(a)+(3.073-brow(a))*Math.sin(theta)+d*.47,1.176*rad*Math.cos(a)-.026];
  };
  s.rows(21,72,(t,u,a)=>{
    s.point(...cap(a,t),paint,.742+.22*t+.18*Math.cos(2*a)+.055*Math.sin(11*a+4*t));
  });
  for(const [h,r,c] of [[.029,.023,shadow],[.075,.018,gold],[.107,.009,oxhide]]){
    line(trim,t=>[...cap(t*tau,h,.006),r],c,70,7);
  }
  // Dark leather under the shell. No facial features project across the visor.
  s.rows(21,36,(t,u,a)=>{
    const d=.455*Math.max(0,Math.sin(Math.PI*t))**.384;
    s.point(d*Math.sin(a),1.742+1.152*t,d*1.131*Math.cos(a)-.081,lining,.624+.271*t);
  });
  // A turned leather neck lining closes the gap beneath the ear opening.
  s.stud(0,1.993,-.109,.421,.375,.372,night,24,14);
  for(let j=0;j<29;j++){
    const q=(j-14)*.026,tip=1.569+.142*Math.sin(.676*j)**2+.136*Math.abs(q);
    s.branch([[q*.873,2.09,.211,.062],[q,1.902,.387,.049],
      [q+.012*Math.cos(j*7),1.776,.486,.036],[q*.875,tip,.578+.061*Math.cos(3.61*j),.002]],j%5?black:iron,8,6);
  }
  const low=a=>1.881+.24*Math.pow(Math.sin(.737*a),1.631)+.234*gauss(a-1.659,.183)-.033*gauss(a-2.94,.51);
  const edge=(side,a,y,d=0)=>{
    const h=2.591-y,front=gauss(a,.286),ear=gauss(a-1.661,.283);
    const r=.624-.077*h-.053*ear*h+.014*Math.cos(a*3)*h+d;
    return [side*r*Math.sin(a),y,r*1.175*Math.cos(a)-.026+.376*front*h+.029*gauss(a-.64,.427)];
  };
  for(const side of [-1,1]){
    const coord=(a,t,d)=>edge(side,a,lerp(low(a),brow(a)+.034,t),d);
    s.rows(16,45,(t,u)=>{
      const a=lerp(.919,Math.PI,u);
      s.point(...coord(a,t,0),paint,.528+.394*t+.076*Math.cos(6*a));
    },true);
    for(const [off,r,c] of [[.0,.024,gold],[.062,.014,oxhide],[.115,.009,light]]){
      line(trim,t=>[...coord(.936+t*2.205,off,.01),r],c,53,7);
    }
    const opening=u=>.163*Math.sin(Math.PI*u)**.643;
    const flank=(u,t,top,d)=>{
      const a=.108+.831*u;
      const lid=2.369+.041*u+.031*Math.cos(4.56*u);
      const y=top?lerp(lid+.47*opening(u),brow(a)+.026,t):lerp(low(a),lid-.53*opening(u),t);
      const rib=.052*(1-t)*gauss(t-.589*u,.187);
      return edge(side,a,y,d+rib*(1-u**8));
    };
    for(const top of [true,false]){
      s.rows(12,29,(t,u)=>s.point(...flank(u,t,top,.003),paint,
        top?.802+.315*t:.692+.245*t+.233*Math.cos(5.721*t-3.93*u)),true);
      for(const [r,c,d] of [[.032,shadow,.005],[.014,gold,.029]]){
        line(trim,t=>[...flank(t,top?0:1,top,d),r],c,32,7);
      }
    }
    line(trim,t=>[...flank(0,t,false,.016),.017],gold,25,6);
    line(trim,t=>[...flank(t,0,false,.009),.023],gold,30,7);
    line(trim,t=>[...flank(t,.079,false,.011),.009],shadow,30,5);
    for(const [off,r,c] of [[.0,.022,oxhide],[.044,.012,light]]){
      line(trim,t=>[...flank(t,.12+.793*t**.826+off,false,.027),r*(.71+.27*Math.sin(t*3))],c,29,6);
    }
    for(let j=0;j<9;j++){
      const q=j/8;
      trim.stud(...flank(.067+.839*q,.693,true,.027),.016,.016,.016,gold,7,4);
    }
    line(trim,t=>{
      const a=1.309+.288*Math.cos(t*5.757+.372)*(1-.728*t),y=2.378+.143*Math.sin(t*5.757+.372)*(1-.829*t);
      return [...edge(side,a,y,.029),.018*(1-.691*t)];
    },gold,28,6);
    // The central nasal ridge ends at the pointed tip between both cheeks.
    s.rows(16,7,(t,u)=>{
      const a=.111*u,y=lerp(1.889+.019*u,2.603,t);
      s.point(...edge(side,a,y,.004+.045*(1-u)),paint,.537+.561*(1-u));
    },true);
    line(trim,t=>[...edge(side,.105,1.906+.594*t,.02),.013],gold,21,6);
  }
  line(trim,t=>[...edge(1,0,1.893+.7*t,.045),.016],light,19,7);
}

function crest(s,hair){
  const brush=(t,d,x=0)=>{
    const a=lerp(-.632,1.958,t)+.186*d,r=.649+d;
    return [x,2.384+1.038*r*Math.cos(a),-.054-1.193*r*Math.sin(a)];
  };
  for(const side of [-1,1]){
    const brassColour=hue(brass);
    s.rows(38,6,(t,u)=>{
      s.point(...brush(t,.025+.113*u,side*(.079+.033*u)),brassColour,.674+.38*u);
    },true);
    for(let j=0;j<3;j++)line(s,t=>[...brush(t,.019+j*.048,side*(.087+.013*j)),.018],j===1?shadow:gold,39,6);
    for(let j=0;j<21;j++){
      const t=(j+.273)/21;
      s.branch([[...brush(t,.056,side*.106),.013],[...brush(t+.018,.104,side*.123),.011]],oxhide,4,5);
    }
  }
  // A dark core lies under each split lock of horsehair.
  const under=hue('#302630');
  hair.rows(61,14,(t,u,a)=>{
    hair.point(...brush(t,.212+.119*Math.cos(a),.105*Math.sin(a)),under,.736+.238*Math.cos(a));
  });
  for(let j=0;j<77;j++){
    const t=j/76;
    for(let k=-1;k<=1;k++){
      const h=.325+.08*(.5+.5*Math.cos(18.732*j+k*16))-.048*k*k;
      const c=(j+2*k+9)%17<3?oxhide:(j+k)%3?black:iron;
      const path=f=>[...brush(t+.015*f*f+.01*f*Math.cos(46*j),.107+(h-.107)*f,
        k*(.075+.055*f)+.018*Math.sin(f*4.14+2*j)),.027*(1-.951*f**2)];
      line(hair,path,c,7,5);
    }
  }
}

function cuirass(s,trim,cloth){
  const body=[
    [1.142,.331,.284],[1.201,.597,.343],[1.309,.736,.398],[1.462,.811,.436],
    [1.613,.856,.467],[1.739,.713,.409],[1.849,.464,.366],[1.939,.338,.312],[2.111,.372,.319]
  ];
  const values=[],leather=hue(oxhide);
  const point=(a,y,d=0)=>{
    contour(body,y,values);
    const width=values[0]+d,depth=values[1]+d;
    return [Math.sin(a)*width,y,Math.cos(a)*depth+.031*Math.sin(y*29)];
  };
  cloth.rows(24,48,(t,u,a)=>{
    const y=1.142+.969*t;
    cloth.point(...point(a,y,.013*Math.cos(12*a+4*t)),leather,.738+.162*Math.sin(a*6+t*11));
  });
  const armour=hue(bloom);
  for(const side of [-1,1]){
    cloth.stud(.636*side,1.606,-.001,.371,.296,.389,shadow,22,12);
    const edge=(v,t,d=0)=>{
      const a=side*(.023+v*1.447),low=1.137+.195*v+.048*Math.cos(v*6.78);
      return point(a,lerp(low,1.762+.079*v,t),.064+.052*Math.sin(3.14*t)+d);
    };
    s.rows(18,23,(t,u)=>{
      s.point(...edge(u,t),armour,.673+.253*t+.078*Math.cos(8*t)+.132*Math.cos(8*u));
    },true);
    for(const [d,r,c] of [[.01,.029,iron],[.067,.019,gold],[.211,.014,shadow],[.822,.017,brass]])
      line(trim,t=>[...edge(t,d,.009),r],c,25,6);
    for(let i=0;i<19;i++){
      trim.stud(...edge(i/19,.137,.018),.013,.022,.016,gold,6,4);
    }
    for(let i=0;i<17;i++){
      line(trim,t=>[...edge(i/18+.022*t,.268+.123*t,.014),.006+.003*Math.sin(Math.PI*t)],i%2?shadow:gold,4,5);
    }
    // Overlapping ridges on the rounded pauldron.
    const wing=(u,v,d=0)=>{
      const a=(u-.5)*2.81,t=v*1.588;
      const w=Math.cos(t),r=.451+.032*Math.cos(v*25)+d;
      return [side*(.601+w*r*Math.cos(a)),1.465+.497*Math.sin(t)+.186*Math.abs(u-.5),
        -.046+w*.482*Math.sin(a)];
    };
    s.rows(29,34,(t,u)=>{
      s.point(...wing(u,t),armour,.751+.194*Math.sin(25*t)+.28*t);
    },true);
    for(const f of [.08,.287,.533,.786]){
      line(trim,u=>[...wing(u,f,.019),.017],shadow,24,6);
      line(trim,u=>[...wing(u,f+.033,.029),.012],gold,24,6);
    }
    for(const u of [0,1]){
      line(trim,v=>[...wing(u,v,.025),.034],brass,18,7);
      for(let i=0;i<9;i++)trim.stud(...wing(u,i*.112,.052),.016,.016,.016,light,6,4);
    }
    for(let i=0;i<10;i++){
      const u=.184+i*.068,v=.32+.017*Math.sin(i*9.1);
      line(trim,t=>[...wing(u+t*.058,v+.173*t,.012),.014*Math.sin(Math.PI*t)+.002],i%2?gold:shadow,8,5);
    }
    const band=(t,o)=>point(side*(.163+t*.735),1.72-.197*Math.sin(t*2.77)+o,.136);
    cloth.branch([0,.25,.5,.75,1].map(t=>[...band(t,.03),.058]),wine,17,8);
    line(trim,t=>[...band(t,.073),.013],gold,18,5);
  }
  // Small rosette fibula pinning the wine-coloured mantle.
  const [x,y,z]=point(.529,1.63,.189);
  bezel(trim,x,y,z,.127,[[0,-.317,shadow],[.939,-.429,iron],[1,.028,brass],[.842,.086,gold],[.774,.052,shadow],[0,.049,iron]],26);
  for(let j=0;j<12;j++){
    const a=tau*j/12;
    trim.stud(x+.069*Math.sin(a),y+.069*Math.cos(a),z+.022,.018,.018,.021,gold,6,5);
  }
  trim.stud(x,y,z+.029,.038,.038,.027,light,10,6);
  cloth.branch([[.195,1.85,.297,.126],[.024,1.804,.459,.114],[-.474,1.736,.357,.108],
    [-.803,1.553,.176,.106],[-.964,1.259,.008,.084],[-.954,1.044,-.057,.007]],wine,31,12);
}

function phalanx(s,x,y,z,k,phase){
  const start=s.positions.length;
  const pt=(u,v,w,r)=>[x+k*u,y+k*v,z+k*w,k*r];
  const dot=(u,v,w,a,b,c,col)=>s.stud(x+k*u,y+k*v,z+k*w,k*a,k*b,k*c,col,10,7);
  const stroke=(pts,col,steps=11,n=7)=>s.branch(pts.map(p=>pt(...p)),col,steps,n);
  // Shorter ranks fall away behind the leader, with alternating strides.
  for(const sign of [-1,1]){
    const walk=sign*phase;
    const knee=-.094+sign*.081+walk*.054,ankle=sign*.089+.178*walk;
    stroke([[sign*.102,.635,0,.082],[knee,.337,.099,.072],[knee,.275,.079,.064],[ankle,.083,.072,.043]],bloom);
    dot(knee,.317,.109,.075,.08,.075,oxhide);
    const calf=lerp(knee,ankle,.416);
    stroke([[knee,.317,.145,.072],[calf,.211,.119,.066],[ankle,.085,.115,.042]],iron);
    stroke([[knee,.321,.159,.061],[calf,.222,.136,.055],[ankle,.104,.133,.036]],brass);
    stroke([[knee,.321,.211,.012],[calf,.226,.19,.01],[ankle,.103,.168,.005]],gold,7,5);
    for(const h of [.28,.224,.165]){
      const m=lerp(ankle,knee,(h-.09)/.223);
      stroke([[m-.046,h,.134,.01],[m-.005,h+.009,.197-(.28-h)*.078,.008],[m+.047,h+.002,.128,.009]],shadow,7,5);
    }
    dot(ankle,.083,.109,.058,.034,.062,iron);
    dot(ankle-.037,.046,.119,.093,.046,.091,shadow);
    for(let j=0;j<3;j++){
      stroke([[ankle-.116+j*.029,.055,.173,.009],[ankle-.124+j*.029,.077,.131,.009],[ankle-.111+j*.029,.058,.066,.01]],gold,5,5);
    }
    dot(sign*.146,.878,.007,.07,.069,.09,brass);
    stroke([[sign*.149,.863,.021,.058],[sign*.211,.742,.078,.052],[sign*.204,.831,.229,.036]],bloom);
  }
  // Strips of layered leather overlap above the knees.
  for(let i=0;i<9;i++){
    const a=(i-4)*.341,co=Math.cos(a),si=Math.sin(a);
    const d=i%2?.422:.461;
    stroke([[si*.122,.69,co*.124,.036],[si*.196,.543,co*.152,.034],[si*.239,d,co*.166,.026]],i%3?oxhide:iron,6,6);
    dot(si*.242,d+.028,co*.185,.009,.011,.008,gold);
  }
  stroke([[0,.519,-.037,.173],[0,.661,0,.131],[0,.829,0,.193],[0,.931,0,.076]],shadow,14,11);
  for(let j=0;j<6;j++){
    stroke([[-.125+.046*j,.697,.057,.031],[-.157+.059*j,.498,.119,.036]],j%2?iron:brass,4,5);
  }
  // Miniature Corinthian visors have cut cheeks, a nasal blade and a red arc.
  const face=-.051;
  dot(face,1.014,.02,.115,.141,.115,night);
  dot(face,1.09,.012,.129,.115,.122,brass);
  for(const h of [-1,1]){
    stroke([[face+h*.114,1.089,.081,.031],[face+h*.075,1.07,.124,.019],[face,1.058,.151,.016]],gold,9,6);
    stroke([[face+h*.097,1.053,.064,.038],[face+h*.086,.973,.104,.035],[face+h*.049,.9,.134,.015]],brass);
    stroke([[face+h*.092,1.011,.099,.022],[face+h*.058,1.021,.126,.017],[face,1.016,.14,.015]],bloom,8,5);
  }
  stroke([[face,1.091,.135,.019],[face-.007,.963,.164,.011]],gold,6,6);
  stroke([[face-.082,1.169,.022,.033],[face-.018,1.221,.0,.058],[face+.104,1.233,-.02,.047],[face+.192,1.146,-.036,.004]],crimson,14,8);
  for(let i=0;i<8;i++){
    const t=i/7;
    stroke([[face-.06+.172*t,1.205,0,.013],[face-.061+.198*t,1.261+.015*Math.sin(3.36*t),.012,.004]],i%2?red:wine,4,5);
  }
  const cloth=hue(wine);
  s.rows(11,16,(v,u)=>{
    const fold=.059*Math.sin(21*u+v*1.391);
    const a=lerp(-.143,.135,u)+v*(.091+.186*u);
    const h=.914-v*(.568+.077*Math.cos(7.811*u)-.091*u);
    s.point(x+k*a,y+k*h,z-k*(.076+v*.167+fold),cloth,.741+fold*5.49);
  },true);
  for(const u of [0,1]){
    stroke([[-.147+.293*u,.914,-.069,.013],[-.111+.379*u,.661,-.131,.014],
      [-.065+.494*u,.31+.082*u,-.283,.01]],crimson,12,5);
  }
  // Spear, convex aspis, raised red lambda and perimeter fasteners.
  stroke([[-.159,.142,.154,.011],[-.216,.829,.217,.016],[-.261,1.428,.166,.011]],shadow,13,6);
  stroke([[-.257,1.371,.169,.016],[-.261,1.413,.167,.035],[-.271,1.531,.163,.001]],steel,6,6);
  const shield=s.positions.length;
  const sx=x+.167*k,sy=y+.709*k,sz=z+.216*k,r=.314*k;
  bezel(s,sx,sy,sz,r,[[0,-.117,shadow],[.95,-.112,iron],[1,-.041,brass],[1,.056,gold],
    [.963,.117,brass],[.91,.119,gold],[.877,.087,shadow],[.831,.046,black],[.56,.178,iron],[.251,.263,shadow],[0,.287,iron]],34);
  for(let j=0;j<22;j++){
    const a=j*tau/22;
    s.stud(sx+.934*r*Math.cos(a),sy+.934*r*Math.sin(a),sz+.124*r,.011*k,.011*k,.008*k,light,5,3);
  }
  for(const sign of [-1,1]){
    line(s,t=>{
      const u=t*sign*.573,v=.686-1.169*t,h=.325-.296*(u*u+v*v);
      return [sx+u*r,sy+v*r,sz+h*r,.099*r];
    },crimson,13,7);
    line(s,t=>{
      const u=t*sign*.573,v=.686-1.169*t,h=.416-.296*(u*u+v*v);
      return [sx+u*r,sy+v*r,sz+h*r,.03*r];
    },red,13,5);
  }
  // Turn the whole disk, including the relief and fasteners, towards the march.
  const yaw=-.409-.294*phase,co=Math.cos(yaw),si=Math.sin(yaw);
  for(let i=shield;i<s.positions.length;i+=3){
    const dx=s.positions[i]-sx,dz=s.positions[i+2]-sz;
    s.positions[i]=sx+dx*co+dz*si;
    s.positions[i+2]=sz-dx*si+dz*co;
  }
  for(let i=start;i<s.positions.length;i+=3){
    s.positions[i]-=.063*(s.positions[i+1]-y);
    s.positions[i+2]+=.045*(s.positions[i+1]-y);
  }
}

const yaw=-.963;
export function rigCrest(mesh){
  const p=mesh.geometry.attributes.position.array,co=Math.cos(yaw),si=Math.sin(yaw);
  rigFlex(mesh,sign=>{
    const positions=new Float32Array(p);
    for(let i=0;i<p.length;i+=3){
      const y=p[i+1]-2.384,z=(p[i]+.073)*si+(p[i+2]+.162)*co+.054;
      const reach=Math.max(0,Math.hypot(y/1.038,z/1.193)-.784);
      const shift=sign*reach**1.69*(.28+.155*Math.sin(7*z+3*y));
      positions[i]+=co*shift;
      positions[i+2]-=si*shift;
    }
    return {positions};
  });
}

export function armour(b,part){
  const s=new Relief(),trim=new Relief(),hair=new Relief(),cloth=new Relief(),guard=new Relief();
  helm(s,trim);crest(trim,hair);cuirass(s,trim,cloth);
  const c=Math.cos(yaw),q=Math.sin(yaw);
  for(const metal of [s,trim,hair,cloth]){
    for(let i=0;i<metal.positions.length;i+=3){
      const p=metal.positions,x=p[i],z=p[i+2];
      p[i]=x*c+z*q-.073;
      p[i+2]=-x*q+z*c-.162;
    }
  }
  phalanx(guard,-.764,.294,-.143,.761,-.772);
  phalanx(guard,.667,.324,.018,.754,.513);
  phalanx(guard,.186,.183,.295,.88,-.687);
  phalanx(guard,-.34,.018,.541,1.14,.874);
  s.finish(b);
  trim.finish(part('bronze-inlay',0,zero,'mechanism'));
  hair.finish(part('horsehair',0,zero,'rope'));
  cloth.finish(part('cuirass',0,zero,'rope'));
  guard.finish(part('shield-wall',0,zero,'mechanism'));
}
