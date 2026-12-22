import * as THREE from 'three';
import { Relief, plank } from './woodland-relief.js?v=2';
import { hue, tau } from './sculpting.js?v=1';
import { bezel } from './brass-instruments.js?v=1';

const black='#161519',graphite='#35383e',shade='#222329',gunmetal='#666870',silver='#b3aca5',tin='#8a898b';
const paper='#e4d7b9',dust='#ada69b',ink='#24232a',zero=[0,0,0];

// Each cell is a small inlaid tile. The entire field bends around the axis
// of the tattoo, and tapers from the wide cuff down to the date at the ankle.
function honeycomb(part){
  const cells=new Relief(),specks=new Relief(),r=.218;
  const widths=[1,2,2,2,2,2,2,3,3,3,3,3,2,2];
  const curve=(x,y,z)=>[x*(.824+.092*y),y,z-.217*x*x-.074*Math.cos(y*1.85)];
  let seed=1964;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let j=0;j<widths.length;j++){
    const stagger=(j%2)*.5,w=widths[j];
    for(let k=-w;k<=w-(j%2);k++){
      const year=j===1&&k===1?'25':j===12&&k===-1?'15':'';
      const x=(k+stagger)*Math.sqrt(3)*r,y=.259+1.5*j*r;
      const deep=year||rnd()<.496,base=-.093+rnd()*.031;
      const profile=[[0,-.081,shade],[.949,-.081,ink],[.997,-.046,gunmetal],[1,-.014,shade],
        [.974,.004,paper],[.904,.004,dust],[.868,-.012,black],[.774,-.016,deep?graphite:paper],[0,-.001,deep?ink:dust]];
      const paint=profile.map(e=>hue(e[2]));
      cells.rows(profile.length-1,6,(t,u,a)=>{
        const i=Math.round(t*(profile.length-1)),[d,h]=profile[i];
        cells.point(...curve(x+r*d*Math.sin(a),y+r*d*Math.cos(a),base+h),paint[i],.957+.061*Math.cos(3.42*a));
      });
      const pos=(u,v,h=0)=>curve(x+r*u,y+r*v,base+.007+h);
      if(year){
        const shapes={
          '1':[[.18,.258],[.677,.398],[.677,-.38]],
          '2':[[.013,.252],[.211,.399],[.755,.399],[.988,.266],[.891,.046],[.043,-.354],[.995,-.354]],
          '5':[[.997,.398],[.039,.398],[.039,.05],[.721,.05],[.981,-.015],[.96,-.227],[.804,-.37],[.066,-.37]]
        };
        for(let i=0;i<2;i++){
          const glyph=shapes[year[i]];
          const pt=([u,v])=>[...pos(-.52+i*.569+u*.445+.138*v,v,.006),.013];
          for(let l=1;l<glyph.length;l++)specks.branch([pt(glyph[l-1]),pt(glyph[l])],paper,2,5);
        }
      }else if(!deep){
        // The dark stipples gather near the hand-drawn inner outline.
        for(let i=0;i<44;i++){
          const a=rnd()*tau,d=.631*rnd()**.353,u=d*Math.sin(a),v=d*Math.cos(a),p=.004+.011*rnd()**2;
          const c=hue(i%3?ink:graphite);
          specks.rows(1,5,(t,k,theta)=>specks.point(...pos(u+t*p*Math.sin(theta)/r,v+t*p*Math.cos(theta)/r,.005),c));
        }
      }
    }
  }
  cells.finish(part('ink-tiles',0,zero,'skull'));
  specks.finish(part('ink-flecks',0,zero,'skull'));
}

// Four rounded corners and a continuous stepped bevel. Profile values
// are the inset, depth and material from the back of the case to the lip.
function shell(s,x,y,z,w,h,r,profile){
  const colours=profile.map(p=>hue(p[2]));
  s.rows(profile.length-1,32,(t,u)=>{
    const k=Math.round(u*32),i=Math.round(t*(profile.length-1));
    const q=Math.floor(k/8),a=(q+(k%8)/7)*tau/4;
    const [d,b]=profile[i],edge=Math.max(.004,r-d);
    const dx=(q===0||q===3?1:-1)*Math.max(.001,w*.5-d-edge);
    const dy=(q<2?1:-1)*Math.max(.001,h*.5-d-edge);
    s.point(x+dx+edge*Math.cos(a),y+dy+edge*Math.sin(a),z+b,colours[i],.955+.068*Math.sin(3*a));
  });
}
function reel(part,side){
  const s=new Relief();
  bezel(s,0,0,0,.265,[[0,-.028,black],[.919,-.039,black],[.947,.025,ink],
    [.933,.112,graphite],[.895,.127,gunmetal],[.867,.129,graphite],[.675,.13,ink],[.604,.142,tin],
    [.563,.156,paper],[.457,.165,silver],[.411,.139,tin],[.364,.026,black],[0,.023,black]],48);
  for(let i=0;i<5;i++)s.hoop(0,0,.035,.176+.012*i,.0024,i%2?black:gunmetal,40,5);
  for(let i=0;i<6;i++){
    const a=tau*i/6,dx=Math.cos(a),dy=Math.sin(a);
    const V=(d,z)=>[dx*d,dy*d,z,.018];
    s.branch([V(.106,.022),V(.089,.036),V(.074,.033)],paper,4,5);
    s.branch([[dx*.124,dy*.124,.044,.011],[dx*.143,dy*.143,.044,.008]],ink,2,5);
  }
  s.finish(part('spool',side<0?.581:.459,[side*.447,3.351,.434],'mechanism'));
}

function housing(b,s,part){
  const y=3.204;
  shell(s,0,y,.169,2.043,1.249,.152,[[.636,-.119,black],[.033,-.119,ink],[.009,-.094,tin],
    [0,-.084,graphite],[0,.023,gunmetal],[.015,.03,black],[.015,.043,black],[0,.054,silver],
    [0,.134,graphite],[.013,.15,silver],[.028,.168,gunmetal],[.059,.17,shade],[.067,.17,tin],
    [.078,.172,graphite],[.551,.174,shade],[.63,.174,black]]);
  shell(s,0,3.322,.343,1.833,.849,.216,[[0,.006,black],[.019,.018,silver],[.034,.039,graphite],
    [.056,.039,tin],[.065,.032,graphite],[.069,.021,black],[.089,.013,black],[.439,.009,graphite]]);
  for(const side of [-1,1]){
    const x=.447*side;
    bezel(s,x,3.351,.356,.338,[[0,0,black],[.88,0,black],[.941,.021,gunmetal],[.959,.137,silver],
      [.947,.174,graphite],[.871,.174,black],[.803,.216,graphite],[.784,.172,black],[.78,.026,black],[0,.04,black]],44);
    reel(part,side);
    for(const sy of [-1,1]){
      const x=.902*side,h=y+.522*sy;
      bezel(s,x,h,.35,.052,[[1,0,black],[.97,.26,black],[.777,.31,tin],[.743,.517,silver],[.614,.58,gunmetal],[0,.58,silver]],16);
      for(const k of [-1,1])s.branch([[x-.019,h-.019*k,.382,.005],[x+.019,h+.019*k,.382,.005]],black,2,5);
    }
    for(let j=0;j<8;j++)plank(b,[side*.773,2.673+.024*j,.357],[.073,.009,.031],j%2?gunmetal:silver);
  }
  shell(s,0,2.724,.354,1.358,.24,.061,[[0,0,black],[.012,.037,silver],[.034,.051,graphite],
    [.041,.045,gunmetal],[.06,.048,ink],[.126,.049,graphite]]);
  for(const x of [-.492,-.311,.311,.492]){
    const r=Math.abs(x)>.42?.047:.034;
    bezel(s,x,2.724,.404,r,[[1,0,ink],[.879,.141,tin],[.774,.216,silver],[.644,.109,black],[0,.152,ink]],16);
  }
  // Window, scale and pressure pad between the hubs.
  plank(b,[0,3.376,.369],[.303,.161,.02],black);
  for(let i=-3;i<=3;i++)plank(b,[.032*i,3.411,.388],[.008,i%3===0?.07:.04,.012],dust);
  plank(b,[0,2.716,.413],[.307,.085,.012],ink);
  plank(b,[0,2.716,.423],[.171,.046,.013],tin);
  for(const y of [2.859,2.885,2.91])plank(b,[0,y,.367],[1.326,.009,.028],tin);
  s.finish(b);
}

// Raised pen strokes on the bowed label, including the two descenders.
function label(part){
  const s=new Relief(),ivory=hue(paper),edge=hue(dust);
  const paperAt=(x,y,h)=>[x,3.018+y+.044*Math.cos(3.047*x),.526-.039*x*x+.007*Math.sin(x*4.15)+h];
  s.rows(39,7,(t,u)=>{
    const x=(t-.5)*1.56;
    s.point(...paperAt(x,(u-.5)*.192+.006*Math.sin(57*x)*u**7,-.006*(2*u-1)**2),u===0||u===1?edge:ivory);
  },true);
  const script={
    S:[[.86,.93],[.69,1],[.12,.87],[.07,.634],[.788,.39],[.668,.11],[.138,.034],[.011,.143]],
    u:[[.043,.59],[.05,.091],[.218,.032],[.554,.435],[.599,.592],[.602,.033],[.781,.112]],
    p:[[0,.56],[.034,-.25],[.017,.242],[.219,.57],[.531,.621],[.661,.399],[.49,.111],[.063,.013],[.79,.127]],
    e:[[.02,.283],[.458,.377],[.499,.602],[.234,.57],[.053,.208],[.251,.021],[.61,.134]],
    r:[[.028,.62],[.018,.037],[.096,.371],[.376,.595],[.646,.476]],
    m:[[.016,.599],[.015,.024],[.22,.561],[.403,.574],[.414,.03],[.601,.534],[.81,.562],[.949,.083],[1,.137]],
    a:[[.481,.562],[.187,.575],[.03,.194],[.157,.038],[.512,.28],[.561,.56],[.565,.036],[.753,.105]],
    n:[[.024,.592],[.026,.033],[.208,.53],[.408,.608],[.569,.533],[.62,.047],[.773,.135]],
    b:[[.037,.986],[.039,.831],[.043,.094],[.247,.529],[.499,.557],[.572,.22],[.329,.034],[.079,.094],[.742,.14]],
    y:[[.016,.563],[.052,.132],[.201,.066],[.468,.489],[.511,.636],[.403,-.127],[.204,-.319],[-.044,-.183],[.648,.163]],
    M:[[0,.019],[.031,.988],[.163,.977],[.432,.174],[.851,.986],[.946,.934],[.898,.036],[1.109,.138]],
    i:[[.107,.58],[.079,.119],[.244,.05],[.352,.128]],
    k:[[.04,.981],[.031,.012],[.177,.414],[.442,.604],[.555,.555],[.181,.342],[.564,.037],[.754,.117]],
    H:[[.01,.998],[.037,.038],[.083,.434],[.638,.562],[.769,.984],[.706,.082],[.923,.16]]
  };
  const caption='Superman by Mike Herrera';
  const advance=c=>c===' '?.429:Math.max(...script[c].map(p=>p[0]))+.141;
  const unit=1.424/[...caption].reduce((n,c)=>n+advance(c),0);
  let x=-.722;
  for(const ch of caption){
    if(ch!==' '){
      const pts=script[ch].map(([u,v])=>[...paperAt(x+unit*(u+v*.18),.119*v-.039,.008),.0085]);
      s.branch(pts,ink,pts.length*3,6);
      if(ch==='i')s.stud(...paperAt(x+unit*.241,.066,.011),.011,.014,.01,ink,6,4);
    }
    x+=advance(ch)*unit;
  }
  s.finish(part('cassette-label',0,zero,'skull'));
}

export function ribbon(phase){
  const s=new Relief(),face=hue(ink),shine=hue('#a09284'),side=hue('#554c4a');
  const path=
    [[-.542,2.62,.257],[-.483,2.381,.339],[-.283,2.149,.391],[-.382,1.942,.467],
      [-.728,1.598,.411],[-.576,1.376,.537],[.067,.868,.481],[.19,.593,.292],
      [-.155,.453,.271],[-.645,.72,.181],[-.488,1.062,.192],[.592,1.539,.177],
      [.733,1.895,.294],[.563,2.379,.311],[.561,2.619,.251]];
  const arc=new THREE.CatmullRomCurve3(path.map(([x,y,z],i)=>{
    const e=Math.sin(Math.PI*i/(path.length-1));
    return new THREE.Vector3(x+phase*.064*e*Math.sin(y*5.28),y+e*phase*.047,z+phase*e*.051*Math.cos(x*4.31));
  }));
  const pos=new THREE.Vector3(),tangent=new THREE.Vector3();
  s.rows(124,8,(t,u)=>{
    arc.getPoint(t,pos);arc.getTangent(t,tangent);
    const twist=.731+2.366*Math.sin(t*14.7+.341*phase)+.49*phase*Math.sin(t*6.71);
    const dir=Math.hypot(tangent.x,tangent.y)||1;
    const w=.072*(2*u-1),n=w*Math.cos(twist)/dir;
    s.point(pos.x-n*tangent.y,pos.y+n*tangent.x,pos.z+w*Math.sin(twist),
      u===0||u===1?shine:u===.875?side:face,.827+.465*Math.sin(28*t));
  },true);
  return s;
}

export function buildTape(b,part){
  honeycomb(part);
  housing(b,new Relief(),part);
  label(part);
  ribbon(0).finish(part('loose-tape',0,zero,'mechanism'));
}
