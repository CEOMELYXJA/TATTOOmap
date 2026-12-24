import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

// 2024-020. Preserve the four engraved initials, detached crown,
// hooked profile, five vanes on each side and the forked tail.
const ink='#282532',bone='#dfc6a1',bronze='#a47e60',wine='#694644',red='#885653';
const mix=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);
const tau=2*Math.PI;

function banner(b,x,y,side,width,length,lean,shade){
  const p=[],ix=[],flow=[],tones=[],rows=19,cols=16;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
    const t=j/rows,a=k*tau/cols,u=Math.cos(a);
    const envelope=(1-.992*t**1.59)**.754;
    const dx=width*u*envelope+lean*t*t+.028*Math.sin(t*Math.PI);
    const line=Math.exp(-((u/.13)**2)),flute=.009*Math.cos(u*9.422)*Math.sin(Math.PI*t);
    p.push(side*(x+dx),y-length*t,
      .06+(.069+.009*line)*Math.sin(a)*envelope+.086*Math.sin(t*Math.PI)+flute);
    flow.push(.5+.486*u,.018+t*.965,.916);
    const tint=mix(ink,shade,(.211+.718*Math.sin(Math.PI*t)**.73)*(u>.08?.97:.673));
    tint.lerp(new THREE.Color(bone),.095*line+.063*Math.abs(u)**12);
    tones.push(tint.r,tint.g,tint.b);
    if(j<rows&&k<cols){
      const h=j*(cols+1)+k,n=h+cols+1;
      if(side>0)ix.push(h,h+1,n,n,h+1,n+1);
      else ix.push(h,n,h+1,n,n+1,h+1);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('keratinFlow',new THREE.Float32BufferAttribute(flow,3));
  g.setIndex(ix);g.computeVertexNormals();
  const start=b.colors.length;
  b.add(g,[0,0,0],[1,1,1],shade);
  for(let i=0;i<tones.length;i++)b.colors[start+i]=tones[i];
}

function shield(b){
  const s=new Relief(),shape=[[-.507,2.049],[0,2.068],[.507,2.049],[.477,1.679],
    [.409,1.476],[.278,1.303],[.112,1.158],[0,1.098],[-.112,1.158],
    [-.278,1.303],[-.409,1.476],[-.477,1.679]];
  b.poly(shape,.192,[0,0,.01],ink);
  const face=(x,y)=>.316-.239*x*x-.224*(y-1.661)**2;
  const rim=[];
  for(let i=0;i<shape.length;i++){
    const a=shape[i],c=shape[(i+1)%shape.length],n=Math.max(2,Math.ceil(18*Math.hypot(c[0]-a[0],c[1]-a[1])));
    for(let j=0;j<n;j++)rim.push([a[0]+(c[0]-a[0])*j/n,a[1]+(c[1]-a[1])*j/n]);
  }
  const rings=[[.001,.0,'#393441'],[.44,.0,'#343341'],[.78,.0,'#292c37'],[.873,.0,'#1c1923'],
    [.886,.008,bronze],[.899,.009,bone],[.921,.001,ink],[.95,.013,bronze],
    [.969,.024,bone],[.991,.009,bronze],[1,-.011,ink],[1,-.065,ink]];
  s.rows(rings.length-1,rim.length,(t,v)=>{
    const [f,d,tone]=rings[Math.round(t*(rings.length-1))];
    const a=rim[Math.round(v*rim.length)],x=a[0]*f,y=1.661+(a[1]-1.661)*f;
    s.point(x,y,face(x,y)+d,new THREE.Color(tone),.914+.124*Math.sin(31*x*y));
  });
  function inlay(path){
    const a=[],c=[];
    for(let j=1;j<path.length;j++){
      const [x0,y0]=path[j-1],[x1,y1]=path[j],n=Math.max(2,Math.ceil(23*Math.hypot(x1-x0,y1-y0)));
      for(let k=j===1?0:1;k<=n;k++){
        const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n,z=face(x,y);
        a.push([x,y,z+.004,.017]);c.push([x,y,z+.017,.009]);
      }
    }
    s.branch(a,'#584234',a.length,7);s.branch(c,bone,c.length,7);
  }
  for(const side of [-1,1])inlay([[side*.441,1.99],[-side*.281,1.354]]);
  const glyphs=[
    [0,1.879,[[[-.055,-.065],[0,.064],[.057,-.065]],[[-.035,-.018],[.035,-.018]]]],
    [-.252,1.636,[[[.048,.046],[.028,.068],[-.031,.055],[-.055,0],[-.036,-.061],[.031,-.068],[.052,-.041]]]],
    [.247,1.636,[[[.05,.064],[-.046,.064],[-.046,-.064],[.05,-.064]],[[-.044,.002],[.032,.002]]]],
    [0,1.383,[[[-.038,.065],[-.038,-.062],[.046,-.062]]]]
  ];
  for(const [x,y,strokes] of glyphs)for(const line of strokes){
    inlay(line.map(([dx,dy])=>[x+dx,y+dy]));
  }
  s.finish(b);
}

function feathers(b,side){
  const s=new Relief(),p=(x,y,z,w)=>[x*side,y,z,w];
  for(let i=0;i<5;i++){
    const f=i/4;
    banner(b,.104+.256*i,.054+.44*f*f,side,.154,1.071+.187*Math.sin(f*Math.PI)-.303*f,
      .149+.179*f,i%2?red:wine);
  }
  const arm=[p(-.059,.069,.038,.131),p(.298,.072,.051,.126),p(.704,.163,.06,.114),
    p(.988,.328,.048,.092),p(1.15,.527,.041,.091),p(1.295,.509,.038,.076),p(1.373,.377,.059,.003)];
  s.branch(arm,wine,36,12);
  s.branch(arm.map(([x,y,z,w])=>[x,y-.047,z+w*.901,w*.091]),'#d2ac8a',36,6);
  s.branch([p(.039,.054,.132,.058),p(.093,.189,.173,.057),p(.21,.211,.161,.042),
    p(.257,.162,.157,.003)],slateFor(0),18,8);
  s.branch([p(.36,.127,.123,.044),p(.473,.228,.117,.043),p(.578,.282,.104,.027),
    p(.671,.238,.107,.004)],ink,16,7);
  s.branch([p(1.17,.436,.106,.062),p(1.087,.587,.123,.052),p(.968,.618,.126,.031),
    p(.872,.559,.115,.023),p(.794,.629,.116,.002)],ink,20,8);
  s.branch([p(.94,.296,.084,.041),p(.896,.447,.066,.057),p(.78,.456,.058,.024),
    p(.751,.386,.062,.003)],wine,17,8);
  for(let i=0;i<5;i++){
    const f=i/4,base=.227+.184*i;
    s.branch([p(base-.107,.173+.349*f*f,.119,.008),p(base,.196+.351*f*f,.148,.023),
      p(base+.116,.264+.339*f*f,.121,.002)],slateFor(i),11,5);
  }
  s.finish(b);
}
function slateFor(i){return i%2?'#9a6960':'#624348';}

function talons(s,side){
  const p=(x,y,z,w)=>[side*x,y,z,w];
  s.branch([p(.092,1.288,-.032,.107),p(.304,1.092,.01,.161),p(.486,.911,.047,.086),
    p(.614,.731,.082,.046),p(.801,.492,.111,.031)],ink,26,10);
  for(let i=0;i<3;i++){
    const x=.181+.107*i,y=.989+.034*i;
    s.branch([p(.211,1.181,.047,.08),p(x+.067,y,.086,.086),
      p(x+.092,y-.112,.105,.051),p(x+.076+.099*i,y-.212+.07*i,.119,.003)],i===1?red:wine,15,9);
  }
  s.branch([p(.445,.912,.062,.073),p(.535,.754,.085,.046),p(.714,.566,.112,.032),
    p(.814,.491,.133,.027)],bronze,15,8);
  for(let j=-1;j<=1;j++){
    const x=.803+.26*j,y=.292+.154*Math.abs(j);
    s.branch([p(.792,.499,.119,.027),p(.796+.156*j,y+.086,.14,.023),
      p(x,y,.166,.019),p(x+.032*j,y-.038,.158,.003)],ink,12,7);
  }
  // Two scrolls grow out of the tail rather than hanging from the tips of the feet.
  const sweep=[p(.008,1.179,-.02,.066),p(.037,.788,.025,.052),p(.159,.457,.07,.039),
    p(.313,.248,.073,.05),p(.529,.171,.047,.032),p(.648,.268,.038,.003)];
  s.branch(sweep,ink,31,9);
  s.branch(sweep.map(([x,y,z,r])=>[x,y,z+.82*r,.419*r]),wine,27,7);
  s.branch([p(.033,.859,.036,.044),p(.118,.733,.058,.037),p(.277,.685,.052,.032),
    p(.371,.69,.058,.033),p(.479,.646,.066,.004)],ink,14,8);
  s.branch([p(.175,.709,.052,.029),p(.263,.594,.087,.049),p(.331,.584,.078,.003)],wine,11,7);
  s.branch([p(.163,.462,.081,.03),p(.267,.435,.081,.045),p(.36,.476,.079,.002)],ink,11,7);
  s.branch([p(.338,.234,.073,.034),p(.351,.141,.066,.035),p(.405,.093,.051,.002)],ink,10,6);
}

function profile(b,s){
  s.branch([[-.014,1.933,.052,.176],[.031,2.117,.043,.162],[.137,2.319,.066,.121],
    [.119,2.487,.073,.119]],wine,21,13);
  for(let i=0;i<4;i++){
    const x=.052+.052*Math.sin(i*.91),y=2.54-.104*i;
    const plume=[[x-.095,y-.051,.121,.052],[x+.063,y,.118,.073],
      [x+.195,y+.017,.116,.043],[x+.267,y-.035,.111,.028],[x+.285,y-.115,.091,.002]];
    s.branch(plume,i%2?wine:ink,20,9);
    s.branch(plume.map(([x,y,z,r])=>[x,y,z+r*.932,r*.118]),bronze,18,5);
  }
  s.branch([[-.179,2.037,.082,.064],[-.21,2.164,.078,.034],[-.149,2.214,.086,.02],
    [-.125,2.179,.093,.002]],ink,16,7);
  s.stud(.012,2.49,.123,.197,.131,.127,red,18,12);
  s.branch([[-.103,2.48,.155,.054],[-.219,2.516,.146,.054],[-.339,2.496,.145,.037],
    [-.388,2.415,.139,.003]],bronze,20,11);
  s.branch([[-.082,2.405,.117,.042],[-.181,2.405,.122,.027],[-.245,2.437,.121,.002]],ink,14,8);
  s.branch([[.009,2.367,.148,.016],[-.182,2.368,.123,.016],[-.408,2.342,.11,.014],
    [-.486,2.388,.111,.01],[-.451,2.421,.107,.002]],wine,24,6);
  s.stud(-.22,2.523,.196,.021,.01,.009,ink,9,5);
  s.stud(-.088,2.501,.237,.058,.051,.022,ink,14,9);
  s.stud(-.096,2.5,.254,.033,.031,.014,bone,14,8);
  s.stud(-.106,2.505,.264,.017,.02,.01,ink,12,7);
  s.stud(-.114,2.517,.272,.006,.006,.004,'#fff3d6');
  s.branch([[-.184,2.537,.203,.02],[-.083,2.547,.246,.023],[.028,2.581,.232,.026],
    [.163,2.565,.174,.004]],ink,17,7);
  const crown=[[-.195,0],[-.22,.109],[-.116,.052],[-.077,.141],[0,.064],[.09,.141],
    [.124,.052],[.21,.11],[.182,0]];
  b.poly(crown,.078,[0,2.692,.067],bronze);
  s.branch([[-.19,2.701,.151,.016],[-.005,2.703,.165,.017],[.18,2.701,.151,.016]],bone,14,7);
  for(const i of [1,3,5,7]){
    const [x,y]=crown[i];s.stud(x,2.685+y,.114,.023,.022,.033,bronze);
  }
}

export function eagleCrest(b,part){
  shield(b);
  const s=new Relief();
  for(const side of [-1,1]){
    feathers(part('crest-wing',side,[.426*side,1.896,0]),side);
    talons(s,side);
  }
  profile(b,s);
  s.finish(b);
}
