import * as THREE from 'three';
import { Brush, cornea } from './wild-coat.js?v=1';

// The portrait faces +X. Work in the same coordinates for the skin, hair,
// eyes and fingers. The two halves differ slightly around the brow and jaw.
const tau=2*Math.PI,zero=[0,0,0],unit=[1,1,1];
const sat=x=>Math.max(0,Math.min(1,x));
const smooth=THREE.MathUtils.smoothstep;
const mix=THREE.MathUtils.lerp;
const hue=c=>new THREE.Color(c);
const sq=x=>x*x,gauss=(x,w)=>Math.exp(-sq(x/w)),broad=(x,w)=>Math.exp(-sq(sq(x/w)));
const vector=(x,y,z)=>new THREE.Vector3(x,y,z);
const charcoal=hue('#171a23'),graphite=hue('#353944'),ash=hue('#717886'),steel=hue('#b4bbc6');
const warm=hue('#6c5d5d'),skin=hue('#484049'),crease=hue('#231e29'),black=hue('#12111a');
function random(seed){
  return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
}

class Surface{
  constructor(){this.p=[];this.ix=[];this.c=[];}
  vertex(x,y,z,color,value=1){
    this.p.push(x,y,z);
    this.c.push(color.r*value,color.g*value,color.b*value);
  }
  // Normals point along the cross product of the row and column tangents.
  grid(n,m,point,loop=true,reverse=false){
    const first=this.p.length/3,cols=loop?m:m+1;
    for(let i=0;i<=n;i++)for(let j=0;j<cols;j++){
      point(i/n,j/m);
      if(i===n||j===m)continue;
      const k=first+i*cols+j,l=first+i*cols+(j+1)%cols;
      if(reverse)this.ix.push(k,l,l+cols,k,l+cols,k+cols);
      else this.ix.push(k,k+cols,l+cols,k,l+cols,l);
    }
  }
  bake(b){
    if(!this.p.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setIndex(this.ix);g.computeVertexNormals();g.userData.constantTint=true;
    if(this.normals){
      // Blend each lock into the surrounding coat, including the tips.
      const attr=g.attributes.normal,normal=vector(),root=vector();
      for(let i=0;i<attr.count;i++){
        root.fromArray(this.normals,Math.floor(i/5)*3);
        normal.fromBufferAttribute(attr,i).lerp(root,.82).normalize();
        attr.setXYZ(i,normal.x,normal.y,normal.z);
      }
    }
    const start=b.colors.length;
    b.add(g,zero,unit,0xffffff);
    for(let i=0;i<this.c.length;i++)b.colors[start+i]=this.c[i];
    return g;
  }
}

// Smooth station interpolation permits a wide zygoma and a narrower jaw.
// The last four components are depth centre, depth, width, lateral centre.
function contour(stations,y,out){
  let k=0;
  while(k+2<stations.length&&y>stations[k+1][0])k++;
  const a=stations[Math.max(0,k-1)],b=stations[k],c=stations[k+1],d=stations[Math.min(stations.length-1,k+2)];
  const h=c[0]-b[0],t=sat((y-b[0])/h),p=t*t*(3-2*t);
  for(let j=1;j<=4;j++){
    const x=b[j]||0,z=c[j]||0;
    out[j-1]=mix(x,z,p)+h*t*(1-t)*((1-t)*(z-(a[j]||0))/(c[0]-a[0])-t*((d[j]||0)-x)/(d[0]-b[0]));
  }
  return out;
}

function stroke(buffer,points,color,sides=7,steps=11){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>vector(p[0],p[1],p[2])));
  const sizes=points.map(p=>p[3]);
  const center=vector(),dir=vector(),left=vector(),up=vector(),p=vector();
  let prev=-1,r=0;
  buffer.grid(steps,sides,(t,u)=>{
    if(t!==prev){
      curve.getPoint(t,center);curve.getTangent(t,dir);
      if(prev<0){
        left.set(-dir.y,dir.x,0);
        if(left.lengthSq()<.001)left.set(0,1,0);
      }
      up.crossVectors(dir,left).normalize();left.crossVectors(up,dir).normalize();
      const f=t*(sizes.length-1),i=Math.min(sizes.length-2,Math.floor(f));
      r=mix(sizes[i],sizes[i+1],f-i);prev=t;
    }
    p.copy(center).addScaledVector(left,Math.cos(u*tau)*r).addScaledVector(up,Math.sin(u*tau)*r);
    buffer.vertex(p.x,p.y,p.z,color,.85+.12*Math.sin(u*tau));
  },true,true);
}

const skull=[
  [-1.03,.823,.008,.009],[-.97,.812,.174,.243],[-.82,.761,.316,.371],
  [-.61,.705,.417,.482],[-.38,.636,.46,.584],[-.08,.58,.502,.622],
  [.19,.546,.517,.614],[.42,.512,.536,.598],[.72,.438,.53,.531],
  [.96,.372,.418,.415],[1.135,.319,.234,.239],[1.208,.29,.007,.011]
];
const axisY=2.317,yUnit=.687,width=.58;
const lip=(q,s)=>-.676-.061*sq(q/.55)+.009*q*s+.006*Math.sin(11*q+1.12*s)*smooth(q,0,.116);
const arc=(q,s)=>.178+.318*q+.036*Math.sin(5.6*q)+s*.012*smooth(q,0,.156);
const opening=q=>.118+.232*(q-.401);
const lightSkin=hue('#786663'),slate=hue('#48434b');
const faceRing=[];
function front(x,z,v,shade){
  const u=z/width,q=Math.abs(u),s=u<0?-1:1;
  const eye=opening(q)+s*.013;
  const glabella=gauss(q,.126)*gauss(v-.213,.22);
  const ridge=arc(q,s),brow=gauss(v-ridge,.142)*broad(q,.75);
  const socket=gauss(v-eye,.144)*gauss(q-.393,.24);
  const bone=gauss(v+.14,.27)*gauss(q-.663,.20);
  const muzzle=broad(q,.633)*broad(v+.481,.354);
  const jaw=gauss(q,.548)*gauss(v+.779,.172);
  const cheek=gauss(q-.461,.247)*gauss(v+.425,.229);
  const bridge=gauss(q,.221)*gauss(v+.043,.311);
  const tip=broad(q,.218)*gauss(v+.323,.199);
  const wing=gauss(q-.295,.15)*gauss(v+.342,.164);
  const naris=gauss(q-.196,.097)*gauss(v+.406-(q-.19)*.327,.058);
  const channel=gauss(q,.034)*gauss(v+.49,.112);
  const mouth=v-lip(q,s),creaseLip=broad(q,.647)*gauss(mouth,.021);
  const lower=gauss(mouth+.063,.056)*broad(q,.582);
  const upper=gauss(mouth-.056,.054)*broad(q,.59);
  const fold=gauss(q-.36+.61*(v+.25)-.022*s,.021)*broad(v+.361,.272);
  const under=q>.11?Math.sqrt(sq((q-.415)/.318)+sq((v-.106-.1*(q-.4))/.173)):0;
  const eyeFolds=clampEyes(v,q,under);
  const line=v-(.352+.291*q+.025*Math.cos(q*12+.69)+s*.009);
  const worry=(gauss(line,.018)+.65*gauss(line-.089,.019)+.36*gauss(line-.169,.017))*broad(q,.647);
  const knot=gauss(q-.091-.189*(v-.351),.026)*gauss(v-.314,.149);
  const cheekLine=(gauss(q-.435+.487*(v+.279)+.02*s,.026)
    +.711*gauss(q-.557+.388*(v+.291)+.017*Math.cos(16*v),.038))*broad(v+.4,.309);
  const roll=gauss(v+.181+.12*Math.sin(6.81*q-.76),.037)*broad(q,.483);
  const creaseNose=gauss(v+.143+.092*Math.sin(q*7-.55),.015)*broad(q,.36);
  const corner=gauss(q-.616,.055)*gauss(mouth,.071);
  const furrow=.025*fold+.021*eyeFolds+.029*worry+.038*knot+.023*creaseNose+.021*cheekLine;
  const d=.143*brow+.037*glabella-.103*socket+.064*bone+.149*muzzle+
    .123*jaw+.053*cheek+.079*bridge+.119*tip+.127*wing+.025*roll-.078*naris-.012*channel-
    .026*creaseLip+.027*lower+.009*upper-.032*corner-furrow;
  if(shade){
    const hide=smooth(q,.584,.809)+smooth(v,.564,.89);
    shade.copy(skin).lerp(lightSkin,sat(.131+.51*brow+.204*cheek+.21*bridge+.29*bone+.318*lower+.14*jaw+.164*roll));
    shade.lerp(slate,sat(.66*wing+.54*tip));
    shade.lerp(crease,sat(.79*socket+.37*corner+.39*channel+.29*upper+furrow*14));
    shade.lerp(black,sat(1.24*naris+.9*creaseLip));
    shade.lerp(graphite,sat(hide));
    shade.multiplyScalar(.92+.043*Math.cos(39*q+11*v)+.051*Math.sin(17*v+13*u));
  }
  return x+d;
}
function clampEyes(v,q,a){
  if(v>.113||q<.12||q>.81)return 0;
  return (gauss(a-1.05,.088)+.87*gauss(a-1.39,.093)+.55*gauss(a-1.73,.093))*smooth(q,.12,.22)*(1-smooth(q,.63,.81));
}
function facePoint(u,v,lift=0){
  const [mid,r,w]=contour(skull,v,faceRing),z=width*u;
  const base=mid+r*Math.sqrt(Math.max(0,1-sq(z/w)));
  return [front(base,z,v)+lift,axisY+v*yUnit,z];
}
function head(b){
  const s=new Surface(),c=skin.clone(),back=graphite.clone();
  let prev=-1;
  s.grid(116,142,(t,u)=>{
    const v=mix(-1.03,1.208,t);
    if(t!==prev){contour(skull,v,faceRing);prev=t;}
    const [mid,r,w]=faceRing;
    // Spend most of the samples around the eyes, nose and mouth.
    const k=u-.5,a=tau*k*(.44+2.24*k*k),cs=Math.cos(a),z=w*Math.sin(a);
    let x=mid+r*cs;
    if(cs>0){
      const lift=front(x,z,v,c);
      const influence=smooth(cs,0,.47);
      x=mix(x,lift,influence);
      c.lerp(back,1-influence);
    }else c.copy(back);
    s.vertex(x,axisY+v*yUnit,z,c);
  });
  return s.bake(b);
}

// The almond-shaped corneas follow the recessed orbital surface. Lid margins
// and reflections use the same parameterization, including the lifted corner.
function features(b,glass){
  const s=new Surface(),tone=skin.clone();
  function trace(points,side,color,n=15){
    stroke(s,points.map(([u,v,x,r])=>[...facePoint(side*u,v,x),r]),color,7,n);
  }
  for(const side of [-1,1]){
    function eye(u,t){
      const q=.397+.176*u,a=opening(q)+side*.013;
      const h=Math.pow(Math.max(0,1-u*u),.69);
      const v=a+h*(t<0?.075:.068)*t;
      return [q,v,.021+.083*h*(1-.63*t*t)];
    }
    cornea(glass,side,(u,t)=>{
      const [q,v,x]=eye(u,t),dx=(q-.377)*width,dy=(v-.122-side*.013)*yUnit;
      return [...facePoint(side*q,v,x),dx/.054,dy/.054];
    },'#935c31',.587,side<0);
    for(const high of [1,-1]){
      const edge=[],lid=[];
      for(let j=0;j<=10;j++){
        const k=j/5-1,[q,v,x]=eye(k,high),thick=Math.sin(Math.PI*j/10);
        edge.push([q,v,x+.002,.003+.008*thick]);
        lid.push([q,v+high*.022,x-.001,.006+(high>0?.021:.012)*thick]);
      }
      trace(edge,side,black,27);trace(lid,side,high>0?graphite:warm,27);
    }
    // Folds are sculpted into the skin. Restrict the darkest creases to
    // the inner corners so they do not read as black rings around the eyes.
    trace([[.116,.093,-.002,.0005],[.189,.047,.001,.004],[.255,.025,.002,.004],
      [.334,.001,-.002,.001]],side,crease);
    // Fine lines curve around the eye, up the compressed bridge and
    // across the muzzle. Fade them into the skin at both ends.
    const lines=[
      [[.108,.054],[.273,-.042],[.427,-.053],[.555,.004],[.701,.124]],
      [[.253,-.096],[.368,-.117],[.478,-.103],[.578,-.048],[.676,.049]],
      [[.054,.148],[.11,.264],[.094,.328],[.136,.424]],
      [[.057,-.142],[.16,-.173],[.236,-.217],[.34,-.234],[.438,-.302]],
      [[.202,-.201],[.346,-.194],[.432,-.27],[.532,-.405],[.592,-.57]],
      [[.289,-.417],[.371,-.503],[.451,-.624],[.531,-.692]],
      [[.059,.341],[.19,.409],[.341,.437],[.571,.512],[.723,.566]]
    ];
    for(let k=0;k<lines.length;k++){
      const path=lines[k].map(([q,v],j)=>[q,v+.006*side*Math.sin(q*13),.002,
        .00036+(k<3?.0044:.0054)*Math.sin(j*Math.PI/(lines[k].length-1))]);
      trace(path,side,k===0||k===3?crease:slate,19);
      trace(path.map(([q,v,x,w])=>[q,v-.018,x,w*.77]),side,warm,18);
    }
    // Nostril lumens lie inside the nose wings rather than floating in front.
    s.grid(10,25,(r,t)=>{
      const u0=Math.cos(t*tau)*r,v0=Math.sin(t*tau)*r;
      const a=.197+.104*u0-.013*v0,dy=.059*v0+.034*u0+.014*(1-u0*u0);
      tone.copy(black).lerp(crease,.60*r*r);
      s.vertex(...facePoint(a*side,-.403+dy,.011),tone);
    },true,side>0);
    trace([[.098,-.41,.007,.002],[.131,-.359,.013,.011],[.213,-.312,.013,.016],
      [.302,-.322,.016,.012],[.322,-.369,.009,.005],[.302,-.397,.005,.001]],side,warm);
    trace([[.074,-.45,.002,.001],[.166,-.41,.008,.007],[.268,-.375,.012,.005],[.305,-.374,.003,.001]],side,crease);
    const seam=[],lower=[];
    for(let j=0;j<=9;j++){
      const q=j*.071,v=lip(q,side);
      seam.push([q,v,.011-.010*sq(j/9),.006+.003*Math.sin(j*.45)]);
      lower.push([q,v-.045,.001,.010-.00097*j]);
    }
    trace(seam,side,black,24);trace(lower,side,warm,24);
    // Ears tuck into the line between temple and cheek.
    b.ball([.399,2.316,side*.554],[.116,.171,.074],skin,[.10*side,.16*side,.15]);
    b.ball([.417,2.333,side*.588],[.084,.122,.05],crease);
    stroke(s,[[.343,2.223,side*.595,.006],[.301,2.351,side*.589,.018],
      [.369,2.454,side*.59,.026],[.467,2.427,side*.598,.023],[.499,2.31,side*.589,.009]],warm);
    stroke(s,[[.418,2.234,side*.61,.008],[.39,2.299,side*.633,.019],[.43,2.385,side*.616,.006]],skin);
  }
  s.bake(b);
}

// Build short, curved tapered locks rooted in the actual skin surface.
// They share the parent batch and the limbs' deformation weights.
function groom(b,g,region,count,seed){
  const rng=random(seed),p=g.attributes.position,n=g.attributes.normal;
  const hair=new Surface(),root=vector(),normal=vector(),d=vector(),f=vector(),m=vector(),a=vector(),tip=vector();
  const tone=graphite.clone(),hi=ash.clone();
  hair.normals=[];
  const uv=[],rank=[];
  let made=0;
  for(let j=0;j<count*6&&made<count;j++){
    const k=Math.floor(rng()*p.count);
    root.fromBufferAttribute(p,k);normal.fromBufferAttribute(n,k);
    const {x,y,z}=root;
    if(normal.lengthSq()<.5)continue;
    const s=z>0?1:-1,q=Math.abs(z)/width,v=(y-axisY)/yUnit;
    let length=.08,gray=.07,base=.009;
    if(region==='head'){
      if(v<-.942||v>1.178)continue;
      const edge=.656+.064*Math.sin(12*v+4*q)+.053*rng();
      const beard=clampBeard(v,q,x);
      if(x>.638&&q<edge&&v<.511+.245*rng()&&!beard)continue;
      const side=v<.48&&q>.67;
      const crest=v>.6;
      length=(side?.132:crest?.089:.074)*(.60+.85*rng());
      d.set(crest?-.87:-.37,crest?.63:-1,side?s*.173:s*.36);
      if(beard){d.set(-.34,-1,-s*.28);length*=.87;}
      base=side?.014:.009;
      gray=.088+.08*gauss(v-.71,.49);
    }else if(region==='body'){
      if(y>2.54&&x>.228||y>1.72&&x>.35&&Math.abs(z)<.47)continue;
      if(x>.19&&y<2.12&&Math.abs(z)<.43&&rng()<.89)continue;
      d.set(-.57,-1,s*.24);
      gray=.095+.566*gauss(y-1.79,.58)*smooth(-x,.09,.86);
      length=.089+.064*rng();base=.015;
    }else{
      const arm=region==='arm';
      if(y<(arm?.33:.258)||arm&&y>2.45)continue;
      d.set(arm?-.23:.08,-1,s*.15);
      gray=.078+.17*gauss(y-1.83,.43);
      length=(arm?.073:.055)*(.64+1.1*rng());base=arm?.011:.009;
    }
    d.addScaledVector(normal,-d.dot(normal));
    d.x+=(rng()-.5)*.37;d.y+=(rng()-.5)*.25;d.z+=(rng()-.5)*.36;
    if(d.lengthSq()<.003)continue;
    d.normalize();
    f.crossVectors(normal,d).normalize();
    const w=base*(.25+.74*rng()),lift=length*(.123+.168*rng());
    root.addScaledVector(f,(rng()-.5)*.021).addScaledVector(normal,-.006);
    m.copy(root).addScaledVector(d,.51*length).addScaledVector(normal,lift*.925);
    tip.copy(root).addScaledVector(d,length).addScaledVector(normal,lift).addScaledVector(f,(rng()-.5)*.035);
    tone.copy(charcoal).lerp(ash,sat(gray+rng()*.21-.14));
    if(rng()<.037)tone.lerp(steel,.098);
    hi.copy(tone).multiplyScalar(1.03+rng()*.42);
    hair.normals.push(normal.x,normal.y,normal.z);
    const start=hair.p.length/3;
    const emit=(p,s,c,l)=>{a.copy(p).addScaledVector(f,s);hair.vertex(a.x,a.y,a.z,c,l);};
    emit(root,-w,tone,.61);emit(root,w,tone,.73);
    emit(m,-w*.68,tone,.84);emit(m,w*.68,hi,.93);
    emit(tip,0,hi,1);
    const ax=.091+(made*.216743%1)*.81,ay=.071+(made*.83617%1)*.40;
    const level=made%3===0?0:1+Math.floor((made*.61803%1)*24);
    for(let k=0;k<5;k++){
      uv.push(ax+(k===4?0:k%2?.055:-.055),ay+(k===4?.357:k>1?.164:0),1);
      rank.push(level);
    }
    hair.ix.push(start,start+2,start+1,start+1,start+2,start+3,start+2,start+4,start+3);
    made++;
  }
  hair.bake(b);
  b.spans[b.spans.length-1].guard={uv,rank};
}
function clampBeard(v,q,x){
  return v<-.794+.151*q&&x>.731;
}
// Fur changes direction at the temporal ridge. Brow hairs curve out to
// the temples, the cheek fans sweep down, and the goatee curls inward.
function brows(b){
  const brush=new Brush(),rnd=random(51389),n=vector(),c=charcoal.clone();
  for(const side of [-1,1]){
    function lock(q,v,du,dv,lift,w,grey,layer){
      const root=vector(...facePoint(side*q,v,-.004));
      const m=vector(...facePoint(side*(q+du*.53),v+.42*dv,.67*lift));
      const end=vector(...facePoint(side*(q+du),v+dv,lift));
      n.set(1,.31*(v+.18),side*q*.741).normalize();
      c.copy(charcoal).lerp(ash,sat(grey+.19*rnd()-.065));
      if(rnd()<.061)c.lerp(steel,.10);
      brush.add(root,m,end,n,w,c,3,layer,.183);
    }
    for(let i=0;i<194;i++){
      const q=.074+.628*rnd(),v=arc(q,side)+.041+.106*rnd()**1.43;
      lock(q,v,.04+.095*rnd(),.025+.069*rnd()-.097*q,
        .003+.007*rnd(),.0018+.00241*rnd(),.155,1+(i%24));
    }
    for(let i=0;i<398;i++){
      const v=.386-1.05*rnd(),q=.537+.248*rnd()+.036*Math.sin(9*v);
      if(v>-.044&&q<.597)continue;
      const length=.078+.173*rnd(),turn=.11+.061*rnd();
      lock(q,v,turn,-length,.013+.04*rnd(),.0036+.007*rnd(),.076+.174*q,i%3?1+(i%24):0);
    }
    for(let i=0;i<356;i++){
      const q=.446*rnd(),v=.524+.305*rnd()+.083*Math.cos(q*13);
      lock(q,v,.04+.124*rnd(),.132+.095*rnd(),.024+.016*rnd(),.003+.004*rnd(),.192+.126*rnd(),1+i%24);
    }
    for(let i=0;i<212;i++){
      const q=rnd()*.474,v=-.78-.073*rnd()-.054*sq(q/.41);
      lock(q,v,-q*(.059+.12*rnd()),-.082-.052*rnd(),.046+.067*rnd(),
        .0042+.00572*rnd(),.117+.238*rnd(),i%4?1+(i%24):0);
    }
  }
  brush.finish(b);
}
const torso=[
  [.688,-.54,.021,.044],[.772,-.507,.348,.347],[.919,-.422,.506,.444],
  [1.12,-.338,.631,.469],[1.381,-.251,.682,.513],[1.62,-.196,.738,.654],
  [1.819,-.125,.766,.807],[2.018,-.091,.735,.894],[2.208,-.083,.679,.846],
  [2.373,-.109,.581,.725],[2.53,-.106,.457,.529],[2.643,-.065,.341,.343],
  [2.736,-.014,.061,.063]
];
const armProfile=[
  [.102,1.073,.072,.051,.892],[.211,1.054,.212,.181,.909],[.339,.96,.201,.169,.946],
  [.50,.882,.21,.183,.975],[.74,.739,.236,.204,1.016],[.955,.565,.26,.235,1.046],
  [1.135,.387,.28,.238,1.064],[1.27,.236,.262,.244,1.06],[1.436,.185,.279,.251,1.017],
  [1.673,.174,.343,.31,.965],[1.878,.144,.405,.362,.891],[2.082,.096,.42,.399,.796],
  [2.238,.073,.34,.354,.714],[2.366,.05,.212,.217,.681],[2.425,.029,.029,.039,.631]
];
const legProfile=[
  [.118,-.639,.14,.117,.470],[.257,-.693,.177,.129,.479],[.433,-.682,.211,.164,.509],
  [.615,-.567,.229,.181,.544],[.749,-.43,.24,.212,.57],[.898,-.426,.292,.225,.583],
  [1.088,-.528,.344,.24,.518],[1.258,-.614,.327,.247,.432],[1.417,-.62,.245,.181,.362],
  [1.553,-.586,.083,.042,.293]
];
function volume(b,profile,side,kind){
  const torso=kind==='body',arm=kind==='arm',form=new Surface(),tint=hue(0),at=[];
  form.grid(torso?47:38,torso?61:35,(t,u)=>{
    const y=mix(profile[0][0],profile[profile.length-1][0],t);
    const [cx,rx,rz,cz]=contour(profile,y,at);
    const a=u*tau,c=Math.cos(a),v=Math.sin(a);
    const z=cz*side+v*rz;
    const furrow=.029*Math.sin(a*5+y*5)+.016*Math.cos(a*7-y*3.7);
    let x=cx+c*rx*(1+furrow);
    if(torso){
      const mid=gauss(z,.047)*gauss(y-1.769,.37);
      const pec=broad(Math.abs(z)-.386,.343)*gauss(y-1.834-.066*Math.abs(z),.219);
      const rib=gauss(y-1.593-.156*Math.abs(z),.044)*gauss(z,.605);
      if(c>0)x+=.109*pec-.026*mid-.018*rib;
      const silver=.647*gauss(y-1.742,.587)*smooth(-x,.16,.95);
      tint.copy(graphite).lerp(ash,silver);
      if(c>0)tint.lerp(skin,.64*pec+.33*gauss(z,.35)).lerp(crease,.53*mid+.43*rib);
      tint.multiplyScalar(.89-.15*gauss(y-1.72,.47)*c);
    }else{
      const hand=1-smooth(y,.268,.461);
      tint.copy(charcoal).lerp(graphite,.64+.2*Math.cos(a*3-y*2));
      tint.lerp(ash,.176*gauss(y-2.046,.368));
      tint.lerp(skin,hand);
      tint.multiplyScalar(.94+.076*Math.sin(11*a+y*5)+.071*Math.cos(7*a-y*11));
      if(arm)x+=.026*gauss(y-1.58,.286)*Math.cos(a*2.75);
    }
    form.vertex(x,y,z,tint);
  });
  return form.bake(b);
}

function digits(b,side,arm){
  const pads=new Surface(),nail=hue('#3b3438'),pad=hue('#5b5050');
  if(arm){
    b.ball([1.046,.206,.917*side],[.201,.154,.201],pad,[0,.13*side,0]);
    for(let i=0;i<4;i++){
      const at=i-1.5,z=(.914+at*.105)*side,x=1.159-.021*at*at;
      const w=.059-.004*Math.abs(at);
      stroke(pads,[[x-.143,.293,z,w*.67],[x-.01,.244,z,w*1.09],
        [x+.048,.171,z,w],[x+.032,.074,z,w],[x-.028,.054,z,w*.90],
        [x-.079,.099,z,.032]],pad,11,17);
      stroke(pads,[[x+.044,.178,z-.043,.003],[x+.099,.161,z,.005],[x+.051,.158,z+.041,.002]],crease);
      b.ball([x-.059,.107,z],[.056,.04,.037],nail);
    }
    stroke(pads,[[.983,.251,.792*side,.064],[1.042,.185,.685*side,.073],
      [1.14,.14,.704*side,.061],[1.181,.164,.768*side,.019]],skin,10,16);
  }else{
    b.ball([-.554,.119,.476*side],[.309,.126,.177],skin,[0,.115*side,0]);
    for(let i=0;i<4;i++){
      const z=side*(.388+i*.087),length=.012*i;
      const x=-.216-length;
      stroke(pads,[[-.533,.169,z,.054],[-.375,.134,z,.059],[x-.028,.109,z,.05],
        [x,.073,z,.049],[x+.03,.068,z,.015]],pad,9,12);
      b.ball([x+.021,.094,z],[.036,.024,.035],nail,[0,0,-.45]);
    }
    stroke(pads,[[-.633,.115,.395*side,.066],[-.526,.096,.266*side,.071],
      [-.417,.089,.225*side,.065],[-.363,.078,.26*side,.041]],skin,10,13);
  }
  pads.bake(b);
}

export function buildSilverback(body,part,materialFor){
  const face=part('ape-face',1,zero);
  face.material=materialFor('face');
  const cap=head(face);
  features(face,part('ape-face',1,zero,'eye'));
  groom(body,volume(body,torso,0,'body'),'body',2680,4862);
  groom(body,cap,'head',4032,180);
  brows(body);
  for(const side of [-1,1]){
    for(const arm of [false,true]){
      const limb=part(arm?'ape-arm':'ape-leg',side,zero);
      const type=arm?'arm':'leg';
      const g=volume(limb,arm?armProfile:legProfile,side,type);
      groom(limb,g,type,arm?1452:698,713+side*186+(arm?48:0));
      digits(limb,side,arm);
    }
  }
}

// Two shape keys per limb keep the hair roots, nail beds and knuckles
// together while the shoulder and hip remain buried in the moving torso.
export function rigApe(mesh,motion){
  const g=mesh.geometry,p=g.attributes.position;
  const forward=new Float32Array(p.count*3),lift=new Float32Array(p.count*3);
  if(motion==='ape-face'){
    for(let i=0;i<p.count;i++){
      const q=Math.abs(p.getZ(i))/width,side=p.getZ(i)<0?-1:1;
      const a=axisY+yUnit*(opening(q)+.013*side),dy=p.getY(i)-a;
      const inside=1-smooth(Math.abs(q-.397),.16,.224);
      const lid=inside*(1-smooth(Math.abs(dy),.054,.112))*smooth(p.getX(i),.74,.811);
      forward[3*i+1]=-dy*lid*.993;
      forward[3*i]=-lid*.022*gauss(dy,.042);
    }
    g.morphTargetsRelative=true;g.morphAttributes.position=[new THREE.BufferAttribute(forward,3)];
    mesh.updateMorphTargets();
    return;
  }
  const front=motion==='ape-arm';
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),anchor=1-smooth(y,front?.32:.17,front?2.06:1.19);
    const bend=gauss(y-(front?1.20:.703),front?.46:.29);
    forward[3*i]=anchor;
    lift[3*i]=(front?-.106:.119)*bend;
    lift[3*i+1]=anchor*(front?.16:.156);
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new THREE.BufferAttribute(forward,3),new THREE.BufferAttribute(lift,3)];
  // Shapes are expressed per local metre. Keep the neutral portrait's
  // centre while extending its bounds equally for backward and forward steps.
  g.computeBoundingBox();
  g.boundingBox.setFromBufferAttribute(p);
  g.boundingBox.expandByVector(vector(.43,.16,0));
  g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
  mesh.updateMorphTargets();
}

export function poseApe(obj,motion,side,t,state){
  if(motion==='ape-face'){
    const t0=t%9.41;
    obj.morphTargetInfluences[0]=Math.max(gauss(t0-1.83,.083),gauss(t0-6.76,.098),.57*gauss(t0-7.23,.072));
    if(obj.geometry.attributes.eyeDisc)return;
    // Ribcage expansion is small enough to keep knuckles grounded.
    const inhale=Math.sin(1.57*t)*.0063;
    obj.parent.scale.y=obj.parent.scale.x*(1+inhale);
    obj.parent.scale.z=obj.parent.scale.x*(1-.25*inhale);
    return;
  }
  if(!state)return;
  const front=motion==='ape-arm',scale=obj.parent.scale.x;
  const step=1.47*scale;
  const u=state.travelled/step+(side>0?.5:0)+(front?.36:0);
  const cycle=u-Math.floor(u),stance=.583;
  const stride=1.47*stance;
  const swing=cycle<stance?0:(cycle-stance)/(1-stance);
  const fade=1-state.rest;
  const dx=cycle<stance?.5*stride-1.47*cycle:stride*(smooth(swing,0,1)-.5);
  obj.morphTargetInfluences[0]=dx*fade;
  obj.morphTargetInfluences[1]=sq(Math.sin(swing*Math.PI))*fade;
}
