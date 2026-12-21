import * as THREE from 'three';
import { Relief, pine, plank } from './woodland-relief.js?v=2';

const tau=Math.PI*2,ink='#141821',tire='#24232a',cold='#536872',enamel='#3b4856';
const steel='#839198',chrome='#b4bab6',shine='#eee0c3',brass='#bd8d54',amber='#ec9941';
const glass='#233441',blue='#597886',leather='#343339';
const hue=c=>new THREE.Color(c);

// Sweep a cross section around an axle, stack or lamp. The folded edges
// carry the narrow highlights across the cylindrical parts of the rig.
function turn(s,axis,side,x,y,z,profile,n=22){
  const paint=profile.map(p=>hue(p[2]));
  s.rows(profile.length-1,n,(t,u,a)=>{
    const i=Math.round(t*(profile.length-1)),[distance,r]=profile[i];
    const q=distance*side,h=r*Math.cos(a),v=r*Math.sin(a);
    const k=.912+.072*Math.cos(4*a+.5)+.034*Math.sin(11*a);
    if(axis==='x')s.point(x+q,y+h,z+v,paint[i],k);
    else if(axis==='y')s.point(x+v,y+q,z+h,paint[i],k);
    else s.point(x+h,y+v,z+q,paint[i],k);
  });
}

// Rounded corners on the radiator surround and the fenders.
function arch(s,x,y,z,w,h,r,thickness,metal){
  const path=[];
  for(let i=0;i<4;i++){
    const angle=Math.PI*.5*i,X=x+(i===1||i===2?-1:1)*(w*.5-r),Y=y+(i>1?-1:1)*(h*.5-r);
    for(let j=0;j<=4;j++){
      const a=angle+j*Math.PI/8;
      path.push([X+r*Math.cos(a),Y+r*Math.sin(a),z,thickness]);
    }
  }
  path.push(path[0]);s.branch(path,metal,48,7);
}

// Sculpt an ivory skull as a shallow casting. A recessed orbital wall,
// cheekbone, nasal notch and a scalloped row of teeth stay readable at
// hood scale. Positive X faces out of the passenger side, Z faces forward.
function casting(out,x,y,z,r,side=0,roll=0){
  const s=new Relief(),ivory=hue('#d2c1a5'),smoke=hue('#655854');
  const palette=ivory.clone(),cos=Math.cos(roll),sin=Math.sin(roll);
  const levels=[
    [-.613,.267,.147],[-.386,.414,.238],[-.275,.692,.232],[-.124,.755,.194],
    [.021,.684,.218],[.236,.709,.276],[.44,.679,.299],[.612,.594,.242],
    [.757,.462,.198],[.862,.286,.116],[.899,0,.046]
  ];
  s.rows(levels.length-1,16,(t,u,a)=>{
    const [y,w,d]=levels[Math.round(t*(levels.length-1))];
    const x=w*Math.cos(a),z=-d*Math.sin(a);
    const pit=z>0?Math.exp(-22*(Math.abs(x)-.319)**2-24*(y-.055)**2):0;
    palette.copy(ivory).lerp(smoke,Math.min(1,.71*pit+.25*(1-t)));
    s.point(x,y,z-.184*pit,palette,.845+.24*t+.09*Math.cos(4*a));
  });
  for(const sign of [-1,1]){
    s.stud(.311*sign,.082,.189,.211,.209,.096,ink,9,6);
    s.branch([[.048*sign,.203,.283,.047],[.204*sign,.292,.289,.073],
      [.42*sign,.312,.222,.057],[.563*sign,.165,.151,.031]],'#e1ceab',7,5);
    s.branch([[.506*sign,.041,.16,.039],[.618*sign,-.176,.147,.063],
      [.441*sign,-.252,.208,.021]],'#ab977d',6,5);
    s.branch([[.017*sign,-.053,.266,.021],[.083*sign,-.236,.292,.072],
      [.093*sign,-.287,.278,.047]],ink,4,6);
  }
  s.stud(0,-.507,.207,.372,.147,.081,ink,9,5);
  for(let j=-2;j<=2;j++)s.stud(j*.129,-.521+.018*j*j,.257-.019*j*j,.059,.129-.011*j*j,.07,'#c6b392',6,4);
  const first=out.positions.length/3;
  for(let i=0;i<s.positions.length;i+=3){
    const px=r*s.positions[i],py=r*s.positions[i+1],pz=r*s.positions[i+2];
    const dx=px*cos-py*sin,dy=px*sin+py*cos;
    if(side)out.positions.push(x+side*pz,y+dy,z-side*dx);
    else out.positions.push(x+dx,y+dy,z+pz);
    out.colors.push(s.colors[i],s.colors[i+1],s.colors[i+2]);
  }
  for(const k of s.indices)out.indices.push(first+k);
}

function wheel(s,badges,side,z,rear){
  const y=.408,r=.332,x=.702*side;
  turn(s,'x',side,x,y,z,[
    [-.151,.01,ink],[-.151,.251,tire],[-.133,.304,tire],[-.102,.325,leather],
    [-.067,.327,tire],[-.063,.315,ink],[-.051,.327,tire],[.031,.327,tire],
    [.04,.316,ink],[.052,.327,tire],[.104,.326,leather],[.127,.309,tire],
    [.136,.293,leather],[.145,.255,tire],[.135,.231,ink],[.139,.218,steel],
    [.151,.212,shine],[.149,.199,cold],[.116,.187,ink],[.127,.16,steel],
    [.152,.137,chrome],[.163,.118,ink],[.164,0,ink]
  ],36);
  for(let i=0;i<32;i++){
    const a=i*tau/32,c=Math.cos(a),d=Math.sin(a);
    for(const edge of [-1,1]){
      const ox=edge*.107;
      s.branch([[x+ox,y+(r-.003)*c,z+(r-.003)*d,.012],
        [x+ox*.14,y+r*Math.cos(a+.062),z+r*Math.sin(a+.062),.009]],tire,2,4);
    }
    if(i%2===0)s.stud(x+side*.14,y+.178*c,z+.178*d,.016,.017,.016,i%4?brass:ink,6,4);
  }
  if(rear)turn(s,'x',side,x,y,z,[[.161,0,steel],[.193,.076,chrome],[.19,.082,cold],[.157,.093,steel]],14);
  else casting(badges,side*.873,y,z,.134,side);
  // Broad rolled fender with a separate fine polished lip.
  const band=[[-.194,.379,cold],[-.154,.394,steel],[.095,.398,enamel],[.139,.389,chrome],[.151,.367,cold],[.138,.35,ink]];
  const color=band.map(a=>hue(a[2]));
  s.rows(band.length-1,26,(t,u)=>{
    const k=Math.round(t*(band.length-1)),[w,rad]=band[k],a=-1.587+u*3.197;
    s.point(x+side*w,y+rad*Math.cos(a),z+rad*Math.sin(a),color[k]);
  },true);
}

function grille(b,s,badges){
  plank(b,[0,.894,1.188],[.898,.856,.117],ink);
  arch(s,0,.911,1.238,.881,.872,.108,.041,steel);
  arch(s,0,.911,1.275,.817,.817,.085,.017,chrome);
  for(let i=-7;i<=7;i++){
    const x=i*.052;
    const d=.377-(Math.abs(i)===7?.045:0);
    s.branch([[x,.911-d,1.266,.013],[x,.906,1.281,.015],[x,.911+d,1.266,.013]],i%3?steel:chrome,4,5);
  }
  for(let i=-4;i<=4;i++)s.branch([[-.388,.91+.071*i,1.252,.008],[.388,.91+.071*i,1.252,.008]],cold,2,4);
  for(const x of [-.418,.418])for(let k=0;k<8;k++)
    s.stud(x,.607+.088*k,1.28,.009,.008,.007,shine,5,3);
  plank(b,[0,.383,1.212],[1.766,.254,.164],cold);
  plank(b,[0,.497,1.291],[1.761,.033,.045],chrome);
  plank(b,[0,.276,1.29],[1.758,.036,.042],steel);
  plank(b,[0,.389,1.305],[.453,.23,.028],ink);
  arch(s,0,.39,1.319,.456,.239,.039,.012,brass);
  casting(badges,0,.401,1.352,.214);
  s.stud(0,1.387,1.149,.041,.054,.047,brass);
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const x=side*(.332+i*.113);
      s.stud(x,.396,1.298,.034,.034,.018,ink);
      s.stud(x,.395,1.31,.021,.019,.011,i%2?amber:brass);
    }
    const x=.669*side;
    plank(b,[x,.696,1.09],[.379,.19,.24],enamel);
    plank(b,[x,.695,1.219],[.343,.154,.041],steel);
    for(const d of [-1,1]){
      const cx=x+d*.075;
      turn(s,'z',1,cx,.693,1.24,[[0,.074,ink],[.021,.069,steel],[.032,.06,shine],[.02,.055,cold],[.035,.041,'#e4d7ab'],[.042,0,'#fff4d4']],16);
      s.stud(cx-.013,.71,1.282,.013,.009,.009,'#fff9e5');
    }
    plank(b,[x,.802,1.116],[.176,.042,.106],brass);
    plank(b,[x,.803,1.179],[.119,.027,.03],amber);
  }
}

function stacks(b,s,side){
  const x=side*.831,z=-.816;
  turn(s,'y',1,x,0,z,[
    [.399,.042,ink],[.83,.065,steel],[.876,.101,chrome],[1.296,.109,cold],
    [1.316,.118,chrome],[1.64,.114,steel],[1.69,.091,chrome],[1.698,.055,cold],
    [1.74,.064,chrome],[1.748,.058,steel],[2.404,.058,chrome],
    [2.425,.06,shine],[2.429,.044,ink],[2.354,.041,ink],[2.35,0,ink]
  ],18);
  for(let i=0;i<7;i++){
    const y=1.356+.042*i;
    turn(s,'y',1,x,y,z,[[-.007,.114,ink],[.007,.115,steel]],16);
  }
  for(const y of [1.58,1.13])plank(b,[x*.871,y,z],[.216,.059,.049],steel);
}

function cab(b,s,badges){
  plank(b,[0,.415,-.107],[1.213,.284,2.473],ink);
  plank(b,[0,1.074,-.476],[1.327,1.331,1.134],enamel);
  plank(b,[0,1.302,-.816],[1.332,1.028,.628],cold);
  plank(b,[0,1.841,-.547],[1.409,.147,1.274],cold);
  for(let i=-3;i<=3;i++)plank(b,[.163*i,1.915,-.563],[.04,.018,1.015],i%2?enamel:steel);
  plank(b,[0,1.762,-.546],[1.436,.034,1.271],chrome);
  // Two sloping windscreen panes, dark rubber seams and paired wipers.
  for(const sign of [-1,1]){
    const x=sign*.32;
    plank(b,[x,1.506,.136],[.641,.449,.125],ink,[-.141,0,0]);
    plank(b,[x,1.507,.186],[.584,.39,.052],glass,[-.141,0,0]);
    plank(b,[x,1.65,.197],[.574,.071,.018],blue,[-.141,0,0]);
    for(const k of [-1,1]){
      const x0=x+.063*k,w=k===1?.051:.017;
      const ref=hue(k===1?'#475f70':'#779198');
      s.rows(1,1,(t,u)=>{
        s.point(x0+.177*t+w*u,1.364+.269*t,.2345-.039*t,ref,.65+.44*t);
      },true);
    }
    s.branch([[sign*.106,1.334,.255,.016],[sign*.286,1.463,.238,.011],[sign*.496,1.496,.224,.011]],ink,6,5);
    s.branch([[sign*.251,1.484,.235,.01],[sign*.561,1.512,.229,.01]],tire,4,5);
    plank(b,[sign*.629,1.502,.166],[.051,.472,.097],steel,[-.141,0,0]);
    plank(b,[sign*.668,1.502,-.187],[.045,.484,.564],leather);
    plank(b,[sign*.696,1.502,-.191],[.025,.406,.495],glass);
    plank(b,[sign*.714,1.611,-.149],[.015,.139,.386],blue);
    plank(b,[sign*.719,1.504,-.06],[.016,.409,.025],chrome);
    plank(b,[sign*.68,1.238,-.247],[.055,.042,.719],steel);
    plank(b,[sign*.679,.922,-.256],[.018,.554,.604],cold);
    plank(b,[sign*.699,1.139,-.467],[.029,.042,.131],chrome);
    for(const h of [1.635,1.298]){
      s.branch([[sign*.676,h,.04,.015],[sign*.85,h,.051,.014],[sign*.928,h,.117,.012]],chrome,5,6);
    }
    plank(b,[sign*.926,1.48,.108],[.104,.284,.059],steel);
    plank(b,[sign*.924,1.478,.147],[.084,.246,.024],glass);
    s.stud(sign*.919,1.287,.113,.057,.057,.031,chrome);
    for(let i=0;i<9;i++){
      const y=.739+i*.113;
      s.stud(sign*.689,y,-.544,.012,.01,.011,i%3===0?brass:chrome,6,4);
    }
    stacks(b,s,sign);
    const xTank=sign*.766;
    turn(s,'y',1,xTank,0,.052,[[.651,.01,ink],[.67,.119,cold],[.712,.165,steel],
      [.759,.174,ink],[.775,.168,chrome],[1.046,.166,cold],[1.087,.174,chrome],
      [1.126,.171,steel],[1.197,.141,chrome],[1.208,0,cold]],19);
    for(const y of [.763,1.051]){
      turn(s,'y',1,xTank,y,.052,[[0,.171,ink],[.01,.176,chrome],[.02,.171,ink]],22);
      for(let j=0;j<9;j++){
        const a=j*tau/9;
        s.stud(xTank+.177*Math.cos(a),y+.008,.052+.177*Math.sin(a),.009,.008,.009,brass,5,3);
      }
    }
    casting(badges,sign*.943,.905,.054,.182,sign);
    for(let i=0;i<3;i++){
      const y=.334+.114*i,w=.336-i*.044;
      plank(b,[sign*.746,y,-.246],[w,.079,.758],steel);
      plank(b,[sign*(.756+w*.5),y+.019,-.246],[.026,.017,.731],chrome);
      for(let j=0;j<8;j++)s.stud(sign*(.751+w*.5),y-.012,-.53+.082*j,.012,.009,.022,ink,6,3);
    }
    for(let j=0;j<7;j++)s.stud(sign*.854,.651,-.13-.077*j,.018,.024,.024,amber,6,4);
    plank(b,[sign*.664,.543,-.813],[.024,.052,.116],brass);
  }
  plank(b,[0,1.755,.163],[1.401,.071,.319],enamel,[.167,0,0]);
  plank(b,[0,1.733,.312],[1.423,.039,.032],chrome);
  for(let i=-3;i<=3;i++){
    const x=i*.196;
    s.stud(x,1.914,.062,.047,.038,.083,steel);
    s.stud(x,1.918,.111,.041,.035,.059,amber);
    s.stud(x-.009,1.93,.161,.019,.009,.01,shine);
  }
  // The tapered bonnet folds into a rolled shoulder above both wheel wells.
  plank(b,[0,.966,.64],[.968,.694,1.156],cold);
  plank(b,[0,1.313,.684],[.086,.034,.921],steel);
  for(const side of [-1,1]){
    const x=.501*side;
    plank(b,[x,1.062,.66],[.046,.474,1.027],enamel);
    plank(b,[x,1.296,.66],[.079,.041,1.056],steel);
    for(let i=0;i<12;i++)s.stud(side*.543,1.292,.189+.082*i,.007,.008,.009,chrome,6,3);
    plank(b,[x,.833,.664],[.079,.037,1.027],brass);
    for(let i=0;i<6;i++)plank(b,[x*1.062,1.059,.205+i*.04],[.021,.289,.021],ink,[-.189,0,0]);
    for(const dz of [-1,1]){
      s.branch([[side*.536,.883,.648,.018],[side*.543,.934,.666+dz*.259,.022],
        [side*.542,1.114,.666+dz*.342,.013],[side*.541,1.205,.666+dz*.464,.003]],chrome,10,6);
    }
    casting(badges,side*.566,1.04,.675,.273,side,-side*.051);
  }
}

export function timberTruck(b,part,code){
  if(code==='forest'){
    let seed=195;
    const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const trees=new Relief();
    for(const stem of [[-.958,.039,-1.173,3.134,.505],[.03,.047,-1.492,2.85,.566],[1.009,.079,-1.245,3.028,.481]]){
      pine(trees,...stem,rnd,2);
    }
    trees.finish(b);
    const earth=new Relief();
    earth.stone(0,.061,-.155,1.613,.121,1.604,'#4d4542',rnd);
    for(let i=0;i<65;i++){
      const a=i*2.401,r=.995+.537*rnd(),d=.047+.099*rnd();
      const x=r*Math.cos(a),z=r*Math.sin(a);
      earth.stone(x,.068,z,d*1.3,d*.77,d,'#645c51',rnd);
    }
    earth.finish(part('riverbed',0,[0,0,0],'skull'));
    return;
  }
  const steelwork=new Relief(),badges=new Relief();
  for(const side of [-1,1]){
    wheel(steelwork,badges,side,.762,false);
    wheel(steelwork,badges,side,-.999,true);
  }
  cab(b,steelwork,badges);
  grille(b,steelwork,badges);
  steelwork.finish(part('truck-chrome',0,[0,0,0]));
  badges.finish(part('truck-emblems',0,[0,0,0],'skull'));
}
