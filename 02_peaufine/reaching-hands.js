import * as THREE from 'three';

// Two independently posed hands from 2025-008. All sections share one
// coordinate system so the gap between the approaching fingertips is stable.
const tau=2*Math.PI,front=new THREE.Vector3(0,0,1);
const skin='#98867d',nail='#c5b1a2',fold='#594c46';
const mobile=globalThis.matchMedia?.('(pointer: coarse)').matches;

// Each station carries a width, depth and pigment. Interpolate both the
// centreline and the profile, then carry the local frame around the bend.
function contour(batch,stations,colour,rows,sides,detail){
  const curve=new THREE.CatmullRomCurve3(stations.map(([x,y,z])=>new THREE.Vector3(x,y,z)),false,'catmullrom',.42);
  const dims=new THREE.CatmullRomCurve3(stations.map(p=>new THREE.Vector3(...p.slice(3))),false,'catmullrom',.34);
  const p=[],ix=[],shades=[],tone=new THREE.Color(),tint=new THREE.Color(colour);
  let last=-1,center,r,across,up;
  function on(t,angle,extra=0){
    if(t!==last){
      last=t;
      center=curve.getPoint(t);
      const axis=curve.getTangent(t);
      across=axis.clone().cross(front).normalize();
      up=across.clone().cross(axis).normalize();
      r=dims.getPoint(t);
    }
    return center.clone().addScaledVector(across,Math.sin(angle)*(Math.max(.0006,r.x)+extra))
      .addScaledVector(up,Math.cos(angle)*(Math.max(.0006,r.y)+extra)).toArray();
  }
  for(let j=0;j<=rows;j++)for(let k=0;k<=sides;k++){
    const t=j/rows,a=k*tau/sides;
    p.push(...on(t,a));
    const occlusion=detail?.tone?.(t,a)??1;
    tone.copy(tint).multiplyScalar(r.z*occlusion*(.865+.135*Math.cos(a)));
    shades.push(tone.r,tone.g,tone.b);
    if(j<rows&&k<sides){
      const i=j*(sides+1)+k,n=i+sides+1;
      ix.push(i,i+1,n,i+1,n+1,n);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geometry.setIndex(ix);geometry.computeVertexNormals();geometry.userData.constantTint=true;
  const start=batch.colors.length;
  batch.add(geometry,[0,0,0],[1,1,1],colour);
  for(let i=0;i<shades.length;i++)batch.colors[start+i]=shades[i];
  geometry.dispose();
  return on;
}
function fingernail(batch,on){
  const p=[],ix=[],rows=7,cols=6;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
    const u=k/cols*2-1,t=j/rows;
    const v=.741+t*.196+.032*u*u*(1-2*t);
    p.push(...on(v,u*.681*(.72+.27*Math.sin(t*Math.PI)),.0022+.003*Math.sin(Math.PI*t)*(1-u*u)));
    if(j<rows&&k<cols){
      const a=j*(cols+1)+k,b=a+cols+1;
      ix.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(ix);g.computeVertexNormals();
  batch.add(g,[0,0,0],[1,1,1],nail);g.dispose();
  batch.path([on(.769,-.44,.002),on(.741,0,.003),on(.769,.44,.002)],.0019,fold);
}
function digit(batch,place,profile,r,back){
  // The three articular pads are broader than the shafts. The last
  // two stations turn the nail over a rounded fingertip.
  const girth=[1.16,1.04,.88,.997,.817,.868,.745,.674,.018];
  const shade=[.65,.835,1,1.105,.903,1,.96,1.035,.857];
  const [base,knuckle,mid,distal,tip]=profile.map(p=>new THREE.Vector3(...place(p)));
  const between=(a,b,f)=>a.clone().lerp(b,f);
  const stations=[base,knuckle,between(knuckle,mid,.6),mid,between(mid,distal,.5),distal,
    between(distal,tip,.56),between(distal,tip,.797),tip].map((v,i)=>[
      v.x,v.y,v.z,r*girth[i],r*girth[i]*(i>5?.8:.92),shade[i]]);
  const on=contour(batch,stations,skin,mobile?24:32,mobile?10:14,{
    tone:(t,a)=>1-.12*Math.abs(Math.sin(a))**4-.06*Math.cos(t*35)
  });
  for(const t of [.39,.623]){
    batch.path([on(t-.015,-.615,.0016),on(t,0,.0018),on(t-.017,.62,.0016)],.0018,fold);
    if(!back)batch.path([on(t+.02,-.437,.001),on(t+.028,0,.002),on(t+.021,.415,.001)],.0017,fold);
  }
  if(back)fingernail(batch,on);
}

function hand(batch,upper){
  const place=([x,y,z])=>upper?[-.045-x,2.697-y,z-.014]:[x,y,z];
  const palm=[
    [.584,-.122,-.108,.004,.002,.38],[.55,.038,-.09,.126,.069,.55],
    [.534,.24,-.057,.133,.082,.75],[.503,.387,-.025,.119,.082,.86],
    [.46,.532,0,.175,.118,.81],[.407,.682,.018,.239,.121,1.04],
    [.374,.788,.02,.204,.091,1.06],[.359,.846,.012,.154,.059,.88],
    [.347,.875,.011,.047,.024,.72]
  ].map(v=>[...place(v),...v.slice(3)]);
  const surface=contour(batch,palm,skin,32,24,{tone:(t,a)=>{
    const tendon=t>.32&&t<.91?.079*Math.cos(9*a+2.05*t):0;
    return .967+tendon;
  }});
  const index=[[.257,.735,.019],[.204,.827,.019],[.198,.997,.084],
    upper?[.085,1.167,.075]:[.092,1.168,.093],upper?[.011,1.277,.044]:[.01,1.284,.067]];
  const middle=[[.352,.738,.023],[.321,.86,.021],[.336,1.053,.107],
    upper?[.269,1.162,.121]:[.225,1.11,.155],upper?[.255,1.219,.084]:[.137,1.062,.174]];
  const ring=[[.44,.703,.006],[.435,.824,.011],[.471,1.007,.107],
    upper?[.401,1.091,.159]:[.355,1.033,.177],upper?[.345,1.099,.125]:[.293,.974,.183]];
  const pinky=[[.522,.661,-.007],[.537,.781,-.022],[.584,.931,.051],
    upper?[.537,1.029,.094]:[.494,.976,.136],upper?[.501,1.064,.057]:[.441,.913,.167]];
  const thumb=[[.404,.447,.007],[.29,.561,.054],[.201,.648,.132],
    upper?[.118,.782,.19]:[.105,.728,.177],upper?[.095,.891,.205]:[-.02,.783,.201]];
  digit(batch,place,index,.054,upper);
  digit(batch,place,middle,.057,true);
  digit(batch,place,ring,.052,true);
  digit(batch,place,pinky,.046,true);
  digit(batch,place,thumb,.074,upper);
  for(const t of [.352,.383]){
    batch.path([surface(t,-.85,.002),surface(t+.008,-.16,.002),surface(t-.008,.71,.002)],.0021,fold);
  }
  if(!upper){
    for(const [t,rise] of [[.569,.096],[.721,.046],[.783,.078]]){
      const line=[];
      for(let k=0;k<=9;k++){
        const f=k/9;
        line.push(surface(t+rise*(f-.18*Math.sin(tau*f)),f*1.74-.86,.0021));
      }
      batch.path(line,.0027,fold);
    }
  }else{
    for(let k=0;k<4;k++){
      const a=-.645+.433*k;
      batch.path([surface(.396,a*.53,.002),surface(.56,a*.75,.002),surface(.767,a,.004)],.0046,'#ad9990');
    }
  }
}
export function reachingHands(batch){
  hand(batch,false);hand(batch,true);
  // The original fades to fine rays behind the two index fingers.
  for(let side of [-1,1])for(let i=0;i<8;i++){
    const angle=(i-3.5)*.212,r=.252+.051*Math.cos(i*1.7),reach=.406+.079*Math.sin(i*1.84);
    const tip=length=>[-.029+side*length*Math.cos(angle),1.342+length*Math.sin(angle),-.086];
    batch.rod(tip(r*.54),tip(reach),.0064,.0006,i%2?'#91847b':'#706359');
  }
  for(let k=0;k<3;k++){
    const x=-.646+.052*k;
    batch.path([[x-.022,2.822-.047*k,-.109],[x,2.648,-.023],[x+.027,2.471,.011]],
      .0045,k%2?'#a99985':'#634f48');
  }
}
