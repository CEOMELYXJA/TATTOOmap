import { Relief } from './woodland-relief.js?v=2';
import { hue, line, tau } from './sculpting.js?v=1';
import { FoldedPetals, bloomFrame, petalRing } from './ink-petals.js?v=1';

export const inks={
  night:'#26232e',slate:'#4d5057',twig:'#4c403d',moss:'#77846b',pine:'#314641',
  sepia:'#79444c',berry:'#9c465d',peach:'#f8c5ac',blush:'#e9909c',cream:'#ffdfbd',
  brass:'#cb965c',rose:'#c96778',dew:'#b7d0c7',ivory:'#d9cdc3',lilac:'#b9a4bd'
};
const {night,slate,twig,moss,pine,sepia,peach,cream,brass,rose}=inks;
const zero=[0,0,0];

// Stems, fine outlines and stamens use a separate finish from petal tissue.
// All dimensions and orientations are local to this individual arrangement.
export class Spray {
  constructor(){
    this.f=new FoldedPetals();
    this.s=new Relief();
  }
  finish(b,part,turn=.37){
    this.f.attach(b,turn);
    this.s.finish(part('flower-ink',0,zero,'rope'));
  }
  pen(path,col=night,r=.015){
    this.s.branch(path.map(([x,y,z,w])=>[x,y,z??0,w??r]),col,Math.max(6,path.length*5),6);
  }
  stem(path,w=.03,col=twig){
    const pts=path.map(([x,y,z=0],i)=>[x,y,z,w*(1-.838*i/(path.length-1))]);
    const n=path.length*5;
    this.s.branch(pts,col,n,8);
    if(w>.018)this.s.branch(pts.map(([x,y,z,r])=>[x-.431*r,y,z+.887*r,r*.212]),moss,n,5);
  }
  leaf([x,y,z=0],[X,Y,Z=0],w,bend=.174,tip=moss,base=pine){
    const dx=X-x,dy=Y-y,a=Math.atan2(dy,dx),L=Math.hypot(dx,dy),rise=(Z-z)/L;
    this.f.blade(bloomFrame([x,y,z]),{angle:a,length:L,width:w,sweep:bend,rise,base,tip,tilt:bend*1.4,
      cup:.334,ridge:.126,flare:-.213,steps:14,sides:12,power:.849,outline:.523});
    const pt=(t,q)=>{
      const h=bend*t*t+q*w*Math.max(0,Math.sin(Math.PI*t))**.843/L;
      return [x+dx*t-dy*h,y+dy*t+dx*h,z+(Z-z)*(t+.171*Math.sin(Math.PI*t))+.017*L*t*t+.003];
    };
    line(this.s,t=>[...pt(t,0),.002+.009*(1-t)],w>.09?slate:moss,15,5);
    if(w>.095)for(const side of [-1,1])for(let j=0;j<5;j++){
      const f=.096+j*.149;
      line(this.s,t=>[...pt(f+t*.113,side*t*.654),.004*(1-.89*t)],slate,5,5);
    }
  }
  bud(x,y,z,k,turn,tip=rose){
    const at=bloomFrame([x,y,z],-.183,.126,turn);
    for(let j=0;j<4;j++){
      const a=tau*j/4;
      this.f.blade(at,{angle:a,length:k*.764,width:k*.437,base:sepia,tip,z:0,rise:1.559,
        sweep:.223,curl:.776,cup:.468,bend:.222,steps:9,sides:8});
    }
    for(let i=0;i<3;i++){
      const a=tau*i/3;
      const p=t=>at(k*.43*Math.sin(a)*t,k*.45*Math.cos(a)*t,k*.726*t);
      line(this.s,t=>[...p(t),k*(.183-.17*t)],pine,7,5);
    }
  }
  star(x,y,z,r){
    for(let i=0;i<4;i++){
      const a=i*tau/4,u=r*Math.sin(a)*.623,v=r*Math.cos(a);
      this.pen([[x,y,z,.019],[x+.291*u,y+.23*v,z+.007,.014],[x+u,y+v,z,.002]],night);
    }
    this.s.stud(x,y,z+.005,.014,.014,.011,cream,6,4);
  }
  florets(x,y,z,r,phase=0){
    for(let j=0;j<4;j++){
      const a=phase+j*2.397,d=r*(.48+.18*j);
      const end=[x+d*Math.cos(a),y+d*Math.sin(a),z+.047*j];
      this.pen([[x,y,z,.009],[x+d*.491*Math.cos(a+.14),y+d*.524*Math.sin(a+.14),z+.019*j,.007],[...end,.003]],twig);
      this.s.stud(...end,.026,.034,.021,j%2?sepia:slate,7,6);
    }
  }
  pistils(at,r,n,h,dir=0,reach=.271,col=cream){
    this.s.stud(...at(0,0,h*.89),r*.099,r*.103,r*.048,sepia,11,6);
    for(let i=0;i<17;i++){
      const a=i*2.4,d=Math.sqrt((i+1)/17);
      const p=at(.093*r*d*Math.cos(a),.088*r*d*Math.sin(a),h+r*(.061-.039*d));
      this.s.stud(...p,.023*r,.024*r,.038*r,i%3?sepia:twig,7,5);
    }
    for(let j=0;j<n;j++){
      const a=n>12?2.4*j:dir+(j-(n-1)*.5)*.213;
      const l=r*reach*(.89+.157*Math.cos(3.372*j))*(n>12?Math.sqrt((1+j)/n):1);
      const dx=l*Math.cos(a),dy=l*Math.sin(a);
      const point=t=>at(dx*t+.038*r*Math.sin(3.4*t),dy*t+.039*r*Math.sin(dir+1.9*t)*t,
        h+r*(.233*t+.067*Math.sin(t*Math.PI)+.078*Math.sin(t*2.436+j*.41)*t));
      const w=Math.max(.006,.014*r);
      line(this.s,t=>[...point(t),w*(1-.434*t)],j%2?sepia:night,11,6);
      const q=point(1),size=w*(n>12?1.674:2.183);
      this.s.stud(...q,size*1.17,size*1.646,size,j%3?col:brass,9,6);
    }
  }
  // Each blossom is laid out in its own tilted plane. Shifting the stagger,
  // cup, width and outer rolls distinguishes the rose, daisy and cherry.
  flower(x,y,z,r,shape={}){
    const {turn=0,tilt=0,yaw=0,base=sepia,tip=peach,n=5,layers=1,width=.424,depth=.152,
      sweep=.117,curl=.054,flare=.721,point=.59,ruffle=.037,outline=.436,heart=true}=shape;
    const at=bloomFrame([x,y,z],tilt,yaw,turn);
    for(let i=0;i<layers;i++){
      const f=i/Math.max(1,layers-1),count=Math.max(4,n-i*2);
      const start=this.f.positions.length;
      petalRing(this.f,at,count,.446*i,{length:r*(1-.673*f),width:r*width*(1-.448*f),
        z:i*.077*r,base,tip,root:.014*r,rise:depth+.461*f,sweep:sweep+.077*f,
        cup:.351+.231*f,curl:curl+.33*f,power:point,tilt:.24-.104*f,flare,ruffle,
        steps:r>.345?16:11,sides:r>.345?16:10,outline});
      if(i===0&&r>.38){
        // Follow the actual folds. Surface points come from the completed
        // petal mesh, so even a turned petal keeps its fine pen strokes.
        for(let j=0;j<count;j++){
          const pos=(k,u)=>{
            const p=start+3*((j*17+k)*16+u),a=this.f.positions;
            return [a[p],a[p+1],a[p+2]+.002];
          };
          for(let u=3;u<=5;u++){
            const end=u===4?11:7+(j%3),path=[];
            for(let k=1;k<=end;k++)path.push([...pos(k,u),r*(.002+.008*(1-k/end))]);
            this.s.branch(path,u===4?base:twig,12,5);
          }
          for(const u of [0,8]){
            const outline=[];
            for(let k=0;k<=16;k++)outline.push([...pos(k,u),r*(.003+.004*Math.sin(k*.196))]);
            this.s.branch(outline,base,18,5);
          }
        }
      }
    }
    if(heart){
      if(layers>2){
        for(let j=0;j<5;j++)this.f.blade(at,{angle:j*2.4,length:r*(.211-.019*j),width:r*.13,
          rise:1.123,z:r*(layers*.073+.039+j*.011),tilt:.491,cup:.431,
          root:0,sweep:.158,curl:.812,flare:.521,base,tip});
        this.s.stud(...at(0,0,r*(layers*.073+.083)),.109*r,.097*r,.112*r,base,12,7);
      }else this.pistils(at,r,r>.359?17:10,r*.103,1.3,.196);
    }
    return at;
  }
}
