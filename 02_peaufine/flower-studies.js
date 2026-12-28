import { Relief } from './woodland-relief.js?v=2';
import { hue, tau, line } from './sculpting.js?v=1';
import { FoldedPetals, bloomFrame, petalRing } from './ink-petals.js?v=1';

const ink='#292531',bark='#69403e',stem='#626949',leaf='#506e54',night='#2b4141',moss='#95a269';
const garnet='#812f46',coral='#d25267',pink='#ee9caa',pale='#ffdace',pollen='#e5af65',dust='#ffda97';
const plum='#482637',wine='#96394d',petal='#d07581',cream='#ffe0be',zero=[0,0,0];

export const botanicalStudies=new Set(['wix-upload-2024-007','wix-upload-2025-002','wix-upload-2026-082']);

function narrowLeaf(f,s,origin,a,k,sign=1,tone=leaf,base=night,vein=moss){
  const at=bloomFrame(origin,sign*.137,-.082);
  f.blade(at,{angle:a,length:k,width:.172*k,rise:.058,tilt:.286*sign,cup:.339,ridge:.098,
    sweep:sign*.174,flare:-.236,power:.849,base,tip:tone,steps:12,sides:10,outline:.514});
  const co=Math.cos(a),si=Math.sin(a);
  line(s,t=>{
    const d=k*t,q=sign*.169*t*t*k,z=.058*d+.009*k*Math.sin(Math.PI*t);
    return [...at(d*co-q*si,d*si+q*co,z),.011*(1-.92*t)];
  },vein,12,5);
}

function darnerWings(part){
  const pos=[.639,2.926,.149],s=new Relief();
  s.branch([[-.327,.169,-.05,.004],[-.192,.139,-.029,.017],[-.077,.07,.0,.021],
    [.063,.011,0,.042],[.118,-.025,.016,.021]],night,17,8);
  for(let j=0;j<7;j++){
    const t=j/7;
    s.stud(-.264+.192*t,.163-.086*t,-.039+.043*t,.017+.011*t,.013+.006*t,.019,j%2?stem:'#4d9098',7,4);
  }
  for(const side of [-1,1]){
    const c=hue('#97c1c4'),rim=hue('#b6b3d5'),gloss=c.clone();
    const wing=new Relief();
    s.stud(.097+side*.016,-.019+side*.027,.017,.029,.026,.028,night,8,6);
    s.stud(.101+side*.016,-.012+side*.027,.039,.008,.008,.007,pale,6,4);
    for(let j=0;j<2;j++){
      const a=(j?.91:1.412)+(side===1?0:Math.PI+.24),L=.437-.068*j,w=j?.077:.061;
      const co=Math.cos(a),si=Math.sin(a);
      const pt=(t,u)=>{
        const d=t*L,q=w*u*Math.sin(Math.PI*t)**.628+.043*t**2;
        return [co*d-si*q,si*d+co*q,.068*t+.041*Math.sin(Math.PI*t)-.011*u*u];
      };
      wing.rows(19,8,(t,u)=>{
        gloss.copy(c).lerp(rim,t*.796);
        wing.point(...pt(t,2*u-1),gloss,.74+.253*Math.sin(u*5.19));
      },true);
      for(const u of [-1,0,1])line(wing,t=>[...pt(t,u),u===0?.004:.006],ink,21,5);
      for(let k=1;k<9;k++)line(wing,t=>[...pt(k*.102+.043*t,2*t-1),.0027],night,5,4);
    }
    wing.finish(part('dragonfly-wing',side,pos,'insect'));
  }
  s.finish(part('darner',0,pos,'insect'));
}

function floweringBranch(b,part){
  const petals=new FoldedPetals(),s=new Relief();
  const wood=[[-.732,.412,0,.076],[-.432,.798,.039,.092],[-.233,1.166,.015,.083],
    [-.073,1.619,-.009,.061],[-.159,1.976,-.026,.046],[-.061,2.437,-.012,.04],[-.16,2.88,0,.022],[-.107,3.335,-.017,.004]];
  s.branch(wood,bark,42,12);
  for(let i=0;i<4;i++){
    const a=.42+.653*i;
    s.branch(wood.map(([x,y,z,r])=>[x+r*.931*Math.cos(a),y,z+r*.932*Math.sin(a),.012*r/.091]),i%2?ink:'#a0674e',37,5);
  }
  const twigs=[
    [[-.47,.778,.035],[.363,1.082,.099],[.991,1.549,.147]],
    [[-.207,1.183,.011],[.438,1.638,.023],[.852,2.178,.038]],
    [[-.059,1.623,-.015],[-.559,2.025,.022],[-.699,2.478,.058]],
    [[-.156,1.96,-.011],[.13,2.203,.032],[.318,2.665,.021]],
    [[-.068,2.48,.011],[-.406,2.802,-.016],[-.454,3.237,-.04]],
    [[-.154,2.879,.008],[.042,3.178,.047],[.081,3.478,.061]]
  ];
  for(let j=0;j<twigs.length;j++){
    const [A,B,C]=twigs[j];
    const branch=t=>A.map((v,i)=>v*(1-t)**2+2*B[i]*(1-t)*t+C[i]*t*t);
    line(s,t=>[...branch(t),.035-.031*t],j%2?bark:ink,21,7);
    for(let k=0;k<8;k++){
      const sign=(k%2?1:-1),t=.212+.102*k,[x,y,z]=branch(t);
      const dx=.147*sign*Math.cos(.44*j+.049*k),dy=.103+.074*Math.sin(k*1.221+j*.48);
      const at=[x+dx,y+dy,z+.06+.061*Math.sin(2*j+.57*k)];
      s.branch([[x,y,z,.012],[x+.624*dx,y+.37*dy,z+.022,.009],[...at,.006]],bark,6,5);
      const w=.096+.029*Math.cos(3.35*j+6.832*k);
      for(let h=0;h<2;h++){
        const [x1,y1,z1]=at,off=h===0?-.061:.061,dy=.081+.03*Math.cos(7.33*j+k+h);
        s.branch([[x1-dx*.412,y1-.061,z1-.015,.006],[x1+off,y1+dy,z1+.041,.004]],bark,5,4);
        s.stud(x1+off,y1+dy,z1+.041,w*.283,w*.394,w*.291,h?coral:pink,7,5);
      }
      if((j+k)%3===0||k===6){
        const local=bloomFrame(at,.336*sign,-.648*Math.sin(2.199*k),j+.611*k);
        petalRing(petals,local,5,.44,{length:w,width:w*.46,base:garnet,tip:(j+k)%2?pale:pink,
          rise:.303,cup:.384,sweep:.119,flare:.657,power:.452,steps:7,sides:8});
        s.stud(...local(0,0,w*.249),w*.186,w*.168,w*.151,pollen,7,5);
        for(let p=0;p<5;p++){
          const a=tau*p/5;
          s.stud(...local(w*.19*Math.cos(a),w*.19*Math.sin(a),w*.437),.007,.007,.006,cream,6,4);
        }
      }else{
        const c=hue((j+k)%2?coral:pink);
        s.rows(7,8,(t,q,a)=>{
          const r=w*.481*(.966+.05*Math.cos(a*5))*Math.sin(Math.PI*t)**.718;
          s.point(at[0]+r*Math.cos(a)+sign*.417*w*t,at[1]+1.024*w*t,at[2]+r*Math.sin(a),c,.531+.663*t);
        });
      }
    }
  }
  const stemAt=t=>[-1.028+1.846*t,.077+.603*t+.067*Math.sin(6.2*t),.133];
  line(s,t=>[...stemAt(t),.019-.016*t],stem,22,6);
  for(let j=0;j<12;j++){
    const t=.066+j*.076,k=.242+.072*Math.sin(j*9.421),sign=j%2?1:-1;
    narrowLeaf(petals,s,stemAt(t),.323+sign*.821,k,sign,moss);
  }
  petals.attach(b,.49);
  s.finish(part('spring-bark',0,zero,'windmill'));
  darnerWings(part);
}

function sixPoint(b,part){
  const petals=new FoldedPetals(),s=new Relief(),heart=new Relief();
  const at=bloomFrame([.081,1.625,0],-.147,.053,.127);
  const stemAt=t=>[-1.082+.52*Math.sin(3.173*t),.123+2.882*t,-.382+.138*t];
  line(s,t=>[...stemAt(t),.038-.029*t],stem,32,6);
  for(let j=0;j<9;j++){
    const sign=j%2?1:-1,t=.019+.121*j;
    narrowLeaf(petals,s,stemAt(t),1.489+sign*.796,.707+.127*Math.sin(j*6.932),sign,'#81816e');
  }
  for(let j=0;j<6;j++){
    const a=.245+tau*j/6+Math.sin(j*16)*.037;
    petals.blade(at,{angle:a,length:1.271+.119*Math.cos(j*4.888),width:.512+.041*Math.sin(j*1.212),
      root:.122,z:j%2?.081:.018,rise:.147+.153*Math.sin(j*5.76),curl:.082,sweep:.126,tilt:.158,
      power:.91,ridge:.079,cup:.527,flare:.218,base:plum,tip:j%2?petal:'#ba536b',steps:24,sides:26,outline:.572});
  }
  petals.attach(b,.78);
  const rim=hue('#fea09b'),deep=hue(plum),mid=hue(wine),paint=deep.clone();
  // A rolled frill returns inside the throat. Long folds continue over the lip.
  const trumpet=(t,a)=>{
    const t0=t<.618?t/.618:1-(t-.618)/.411;
    const lobes=.049*Math.cos(9*a)+.024*Math.sin(22*a)+.014*Math.sin(31*a);
    const flare=.324+.191*t0*t0+lobes*(.203+t0*.889);
    const r=flare-(t>.618?.089*Math.sin((t-.618)*3.556):0);
    const z=.066+.501*Math.sin(t0*1.396)+.056*Math.cos(9*a)*t0**3+.029*Math.sin(23*a)*t0**3;
    return at(r*Math.cos(a),r*Math.sin(a),z);
  };
  heart.rows(38,112,(t,u,a)=>{
    paint.copy(t<.618?mid:deep).lerp(rim,.849*Math.exp(-146*(t-.627)**2));
    heart.point(...trumpet(t,a),paint,.716+.216*Math.sin(12*a)+.111*Math.sin(a*32+t*1.723));
  });
  line(heart,t=>[...trumpet(.618,t*tau),.018],pink,128,6);
  const sepals=hue('#532036');
  heart.rows(11,26,(t,u,a)=>{
    const r=.33*(1-t);
    heart.point(...at(r*Math.cos(a),r*Math.sin(a),.119+.045*Math.sin(a*12)*r),sepals,.72+t*.3);
  });
  for(let j=0;j<7;j++){
    const a=tau*j/7,r=j===6?.0:.137,h=.442+.059*Math.sin(4.13*j);
    const tip=at(r*Math.sin(a),r*Math.cos(a),h);
    heart.branch([[...at(.035*Math.sin(a),.035*Math.cos(a),.184),.016],
      [...at(.064*Math.sin(a),.064*Math.cos(a),.351),.013],[...tip,.007]],pink,14,6);
    heart.stud(...tip,.021,.041,.024,dust,9,5);
  }
  heart.finish(part('trumpet',0,zero,'flower'));
  s.finish(part('leaf-ribs',0,zero,'forest'));
}

function doubleBloom(b,part,code){
  const petals=new FoldedPetals(),s=new Relief();
  if(code==='sunflower'){
    const at=bloomFrame([.118,2.468,.011],-.176,.264,.542);
    const seeds=[hue('#352527'),hue('#6b412c'),hue('#a36a36'),hue('#bc8849')];
    const top=r=>.432-.195*(r/.586)**2+.042*Math.sin(14*r);
    for(const [i,n] of [21,19,17].entries()){
      petalRing(petals,at,n,i*.447,{length:.876-i*.122,width:.159-i*.014,root:.439,z:i*.066,rise:-.136+.219*i,
        cup:.437,sweep:i%2?-.111:.056,curl:.063,base:i?'#89582d':'#76462c',tip:i?'#ffcb66':'#c98138',power:.826,flare:.215,tilt:.123,ruffle:.083,outline:.44});
    }
    const disk=hue('#60362b');
    s.rows(18,40,(t,u,a)=>{
      const r=.594*Math.cos(Math.PI*t*.5);
      s.point(...at(r*Math.cos(a),r*Math.sin(a),top(r)-.014),disk,.788+.194*t);
    });
    // The central pairs of spirals are produced by the golden angle.
    for(let j=0;j<441;j++){
      const r=.579*Math.sqrt((j+.5)/441),a=j*2.399963;
      const z=top(r),q=.026+.01*r+.006*Math.sin(j*1.43);
      const x=r*Math.cos(a),y=r*Math.sin(a),c=seeds[Math.min(3,Math.max(0,Math.floor(r*5.61+.411*Math.sin(j*3.145)+.29)))];
      s.rows(4,6,(t,u,b)=>{
        const w=q*(.082+.927*Math.sin(Math.PI*t)**.486);
        s.point(...at(x+w*Math.cos(b),y+w*Math.sin(b),z+(t-.5)*q*3.101),c,.559+t*.736);
      });
      if(j%3===0)s.stud(...at(x,y,z+q*1.631),.01,.012,.012,j%2?cream:pollen,5,3);
    }
    s.finish(part('seed-head',0,zero,'skull'));
  }else{
    // The lower blossom is seen from the side, with a folded centre and
    // narrow, overlapping points that run along the forearm.
    const at=bloomFrame([-.172,1.011,.216],-.729,-.251,.439);
    const tones=['#86746e','#b69781','#dbc0a3','#cfac91'];
    for(const [j,count] of [12,11,9,7].entries()){
      petalRing(petals,at,count,.464*j,{length:.966-.187*j,width:.177-.019*j,
        z:.066*j,rise:-.141+.394*j,curl:.032+.041*j,cup:.675,tilt:.231,
        base:j%2?'#35232a':'#261f29',tip:tones[j],sweep:j%2?-.094:.102,flare:.047,
        bend:.045,power:.938,ridge:.096,outline:.603,ruffle:.069,steps:11,sides:12});
    }
    for(let i=0;i<17;i++){
      const a=i*2.399963,r=.138*Math.sqrt((i+.1)/17),z=.56+.057*Math.sin(i*17.13);
      const x=r*Math.cos(a),y=r*Math.sin(a);
      s.branch([[...at(x*.42,y*.52,.176),.013],[...at(x,y,z),.007]],'#80614c',5,5);
      s.stud(...at(x,y,z),.022,.034,.02,i%2?'#cda17c':'#eac39c',6,4);
    }
    const stems=[
      [[-.16,1.034,.012],4.174,1.035],[[-.15,.934,-.013],5.643,1.23],
      [[-.15,1.127,.061],3.759,1.013],[[-.075,1.184,.011],.636,1.248],
      [[-.274,1.527,-.039],2.302,1.033],[[-.175,1.411,.024],1.999,1.547]
    ];
    for(const [o,a,L] of stems)narrowLeaf(petals,s,o,a,L,Math.sign(Math.cos(a)),'#735d52','#27222b','#bc9f88');
    s.finish(part('leaf-ribs',0,zero,'forest'));
  }
  petals.attach(b,.66);
}

export function study(b,part,code,id){
  if(id==='wix-upload-2024-007')floweringBranch(b,part);
  else if(id==='wix-upload-2026-082')sixPoint(b,part);
  else doubleBloom(b,part,code);
}

export function danceWings(obj,side,t){
  // Paired wings hinge on the thorax. The body remains inside the branch.
  const beat=.46+.383*Math.sin(23.71*t)*(.57+.431*Math.cos(2.31*t));
  obj.rotation.x=side*beat;
  obj.rotation.y=-side*.18*beat;
}
