import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

// The two sleeves share the same anatomy. Each path below describes the
// centre of one of the eight arms, not a line drawn on top of the sculpture.
const holding=[
  [[-.16,1.34,-.09],[-.49,1.74,-.03],[-.45,2.20,.04],[-.12,2.58,.07],[.14,2.52,.13],[.13,2.39,.17],[.02,2.40,.18]],
  [[.13,1.35,-.25],[.42,1.58,-.24],[.49,2.04,-.27],[.63,2.39,-.20],[.54,2.84,-.06],[.63,3.21,.06]],
  [[.24,1.32,.02],[.58,1.59,.07],[.67,1.99,.14],[.86,2.26,.18],[1.05,2.20,.14],[1.06,1.92,.16],[1.15,1.79,.24]],
  [[.32,1.20,.14],[.64,1.36,.18],[.94,1.28,.12],[1.08,.96,.03],[1.23,.91,-.05],[1.25,1.07,-.08]],
  [[-.23,1.23,-.08],[-.66,1.33,.03],[-.91,1.17,.19],[-1.13,.75,.19],[-1.21,.37,.04],[-1.35,.18,-.05]],
  [[-.24,1.15,.13],[-.68,1.32,.33],[-.91,1.65,.31],[-.82,1.92,.24],[-.62,1.91,.19],[-.56,1.69,.25],[-.71,1.59,.32],[-.78,1.71,.36]],
  // The last two strands cradle the tilted skull on the same local pose
  // before and after the higher detail model becomes available.
  [[-.03,1.24,.24],[-.15,1.07,.35],[-.345,.773,.31],[-.344,.45,.39],
    [-.237,.183,.49],[-.241,-.101,.531],[-.108,-.327,.454],[.082,-.39,.441],[.144,-.312,.527]],
  [[.17,1.25,.19],[.12,.99,.38],[.42,.842,.352],[.668,.64,.317],
    [.641,.354,.389],[.503,.087,.48],[.511,-.103,.624],[.593,-.345,.565],[.457,-.542,.466],[.318,-.51,.527]]
];
const drifting=[
  [[-.19,1.27,-.09],[-.66,1.27,-.23],[-1.04,1.61,-.14],[-.98,1.94,.07],[-.75,1.95,.12],[-.72,1.79,.09],[-.84,1.80,.05]],
  [[.23,1.26,-.22],[.54,1.53,-.28],[.53,1.86,-.19],[.87,2.18,-.04],[1.06,2.12,.11]],
  [[.32,1.22,.02],[.59,1.42,.26],[.91,1.47,.41],[1.15,1.21,.43],[1.39,1.21,.41],[1.54,1.37,.32]],
  [[.26,1.18,-.15],[.54,1.01,-.47],[.92,.92,-.55],[1.17,.59,-.41],[1.39,.46,-.21],[1.57,.60,.07]],
  [[-.23,1.23,-.12],[-.61,1.18,-.51],[-1.22,.81,-.50],[-1.6,.74,-.26],[-1.68,1.03,-.12],[-1.51,1.08,.00]],
  [[-.31,1.17,.19],[-.78,1.01,.36],[-1.16,.65,.13],[-1.47,.38,-.04],[-1.41,.02,.03],[-1.15,-.13,.28]],
  [[-.12,1.24,.27],[-.32,.95,.46],[-.68,.53,.55],[-.58,.05,.49],[-.18,-.33,.43],[-.07,-.76,.17],[-.23,-.98,.04]],
  [[.14,1.25,.25],[.28,.96,.42],[.69,.62,.53],[.67,.31,.40],[.35,.26,.26],[.26,.46,.22],[.39,.51,.27]]
];
const unit=[1,1,1],zero=[0,0,0],tau=Math.PI*2;
const curve=points=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
const hue=n=>new THREE.Color(n);
const clamp=v=>Math.min(1,Math.max(0,v));

// Each cup has a dark, recessed centre and a rounded rolled lip. Grouping
// the rings with the arm lets a cup move with the patch of skin below it.
class Surface {
  constructor(){
    this.p=[];this.c=[];this.flow=[];this.ix=[];
  }
  row(n,start,make){
    const k=this.p.length/3;
    for(let j=0;j<n;j++){
      const a=tau*j/n;
      make(a,Math.cos(a),Math.sin(a));
      if(start)continue;
      const i=k+j,next=k+(j+1)%n;
      this.ix.push(i-n,next-n,next,i-n,next,i);
    }
  }
  point(p,c,weight,phase){
    this.p.push(p.x,p.y,p.z);this.c.push(c.r,c.g,c.b);this.flow.push(weight,phase);
  }
  finish(b){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setIndex(this.ix);g.computeVertexNormals();g.userData.constantTint=true;
    const first=b.colors.length;
    b.add(g,zero,unit,0xffffff);
    for(let i=0;i<this.c.length;i++)b.colors[first+i]=this.c[i];
    b.spans[b.spans.length-1].armFlow=this.flow;
  }
}

function mantle(b,dark,base,pale,shadow,eyes){
  const profile=curve([[.03,.898,.03],[.24,.964,.224],[.369,1.09,.332],[.421,1.25,.388],
    [.42,1.391,.359],[.408,1.512,.331],[.466,1.736,.368],[.428,1.934,.35],[.317,2.094,.278],[.171,2.16,.151],[.001,2.182,.001]]);
  const shell=new Surface(),p=new THREE.Vector3(),q=p.clone(),c=base.clone();
  for(let i=0;i<=50;i++){
    const t=i/50;
    profile.getPoint(t,q);
    shell.row(65,i===0,(a,u,v)=>{
      const lip=Math.pow(.5+.5*Math.cos(a*8+.9*Math.sin(q.y*7)),3);
      const ripple=Math.sin(7*a+Math.sin(t*34))*.5+.5*Math.cos(11*a-24*t);
      const pores=Math.pow(.5+.5*Math.sin(a*13+t*14+Math.sin(8*a))*Math.cos(51*t-a*7),4);
      const r=1+pores*.047+lip*.049*clamp(1.4-3*t)+ripple*.016;
      p.set(q.x*u*r+(dark?.045:-.032)*Math.sin(t*3),q.y,-q.z*v*r-.059*t);
      c.copy(base).lerp(pale,clamp(.13+.24*ripple+.45*pores+.16*t));
      c.lerp(shadow,.23*lip+.35*clamp(1.5-t*4));
      shell.point(p,c,0,0);
    });
  }
  shell.finish(b);
  if(dark){
    // Rosettes follow the curved side of the mantle. Their translucent
    // rims narrow as the domed head curves away from the viewer.
    const studs=new Relief();
    for(const side of [-1,1]){
      for(let i=0;i<19;i++){
        const t=.579+.31*(i+.31)/19;
        profile.getPoint(t,q);
        const arc=side*(.281+.396*Math.sin(i*2.39)+.393*t);
        const r=(.015+.019*(1+Math.sin(i*1.49)))*Math.sin((t-.504)*6.67);
        const x=q.x*Math.sin(arc)+.045*Math.sin(t*3),y=q.y,z=q.z*Math.cos(arc)-.059*t;
        const pigment=hue(i%3?'#552e36':'#73474a');
        const pearl=hue(i%4?'#ae796a':'#9f7368');
        studs.rows(6,12,(k,u,a)=>{
          const d=r*Math.sin(k*Math.PI)*(1+.192*Math.sin(3*a+2*i)),dx=d*Math.cos(a),dy=1.21*d*Math.sin(a+.133);
          const lift=-r*Math.cos(k*Math.PI)*.414;
          c.copy(pigment).lerp(pearl,.814*Math.exp(-((k-.675)**2)*117)+.111*k);
          studs.point(x+dx*Math.cos(arc)+lift*Math.sin(arc),y+dy,
            z-dx*Math.sin(arc)+lift*Math.cos(arc),c,.863+.171*Math.cos(a));
        });
      }
    }
    studs.finish(b);
  }
  for(const side of [-1,1]){
    const x=.289*side,y=1.401,z=.289;
    const lid=(dx,dy,dz,w,h,d,col,roll=0,target=b)=>target.ball([x+dx*side,y+dy,z+dz],[w,h,d],col,[0,side*.43,roll*side]);
    lid(-.013,0,-.022,.178,.158,.121,base,-.22);
    lid(.011,.012,.063,.116,.099,.059,shadow,-.21,eyes);
    lid(.019,.006,.078,.10,.076,.06,dark?'#bc8772':'#e7ad5b',-.19,eyes);
    // Set radial pigment into the convex cornea around a horizontal slit.
    const rays=new Relief(),rot=new THREE.Euler(0,side*.43,-.19*side),p=new THREE.Vector3();
    for(let j=0;j<32;j++){
      const a=tau*j/32,ca=Math.cos(a),sa=Math.sin(a);
      const path=[];
      for(const r of [.61,.748,.87+.055*Math.sin(j*4.37)]){
        p.set(.1*ca*r,.076*sa*r,.0605*Math.sqrt(1-r*r)).applyEuler(rot);
        path.push([x+.019*side+p.x,y+.006+p.y,z+.078+p.z,r<.7?.0008:r<.8?.0023:.0009]);
      }
      rays.branch(path,j%3?'#a26149':'#f2d3a2',4,4);
    }
    rays.finish(eyes);
    lid(.028,.003,.099,.081,dark?.018:.026,.046,'#191928',-.15,eyes);
    lid(.011,.024,.142,.016,.012,.009,'#fdf4dd',0,eyes);
    lid(.042,.012,.145,.005,.005,.006,'#fff7ec',0,eyes);
    const ridge=[[.111,1.507,.334],[.22,1.544,.38],[.368,1.498,.35],[.431,1.414,.239]];
    b.path(ridge.map(([xx,yy,zz])=>[xx*side,yy,zz]),.026,base);
    b.path([[.204*side,1.365,.399],[.288*side,1.302,.373],[.398*side,1.322,.286]],.013,pale);
  }
}

function arm(mesh,pts,i,dark,base,pale,shadow){
  const line=curve(pts),steps=54,axis=new THREE.Vector3(),q=axis.clone(),dir=axis.clone();
  const u=axis.clone(),v=axis.clone(),p=axis.clone(),surface=axis.clone(),n=axis.clone(),cross=axis.clone();
  const salt=i*1.849,c=hue(0),rim=hue(dark?'#b8816a':'#f5c79d');
  const broad=i===7||i===6,swirl=i===5||!dark&&i===7;
  function frame(t){
    line.getPointAt(t,q);line.getTangentAt(t,axis);
    u.set(-axis.y,axis.x,0).normalize();
    v.crossVectors(axis,u).normalize();
    const a=.95*Math.cos(salt+4.41*t)+.31*Math.sin(6.51*t);
    dir.copy(v).multiplyScalar(Math.cos(a)).addScaledVector(u,Math.sin(a));
    cross.crossVectors(axis,dir).normalize();
    return (broad?.193:swirl?.121:.146)*Math.pow(1-t,.83)*(.94+.056*Math.sin(13*t+salt))+.004;
  }
  const strength=t=>Math.pow(t,1.61)*(dark&&broad?.038+.212*THREE.MathUtils.smoothstep(t,.764,1):1);
  for(let j=0;j<=steps;j++){
    const t=j/steps,r=frame(t);
    mesh.row(14,j===0,(a,dx,dy)=>{
      const fold=Math.pow(.5+.5*Math.cos(11*t+salt+5*a),3);
      p.copy(q).addScaledVector(dir,r*dx*(.90+.025*fold)).addScaledVector(cross,r*dy);
      c.copy(base).lerp(pale,.43*clamp(dx)+.17*fold).lerp(shadow,.21*(1-dx)+.10*fold);
      mesh.point(p,c,strength(t),salt);
    });
  }
  const count=swirl?11:15;
  for(let j=0;j<count;j++){
    const t=.154+.693*(1-Math.pow(1-j/count,1.31));
    const r=frame(t);
    for(const side of [-1,1]){
      const theta=side*.372,rad=r*.316,phase=j*.34;
      n.copy(dir).multiplyScalar(Math.cos(theta)).addScaledVector(cross,Math.sin(theta));
      surface.copy(q).addScaledVector(n,r*.878);
      u.crossVectors(n,axis).normalize();
      const rows=[[.78,-.209,.25],[1,.12,.53],[.962,.47,.89],[.716,.64,1],[.532,.51,.64],[.419,.198,.13],[.006,.135,0]];
      for(let h=0;h<rows.length;h++){
        const [diameter,height,amount]=rows[h];
        c.copy(shadow).lerp(rim,amount);
        mesh.row(9,h===0,(a,dx,dy)=>{
          p.copy(surface).addScaledVector(n,height*rad).addScaledVector(axis,diameter*rad*dx)
            .addScaledVector(u,diameter*rad*dy*(1+.046*Math.cos(phase+3*a)));
          mesh.point(p,c,strength(t),salt);
        });
      }
    }
  }
}

export function octopus(b,workId,part){
  const dark=workId==='wix-upload-2024-029';
  const base=hue(dark?'#643c40':'#b57960'),pale=hue(dark?'#cb8278':'#e9c499'),shadow=hue(dark?'#221a29':'#56374c');
  mantle(b,dark,base,pale,shadow,part?part('octopus-iris',0,zero,'eye'):b);
  const skin=new Surface();
  (dark?holding:drifting).forEach((path,i)=>arm(skin,path,i,dark,base,pale,shadow));
  skin.finish(b);
}

export function mapArms(geometry,spans){
  if(!spans.some(s=>s.armFlow))return;
  const flow=new Float32Array(geometry.attributes.position.count*2);
  for(const span of spans)if(span.armFlow)flow.set(span.armFlow,span.packedStart*2);
  geometry.setAttribute('tidalArm',new THREE.BufferAttribute(flow,2));
}
