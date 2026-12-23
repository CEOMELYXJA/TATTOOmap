import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

// Bodies, spines, fins and filaments share indexed rings. The dorsal side
// follows the path in XY, including the turn inside a seahorse's tail.
const zero=[0,0,0],unit=[1,1,1],tau=Math.PI*2;
const ink='#242333',pearl='#f4e1bb',midnight='#191927';
const line=(...points)=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
const clamp=x=>Math.max(0,Math.min(x,1));
const lerp=THREE.MathUtils.lerp;
const hue=c=>new THREE.Color(c);

function rings(b,rows,sides,sample,scaled=false){
  const xyz=[],faces=[],paint=[];
  for(let i=0;i<=rows;i++){
    for(let j=0;j<sides;j++){
      const a=j*tau/sides;
      const [x,y,z,c]=sample(i/rows,Math.cos(a),Math.sin(a),a);
      xyz.push(x,y,z);paint.push(c.r,c.g,c.b);
      if(i===rows)continue;
      const k=i*sides+j,n=i*sides+(j+1)%sides;
      faces.push(k,n,n+sides,k,n+sides,k+sides);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setIndex(faces);g.computeVertexNormals();
  g.userData.constantTint=true;
  const first=b.colors.length;
  b.add(g,zero,unit,0xffffff);
  for(let i=0;i<paint.length;i++)b.colors[first+i]=paint[i];
  if(scaled)b.spans[b.spans.length-1].surface='scales';
  return {positions:g.attributes.position.array,normals:g.attributes.normal.array,paint,rows,sides};
}

// Each station is [x,y,z,half-height,half-depth]. A parallel frame keeps
// tubes smooth even where a barb curves out of the side of a face.
function sweep(b,stations,colors,rows=24,sides=10,scaled=false,detail){
  const spine=line(...stations);
  const profile=line(...stations.map(([,,,r,d=r],i)=>[r,d,i]));
  const c0=hue(colors[0]),c1=hue(colors[1]||colors[0]),c2=hue(colors[2]||colors[1]||colors[0]);
  const center=new THREE.Vector3(),tangent=center.clone(),normal=center.clone(),binormal=center.clone(),radius=center.clone();
  const color=c0.clone();
  let prev=-1;
  return rings(b,rows,sides,(t,u,v,a)=>{
    if(t!==prev){
      spine.getPoint(t,center);spine.getTangent(t,tangent);
      if(prev<0){
        normal.set(-tangent.y,tangent.x,0);
        if(normal.lengthSq()<1e-6)normal.set(1,0,0);
      }
      binormal.crossVectors(tangent,normal).normalize();
      normal.crossVectors(binormal,tangent).normalize();
      profile.getPoint(t,radius);prev=t;
    }
    color.copy(c0).lerp(c1,clamp(1-u)).lerp(c2,clamp(-u));
    const r=detail?detail(t,u,v,a,color):1;
    const x=Math.max(.00025,radius.x)*r*u,z=Math.max(.00025,radius.y)*r*v;
    return [center.x+normal.x*x+binormal.x*z,center.y+normal.y*x+binormal.y*z,
      center.z+normal.z*x+binormal.z*z,color];
  },scaled);
}

function taper(b,pts,r,color,tip=.0007,sides=7){
  sweep(b,pts.map((p,i)=>[...p,lerp(r,tip,Math.pow(i/(pts.length-1),1.2))]),
    [color],Math.max(7,pts.length*3),sides);
}

// Fluted double-sided membranes with a scallop between each pair of rays.
// Anchors follow the body rather than radiating from a single flat fan.
// Record a displacement pair on the same geometry as each fin, including
// its filament edges. Both coefficients vanish where the fan meets the fish.
export function finWeights(g,spans){
  if(!spans.some(s=>s.fin))return;
  const p=g.attributes.position,flow=new Float32Array(2*p.count);
  const sample=new THREE.Vector3(),offset=new THREE.Vector3();
  for(let j=0;j<spans.length;j++){
    const span=spans[j];
    if(!span.fin)continue;
    const end=spans[j+1]?.packedStart??p.count,{roots,sign}=span.fin;
    for(let k=span.packedStart;k<end;k++){
      sample.fromBufferAttribute(p,k);
      let d=Infinity;
      for(let i=0;i<roots.length-1;i++){
        const a=roots[i],b=roots[i+1];
        offset.subVectors(b,a);
        const r=clamp(((sample.x-a.x)*offset.x+(sample.y-a.y)*offset.y+(sample.z-a.z)*offset.z)/
          Math.max(1e-9,offset.lengthSq()));
        d=Math.min(d,offset.multiplyScalar(r).add(a).distanceToSquared(sample));
      }
      const reach=Math.min(.131,d*.353),phase=2.19*sample.x+1.47*sample.y+2.111*Math.sqrt(d);
      flow[2*k]=reach*Math.cos(phase)*sign;
      flow[2*k+1]=reach*Math.sin(phase)*sign;
    }
  }
  g.setAttribute('finRipple',new THREE.BufferAttribute(flow,2));
}

function fan(b,base,edge,count,colors,depth=.04){
  const first=b.spans.length;
  const root=line(...base),rim=line(...edge);
  const dark=hue(colors[0]),light=hue(colors[1]),vein=hue(colors[2]);
  const geometry=new THREE.BufferGeometry(),positions=[],tints=[],indices=[];
  const a=new THREE.Vector3(),v=new THREE.Vector3(),p=new THREE.Vector3(),c=dark.clone();
  const n=count*8,h=12;
  const direction=root.getTangent(.5),across=rim.getPoint(.5).sub(root.getPoint(.5));
  const facing=Math.sign(depth*(direction.x*across.y-direction.y*across.x))||1;
  function point(t,u,face){
    const rib=Math.cos(t*tau*count),weight=.5-.5*rib;
    root.getPoint(t,a);rim.getPoint(t,v);
    p.lerpVectors(a,v,u*(1-.14*weight*u*u));
    p.z+=depth*(Math.sin(t*9)*u+.4*rib*Math.sin(Math.PI*u)+face*(.13+.06*rib)*(1.12-.7*u));
    return p;
  }
  for(const side of [1,-1]){
    for(let i=0;i<=n;i++){
      const t=i/n;
      for(let j=0;j<=h;j++){
        const u=j/h,idx=positions.length/3;
        point(t,u,side);positions.push(p.x,p.y,p.z);
        const edgeLight=THREE.MathUtils.smoothstep(u,.809,1);
        const fringe=.5+.5*Math.cos(t*count*tau*2+u*.44);
        c.copy(dark).lerp(light,.86*u).lerp(vein,(i%8===0?.52:.032)*(.65+.35*u)+.21*edgeLight);
        c.multiplyScalar(.786+.21*fringe+.105*Math.sin(23*t+u*14));
        tints.push(c.r,c.g,c.b);
        if(i===n||j===h)continue;
        const next=idx+h+1;
        if(side===facing)indices.push(idx,next,next+1,idx,next+1,idx+1);
        else indices.push(idx,next+1,next,idx,idx+1,next+1);
      }
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.userData.constantTint=true;
  const offset=b.colors.length;b.add(geometry,zero,unit,0xffffff);
  for(let i=0;i<tints.length;i++)b.colors[offset+i]=tints[i];
  const lace=new Relief();
  for(let k=0;k<=count;k++){
    const t=k/count;
    taper(b,[0,.27,.62,1].map(u=>point(t,u,1).toArray()),.009,colors[2],.002,6);
    if(k===count)continue;
    for(const dir of [-1,1]){
      const path=[];
      for(let i=0;i<7;i++){
        const f=i/6,u=.33+.659*f;
        const v=(k+.5+dir*(.475-.263*f))/count;
        const q=point(v,u,1);
        path.push([q.x,q.y,q.z,.0039-.0031*f]);
      }
      lace.branch(path,dir===1?colors[0]:colors[2],7,4);
    }
    const hem=[];
    for(let i=0;i<=8;i++){
      const q=point((k+i/8)/count,1,1);
      hem.push([q.x,q.y,q.z,.0026]);
    }
    lace.branch(hem,colors[2],8,4);
  }
  lace.finish(b);
  const fin={roots:root.getPoints(8),sign:Math.sign(depth)||1};
  for(let i=first;i<b.spans.length;i++)b.spans[i].fin=fin;
}

function eye(b,x,y,z,r,iris,blind=false){
  const fibres=new Relief(),amber=hue(iris),gleam=hue(blind?'#c2bfb0':'#fce799');
  for(const s of [-1,1]){
    const lid=(dx,dy,dz,w,h,k,c)=>b.ball([x+r*dx,y+r*dy,s*(z+r*dz)],[w*r,h*r,k*r],c);
    lid(0,0,0,1.30,1.20,.51,ink);
    lid(.04,0,.13,1.12,1.01,.51,iris);
    // Pigment spokes lie on the curved iris, around a glazed pupil.
    for(let k=0;k<39;k++){
      const tone=k%3===0?gleam:k%2?amber:hue('#614f46');
      const end=.877+.043*Math.sin(k*4.91);
      fibres.rows(3,2,(t,u)=>{
        const a=tau*k/39+.083*(2*u-1)*(1-.58*t)+.087*t;
        const q=.579+(end-.579)*t;
        const d=.153+.51*Math.sqrt(1-q*q);
        fibres.point(x+r*(.04+1.12*q*Math.cos(a)),y+r*1.01*q*Math.sin(a),s*(z+r*d),
          tone,.64+.49*Math.sin(Math.PI*t)+.127*Math.cos(3.2*k));
      },true);
    }
    lid(.065,0,.326,.737,.724,.441,blind?'#ded9cf':midnight);
    lid(-.18,.31,.701,.182,.171,.073,'#fff5d9');
    lid(.365,-.119,.729,.102,.092,.035,'#b6dcdf');
    lid(-.46,.206,.635,.054,.052,.039,'#fcf4d6');
    taper(b,[[-1.28,-.34],[-.94,.84],[.04,1.28],[.83,.98],[1.28,.39]]
      .map(([u,v])=>[x+u*r,y+v*r,s*(z+.08*r)]),r*.20,iris);
  }
  fibres.finish(b);
}

// Two photographs of the fine-line fish show the same anatomy. The shaded
// 2024 piece has a much shorter back, webbing and a few very large fangs.
// Follow the same rings as the body. Sampling its positions and normals
// together keeps the raised rim seated on each tapered cross-section.
function skinField(mesh){
  const {positions,normals,paint,rows,sides}=mesh;
  const p=new THREE.Vector3(),n=p.clone(),c=new THREE.Color();
  return (t,a,lift)=>{
    const u=clamp(t)*rows,v=(a/tau-Math.floor(a/tau))*sides;
    const x=Math.min(rows-1,Math.floor(u)),y=Math.floor(v),fx=u-x,fy=v-y;
    p.set(0,0,0);n.set(0,0,0);c.setRGB(0,0,0);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const k=((x+i)*sides+(y+j)%sides)*3;
      const f=(i?fx:1-fx)*(j?fy:1-fy);
      p.x+=f*positions[k];p.y+=f*positions[k+1];p.z+=f*positions[k+2];
      n.x+=f*normals[k];n.y+=f*normals[k+1];n.z+=f*normals[k+2];
      c.r+=f*paint[k];c.g+=f*paint[k+1];c.b+=f*paint[k+2];
    }
    p.addScaledVector(n.normalize(),lift);
    return {p,c,n};
  };
}

function reefScales(b,mesh,bright){
  const at=skinField(mesh),scales=new Relief();
  const rim=hue(bright?'#a4dbc0':'#cae1cb'),gold=hue(bright?'#e7c357':'#ddac66');
  const rings=13,step=.436/rings;
  for(let row=0;row<rings;row++){
    const t=.15+step*row,n=row<3?16:row<6?20:26;
    for(let j=0;j<n;j++){
      const a=tau*(j+(row%2)*.5)/n;
      const iridescence=.5+.5*Math.cos(2.391*j+row*1.07);
      const stripe=.5+.5*Math.cos(a*3+1.83*t);
      const pale=stripe>.931?gold:rim;
      // The free edge points back towards the tail. Each scale is
      // crimped at its sides with a narrow return into the skin.
      scales.rows(4,6,(v,u)=>{
        const q=u*2-1,width=Math.sqrt(Math.max(.015,1-q*q));
        const x=t+step*(.72-v*(.58+.92*width));
        const lift=[-.004,.002,.006,.009,.001][Math.round(4*v)]*width;
        const {p,c}=at(x,a+q*3.38/n,lift);
        const edge=v===.75,tip=v===1;
        c.lerp(pale,edge?.125+.219*iridescence:tip?.036:.047*iridescence);
        scales.point(p.x,p.y,p.z,c,tip?.54:edge?1.08:.85+.13*v);
      },true);
    }
  }
  // A fine lateral line arcs above the pectoral fin on each flank.
  for(const sign of [-1,1]){
    const path=[];
    for(let j=0;j<=26;j++){
      const t=j/26,{p}=at(.108+.471*t,sign*(1.282-.213*Math.sin(Math.PI*t)),.012);
      path.push([p.x,p.y,p.z,.0019+.0031*Math.sin(Math.PI*t)]);
    }
    scales.branch(path,bright?'#80d9ce':'#e6ba6c',33,5);
  }
  scales.finish(b);
}

function tubercles(b,mesh,spiny){
  const at=skinField(mesh),skin=new Relief();
  const sand=hue(spiny?'#e9baa1':'#cbbfb5'),pit=hue('#493b4b');
  let seed=spiny?606:1023;
  const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<264;i++){
    const t=.153+.571*rnd(),a=tau*rnd(),r=.0038+.0162*rnd()**2;
    const {p,c,n}=at(t,a,.0008);
    if(Math.abs(n.z)<.227)continue;
    c.lerp(i%4?sand:pit,.198+.49*rnd());
    skin.stud(p.x,p.y,p.z,r*1.13,r,r*.591,c,6,4);
  }
  for(const sign of [-1,1]){
    for(let k=0;k<3;k++){
      const path=[];
      for(let j=0;j<=17;j++){
        const t=j/17,a=.75+.411*k+.112*Math.cos(7*t+.707*k);
        const {p}=at(.166+.286*t,a*sign,.004);
        path.push([p.x,p.y,p.z,.001+.0057*Math.sin(Math.PI*t)]);
      }
      skin.branch(path,k===1?pit:sand,20,5);
    }
  }
  skin.finish(b);
}

function angler(b,part,spiny){
  const ridge=spiny?'#3c4055':'#414253',skin=spiny?'#8d7e82':'#8b8992',belly='#ceb29b';
  const colors=[ridge,skin,belly],rib=spiny?'#d9ae99':'#c1b8a8';
  const fluted=[ink,skin,rib];
  const back=spiny?-.59:-.81;
  const flank=sweep(b,[[back-.08,1,.0,.005],[back,1,0,.18,.15],[-.41,.97,0,.37,.28],
    [-.23,.94,0,.48,.38],[-.05,1,0,.5,.39],[.09,1.07,0,.38,.32],
    [.19,1.11,0,.21,.23],[.22,1.13,0,.01,.01]],colors,35,28,true,
    (t,u,v,a,c)=>{
      c.multiplyScalar(.94+.065*Math.cos(38*t+u*5)+.033*Math.sin(13*a+24*t));
      return 1+.012*Math.cos(9*a+9*t);
    });
  tubercles(b,flank,spiny);
  // A concave profile creates a real space between the hinged jaw and the
  // upper palate. The throat sits behind both rows rather than on a side.
  sweep(b,[[-.29,1.21,0,.22,.31],[-.05,1.26,0,.235,.36],[.16,1.29,0,.241,.326],
    [.39,1.29,0,.165,.26],[.59,1.243,0,.102,.19],[.66,1.18,0,.012,.052]],colors,28,23,true);
  sweep(b,[[-.29,.9,0,.23,.28],[-.13,.66,0,.19,.276],[.1,.49,0,.136,.278],
    [.35,.437,0,.101,.242],[.57,.46,0,.077,.166],[.758,.57,0,.046,.082],
    [.78,.654,0,.012,.023]],colors,36,21,true);
  sweep(b,[[.185,1.15,0,.055,.19],[.119,.88,0,.07,.273],[.11,.7,0,.082,.245],
    [.24,.547,0,.053,.179],[.51,.511,0,.018,.10]],['#291e2b','#442333','#815253'],23,15);
  for(const side of [-1,1]){
    const l=(...p)=>p.map(([x,y,z])=>[x,y,z*side]);
    const opening=l([.663,1.176,.05],[.51,1.163,.20],[.267,1.127,.295],
      [.055,1.04,.355],[-.018,.884,.353],[.052,.688,.329],[.30,.54,.238],[.58,.522,.154],[.764,.624,.045]);
    taper(b,opening,.038,ink,.022,9);
    taper(b,opening.map(([x,y,z])=>[x-.004,y+.006,z+.025*side]),.021,rib,.008);
    // Vary tooth length, curvature and inclination along the arc of the gum.
    for(const upper of [true,false]){
      const n=spiny?(upper?6:9):(upper?14:15);
      for(let i=0;i<n;i++){
        const f=i/(n-1),q=f*(1.35-.35*f),wave=.5+.5*Math.sin(i*7.98);
        const x=upper?.073+.565*q:.112+.62*q;
        const y=upper?1.05+.117*Math.sin(1.8*f):.563-.047*Math.sin(3.36*f)+.027*f;
        const z=upper?.317-.19*f-.035*f*f:.282-.201*f;
        const len=(spiny?.198+.178*f:.119+.103*wave+.067*f)*(upper?1:.72);
        const dir=upper?-1:1,dx=upper?.081-.13*f:.066-.116*f;
        const width=spiny?.025+.015*wave:.012+.006*wave;
        const tooth=l([x,y,z],[x+dx*.48+.024,y+dir*len*.29,z+.009],
          [x+dx*.87+.025,y+dir*len*.68,z-.003],[x+dx-.047*f,y+dir*len,z-.035]);
        const stations=tooth.map((p,i)=>[...p,width*[.88,.95,.61,.022][i]]);
        sweep(b,stations,[pearl,'#e2c8ad','#a57e70'],9,7);
      }
    }
    for(let k=0;k<4;k++){
      const shift=.054*k,d=.33-.035*k;
      taper(b,l([-.18-shift,1.236,d],[-.266-shift,1.08,d+.046],[-.257-shift,.941,d+.05],[-.13-shift,.76,d+.015]),.017,ink);
    }
    taper(b,l([-.17,1.47,.20],[.014,1.409,.324],[.285,1.48,.232],[.469,1.353,.215]),.045,ridge);
    fan(b,l([-.33,.973,.274],[-.22,.825,.30]),l([back+.026,1.13,.32],[back-.098,.895,.386],[back,.675,.36]),5,fluted,.035*side);
    taper(b,l([-.23,1.14,.301],[-.45,1.289,.336],[-.53,1.42,.35]),.048,rib);
  }
  eye(b,.203,1.325,.287,spiny?.135:.093,spiny?'#b48777':'#d5cab3',!spiny);
  const n=spiny?6:9;
  for(let i=0;i<n;i++){
    const t=i/(n-1),x=back+.07+t*(.19-back),y=1.103+.35*Math.sin(t*1.86);
    const height=.164+.129*Math.sin(t*3.26)+.048*Math.sin(17*t);
    taper(b,[[x,y-.044,0],[x-.034,y+.082,0],[x-.112,y+height,.019*Math.sin(i)]],spiny?.087:.039,ridge);
  }
  if(spiny)fan(b,[[-.49,1.18,0],[-.24,1.414,0],[-.03,1.461,0]],
    [[-.735,1.3,.03],[-.622,1.696,.04],[-.253,1.77,.02],[-.12,1.63,0]],5,fluted);
  else fan(b,[[-.69,.94,0],[-.656,1.07,0]],[[-1.095,.692,-.03],[-.985,.974,.028],[-1.03,1.281,0]],6,fluted);
  const bulb=[.928,1.073,0];
  sweep(b,[[.321,1.425,0,.063],[.321,1.59,0,.045],[.497,1.75,0,.030],
    [.785,1.77,0,.023],[.96,1.603,0,.017],[.94,1.274,0,.012],[...bulb,.023]],
    [rib,skin,ink],39,10);
  const tip=part('lantern',1,bulb);
  tip.ball([0,-.046,0],[.079,.102,.08],spiny?'#ffc393':'#eee6bf');
  for(let i=0;i<10;i++){
    const a=tau*i/10,dx=Math.cos(a),dy=Math.sin(a);
    const reach=spiny?.108:.153+.026*Math.sin(i*15);
    taper(tip,[[.04*dx,.055*dy-.046,0],[reach*dx,reach*dy-.043,.008]],.009,spiny?rib:ink);
  }
  for(const s of [-1,1])tip.ball([.011,-.031,s*.076],[.036,.048,.013],'#fffce4');
}


// Plates step down in size through the coil. The dorsal corner of each
// plate rises a little above its neighbours and pales towards the edge.
function coronet(b,mesh,bright){
  const shell=new Relief(),at=skinField(mesh);
  const edge=hue(bright?'#ffcf76':'#e3beaa'),spot=hue(bright?'#89d6bd':'#d5ac92');
  const n=8;
  for(let band=4;band<27;band++){
    const t=band<16?band/24:2/3+(band-16)/36;
    const dt=band<16?1/24:1/36;
    const size=.30+.70*THREE.MathUtils.smoothstep(t,.47,.81);
    for(let j=0;j<n;j++){
      const az=tau*j/n;
      shell.rows(5,6,(v,u)=>{
        const q=2*u-1,shade=.5+.5*Math.cos(tau*u);
        const r=t+dt*(.037+.95*v+.163*(1-q*q)*(1-v));
        const lift=(.003+.012*Math.sin(Math.PI*v)*(.91-.72*shade))*size;
        const {p,c}=at(r,az+q*.408,lift);
        c.lerp(edge,.19*shade+.27*(1-v)**6);
        shell.point(p.x,p.y,p.z,c,.76+.33*Math.sin(Math.PI*v)+.10*Math.cos(q*4.71));
      },true);
      if(t<.417||j%2)continue;
      const {p}=at(t+dt*.374,az,.018*size);
      const d=(.006+.005*Math.cos(j*.34)**2)*size;
      shell.stud(p.x,p.y,p.z,d,d*1.33,d,spot,7,5);
    }
  }
  for(const s of [-1,1]){
    const threads=[];
    for(let j=0;j<=50;j++){
      const t=.278+j*.0127;
      const {p}=at(t,s*1.233,.006+.008*t);
      threads.push([p.x,p.y,p.z,.001+.0032*t]);
    }
    shell.branch(threads,edge,51,5);
    for(let i=0;i<7;i++){
      const a=i*.435+.3;
      shell.stud(.106+.104*Math.cos(a),1.612-.079*Math.sin(a),s*(.136-.012*Math.cos(a)),
        .007,.009,.005,spot,7,4);
    }
  }
  shell.finish(b);
}

function florets(b){
  const flowers=new Relief(),rose=hue('#b44d83'),pink=hue('#ed9dbb'),gold=hue('#f0bf77');
  for(const [x,y,z,r] of [[-.091,1.783,.071,.053],[.168,.398,.041,.042]]){
    for(let i=0;i<5;i++){
      const a=i*tau/5,dx=Math.cos(a),dy=Math.sin(a);
      flowers.rows(8,8,(t,u)=>{
        const w=.591*Math.sin(t*Math.PI)**.72*(2*u-1),k=t*1.66,h=(.52*(2*u-1)**2+.247*t*t-.24*Math.sin(t*Math.PI));
        flowers.point(x+r*(k*dx-w*dy),y+r*(k*dy+w*dx),z+r*h,rose.clone().lerp(pink,t),.85+.19*Math.cos(13*u));
      },true);
      flowers.stud(x+.354*r*dx,y+.354*r*dy,z+.31*r,r*.135,r*.147,r*.17,gold,8,5);
    }
    flowers.stud(x,y,z+.17*r,r*.42,r*.42,r*.317,'#8a5a3d',11,6);
  }
  flowers.finish(b);
}

function seahorse(b,part,bright){
  const back=bright?'#bd5e35':'#473849',rim=bright?'#ffb150':'#b99589';
  const side=bright?'#e48233':'#ac9089',soft=bright?'#7ac396':'#ebcfab';
  const web=bright?['#1d777c','#91ce73','#dfef99']:[ink,'#967778','#e7bfa1'];
  const armor=hue(back),bone=hue(soft);
  // The outer turn of the tail opens directly into the plated belly.
  const tail=[];
  for(let i=0;i<=17;i++){
    const t=i/17,a=-t*tau*1.49-.018,rad=.025+.248*t;
    tail.push([.143+rad*Math.cos(a),.424+rad*Math.sin(a),0,.006+.067*t]);
  }
  const trunk=tail.concat([[-.17,.591,0,.093,.09],[-.148,.758,0,.142,.133],
    [-.071,.947,0,.209,.16],[.023,1.137,0,.223,.175],[.081,1.329,0,.161,.143],
    [.057,1.491,0,.124,.107],[.014,1.603,0,.138,.124],[.007,1.667,0,.109,.11]]);
  const armorField=sweep(b,trunk,[back,side,soft],288,32,true,(t,u,v,a,c)=>{
    const count=t<2/3?24*t:16+36*(t-2/3);
    const band=Math.pow(.5+.5*Math.cos(tau*count),4);
    const keel=Math.pow(.5+.5*Math.cos(a*8),5);
    const seam=Math.pow(.5+.5*Math.cos(tau*count-.93),6);
    c.lerp(armor,.72*band+.20*keel).lerp(bone,.27*seam*(1-band)+.08*keel);
    c.multiplyScalar(1-(bright?.31:.56)*band-(bright?.09:.28)*keel);
    return 1-.073*band+.057*keel+.021*seam;
  });
  coronet(b,armorField,bright);
  const spine=line(...trunk),p=new THREE.Vector3(),d=p.clone();
  for(let i=0;i<12;i++){
    const t=.686+i*.025;
    spine.getPoint(t,p);spine.getTangent(t,d);
    const w=trunk[Math.round(t*(trunk.length-1))][3],q=w*(bright?1.32:1.17);
    taper(b,[[p.x-d.y*w*.78,p.y+d.x*w*.78,0],[p.x-d.y*q,p.y+d.x*q+.047,0]],.026,back);
    if(i%2===0)for(const s of [-1,1]){
      const root=skinField(armorField)(t,s*Math.PI*.5,.015).p;
      b.ball(root.toArray(),[.015,.022,.009],rim);
    }
  }
  sweep(b,[[-.107,1.669,0,.029],[-.008,1.667,0,.162,.152],[.138,1.62,0,.164,.135],
    [.246,1.555,0,.088,.078],[.373,1.504,0,.057,.053],[.476,1.442,0,.048,.04],
    [.515,1.42,0,.064,.065],[.541,1.409,0,.036,.038]],[back,side,soft],32,21,true);
  eye(b,.162,1.631,.131,.064,bright?'#7bd5cb':'#c29580');
  for(const s of [-1,1]){
    taper(b,[[.543,1.408,s*.018],[.478,1.416,s*.044],[.342,1.456,s*.047],[.241,1.51,s*.062]],.011,ink);
    taper(b,[[.19,1.519,s*.107],[.08,1.51,s*.125],[-.056,1.616,s*.142],[-.094,1.774,s*.067]],.025,back);
  }
  const fin=part('dorsal-fin',1,[-.20,1,0]);
  fan(fin,[[-.015,-.24,0],[-.03,-.044,0],[.054,.248,0]],
    [[-.312,-.223,0],[-.244,-.033,.04],[-.384,.212,-.032],[-.164,.349,.02],[-.044,.421,0]],8,web);
  fan(b,[[-.09,1.603,0],[-.067,1.719,0],[.135,1.724,0]],
    [[-.283,1.601,0],[-.27,1.814,.021],[-.097,1.905,-.023],[.068,1.895,0]],6,web);
  // The two small flowers in the colour study sit on the head and tail.
  if(bright)florets(b);
  if(bright)for(let j=0;j<3;j++){
    const x=.02+.048*j,z=(j-1)*.046;
    sweep(b,[[x,1.719,z,.03],[x+.009*j,1.838,z,.039,.019],[x+.07+.028*j,2.008,z,.039,.014],
      [x+.078+.061*j,2.083+.104*j,z,.021,.013],[x+.185+.099*j,2.23+.105*j,z,.001]],web,21,9);
    taper(b,[[x,1.766,z+.019],[x+.011*j,1.835,z+.021],[x+.073+.028*j,2.008,z+.016],[x+.078+.061*j,2.083+.104*j,z+.01]],.006,web[0]);
  }
}

function reefFish(b,part,bright){
  const colors=bright?['#234d71','#338e99','#9bc96f']:['#28465f','#40788e','#d4cd8b'];
  const stripeColor=hue('#e6bb4a');
  const trim=bright?['#634572','#dc6ba1','#f9aaa8']:['#9f622b','#f3bc44','#efd77e'];
  const flank=sweep(b,[[-.526,.85,0,.031],[-.437,.868,0,.074,.081],[-.313,.911,0,.159,.139],
    [-.146,.989,0,.277,.196],[.108,1.036,0,.37,.233],[.32,1.077,0,.328,.213],
    [.531,1.11,0,.176,.133],[.619,1.125,0,.063,.06],[.624,1.114,0,.003]],
    colors,39,26,true,(t,u,v,a,c)=>{
      const stripe=.5+.5*Math.cos(29*t+u*2.3);
      c.multiplyScalar(.92+.18*stripe);
      if(!bright)c.lerp(stripeColor,clamp((u-.54)*2+stripe*.34));
      return 1+.015*stripe;
    });
  reefScales(b,flank,bright);
  eye(b,.424,1.167,.164,.086,bright?'#efb450':'#ebb346');
  for(const s of [-1,1]){
    taper(b,[[.612,1.113,s*.053],[.512,1.071,s*.136],[.444,1.081,s*.172]],.013,ink);
    for(let j=0;j<3;j++){
      const f=j*.019;
      taper(b,[[.226+f,1.322,s*.131],[.233+f,1.113,s*(.234-.083*f)],
        [.311+f,.939,s*(.20-.262*f)],[.402+f,.857+f,s*.122]],j===0?.016:.007,j===1?trim[2]:colors[0]);
    }
    fan(b,[[.218,1.111,s*.228],[.195,.95,s*.235]],[[-.101,1.065,s*.279],[-.242,.856,s*.304],[-.053,.801,s*.285]],6,colors,.039*s);
  }
  const tail=part('tail',1,[-.47,.85,0]);
  fan(tail,[[.05,-.063,0],[.046,.059,0]],[[-.448,-.258,0],[-.323,-.099,.027],[-.254,.091,-.04],[-.461,.261,0]],7,trim);
  fan(b,[[-.346,.986,0],[-.034,1.285,0],[.296,1.282,0]],
    bright?[[-.671,1.307,.04],[-.346,1.637,-.038],[-.195,1.798,.023],[.206,1.474,0]]:
      [[-.522,1.176,0],[-.217,1.394,0],[.091,1.478,0],[.298,1.347,0]],8,trim);
  if(bright){
    taper(b,[[.587,1.143,0],[.706,1.145,.004],[.775,1.187,.017],[.725,1.223,0],[.697,1.203,0]],.027,'#dbc560');
    fan(b,[[-.154,.838,0],[.175,.755,0]],[[-.461,.562,0],[-.079,.622,0],[.116,.498,0]],4,trim);
  }
}

function swordfish(b,part){
  const deep='#2e394f',satin='#7e8492',silver='#e1c7b8',rib='#d4a492';
  const red=hue('#bd7a72'),web=[deep,'#986e79',rib];
  sweep(b,[[-.546,.835,0,.029],[-.439,.845,0,.071,.057],[-.275,.87,0,.098,.083],
    [-.124,.968,0,.139,.116],[.046,1.144,0,.211,.14],[.271,1.272,0,.265,.191],
    [.545,1.31,0,.23,.155],[.695,1.284,0,.138,.103],[.798,1.275,0,.04,.038]],
    [deep,satin,silver],57,24,true,(t,u,v,a,c)=>{
      const stripe=Math.pow(.5+.5*Math.cos(65*t-u*1.64),3);
      c.lerp(red,clamp(u*.87+.35)*stripe*.69);
      return 1+.009*stripe;
    });
  sweep(b,[[.61,1.319,0,.074],[.842,1.302,0,.032],[1.203,1.372,0,.017],[1.624,1.492,0,.001]],
    [deep,satin,silver],18,9);
  sweep(b,[[.469,1.185,0,.064,.112],[.681,1.172,0,.049,.077],[.861,1.214,0,.016],[.936,1.231,0,.001]],
    [ink,rib,silver],13,10);
  eye(b,.565,1.354,.151,.074,rib);
  for(const s of [-1,1]){
    taper(b,[[.774,1.26,s*.061],[.656,1.226,s*.117],[.539,1.211,s*.167],[.482,1.252,s*.168]],.017,ink);
    taper(b,[[.392,1.477,s*.128],[.411,1.361,s*.191],[.476,1.163,s*.157],[.544,1.098,s*.117]],.019,deep);
    taper(b,[[-.413,.866,s*.06],[-.203,.939,s*.121],[.068,1.215,s*.152],[.298,1.322,s*.203]],.011,silver);
    fan(b,[[.35,1.248,s*.186],[.267,1.138,s*.175]],
      [[.038,.924,s*.242],[-.025,.661,s*.338],[.183,.922,s*.247]],5,web,.034*s);
  }
  fan(b,[[-.281,.921,0],[-.042,1.23,0],[.21,1.481,0],[.427,1.493,0]],
    [[-.416,1.121,0],[-.344,1.424,.062],[-.218,1.591,.036],[-.015,1.897,-.012],[.306,1.605,0]],12,web,.052);
  fan(b,[[-.304,.807,0],[-.103,.851,0]],[[-.43,.595,0],[-.267,.724,0],[-.161,.737,0]],4,web);
  const t=part('tail',1,[-.47,.85,0]);
  for(const s of [-1,1])fan(t,[[.01,0,0],[-.06,s*.041,0]],
    [[-.052,s*.228,0],[-.199,s*.452,.04],[-.363,s*.579,0],[-.24,s*.309,0],[-.238,s*.13,-.025],[-.21,0,0]],7,web);
}

// The winding is a separate, selectable material batch. Its three strands
// share the fish's coordinate system so they cannot drift off during a turn.
export function towline(b){
  const path=line([.646,1.5,-.122],[.771,1.695,-.16],[.733,1.904,-.107],[.488,1.936,.014],
    [.438,1.756,.176],[.658,1.597,.254],[.82,1.194,.218],[.62,.971,.005],
    [.217,.933,-.211],[-.119,1.198,-.233],[-.529,1.37,-.083],[-.658,1.147,.098],
    [-.445,1.13,.269],[.199,1.496,.264],[.438,1.487,.217],[.349,1.066,.236],
    [.044,.609,.218],[.185,.392,.081],[.4,.467,-.062],[.349,.688,-.139],
    [-.028,.758,-.246],[-.536,.558,-.152],[-.825,.377,.068],[-.968,.621,.127],
    [-.667,.774,.15],[-.401,1.022,.096],[-.58,1.127,-.093],[-.971,1.036,-.183]);
  const count=420,basis=path.computeFrenetFrames(count,false);
  const center=new THREE.Vector3(),v=center.clone(),w=center.clone();
  for(const [i,c] of ['#83726b','#e8d1aa','#b09b7c'].entries()){
    const color=hue(c);
    rings(b,count,6,(t,u,z)=>{
      const k=Math.round(t*count),a=tau*(t*44+i/3);
      path.getPointAt(t,center);
      v.copy(basis.normals[k]);w.copy(basis.binormals[k]);
      center.addScaledVector(v,.017*u+.016*Math.cos(a));
      center.addScaledVector(w,.017*z+.016*Math.sin(a));
      return [center.x,center.y,center.z,color];
    });
  }
}

export function buildMarineFish(b,part,code,variant){
  if(code==='anglerfish')angler(b,part,variant==='spiny');
  else if(code==='swordfish')swordfish(b,part);
  else if(code==='seahorse')seahorse(b,part,variant==='tropical');
  else reefFish(b,part,variant==='tropical');
}
