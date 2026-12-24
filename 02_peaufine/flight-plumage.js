import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { rigFlex, flex } from './relief-motion.js?v=1';

const tau=Math.PI*2,origin=[0,0,0],unit=[1,1,1];
const colour=c=>new THREE.Color(c),lerp=THREE.MathUtils.lerp,smooth=THREE.MathUtils.smoothstep;
const mobile=!!globalThis.matchMedia?.('(pointer: coarse)').matches;
const ink='#201d27',cream='#f3dbaf';
const palettes={
  raven:['#131926','#343442','#4f5970','#758294','#333443','#8995a5'],
  hummingbird:['#271c4d','#533677','#8257a1','#bea1d0','#934d84','#e1989f'],
  swallow:['#161721','#262938','#3c445a','#696b77','#76625b','#b2a99a'],
  'ink-bird':['#16161b','#28272c','#534c4b','#ada18e','#827a70','#d6cdb7'],
  'copper-owl':['#2c2631','#564036','#8f6450','#dab484','#b84f2e','#f3bb64'],
  owl:['#261e21','#493b38','#725c50','#b5a188','#968471','#e1d2b4'],
  raptor:['#201e22','#38363b','#5c5757','#a2988c','#776c67','#e5dac7'],
  bird:['#242330','#3e5062','#5a7380','#b2bfbb','#958e83','#ded0b5']
};
// The first pose of a glTF can be a tucked or a fully extended stroke.
// These local envelopes include both, plus a margin around the wing tips.
// Align the initial sculpture before the download, so switching rigs never
// moves the visitor and the sight line stays at the same height.
const flightViews={
  //                        centre height, span, height, depth, viewing angle
  'wix-upload-2024-013': [1.23,2.45,1.56,1.42,.32],
  'wix-upload-2024-014': [1.77,3.27,2.66,1.49,.769],
  'wix-upload-2025-005': [1.42,3.35,2.17,1.53,.36],
  'wix-upload-2025-025': [1.46,3.39,2.06,1.48,.081],
  'wix-upload-2025-027': [1.24,3.51,3.09,2.46,.11],
  'wix-upload-2026-038': [2.02,4.56,3.88,3.94,.571]
};
export function alignFlight(group,id){
  const view=flightViews[id];
  if(!view)return;
  const data=group.userData,[y,width,height,depth,angle]=view;
  const piece=group.children[0].children[0];
  piece.position.y+=y-data.focusHeight;
  data.focusHeight=y;
  data.viewExtent.set(width,height,depth);
  data.flightAngle=angle;
}

function species(code,variant){
  const name=palettes[variant]?variant:code;
  const [deep,shade,mid,rim,chest,tip]=palettes[name].map(colour);
  return {deep,shade,mid,rim,chest,tip,name,owl:code==='owl',raptor:code==='raptor',
    copper:name==='copper-owl',small:name==='swallow'||name==='hummingbird',
    humming:name==='hummingbird',raven:name==='raven',swallow:name==='swallow'};
}

// One indexed batch for a complete fan. A ridge on each side of the shaft
// separates the two vanes. The barbs use the coordinates of their own feather.
export class Plumage extends Relief {
  constructor(){super();this.flow=[];this.serial=0;}
  feather(root,end,radius,facing,pigment,tip,sweep=0,bars=0,primary=false){
    const p=new THREE.Vector3(...root),axis=new THREE.Vector3(...end).sub(p);
    const cross=axis.clone().cross(new THREE.Vector3(...facing));
    if(cross.lengthSq()<1e-9)cross.crossVectors(axis,new THREE.Vector3(1,0,0));
    cross.normalize();
    const normal=cross.clone().cross(axis).normalize();
    const v=new THREE.Vector3(),c=colour(pigment),light=colour(tip),tint=c.clone();
    const id=++this.serial,phase=id*2.39996,arch=radius*(primary?.74:.39);
    const steps=primary?(mobile?14:19):radius>.066?8:5,cols=primary?12:8;
    const notch=steps-(2+id%4);
    this.rows(steps,cols,(t,u,a)=>{
      const x=Math.cos(a),z=-Math.sin(a),edge=Math.abs(x),fall=Math.sin(Math.PI*t);
      const size=Math.max(.009,Math.pow(fall,primary?.526:.443)*(.86+.25*t));
      const split=primary&&Math.round(t*steps)===notch&&x*Math.cos(phase)>.38?.235:0;
      const across=radius*size*x*(1-.084*x*Math.sin(phase)-split);
      const width=across+sweep*t*t;
      const keel=Math.abs(x)<.01?.064:0;
      const camber=arch*fall+radius*size*(.15*z+.14*(1-edge)+keel*z)
        +radius*x*t*.19*Math.cos(phase);
      v.copy(p).addScaledVector(axis,t).addScaledVector(cross,width).addScaledVector(normal,camber);
      const line=Math.sin((t-edge*.043)*tau*(primary?3.2:1.42)+.35*Math.sin(phase));
      const band=bars*(1-smooth(line,-.63,.05));
      const edgeLight=smooth(t,.73,.985);
      const f=.028+.19*fall+.55*edgeLight+.23*keel*10+.12*Math.max(0,x);
      tint.copy(c).lerp(light,Math.min(.90,f));
      this.point(v.x,v.y,v.z,tint,(.663+.258*fall+.076*z-.12*edge**6+.071*Math.cos(phase))*(1-.62*band));
      this.flow.push(.50+.479*x,.015+.968*t,primary?.98:.84);
    });
  }
  finish(b){
    if(!this.positions.length)return;
    const g=new THREE.BufferGeometry(),start=b.colors.length;
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('keratinFlow',new THREE.Float32BufferAttribute(this.flow,3));
    g.setIndex(this.indices);g.computeVertexNormals();
    b.add(g,origin,unit,0xffffff);
    for(let i=0;i<this.colors.length;i++)b.colors[start+i]=this.colors[i];
  }
}


// 2026-039 has broad, separated cuts in the wing and a broken circular
// outline. Keep open air between the blades, even during a downstroke.
function carvedWing(batch,d,p){
  const fan=new Plumage(),r=new Relief();
  const at=(x,y,z)=>[d*x,y,z];
  const leading=[[-.103,.026,.017,.076],[.221,.173,.049,.086],[.639,.302,.024,.079],
    [.957,.362,-.072,.063],[1.412,.509,-.217,.022]];
  r.branch(leading.map(([x,y,z,w])=>[d*x,y,z,w]),p.deep,22,9);
  for(let j=0;j<5;j++){
    const a=j/4;
    const root=at(.918-.74*a,.362-.314*a,-.044-.193*a);
    const tip=at(1.917-.981*a**1.4,.72-1.13*a,-.277-.618*a);
    fan.feather(root,tip,.131-.033*a,[0,-.249,1],p.deep,j%2?p.shade:p.mid,d*.133,.13,true);
    fan.feather(at(.814-.755*a,.363-.319*a,-.101),at(1.612-.907*a,.546-.962*a,-.302-.611*a),
      .052,[0,-.148,1],p.shade,p.deep,d*.057,.15);
  }
  for(let j=0;j<4;j++){
    const f=j/3;
    fan.feather(at(-.047+.461*f,.029+.197*f,.079),
      at(.234+.604*f,-.489+.294*f,-.302+.159*f),
      .088,[d*.109,-.45,.916],p.deep,p.mid,-d*.06,.34,true);
  }
  r.branch([[.06*d,.079,.123,.014],[.311*d,.162,.122,.023],
    [.624*d,.318,.117,.008],[.974*d,.402,.016,.001]],'#caac8e',18,7);
  r.finish(batch);fan.finish(batch);
}

function featherCircle(b,p){
  const r=new Relief(),fan=new Plumage();
  const arc=(x,y,z,angle)=>[x*Math.sin(angle),1.619+y*Math.cos(angle),z];
  for(const side of [-1,1]){
    for(const [start,stop,d,w] of [[.035,1.112,1.32,.034],[.247,1.041,1.434,.014],
      [1.813,2.456,1.34,.031],[2.11,2.97,1.468,.013]]){
      const ring=[];
      for(let i=0;i<=21;i++){
        const t=i/21,a=side*(start+(stop-start)*t);
        ring.push([...arc(d,d,-1.26+.041*Math.sin(a*4),a),w*(.106+.913*Math.sin(t*Math.PI)**.58)]);
      }
      r.branch(ring,p.deep,24,7);
    }
    for(let i=1;i<=6;i++){
      const a=(.092+.143*i)*side;
      r.branch([[...arc(1.261,1.261,-1.211,a-.032*side),.019],
        [...arc(1.458,1.458,-1.23,a),.009]],p.deep,4,6);
      r.stud(...arc(1.184,1.184,-1.269,a+.049),.023,.023,.022,p.shade);
    }
    r.branch([[0,3.275,-1.265,.012],[side*.139,3.047,-1.248,.029],
      [0,2.842,-1.231,.018]],p.deep,9,7);
    r.branch([[.314*side,1.227,.224,.023],[.145*side,1.116,.317,.029],
      [0,.976,.252,.029]],p.deep,13,8);
    r.branch([[.231*side,1.034,.226,.017],[0,.813,.146,.023]],p.shade,9,7);
    for(let j=0;j<3;j++){
      const a=side*(.199+.169*j);
      fan.feather([side*.086,1.331,-.237],[Math.sin(a)*1.07,.389+.088*j,-.742],
        .094,[0,-.087,1],p.deep,p.shade,.018*side,.135,true);
    }
  }
  r.stud(0,3.047,-1.245,.037,.083,.037,p.rim,9,6);
  r.finish(b);fan.finish(b);
}

function pinion(batch,s,p){
  if(p.name==='ink-bird')return carvedWing(batch,s,p);
  const fan=new Plumage(),frame=new Relief(),slim=p.small;
  const span=p.humming?.90:p.swallow?1.16:p.raptor?1.16:p.owl?1.02:1.075;
  const rise=p.raptor?.762:p.humming?.818:p.owl?.219:.225;
  const sweep=p.small?.431:.241,depth=p.owl?1.18:slim?.886:1.039;
  const shoulder=(x,h,z)=>[s*x*span,.042+rise*x+.081*Math.sin(2.87*x)+h,z-.23*x*x];
  const leading=[];
  for(let i=0;i<=12;i++){
    const t=i/12;
    leading.push([...shoulder(.982*t-.119,.008,.014),(.104-.038*t)*(slim?.72:1)]);
  }
  frame.branch(leading,p.shade,27,9);
  frame.finish(batch);
  // The outer fingers diverge from the wrist. Broad owl wings stay rounded,
  // while the falcon-like silhouette and the swallow taper and sweep back.
  const primaries=slim?8:10;
  for(let i=0;i<primaries;i++){
    const u=i/(primaries-1),a=(.04+.47*u)*Math.PI,fold=Math.sin(a);
    const from=shoulder(.68+.19*u,.028+.028*u,-.06+.104*u);
    const reach=.72+.26*fold+(p.owl?-.125*u:slim?.26*u:.049*u);
    const x=.751+reach*fold+.023*i/primaries;
    const lift=rise*(.69+.52*u)-.56*depth*(1-u)**.89+(p.raptor?.697:p.humming?.358:.214)*u*u;
    const z=-.198-.672*depth*Math.cos(a)-sweep*fold+.071*Math.sin(5*u);
    const end=[s*x*span,lift,z];
    fan.feather(from,end,(slim?.101:.138)+.027*(1-u),[0,-.68,.896],
      i%3?p.shade:p.deep,p.mid,s*(.063+.046*u),p.owl?.91:.24,true);
  }
  for(let i=0;i<11;i++){
    const u=i/10,x=-.038+.825*u;
    fan.feather(shoulder(x,.014,-.011),shoulder(x+.085+.144*u,
      -depth*(.436+.109*Math.sin(2.9*u)),-depth*(.468+.157*u)),
      (slim?.102:.123)+.011*Math.sin(i*2.63),[0,-.815,.914],p.shade,
      i%3?p.rim:p.mid,-s*.031,p.owl?.96:.30,true);
  }
  for(let layer=0;layer<3;layer++){
    const n=layer===0?14:12;
    for(let j=0;j<n;j++){
      const u=(j+.5*(layer%2))/n,x=-.087+u*1.026;
      const l=(.372-.078*layer)*(slim?.814:1);
      const y=.084+.034*layer,z=.046+.031*layer;
      const base=p.mid.clone().lerp(p.shade,.16+.28*Math.cos(j+layer)**2);
      fan.feather(shoulder(x,y,z),shoulder(x+.083+.243*u,y-l-.069,
        z-l*.97+.069*u),.097-.008*layer,[0,-.926,.948],base,
        (j+layer)%4?p.rim:p.mid,-s*.037,p.owl?.83:.14);
    }
  }
  // A small overlapping fan covers the wrist as the distal fingers spread.
  for(let j=0;j<9;j++){
    const a=.193+j*.166;
    const from=shoulder(.683+.011*j,.093,.058);
    const tip=shoulder(.713+Math.sin(a)*.61,-.352*Math.cos(a)-.076,-.292);
    fan.feather(from,tip,.101,[0,-.467,.951],p.shade,p.rim,
      -.031*s,p.owl?.79:.35);
  }
  // Shorter underwing feathers cover the inside of the elbow on the upstroke.
  for(let j=0;j<13;j++){
    const u=j/12,x=-.057+u*.917;
    fan.feather(shoulder(x,.056,.061),shoulder(x+.126,-.244,-.077),
      .083,[0,-.62,.91],p.mid,p.owl?p.tip:p.rim,s*.041,.32);
  }
  fan.finish(batch);
}

function breast(batch,p){
  const skin=new Relief(),coat=new Plumage(),tint=p.mid.clone();
  const depth=p.humming?.89:p.raptor?1.105:.977,width=p.small?.734:p.owl?1.122:1;
  const slope=p.humming?.345:p.owl?.244:.154;
  const surface=(t,a,off=0)=>{
    const swell=Math.sin(Math.PI*t)**.574*(.608+.631*t);
    const r=width*(.366*swell+off);
    return [r*Math.sin(a),1.598+slope*(t-.59)-r*1.115*Math.cos(a),
      depth*(-.84+1.47*t)];
  };
  skin.rows(28,32,(t,u,a)=>{
    const light=smooth(Math.cos(a),-.5,.82);
    tint.copy(p.shade).lerp(p.chest,light);
    skin.point(...surface(t,a),tint,.73+.26*t);
  });
  skin.finish(batch);batch.spans[batch.spans.length-1].surface='plumage';
  // Chest, mantle and flanks wrap around the same tapered keel.
  for(let row=0;row<8;row++){
    const t=.889-.096*row,count=row<6?22:16;
    for(let j=0;j<count;j++){
      const a=tau*(j+.49*(row%2))/count,front=Math.cos(a);
      const r=.056+.036*Math.sin(t*Math.PI);
      const f=.86+.118*Math.sin(17*j+12.5*row);
      const tip=surface(t-.152*f,a+.035*Math.sin(j),.039);
      const v=surface(t,a,-.019);
      let light=smooth(front,.06,.968);
      const shade=p.shade.clone().lerp(p.chest,light);
      if(p.copper&&front>.38)shade.lerp(colour('#ce5426'),.67*light);
      tint.copy(p.rim).lerp(p.tip,light);
      coat.feather(v,tip,r*width*f,[Math.sin(a),-front,.071],shade,tint,
        .018*Math.cos(row+j),p.owl?.83:.153);
    }
  }
  const tail=p.humming?11:p.owl?11:9;
  for(let j=0;j<tail;j++){
    const u=2*j/(tail-1)-1,a=Math.abs(u);
    const length=p.swallow?.38+.878*a**3:p.humming?.84-.177*a:.626+.14*(1-a);
    const x=p.owl?.573:p.swallow?.447:p.humming?.371:.322;
    coat.feather([.103*u,1.546-.326*slope,-.566*depth],
      [x*u,1.484-.713*slope-a*.081-(p.owl?.23:p.humming?.32:.044),-.615*depth-length],
      p.swallow?.067:p.humming?.084:.126,[0,1,-.449],j%2?p.shade:p.deep,p.mid,
      .035*u,p.owl?.87:.352,true);
  }
  coat.finish(batch);
}

function talons(batch,p){
  const r=new Relief(),horn=p.raptor?'#827666':p.owl?'#a88659':'#58525b';
  for(const s of [-1,1]){
    const x=s*(p.owl?.158:p.humming?.087:.14),y=p.raptor?1.104:p.owl?1.086:p.small?1.24:1.135;
    const z=p.raptor?.605:p.owl?.247:-.27,len=p.raptor?1.14:p.owl?.97:p.small?.53:.796;
    r.branch([[x,1.486,.069,.099*len],[x*1.173,1.317,z*.28,.094*len],
      [x*1.108,lerp(1.317,y,.623),z*.717,.051*len],[x,y,z,.04*len]],horn,15,8);
    if(p.owl||p.raptor){
      for(let k=0;k<7;k++){
        const a=k*tau/7,u=.078*Math.cos(a),v=.078*Math.sin(a);
        r.branch([[x+u,1.40,.065+v,.045],[x*1.16+u,1.323,.344*z+v,.061],
          [x+u*.77,1.265,.635*z+v,.037],[x+u*.67,1.203,.772*z+v,.002]],
          k%3?p.shade:p.rim,7,5);
      }
    }
    for(let k=-1;k<=1;k++){
      const w=.087*len*k;
      r.branch([[x,y,z,.028*len],[x+w*.69,y+.003,z+.083*len,.031*len],
        [x+w,y-.043*len,z+.127*len,.021*len]],horn,9,6);
      r.branch([[x+w,y-.043*len,z+.127*len,.022*len],[x+w*.986,y-.092*len,z+.125*len,.015*len],
        [x+w*.79,y-.13*len,z+.081*len,.001]],ink,7,5);
    }
    r.branch([[x,y,z,.029*len],[x,y-.046*len,z-.089*len,.021*len],
      [x,y-.097*len,z-.057*len,.001]],ink,8,6);
  }
  r.finish(batch);
}

// The upper and lower halves of the bill follow a shared centreline.
// Keep a soft seam between them and turn the raptor's hook down at its tip.
function bill(batch,p,base){
  const r=new Relief();
  const length=p.humming?.719:p.raven?.383:p.owl?.208:p.raptor?.302:.228;
  const width=p.humming?.034:p.owl?.07:p.raptor?.098:.079;
  const bend=p.humming?-.047:p.owl?.249:p.raptor?.227:p.raven?.07:.03;
  const dark=p.humming||p.raven||p.small||p.name==='ink-bird';
  const horn=colour(dark?'#312c40':p.raptor?'#c0ad85':'#c48b46'),coal=colour(ink);
  const ridge=dark?p.mid:colour('#f2c87e'),tint=horn.clone();
  for(const sign of [-1,1]){
    r.rows(19,16,(t,u,a)=>{
      const f=t*(sign>0?1:p.raptor||p.owl?.684:.89);
      const x=Math.cos(a),y=Math.sin(a),w=width*(1-f**(p.humming?.71:1.64))**.684;
      const h=(y*sign>0?y:sign*.03)*w*(sign>0?1.1:.497);
      const z=length*f+(p.owl||p.raptor?.036*Math.sin(f*Math.PI):0);
      const curve=bend*f**(p.owl?1.56:2.175);
      tint.copy(horn).lerp(coal,(sign>0?.152:.446)+.447*f);
      if(y>.4)tint.lerp(ridge,.348*y);
      r.point(x*w,base[1]+h-curve+sign*.004,base[2]+z,tint);
    });
  }
  for(const s of [-1,1])if(!p.humming){
    const x=s*width*.778;
    r.stud(x,base[1]+width*.509,base[2]+length*.28,.012,.012,.026,ink,9,5);
  }
  r.finish(batch);
}

function headShape(p){
  return {z:p.owl?.434:.506,y:p.owl?1.832:p.humming?1.932:1.815,
    w:p.owl?.426:p.small?.214:p.raptor?.318:.272,
    h:p.owl?.396:p.small?.213:.273,d:p.owl?.374:p.small?.242:.302};
}
function facePoint(p,a,b,h=0){
  const head=headShape(p);
  return [(head.w+h)*Math.sin(a)*Math.cos(b),head.y+(head.h+h)*Math.sin(b),
    head.z+(head.d+h)*Math.cos(a)*Math.cos(b)];
}
function eyeFrame(p,s){
  const angle=(p.owl?.412:p.humming?1.153:p.raptor?.64:.814)*s;
  const origin=facePoint(p,angle,.117,p.owl?.061:.018);
  const size=p.owl?.119:p.small?.048:p.raptor?.064:.061;
  const point=(u,v,r)=>[origin[0]+size*(u*Math.cos(angle)+r*Math.sin(angle)),
    origin[1]+size*v,origin[2]+size*(r*Math.cos(angle)-u*Math.sin(angle))];
  return {point,size};
}

function eyes(p,closed=0){
  const r=new Relief(),jet=colour('#120f1d');
  const light=p.raven?'#9cabc2':p.raptor?'#cec6a4':p.humming?'#a78265':'#ffbe49';
  const iris=colour(light),moss=colour(p.raven?'#414065':p.raptor?'#676567':'#813b1d');
  for(const s of [-1,1]){
    const {point,size}=eyeFrame(p,s);
    const at=(x,y,d)=>point(x,y*(1-.986*closed)+s*x*(p.owl?.137:.066)-closed*.085,d-.32*closed);
    const pupil=p.owl?.524:p.raptor?.462:.647;
    const rings=[.001,pupil*.86,pupil,pupil+.032,pupil+.078,.78,.88,.927,1,1.121];
    r.rows(rings.length-1,48,(v,u,a)=>{
      const i=Math.round((rings.length-1)*v),rad=rings[i],x=rad*Math.cos(a),y=-rad*Math.sin(a);
      const f=.48+.17*Math.sin(a*13.2)+.13*Math.cos(36*a)+.19*Math.sin(21*a-rad*2);
      const tone=i<3||i>=7?jet.clone():iris.clone().lerp(moss,i===3?.056:i===6?.83:f);
      if(i<3)tone.lerp(colour('#334052'),.133*(1+y));
      r.point(...at(x,y,.421-.342*rad*rad),tone.lerp(jet,closed),.73+.477*(1-y));
    });
    for(const [x,y,w] of [[-.234,.341,.148],[.063,.437,.067],[.37,-.43,.038]]){
      const spot=size*w*(1-.98*closed);
      r.stud(...at(x,y,.441-.337*(x*x+y*y)),spot,spot,spot,'#fff6d4',10,6);
    }
  }
  return r;
}
function eyelids(r,p,s){
  const {point,size}=eyeFrame(p,s);
  for(const d of [-1,1]){
    const row=[];
    for(let i=0;i<=16;i++){
      const a=i*Math.PI/16,x=Math.cos(a),y=Math.sin(a);
      row.push([...point(x*1.112,d*1.027*y+s*.12*x,-.038),size*(.039+(d>0?.154:.082)*y)]);
    }
    r.branch(row,d>0?p.deep:p.rim,16,6);
  }
}
function head(b,part,p){
  const h=headShape(p),fan=new Plumage(),r=new Relief();
  b.ball([0,h.y,h.z],[h.w,h.h,h.d],p.owl?p.shade:p.mid);
  b.spans[b.spans.length-1].surface='plumage';
  for(const side of [-1,1]){
    if(p.owl){
      // Two deep radial discs, fringed by a paler facial ruff.
      b.ball([side*.178,h.y,.714],[.232,.248,.084],p.deep);
      for(let row=0;row<2;row++)for(let j=0;j<31;j++){
        const a=tau*(j+row*.43)/31,x=Math.cos(a),y=Math.sin(a);
        if(x<-.88&&row===0)continue;
        const light=p.rim.clone().lerp(p.tip,.34+.18*y);
        const base=row?p.shade:p.deep;
        const u=row?.112:.143;
        const v=row?.186:.229;
        fan.feather([side*(.172+u*x),h.y+.031+u*y,.800+.012*row],
          [side*(.181+v*x),h.y-.04+(v+.036)*y,.697+.083*row-.045*x],
          row?.031:.045,[side*.233,0,1],base,light,.016*Math.sin(a*3),.56);
      }
      for(let i=0;i<9;i++){
        const f=i/8;
        fan.feather([side*(.17+.022*i),h.y+.161,.666-.05*f],
          [side*(.553-.144*f),h.y+.552-.23*f,.237+.145*f],.061,
          [side*.28,.38,1],i%3?p.shade:p.deep,i%2?p.rim:p.mid,side*.048,.6,true);
      }
    }
    const {point}=eyeFrame(p,side);
    for(let j=0;j<(p.owl?10:6);j++){
      const f=j/(p.owl?9:5);
      const start=point(side*(-1.055+f*.483),.439+f*.426,.083);
      const end=point(side*(1.28+f*1.08),.845+1.413*f,-.896-f*.771);
      fan.feather(start,end,p.owl?.048:.025,[.378*side,0,1],p.deep,
        j%3?p.rim:p.tip,-side*.01,.32);
    }
    eyelids(r,p,side);
    for(let j=0;j<14;j++){
      const f=j/13,a=side*(.13+1.036*f);
      const start=facePoint(p,a,-.194,.001);
      const end=facePoint(p,a+side*.28,-.916-.144*Math.sin(f*6.2),.058);
      fan.feather(start,end,p.owl?.054:.039,[side*f,-.38,.77],
        p.copper?p.chest:p.mid,p.rim,0,.57);
    }
  }
  // Crowns and napes follow the skull, clear of the two eyes.
  for(let j=0;j<19;j++)for(let i=0;i<3;i++){
    const a=(j-9+.49*(i%2))*.182;
    const start=facePoint(p,a,.559+i*.233,-.017);
    const end=facePoint(p,a*1.24,1.18+i*.245,.042);
    end[2]-=.086;
    fan.feather(start,end,p.owl?.059:.043,[0,1,.32],p.shade,p.mid,.008);
  }
  fan.finish(b);r.finish(b);
  eyes(p).finish(part('bird-eyes',1,origin,'eye'));
  bill(b,p,[0,h.y-.016,h.z+h.d-.037]);
}


// The roses in 2025-028 sit beneath a pair of fork-tailed birds.
function secondSwallow(batch,p){
  const frame=new Relief(),fan=new Plumage();
  frame.stud(0,-.062,0,.151,.174,.416,p.shade,15,12);
  frame.stud(0,.052,.263,.128,.127,.156,p.mid,15,10);
  frame.branch([[0,.054,.351,.057],[0,.035,.476,.026],
    [0,.016,.499,.001]],p.deep,10,7);
  for(const side of [-1,1]){
    frame.stud(side*.092,.074,.363,.029,.027,.029,ink,9,7);
    frame.stud(side*.101,.083,.383,.005,.006,.007,cream);
    frame.branch([[side*.052,.021,.07,.062],[side*.389,.183,.015,.068],
      [side*.621,.247,-.045,.051],[side*1.224,.417,-.427,.003]],p.shade,23,8);
    for(let i=0;i<12;i++){
      const t=i/11,x=.082+.526*t;
      fan.feather([side*x,.029+.212*t,.044-.082*t],
        [side*(.204+.993*t),-.226+.55*t*t,-.276-.288*t],.066,
        [0,-.712,.706],i%2?p.shade:p.deep,p.mid,side*.032,.18);
    }
    for(let j=0;j<4;j++){
      const t=j/3;
      fan.feather([.044*side,-.102,-.264],
        [side*(.031+.261*t),-.262-.123*t,-.571-.451*t*t],.051,
        [0,1,-.316],p.shade,p.mid,side*.032,.13,true);
    }
  }
  frame.finish(batch);fan.finish(batch);
}
export function rigSwallow(mesh){
  const base=mesh.geometry.attributes.position.array;
  rigFlex(mesh,sign=>{
    const positions=base.slice();
    for(let i=0;i<base.length;i+=3){
      if(base[i+2]<-.6)continue;
      const x=Math.abs(base[i]),y=base[i+1],t=smooth(x,.119,.495);
      const a=sign*t*.613,arm=x-.098;
      positions[i]=Math.sign(base[i])*(.098+arm*Math.cos(a)-y*Math.sin(a));
      positions[i+1]=arm*Math.sin(a)+y*Math.cos(a);
    }
    return {positions};
  });
}
export function swallowBeat(mesh,t,y){
  const glide=.264+.736*smooth(Math.sin(t*.849-.14),-.71,.332);
  mesh.position.y=y+.144*Math.sin(2.21*t);
  mesh.rotation.z=-.16+.057*Math.cos(1.33*t);
  mesh.rotation.y=-.368+.158*Math.sin(1.643*t);
  mesh.rotation.x=-.234+.058*Math.cos(5.117*t);
  flex(mesh,glide*Math.sin(t*10.158+.967));
}

export function woodlandBird(b,part,code,variant){
  const p=species(code,variant);
  breast(b,p);
  if(p.swallow)secondSwallow(part('swallow',-1,[-2.817,2.921,-.292]),p);
  if(p.name==='ink-bird')featherCircle(b,p);
  else talons(b,p);
  for(const s of [-1,1])pinion(part('pinion',s,[s*.191,1.724,0]),s,p);
  head(b,part,p);
}

// Bend only beyond the wrist. Both extreme poses use the same index buffer,
// so the shafts, stripes and normals travel with the primaries in the air.
export function rigPinion(mesh,s){
  const src=mesh.geometry.attributes.position.array;
  rigFlex(mesh,sign=>{
    const out=src.slice();
    for(let j=0;j<src.length;j+=3){
      const x=s*src[j],y=src[j+1],z=src[j+2];
      const influence=smooth(x,.40,1.45);
      if(influence===0)continue;
      const a=sign*influence*.429,d=x-.516;
      out[j]=s*(.516+d*Math.cos(a)-y*Math.sin(a));
      out[j+1]=d*Math.sin(a)+y*Math.cos(a)+.098*sign*z*influence;
      out[j+2]=z-.084*influence*Math.abs(sign);
    }
    return {positions:out};
  });
}
export function flyWing(obj,s,code,id,t){
  const swift=id==='wix-upload-2025-028',humming=id==='wix-upload-2024-014';
  const speed=humming?20.8:swift?10.96:code==='owl'?3.43:code==='raptor'?3.18:5.79;
  const glide=humming?1:.23+.77*smooth(Math.sin(t*.896+.56),-.85,.325);
  const phase=speed*t+.232*Math.sin(1.207*t);
  const lift=(Math.sin(phase)-.115*Math.cos(2*phase))*glide;
  obj.rotation.z=s*(lift*(humming?.57:swift?.592:.416)-.041);
  obj.rotation.x=-.079+.132*Math.cos(phase-.295)*glide;
  obj.rotation.y=s*(.048+.12*(1-glide)+.068*Math.cos(phase)*glide);
  flex(obj,-.765*glide*Math.cos(phase-.129));
}

export function rigBirdEyes(mesh,code,variant){
  const p=species(code,variant);
  rigFlex(mesh,sign=>eyes(p,sign>0?1:0));
}
export function blinkBird(mesh,t){
  const phase=t+Math.sin(t*.734)*.327;
  const d=Math.abs(phase-4.687*Math.round(phase/4.687));
  flex(mesh,1-smooth(d,.022,.143));
}
