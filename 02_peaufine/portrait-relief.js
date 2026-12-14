import * as THREE from 'three';

// Portraits use the +Z plane as their front. Bake the small modelling details
// with the original motif so they share its material, picking and lifetime.
const tau=Math.PI*2, bone='#ddcdb8', ivory='#f1e1c9', shadow='#564c4c', carbon='#25232c';
const mobile=globalThis.matchMedia?.('(pointer: coarse)').matches;
function surface(b,rows,cols,point,colour,flip=false){
  const vertices=[],indices=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    vertices.push(...point(i/rows,j/cols));
    if(i===rows||j===cols)continue;
    const a=i*(cols+1)+j,c=a+cols+1;
    if(flip)indices.push(a,c,a+1,a+1,c,c+1);
    else indices.push(a,a+1,c,a+1,c+1,c);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();
  b.add(g,[0,0,0],[1,1,1],colour);g.dispose();
}

// Curved tapered solids. The two transverse radii let the same construction
// describe flattened ribs, pointed strands and the folds of a hood.
function sweep(b,points,width,depth,colour,shape=t=>.08+.92*Math.sin(t*Math.PI)**.65,n=10){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const rows=Math.max(4,mobile?Math.ceil(n*.76):n),sides=n>12?10:n<7?4:7;
  const z=new THREE.Vector3(0,0,1);
  let origin,u,v;
  surface(b,rows,sides,(t,f)=>{
    if(f===0){
      origin=curve.getPoint(t);
      const axis=curve.getTangent(t);
      u=z.clone().cross(axis).normalize();
      if(u.lengthSq()<.5)u.set(1,0,0);
      v=axis.clone().cross(u).normalize();
    }
    const a=tau*f,r=shape(t);
    return origin.clone().addScaledVector(u,r*width*Math.cos(a))
      .addScaledVector(v,r*depth*Math.sin(a)).toArray();
  },colour);
}

// Follow the sculpted skin with almond-shaped eyelids and lash lines. Clamp
// the visible iris to the aperture so that the half-closed expression reads.
export function expression(b,front,sign,style){
  const man=style==='man',elder=style==='elder',xc=man?.222:.231;
  const y0=elder?1.393:1.428,w=man?.122:.135;
  function eye(t,f,offset=.007){
    const u=f*2-1,x=sign*(xc+w*u),k=Math.max(0,1-u*u)**.79;
    const y=y0+.009*u+(t-.45)*(man?.053:.101)*k;
    return [x,y,front(x,y)+offset+.024*k*Math.sin(Math.PI*t)];
  }
  if(!elder){
    surface(b,10,24,(t,f)=>eye(t,f),man?'#e5d0bd':'#ebdcc6',sign<0);
    const radius=man?.034:.049;
    // The sclera is recessed below the lid margins. Model a curved iris
    // clipped at the upper lid with a small asymmetric catchlight.
    for(const [r,off,col] of [[radius,.004,'#2e2021'],[radius*.86,.007,man?'#795438':'#94785c'],[radius*.52,.009,'#211822']]){
      surface(b,7,12,(t,f)=>{
        const u=(f*2-1),h=Math.sqrt(Math.max(0,1-u*u))*r;
        const limit=man?.053:.101;
        const s=(1+u*r/w)*.5;
        const v=.51+(t*2-1)*Math.min(.472,h/limit);
        return eye(v,s,.007+off);
      },col,sign<0);
    }
    const glint=eye(.693,.5-.056*sign,.021);
    b.ball(glint,[.008,.008,.004],'#fff8dd');
  }
  for(const upper of [true,false]){
    const points=[];
    for(let i=0;i<=10;i++){
      const f=i/10;
      const [x,y,z]=eye(elder?.34:upper?1:0,f,.009);
      points.push([x,y,z]);
    }
    if(elder&&!upper)continue;
    sweep(b,points,upper?(elder?.016:.009):.005,.007,upper?'#362529':'#9e7264',undefined,14);
    const crease=points.map(([x,y],i)=>{
      const h=y+(upper?.028:-.029)*Math.sin(i*Math.PI/10);
      return [x,h,front(x,h)+.004];
    });
    sweep(b,crease,upper?.008:.006,.004,upper?'#895e52':'#ae8170',undefined,12);
  }
  const arch=[];
  for(let i=0;i<=12;i++){
    const f=i/12,x=.091+.319*f;
    const y=y0+(elder?.091:.133)+.045*Math.sin(f*Math.PI)-.018*f;
    arch.push([sign*x,y,front(x,y)+.012]);
  }
  sweep(b,arch,elder?.045:.026,.014,elder?'#635246':'#3f2b2a',t=>(1-.94*t)*(.77+1.24*Math.sin(Math.PI*t)),16);
  for(let i=1;i<12;i++){
    const [x,y,z]=arch[i],length=(12-i)*.002;
    sweep(b,[[x-sign*.016,y-length,z+.012],[x,y,z+.009],[x+sign*.019,y+length,z-.001]],
      .003,.003,elder?'#ad947c':'#624535',undefined,5);
  }
  if(man){
    b.ball([sign*.509,1.221,-.018],[.101,.185,.079],'#b78272',[0,0,-sign*.12]);
    b.ball([sign*.549,1.246,.045],[.043,.103,.018],'#7e503f',[0,0,-sign*.12]);
    sweep(b,[[sign*.54,1.14,.068],[sign*.561,1.281,.075],
      [sign*.59,1.319,.051],[sign*.559,1.17,.052]],.015,.01,'#e2a27c');
    sweep(b,[[sign*.34,1.909,.169],[sign*.47,1.757,.166],[sign*.514,1.539,.11],
      [sign*.536,1.274,.053]],.066,.061,'#352526',t=>1-.91*t**1.8,14);
  }
  // Undercut the nostril wings. These marks use the same nose profile as
  // the bridge, including on the low resolution touch version of the face.
  if(man||elder){
    const points=[[.027,1.081],[.049,1.089],[.086,1.094],[.10,1.109]];
    sweep(b,points.map(([x,y])=>[sign*x,y,front(x,y)+.007]),.013,.009,'#59362e',undefined,10);
    const crease=[[.104,1.161],[.141,1.121],[.135,1.091],[.093,1.064]];
    sweep(b,crease.map(([x,y])=>[sign*x,y,front(x,y)+.006]),.006,.005,'#895e53');
  }
}

export function smile(b,front){
  // Rounded lip surfaces share a dark curving seam. Follow the cheeks at
  // both ends so the corners recede and lift, even from a three-quarter view.
  function lip(u,t,upper){
    const x=u*.279,w=Math.max(0,1-u*u)**.72;
    const seam=.925+.060*u*u+.008*u;
    const bow=.041+.013*Math.exp(-(((Math.abs(u)-.26)/.16)**2));
    const y=seam+(upper?bow:-.064)*t*w;
    const z=front(x,y)+.002+w*((upper?.018:.027)*Math.sin(t*Math.PI)+.015*(1-t));
    return [x,y,z];
  }
  for(const upper of [true,false]){
    surface(b,8,32,(t,f)=>lip(f*2-1,t,upper),upper?'#765657':'#a57971',!upper);
  }
  const seam=[];
  for(let i=-8;i<=8;i++){
    const [x,y,z]=lip(i/8,0,true);seam.push([x,y,z+.003]);
  }
  sweep(b,seam,.009,.009,'#3e3033',undefined,25);
  for(const sign of [-1,1]){
    const crease=[[.139,1.093],[.222,1.053],[.277,1.005],[.284,.977],[.277,.951]];
    const points=crease.map(([x,y])=>[sign*x,y,front(sign*x,y)+.004]);
    sweep(b,points,.005,.004,'#9b6453');
    for(let i=0;i<3;i++){
      const line=[[.30,1.432],[.345,1.427-i*.018],[.39,1.44-i*.034]];
      sweep(b,line.map(([x,y])=>[sign*x,y,front(x,y)+.003]),.0038,.003,'#786a63',undefined,6);
    }
    // Fine hairs grow in the direction of the cheek, then turn under the chin.
    const count=mobile?115:205;
    for(let i=0;i<count;i++){
      const x=.012+.434*((i*.61803399)%1),r=(i*.75487766)%1;
      const bottom=1.23-.79*Math.sqrt(Math.max(0,1-(x/.47)**2));
      const top=.704+.355*(x/.47)**1.5;
      const y=bottom+.042+r*(top-bottom-.042);
      if(y>top||y<.52||front(x,y)<.11)continue;
      const dx=.005+.01*Math.sin(i),dy=.017+.022*((i*.435)%1);
      const hair=[0,.5,1].map(t=>[sign*(x-dx*t),y-dy*t,
        front(x-dx*t,y-dy*t)+.004+.006*Math.sin(t*Math.PI)]);
      sweep(b,hair,.0026,.002,i%5===0?'#88786b':'#403a39',t=>1-.94*t,4);
    }
  }
  for(let i=0;i<13;i++){
    const u=(i-6)/6,x=u*.34,h=2.162-.208*Math.abs(u)+.028*Math.sin(i*2.4);
    const p=[[x-.035,1.788-.142*u*u,.29-.094*u*u],[x-.064,1.877-.145*u*u,.32-.08*u*u],
      [x+.046,h-.101,.235],[x+.104,h,.069]];
    sweep(b,p,.087,.082,i%2?'#393338':'#474044',t=>(1-t)**.78*(.56+1.82*t),14);
    for(let j=-1;j<=1;j++){
      const ridge=p.map(([x,y,z],k)=>[x+.014*j,y,z+[.047,.080,.046,.002][k]]);
      sweep(b,ridge,.0045,.0045,j?'#63564f':'#857060',undefined,10);
    }
  }
}

export function beardLocks(b){
  // Silver waves break the rectangular outline of the base beard and gather
  // under both cheeks. Each lock has a raised light edge and a recessed curl.
  for(const sign of [-1,1]){
    for(let i=0;i<8;i++){
      const f=i/7,x=.024+.392*f,h=.165+.255*f+.051*Math.sin(i*1.8+sign);
      const z=.455-.151*f*f;
      const points=[[sign*x,.928+.199*f*f,z-.017],[sign*(x+.05),.85,z+.055],
        [sign*(x+.011),.70,z+.08],[sign*(x+.055),.57,z+.035],
        [sign*(.82*x+.024),h+.066,z-.002],[sign*(.74*x-.025),h,z+.017]];
      const tint=['#645e5a','#827669','#766c64','#9e9080'][i%4];
      sweep(b,points,.058,.058,tint,t=>(1-t)**.62*(.62+1.38*Math.sin(t*Math.PI)),18);
      for(const j of [-1,0,1]){
        const strand=points.map(([x,y,z],k)=>[x+.015*j,y,z+[.037,.056,.079,.055,.028,0][k]]);
        sweep(b,strand,.004,.005,j===0?'#bfae96':'#524945',undefined,14);
      }
    }
    for(let i=0;i<5;i++){
      const d=i*.019;
      const p=[[sign*.015,1.042-d*.46,.533],[sign*.13,1.026-d,.549],
        [sign*.235,.96-d*.85,.557],[sign*.288,.846-d*.35,.521],[sign*.248,.781-d*.3,.528]];
      sweep(b,p,.025,.022,i%2?'#746656':'#998978',t=>.05+.95*Math.sin(t*Math.PI)**.55,12);
      sweep(b,p.map(([x,y,z])=>[x,y,z+.016]),.004,.004,'#d0bda3',undefined,9);
    }
    for(let i=0;i<2;i++){
      const dy=i*.022;
      sweep(b,[[sign*.117,1.453-dy,.426],[sign*.25,1.414-dy,.429],
        [sign*.37,1.44-dy,.34],[sign*.469,1.508-dy,.252]],.004,.004,'#996952');
    }
    for(let i=0;i<4;i++){
      const x=.48+i*.057;
      sweep(b,[[sign*.245,2.03,.04],[sign*x,1.75,.19],[sign*(x+.05),1.35,.174],
        [sign*(x-.015),.92,.22],[sign*(x+.048),.68,.20],[sign*(x-.065),.45,.08]],
        .066,.045,i%2?'#393335':'#564a41',undefined,18);
    }
  }
}

// Draw both parts about the same origin, before the normal scale-to-fit pass.
export const portraitFrames={
  'wix-upload-2024-041':{base:.10,height:3.15,yaw:-.30,roll:-.045},
  'wix-upload-2024-043':{base:-.46,height:2.85,yaw:.29,roll:.115}
};

export function navigator(b) {
  const brass='#aa8356',rim='#dec398',caseTone='#5e4738',dial='#b9a183';
  const y=2.105;
  const polar=(a,r,z,dx=0)=>[Math.sin(a)*r+Math.cos(a)*dx,y+Math.cos(a)*r-Math.sin(a)*dx,z];
  b.ball([0,y,-.122],[.988,.988,.114],caseTone);
  b.ball([0,y,-.025],[.946,.946,.071],dial);
  for(const [r,t,c] of [[.977,.024,brass],[.947,.009,rim],[.913,.008,carbon],[.738,.013,brass],[.708,.006,carbon]]){
    b.ring([0,y,.045],r,t,c);
  }
  const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  const glyphs={I:[[[0,0],[0,1]]],X:[[[-1,0],[1,1]],[[-1,1],[1,0]]],V:[[[0,0],[-1,1]],[[0,0],[1,1]]]};
  for(let i=0;i<12;i++){
    const a=tau*i/12,s=numerals[i];
    for(let j=0;j<s.length;j++){
      const dx=(j-(s.length-1)*.5)*.056;
      for(const stroke of glyphs[s[j]]){
        const p=stroke.map(([u,v])=>polar(a,.766+.121*v,.068,dx+.023*u));
        b.rod(p[0],p[1],.008,.008,carbon);
      }
      for(const r of [.766,.887]){
        b.rod(polar(a,r,.069,dx-.02),polar(a,r,.069,dx+.02),.005,.005,carbon);
      }
    }
    for(let j=0;j<5;j++){
      const angle=a+j*tau/60;
      b.rod(polar(angle,j?.657:.62,.059),polar(angle,.691,.06),.005,.005,carbon);
    }
  }

  // Raised facets fold at the spine of each ray. Let the north point
  // project beyond the casing, like the long needle in the tattoo.
  for(const small of [false,true]){
    if(small){
      b.ball([0,y,.298],[.372,.372,.164],caseTone);
      b.ball([0,y,.434],[.338,.338,.043],dial);
      b.ring([0,y,.465],.345,.022,brass);
      b.ring([0,y,.474],.302,.008,carbon);
    }
    const count=small?16:8;
    for(let i=0;i<count;i++){
      const a=tau*i/count,major=i%(count/4)===0;
      const radius=small?(major?.31:i%2?.182:.235):(i===0?1.105:i===4?.62:major?.912:.736);
      const w=small?.048:.131,base=small?.035:.163;
      const z=small?.483:.32,peak=small?.046:.092;
      for(const side of [-1,1]){
        surface(b,4,2,(t,f)=>{
          const u=f*side,span=1-t;
          return polar(a,base+(radius-base)*t,z+peak*(1-f)*span-(small?0:.11*t),u*w*span);
        },side>0?brass:carbon,side<0);
      }
      if(!small)b.path([polar(a,.34,.417),polar(a,radius*.66,.31),polar(a,radius,.219)],.006,rim);
    }
  }
  b.ring([0,y,.521],.075,.012,brass);
  b.ball([0,y,.52],[.062,.062,.043],rim);
}

function fingers(b,start,end,sign,scale,colour){
  // A row of metacarpals, knuckles and curled phalanges. The fan narrows
  // at the wrist and the pinky closes before the index finger.
  for(let i=0;i<4;i++){
    const f=(i-1.5)*scale,h=(1-.095*Math.abs(i-1))*scale;
    const [x,y,z]=end;
    const root=[start[0]+sign*f*.042,start[1]-f*.017,start[2]-.025*i*scale];
    const knuckle=[x+sign*f*.075,y-.045*i*scale,z-.024*i*scale];
    const mid=[knuckle[0]-sign*.11*h,knuckle[1]+.13*h,knuckle[2]+.047*h];
    const tip=[mid[0]-sign*.122*h,mid[1]+.039*h,mid[2]-.025*h];
    for(const [a,c] of [[root,knuckle],[knuckle,mid],[mid,tip]]){
      sweep(b,[a,c],.036*scale,.031*scale,colour,t=>.95-.35*Math.sin(t*Math.PI),6);
      b.ball(a,[.037*scale,.034*scale,.035*scale],colour);
    }
    b.ball(tip,[.026*scale,.027*scale,.025*scale],colour);
  }
}

export function calavera(b){
  // The face remains in the skin batch. The veil, jaw, sternum and the
  // curled hand are modelled around it in the adjacent bone batch.
  for(const side of [-1,1]){
    const outline=[[0,2.17,.0],[side*.431,2.02,.174],[side*.631,1.648,.246],
      [side*.68,1.136,.196],[side*.636,.82,.192],[side*.721,.42,.116],[side*.845,-.155,-.05]];
    surface(b,24,10,(t,f)=>{
      const p=veilPoint(outline,t);
      const radius=.103+.044*Math.cos(21*f+5*t)+.098*t;
      return [p.x+side*(radius*Math.sin(f*Math.PI)+.066*Math.cos(14*t+f)*t),
        p.y+.075*Math.cos(5*f)*t,p.z-.62*f+.032*Math.cos(f*23+t*6)];
    },'#34313c',side<0);
    sweep(b,outline,.141,.115,'#393640',t=>.9+.13*Math.cos(t*12),24);
    sweep(b,outline.map(([x,y,z])=>[x-side*.054,y,z+.096]),.019,.015,'#b6a38e',undefined,26);
    for(let i=0;i<3;i++){
      sweep(b,outline.map(([x,y,z])=>[x+side*(.071+i*.022),y,z+.077-i*.017]),
        .013,.011,i%2?'#675b60':'#262630',undefined,21);
    }
  }
  // Inner lining and high collar behind the cheek and the raised hand.
  b.ball([0,.489,-.121],[.688,.849,.314],'#343039');
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const y=.762-i*.139;
      sweep(b,[[side*.583,y+.14,.106],[side*.489,y,.174],[side*.278,y-.192,.21],
        [-side*.19,y-.33,.183],[-side*.566,y-.47,.12]],.087,.065,
        i%2?'#403943':'#50454a',undefined,14);
    }
  }
  // Dark nasal recess, irregular broken maxilla, swept teeth and deep cheek.
  b.ball([.175,1.131,.433],[.218,.201,.066],'#bdae9e',[.11,.09,.20]);
  b.ball([.062,1.198,.507],[.059,.112,.035],carbon,[0,0,.20]);
  b.ball([.122,1.159,.503],[.043,.075,.033],carbon,[0,0,.42]);
  sweep(b,[[.143,1.3,.463],[.20,1.216,.514],[.341,1.183,.423],[.48,1.265,.313]],
    .051,.041,bone);
  b.ball([.088,.881,.406],[.297,.102,.064],carbon,[0,0,.135]);
  for(let i=0;i<9;i++){
    const x=-.133+i*.057,y=.956+.036*Math.sin(i*.51-.45)+.01*(i%3);
    const z=.495-.138*(x/.383)**2;
    b.ball([x,y,z],[.028,.054+(i%3)*.005,.031],i%2?ivory:bone,[0,0,-.095]);
    if(i>0&&i<7)b.ball([x-.012,y-.127,z-.018],[.026,.031,.02],bone,[0,0,-.09]);
  }
  sweep(b,[[-.307,.896,.367],[-.173,.765,.42],[.035,.731,.447],[.255,.826,.39],[.371,.955,.343]],
    .045,.034,bone,undefined,16);
  for(const [x,y,z,r] of [[-.264,1.14,.426,.086],[-.31,1.04,.39,.051],[-.14,.712,.359,.078]]){
    const p=[];
    for(let k=0;k<15;k++){
      const t=k/14,a=t*6.65;
      p.push([x+r*t*Math.cos(a),y+r*t*Math.sin(a),z-.048*t*Math.cos(a)]);
    }
    sweep(b,p,.0065,.0065,carbon,t=>.17+.85*t,22);
  }
  b.ring([-.563,1.058,.233],.091,.017,'#b18f67');
  b.ball([-.558,1.138,.236],[.046,.046,.036],'#d1b193');
  for(let i=0;i<4;i++){
    const y=.561-.15*i;
    sweep(b,[[-.08,y,.122],[-.441,y-.049,.175],[-.619,y-.145,.113],[-.44,y-.313,.177],
      [.036,y-.391,.217],[.482,y-.258,.101]],.057,.054,i%2?'#9c8a7d':bone,undefined,16);
  }
  sweep(b,[[.01,-.42,.155],[.184,-.145,.327],[.326,.135,.43],[.465,.408,.489]],
    .11,.089,bone,t=>.81+.15*Math.cos(t*tau),16);
  sweep(b,[[.17,-.363,.121],[.31,-.103,.265],[.421,.162,.368],[.524,.393,.411]],
    .074,.057,'#a89483',undefined,12);
  fingers(b,[.47,.382,.46],[.428,.656,.525],1,.963,bone);
}

function veilPoint(points,t){
  const i=Math.min(points.length-2,Math.floor(t*(points.length-1)));
  const f=t*(points.length-1)-i;
  return new THREE.Vector3(...points[i]).lerp(new THREE.Vector3(...points[i+1]),f);
}

function blossom(b,cx,cy,cz,r,roll){
  // Five pointed, ridged petals and a small pincushion of seeds. Closed
  // sections retain thickness from the side and show a central folded vein.
  for(let i=0;i<5;i++){
    const a=roll+i*tau/5,dx=Math.sin(a),dy=Math.cos(a),length=r*(.96+.075*Math.cos(i*5));
    function petal(t,f){
      const v=Math.cos(f*tau),s=Math.sin(f*tau),k=Math.sin(t*Math.PI)**.83;
      const u=.39*v*k+.068*Math.sin(t*3.86+i)*t;
      const reach=.09+t*(1-.055*Math.cos(i*3));
      const h=.347*t*t+.081*t*Math.sin(t*5+i)+.105*v*v*k+.044*s*k+.048*k*Math.cos(v*7);
      return [cx+length*(reach*dx+u*dy),cy+length*(reach*dy-u*dx),cz+r*h];
    }
    surface(b,mobile?9:14,mobile?10:14,petal,i%2?'#ecd5bd':'#dbbca3',true);
    for(let j=1;j<=3;j++){
      const points=[.076,.237,.41,.59,.755].map(t=>petal(t*(j===2?1:.72),j/8));
      sweep(b,points,r*.012,r*.014,'#955f55',undefined,6);
    }
  }
  b.ball([cx,cy,cz+r*.122],[r*.261,r*.252,r*.129],'#705050');
  for(let i=0;i<17;i++){
    const a=i*2.399963,rho=Math.sqrt(i/17)*r*.279;
    b.ball([cx+rho*Math.cos(a),cy+rho*Math.sin(a),cz+r*(.33-.005*i)],
      [r*.049,r*.047,r*.055],i%3?'#f7d8a7':'#bd8655');
  }
}

export function sleeve(b){
  // The two necks sit under their original, oppositely tilted skulls.
  const figures=[[.29,1.648,.95,1,'#cdbcaa'],[-.31,.658,.793,-1,'#b3a497']];
  for(const [cx,y,size,side,colour] of figures){
    const pt=(x,h,z)=>[cx+size*side*x,y+size*h,size*z-side*.121];
    for(let i=0;i<10;i++){
      const t=i/9;
      b.ball(pt(.139*Math.sin(t*3.72),-.13-i*.117,-.121),
        [size*.126,size*.086,size*.138],i%2?colour:shadow);
    }
    for(const s of [-1,1]){
      for(let i=0;i<7;i++){
        const w=.395+.197*Math.sin(.48*i+.32),h=-.37-i*.132;
        sweep(b,[pt(.088,h,-.099),pt(.062+s*w*.73,h+.018,-.247),
          pt(.063+s*w,h-.125,.01),pt(s*w*.69,h-.205,.282),
          pt(.022*s,h-.164,.36)],.041*size,.037*size,colour,t=>.63+.37*Math.sin(t*Math.PI),12);
      }
      sweep(b,[pt(.016*s,-.417,.32),pt(.309*s,-.316,.216),pt(.54*s,-.33,.08),pt(.605*s,-.437,.04)],
        .053*size,.054*size,bone,t=>.78+.2*Math.sin(t*Math.PI),11);
      const arm=[pt(.563*s,-.396,.063),pt(.74*s,-.77,.033),pt(.716*s,-1.27,.18),pt(.589*s,-1.58,.25)];
      sweep(b,arm,.089*size,.081*size,colour,t=>.94-.38*Math.sin(Math.PI*t),13);
      for(const p of [arm[0],arm[3]])b.ball(p,[.099*size,.11*size,.083*size],colour);
    }
    sweep(b,[pt(0,-.393,.351),pt(0,-.694,.366),pt(-.021,-1.284,.318)],
      .064*size,.035*size,ivory,t=>1-.54*t);
  }
  // Interlocking forearms and fingers seen at the centre of the sleeve.
  for(let i=0;i<2;i++){
    const d=i*.092;
    sweep(b,[[.824+d,.117,.162],[.829+d,.294,.373],[.658+d,.592,.434],[.51+d,.72,.465]],
      .049,.047,bone,t=>.93-.33*Math.sin(t*Math.PI));
    sweep(b,[[-.773-d,-.595,.299],[-.83-d,-.322,.466],[-.68-d,-.127,.516],[-.565-d,.005,.543]],
      .045,.045,'#b6a392',t=>.93-.33*Math.sin(t*Math.PI));
  }
  fingers(b,[.567,.721,.442],[.481,1.044,.471],1,.93,bone);
  fingers(b,[-.62,.001,.54],[-.399,.217,.555],-1,.79,'#d6c3ae');
  // Bind the wrist bouquet to the torsos with the long, slim foliage that
  // runs up the outer contour of the reference.
  for(const side of [-1,1]){
    const a=side===1;
    const stem=[[side*.24,-1.245,.17],[side*.774,-.679,.087],
      [side*1.009,.333,-.132],[side*.997,a?1.577:.964,-.205],[side*.833,a?2.681:1.523,-.171]];
    sweep(b,stem,.078,.036,'#58524d',t=>.045+Math.sin(Math.PI*t)**.64,20);
    sweep(b,stem.map(([x,y,z])=>[x,y,z+.032]),.013,.015,'#be9965',undefined,21);
    for(let i=0;i<4;i++){
      const y=-.48+.416*i;
      const point=[side*.951,y,-.051];
      sweep(b,[point,[side*(.823-i*.023),y+.19,.026],[side*(.74-i*.03),y+.417,.006]],
        .093,.027,i%2?'#6d6557':'#887c62');
    }
  }
  sweep(b,[[.354,-.484,.19],[.174,.034,.146],[.154,.531,.227],[.238,.947,.274]],
    .036,.039,'#947557',t=>.84+.16*t,15);
  const leaves=[[-.451,-.797,-1.049,-.368],[.059,-.782,.59,-.099],[.423,-.741,.909,-.852],
    [.1,-.924,.47,-1.41],[-.53,-1.147,-.981,-1.492],[-.168,-1.015,-.258,-1.716]];
  for(const [x,y,ex,ey] of leaves){
    const p=[[x,y,.39],[(x+ex)/2+.073,(y+ey)/2,.507],[ex,ey,.414]];
    sweep(b,p,.129,.037,'#615c56',undefined,12);
    sweep(b,p.map(([x,y,z])=>[x,y,z+.031]),.008,.01,'#b5a580',undefined,9);
  }
  blossom(b,.365,-.627,.525,.584,.125);
  blossom(b,-.197,-.813,.62,.274,.024);
  blossom(b,-.476,-1.218,.615,.442,-.344);
  blossom(b,-.91,-1.303,.448,.237,.677);
  b.path([[-.681,-1.302,.401],[-.382,-.913,.472],[-.107,-.657,.473],[.31,-.536,.422]],.038,'#827567');
  // A crescent of stippling curls above the upper skull.
  for(let i=0;i<34;i++){
    const t=i/33,a=t*4.47;
    const r=.176+.15*t,d=.011+.019*t;
    b.ball([.05+.04*t+r*Math.cos(a),3.223+r*Math.sin(a),-.06],
      [d,d,d],i%3?shadow:'#a4927d');
  }
}
