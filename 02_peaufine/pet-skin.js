import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { pi, hue, noise, smooth, lock, stroke, mapLocks } from './pet-relief.js?v=2';

const plans={
  'wix-upload-2026-035':{w:.2226,tiger:true,ink:'#24232b',coat:'#817c7c',light:'#e4dfda',grey:true},
  'wix-upload-2025-015':{w:.2226,tiger:true,ink:'#231f24',coat:'#b7a79a',light:'#fff3d6'},
  'wix-upload-2026-071':{w:.0646,coon:true,ink:'#362322',coat:'#aa7651',light:'#f4dec0'},
  'wix-upload-2025-023':{w:.0486,nap:true,ink:'#332b32',coat:'#806d66',light:'#f0e8db'},
  'wix-upload-2025-001':{w:.045,night:true,ink:'#110e17',coat:'#2e2632',light:'#615666'},
  'wix-upload-2026-073':{w:.0595,pug:true,ink:'#281c1f',coat:'#9b6945',light:'#efcb91'}
};
const compact=globalThis.matchMedia?.('(pointer: coarse)').matches;
const outfits=new WeakMap(),expressions=new WeakMap(),sides=[-1,1];

// Build a temporary depth chart from the actual triangles, in bind space.
// All strokes are placed on the curved surface, independently of the UV
// seams, the proportions of each breed and the final scene scale.
function forehead(g,frame){
  const {y:cy,z:cz,w}=frame,{position:p}=g.attributes,ix=g.index;
  const m=127,scale=m/2,depth=new Float32Array((m+1)**2).fill(-2);
  const x=new Float32Array(p.count),y=new Float32Array(p.count),z=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){
    x[i]=(p.getX(i)/w+1)*scale;
    y[i]=((p.getY(i)-cy)/w+1)*scale;
    z[i]=(p.getZ(i)-cz)/w;
  }
  const n=ix?ix.count:p.count;
  for(let i=0;i<n;i+=3){
    const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;
    if(Math.max(z[a],z[b],z[c])< -1.16)continue;
    const left=Math.max(0,Math.ceil(Math.min(x[a],x[b],x[c])));
    const right=Math.min(m,Math.floor(Math.max(x[a],x[b],x[c])));
    const low=Math.max(0,Math.ceil(Math.min(y[a],y[b],y[c])));
    const high=Math.min(m,Math.floor(Math.max(y[a],y[b],y[c])));
    if(left>right||low>high)continue;
    const xb=x[b]-x[a],yb=y[b]-y[a],xc=x[c]-x[a],yc=y[c]-y[a],det=xb*yc-yb*xc;
    if(Math.abs(det)<1e-8)continue;
    for(let j=low;j<=high;j++)for(let k=left;k<=right;k++){
      const u=((k-x[a])*yc-(j-y[a])*xc)/det,v=(xb*(j-y[a])-yb*(k-x[a]))/det;
      if(u<0||v<0||u+v>1)continue;
      const index=j*(m+1)+k;
      depth[index]=Math.max(depth[index],z[a]+(z[b]-z[a])*u+(z[c]-z[a])*v);
    }
  }
  return (x,y)=>{
    const a=THREE.MathUtils.clamp((x+1)*scale,0,m-.001),b=THREE.MathUtils.clamp((y+1)*scale,0,m-.001);
    const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,k=j*(m+1)+i;
    const z=(depth[k]*(1-u)+depth[k+1]*u)*(1-v)+(depth[k+m+1]*(1-u)+depth[k+m+2]*u)*v;
    return Math.max(-.594,z);
  };
}

function eyeFrame(eyes,p){
  if(!eyes.boundingBox)eyes.computeBoundingBox();
  const {max,min}=eyes.boundingBox,radius=(max.y-min.y)/2;
  return {x:(max.x-radius)/p.w,y:max.y-radius,z:max.z-radius,w:p.w,r:radius/p.w};
}

// A single head-space shell carries the tufts of fur and the pigment.
// Bind it to the original Head joint, retaining the rig's bind matrix.
function skin(s,f,bone){
  const g=new THREE.BufferGeometry(),joints=[],weights=[];
  for(let i=0;i<s.positions.length;i+=3){
    s.positions[i]*=f.w;
    s.positions[i+1]=s.positions[i+1]*f.w+f.y;
    s.positions[i+2]=s.positions[i+2]*f.w+f.z;
    joints.push(bone,0,0,0);weights.push(1,0,0,0);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(s.positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(s.colors,3));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  g.setIndex(s.indices);g.computeVertexNormals();
  if(s.locks)mapLocks(g,[{packedStart:0,locks:s.locks}]);
  return g;
}

function paint(s,f,p,depth){
  const spot=p.tiger,tabby=p.coon||p.nap;
  const chalk=hue(p.light).lerp(hue(p.coat),spot?.426:.661);
  for(const side of sides){
    const chart=(x,y,h)=>[x*side,y,depth(x*side,y)+h];
    const sweep=(pts,tint=p.ink,h=.015)=>stroke(s,chart,pts,tint,h,16,3,side>0);
    const k=spot?.918:p.coon?.856:.783;
    const mark=(pts,width=1)=>sweep(pts.map(([x,y,w])=>[x+k*.007*side*Math.sin(18*y),y*k,w*width]),p.ink,.023);
    if(spot||tabby){
      const w=spot?1.04:.51;
      sweep([[.052,.12,.007],[.18,.212,.027],[.375,.235,.045],[.608,.147,.006]],chalk,.009);
      sweep([[.174,-.077,.002],[.331,-.207,.048],[.514,-.198,.025],[.687,-.083,.002]],chalk,.011);
      if(spot){
        mark([[.014,.603,.003],[.063,.502,.038],[.031,.399,.024],[.071,.279,.037],[.09,.121,.002]]);
        mark([[.048,.489,.016],[.154,.516,.048],[.277,.488,.034],[.394,.398,.003]]);
        mark([[.018,.399,.013],[.164,.39,.032],[.311,.297,.031],[.462,.244,.002]]);
        mark([[.197,.523,.006],[.364,.435,.028],[.469,.352,.02],[.618,.264,.002]]);
        mark([[.196,.38,.009],[.154,.311,.016],[.206,.235,.003]]);
        mark([[.446,.327,.005],[.62,.219,.042],[.727,.044,.029],[.752,-.098,.001]]);
        mark([[.326,-.056,.003],[.255,-.123,.02],[.28,-.218,.029],[.395,-.319,.003]]);
        mark([[.601,.135,.002],[.549,.076,.031],[.484,.052,.018]]);
      }else{
        // The characteristic M and thin double eyeliner of a tabby.
        mark([[.003,.472,.013],[.058,.391,.029],[.089,.239,.002]],w);
        mark([[.069,.312,.004],[.159,.491,.035],[.216,.337,.03],[.29,.177,.002]],w);
        mark([[.124,.44,.004],[.091,.582,.021],[.062,.636,.002]],w);
        mark([[.042,.631,.002],[.062,.529,.024],[.068,.399,.012]]);
        mark([[.259,.54,.004],[.294,.408,.036],[.417,.31,.006]],w);
        mark([[.321,.493,.003],[.494,.348,.026],[.577,.227,.006]],w);
        mark([[.45,.447,.004],[.565,.323,.016],[.647,.213,.003]],w);
        mark([[.225,-.14,.003],[.184,-.249,.022],[.262,-.387,.002]],w);
      }
      mark([[.49,.036,.002],[.625,.094,.027],[.737,.231,.003]],w);
      mark([[.824,.098,.003],[.719,-.056,.047],[.581,-.145,.028],[.482,-.168,.003]],w);
      mark([[.828,-.144,.003],[.685,-.24,.046],[.544,-.233,.002]],w);
      mark([[.805,-.276,.003],[.704,-.366,.029],[.553,-.337,.002]],w);
      if(spot)mark([[.783,-.376,.003],[.71,-.475,.034],[.543,-.491,.002]],.719);
    }else if(p.pug){
      // Follow the pug's existing forehead folds and deepen the natural
      // shadow beside the muzzle, without drawing lines across his brow.
      sweep([[.371,-.109,.002],[.362,-.213,.014],[.391,-.337,.027],[.44,-.477,.007]],'#412d25',.009);
      sweep([[.444,-.324,.003],[.443,-.419,.013],[.525,-.528,.002]],'#724a39',.011);
      sweep([[.669,.153,.004],[.48,.21,.027],[.329,.162,.013],[.312,.106,.002]],'#54362a',.012);
      sweep([[.082,.099,.003],[.204,.093,.014],[.284,.018,.022],[.317,-.094,.003]],'#614131',.018);
    }else{
      sweep([[.088,.218,.002],[.193,.264,.018],[.351,.292,.022],[.534,.244,.002]],p.coat);
      sweep([[.462,-.209,.002],[.567,-.212,.023],[.741,-.127,.002]],p.coat);
    }
    if(!p.pug){
      for(let i=0;i<3;i++){
        const x=.284+i*.073,y=.201+.016*i,z=depth(side*x,y);
        s.branch([[x*side,y,z,.0045],[(x+.031)*side,y+.09,z+.117,.0037],[(x+.135)*side,y+.18-i*.016,z+.171,.0006]],p.night?'#968486':p.light,8,4);
      }
    }
  }
}

function cheeks(s,p,depth){
  const rnd=noise(71058),wide=p.coon||p.tiger;
  const count=p.pug?0:compact?99:147;
  for(const side of sides){
    for(let i=0;i<count;i++){
      const h=rnd(),x=.645+.203*rnd(),y=.171-.763*h;
      const d=depth(side*x,y);
      if(d<-.442)continue;
      const l=(.197+.172*rnd())*(p.coon?1.103:wide?.895:p.nap?.693:.594);
      const out=l*(1.146-.356*h),drop=l*(.081+1.271*h);
      const tip=[side*(x+out),y-drop,d-.069-.139*rnd()];
      const colour=i%13===1?p.ink:y>-.07||p.night?p.coat:i%3?p.light:p.coat;
      lock(s,[side*x,y,d-.058],[side*(x+.569*l),y-drop*.16,d+.029],tip,
        (.027+.069*rnd())*(wide?1:.74),[.447*side,0,1],colour,.288,5);
    }
    if(p.pug)continue;
    // Keep the brow soft at its outer edge and leave the cornea clear.
    for(let i=0;i<22;i++){
      const x=.269+.302*rnd(),y=.223+.062*rnd(),d=depth(side*x,y);
      if(d<-.417)continue;
      lock(s,[x*side,y,d-.047],[(x+.048)*side,y+.01,d+.012],
        [(x+.089)*side,y+.044*rnd(),d-.014],.012+.009*rnd(),[0,0,1],i%3?p.coat:p.light,.281,4);
    }
    if(p.night)continue;
    for(let i=0;i<32;i++){
      const x=.047+.371*rnd(),y=(p.tiger?-.721:-.79)+.1*rnd(),d=depth(side*x,y);
      if(d<-.096)continue;
      lock(s,[x*side,y,d-.049],[(x+.041)*side,y-.065,d+.034],
        [(x+.061)*side,y-.124-(p.coon?.219:.104)*rnd(),d-.049],.033+.016*rnd(),[0,0,1],
        i%4?p.light:p.coat,.32,4);
    }
  }
}

// Two thin caps slide over each cornea. A half-closed target keeps the
// interpolated lids outside the sphere even through a long sleepy blink.
function shutters(f,p,depth,amount){
  const s=new Relief(),c=hue(0),ink=hue(p.ink),coat=hue(p.coat),light=hue(p.light);
  for(const side of sides)for(const up of sides){
    const r=f.r*(p.tiger?1.125:p.pug?1.14:1.074);
    const high=p.pug?.719:p.night?.754:p.coon?.615:p.nap?.573:.617;
    const low=p.pug?.728:p.tiger?.591:.717;
    const tilt=p.pug?-.029:p.tiger?.241:.159;
    const lip=[];
    s.rows(9,26,(t,u)=>{
      const q=(2*u-1)*up*side,x=f.x+q*r,b=Math.sqrt(Math.max(0,1-q*q));
      const arc=tilt*q+(.169*q*q-.148)*amount+(1-amount)*(up>0?high:-low)*b;
      const a=THREE.MathUtils.lerp(Math.asin(THREE.MathUtils.clamp(arc/(b+.0001),-.998,.998)),up*1.652,t);
      const y=b*r*Math.sin(a)+(t>.713?up*(p.pug?.427:.271)*(t-.713)*b:0);
      const z=b*r*Math.cos(a);
      const skin=depth(side*x,y);
      const front=Math.max(skin+.003,z+.009);
      const zz=THREE.MathUtils.lerp(front,skin-.003,smooth(t,.54,1));
      c.copy(ink).lerp(coat,smooth(t,.079,.472)).lerp(light,smooth(t,.367,.862)*(p.pug?.071:up>0?.268:.446));
      s.point(x*side,y,zz,c,.92+.092*t);
      if(t===0)lip.push([x*side,y,zz+.0015,r*(.028+(up>0?.061:.017)*b)]);
    },true);
    s.branch(lip,p.ink,26,5);
  }
  return s;
}

function makeOutfit(mesh,eyes,p){
  const bone=mesh.skeleton.bones.findIndex(b=>b.name==='Head');
  if(bone<0)return;
  const f=eyeFrame(eyes.geometry,p),depth=forehead(mesh.geometry,f);
  const relief=new Relief();
  paint(relief,f,p,depth);cheeks(relief,p,depth);
  const face=skin(relief,f,bone),lids=skin(shutters(f,p,depth,0),f,bone);
  lids.morphAttributes.position=[];lids.morphAttributes.normal=[];
  for(const amount of [.5,1]){
    const g=skin(shutters(f,p,depth,amount),f,bone);
    lids.morphAttributes.position.push(g.attributes.position);
    lids.morphAttributes.normal.push(g.attributes.normal);
  }
  const velvet=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.792});
  velvet.name='Whorls';
  const inner=velvet.clone();inner.name='Eyelids';
  return {face,lids,velvet,inner,coat:recolour(mesh.geometry,p,f)};
}

function mount(mesh,geometry,material){
  const detail=new THREE.SkinnedMesh(geometry,material);
  detail.bindMode=mesh.bindMode;detail.bind(mesh.skeleton,mesh.bindMatrix);
  detail.name=material.name;detail.frustumCulled=false;
  mesh.add(detail);return detail;
}

// Preserve the white muzzle, bib and socks. Add short broken bands over
// the guard coat, with a separate tint for the sleeping silver tabby.
function recolour(g,p,f){
  const {color:c,position:pos}=g.attributes;
  if(!c||p.pug)return g;
  const result=g.clone(),colour=result.attributes.color,tmp=hue(0),source=hue(0);
  const shade=hue(p.nap?'#554e56':p.night?'#352738':p.coon?'#77482f':p.ink);
  const white=hue(p.nap?'#978c87':p.night?'#433746':p.coon?'#b58968':p.light);
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i))/f.w,y=(pos.getY(i)-f.y)/f.w,z=(pos.getZ(i)-f.z)/f.w;
    const face=smooth(z,-1.52,-.427)*smooth(y,-1.04,-.517);
    const wisp=Math.sin(12*x+7*y+23*z)*.143+.081*Math.sin(17*x-43*z-32*y);
    source.fromBufferAttribute(c,i);
    tmp.copy(source);
    if(p.tiger){
      const dark=1-smooth(source.g,.086,.426);
      tmp.multiplyScalar((p.grey?.783:.978)+.058*wisp);
      tmp.lerp(shade,.482*dark);
    }else{
      const light=smooth(source.g,.093,.417);
      const ribbon=Math.sin(6.28*z+2.41*Math.sin(1.576*y)+.671*Math.sin(5.72*y)+1.384*x+wisp);
      const band=smooth(ribbon,.039,.923)*(1-face);
      const leg=smooth(Math.cos(12.2*y+1.767*x+.818*z+wisp),.074,.893);
      const mix=THREE.MathUtils.lerp(leg,band,smooth(y,-3.624,-2.783));
      if(p.nap||p.night){
        tmp.copy(white).lerp(shade,.212+.622*mix).multiplyScalar(.891+wisp);
        tmp.lerp(source,p.night?.76:.212);
        tmp.lerp(source,light);
      }else{
        tmp.multiplyScalar(.992+wisp*.563).lerp(shade,.53*mix*(1-light));
      }
    }
    colour.setXYZ(i,tmp.r,tmp.g,tmp.b);
  }
  return result;
}

export function dressPet(root,pivot,code,id){
  const p=plans[id];
  if(code==='dog'&&id==='wix-upload-2026-068'){york(root);return;}
  if(!p||!['tiger','pug','cat'].includes(code))return;
  let mesh,eyes;
  root.traverse(node=>{
    if(!node.isSkinnedMesh)return;
    if(node.material.name==='Fur')mesh=node;
    if(/^Eye_/.test(node.material.name))eyes=node;
  });
  if(!mesh||!eyes||mesh.userData.hasMask)return;
  const source=mesh.geometry;
  if(!outfits.has(source))outfits.set(source,makeOutfit(mesh,eyes,p));
  const fit=outfits.get(source);
  if(!fit)return;
  mesh.geometry=fit.coat;mesh.userData.hasMask=true;
  mount(mesh,fit.face,fit.velvet);
  const lids=mount(mesh,fit.lids,fit.inner);
  expressions.set(pivot,{lids,nap:p.nap,offset:p.w*19.11});
}

export function blinkPet(pivot,time){
  const rig=expressions.get(pivot);
  if(!rig)return;
  const {lids,nap,offset}=rig,phase=(time+offset)%6.772;
  const blink=1-smooth(Math.min(Math.abs(phase-2.482),Math.abs(phase-6.102)),.024,nap?.209:.132);
  const sleepy=nap?smooth(pivot.userData.locomotion?.rest??0,.132,.772):0;
  const k=Math.max(sleepy,blink);
  lids.morphTargetInfluences[0]=1-Math.abs(2*k-1);
  lids.morphTargetInfluences[1]=Math.max(0,2*k-1);
}

// The terrier uses an unskinned model with Z up. Root the eyebrows,
// whiskers and ear fringes on real vertices above its leg deformation.
function york(root){
  let dog;
  root.traverse(obj=>{if(obj.isMesh&&obj.name==='Object_3')dog=obj;});
  if(!dog||dog.userData.hasMask)return;
  const g=dog.geometry;
  if(!outfits.has(g)){
    const s=new Relief(),rnd=noise(56522),cells=new Set(),a=g.attributes;
    const blond=['#ebc784','#af7749','#f2d5a2','#bd925a','#e7bb7a'];
    const chestnut=['#9b592e','#996035','#683721','#cc8c4c','#a26034'];
    const n=a.position.count;
    for(let k=0;k<n&&cells.size<(compact?308:491);k++){
      const j=(k*1489)%n,x=a.position.getX(j),y=a.position.getY(j),z=a.position.getZ(j);
      const side=Math.sign(x+.015),w=Math.abs(x+.015),out=a.normal.getX(j),forward=-a.normal.getY(j);
      if(z<.282||y>-.402||forward<-.042)continue;
      const brow=z>.579&&z<.686&&y<-.69,ear=z>.665&&w>.165,beard=z<.445&&y<-.753;
      const cheek=w>.164&&z<.588&&z>.368&&side*out>.284;
      if(!brow&&!ear&&!beard&&!cheek)continue;
      if(w<.052&&y<-.891)continue;
      const id=Math.floor(x*74)+':'+Math.floor(y*59)+':'+Math.floor(z*83);
      if(cells.has(id))continue;
      cells.add(id);
      const reach=brow?.049:ear?.019:beard?.063:.044;
      const curl=brow?.006:ear?.02:beard?.082:.059;
      const tint=(beard||ear?chestnut:blond)[Math.floor(5*rnd())];
      const f=.543+.788*rnd();
      lock(s,[x-.006*out,y+.008*forward,z+.004],[x+reach*.47*side,y-.026*forward,z+(brow?.023:-.013)],
        [x+side*reach*f,y-.019*forward+.011,z-curl*f],.011+.014*rnd(),[out,-.497-forward,.086],tint,.282,5);
    }
    for(const side of sides){
      const cx=side<0?-.1145:.0845,cy=side<0?-.73418:-.7381;
      s.stud(cx-.012,cy-.0391,.568,.0058,.0038,.0058,'#ffeccc',9,5);
      for(let i=0;i<4;i++){
        const t=i/3;
        s.branch([[side*.067-.014,-.916+t*.019,.418+.027*t,.0014],
          [side*.14-.014,-.951,.426+.048*t,.0011],[side*(.199+.024*t),-.942,.395+.091*t,.0002]],i%2?'#704422':'#dfb471',9,4);
      }
    }
    const coat=skin(s,{w:1,y:0,z:0},0);
    coat.deleteAttribute('skinIndex');coat.deleteAttribute('skinWeight');
    const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.748});
    material.name='Silky hair';
    outfits.set(g,{coat,material});
  }
  const {coat,material}=outfits.get(g);
  const detail=new THREE.Mesh(coat,material);
  detail.name=material.name;
  dog.userData.hasMask=true;dog.add(detail);
}
