import * as THREE from 'three';

const tau=Math.PI*2,fract=x=>x-Math.floor(x),sq=x=>x*x;
const soft=x=>Math.exp(-sq(x));
const clamp=x=>Math.max(0,Math.min(1,x));

// Two small, periodic fields. Pigment, slopes and the polish of each barb
// are stored together, keeping the same texture lookup on narrow screens.
function down(u,v,n){
  const wave=.014*Math.sin(tau*(2*u+v))+.017*n(u,v,7,4);
  const x=fract(u*4+wave)-.5,y=v-.112*Math.abs(x)+wave;
  const filament=soft((fract(29*y+.04*Math.sin(13*x))-.48)*5.26);
  const shaft=soft(x*26),shadow=soft((Math.abs(x)-.043)*46);
  const cloud=.42*n(u,y,35,7)+.58*n(u,v,8,5);
  const lift=.26*filament+.37*shaft-.134*shadow+.18*cloud;
  return [lift,.394+lift*.75+cloud*.18,.294+.36*filament+.234*shaft];
}
function powder(u,v,n){
  const y=12*v+.072*Math.cos(tau*4*u),row=Math.floor(y);
  const x=fract(u*13+row*.5)-.5;
  const d=fract(y+.61-sq(x)*.908);
  const spine=soft(x*8.5),tip=soft((d-.143)*9.3),groove=soft((d-.044)*16);
  const flake=.53*n(u,v,13,12)+.32*n(u,v,31,41);
  const stripe=Math.sin(tau*(39*u+.062*Math.cos(tau*12*v)));
  return [.27*tip-.312*groove+.114*spine+.065*stripe+.074*flake,
    .495+.229*tip-.287*groove+.061*stripe+.133*flake,.29+.396*tip+.092*spine+.182*flake];
}

export function flightTile(name,noise){
  const sample=name==='down'?down:powder,size=128,pixels=new Uint8Array(size*size*4);
  const h=new Float32Array(size*size),index=(x,y)=>((y+size)%size)*size+(x+size)%size;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=index(x,y),v=sample(x/size,y/size,noise);
    h[i]=v[0];
    pixels[4*i]=Math.round(255*clamp(v[1]));
    pixels[4*i+3]=Math.round(255*clamp(v[2]));
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=4*index(x,y);
    pixels[i+1]=Math.round(255*clamp(.5+.72*(h[index(x-1,y)]-h[index(x+1,y)])));
    pixels[i+2]=Math.round(255*clamp(.5+.72*(h[index(x,y-1)]-h[index(x,y+1)])));
  }
  const map=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
  map.name='ink-'+name;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;return map;
}

// Limit the new finish to the named parts. A pupil, beak, bell or pendant
// must never inherit the texture of a neighbouring flight feather.
export function flightLayer(code,material,projection,motion){
  const name=material.name;
  if(code==='bird'||code==='owl'||code==='raptor'){
    if(name==='Coverts')return 'covert';
    if(projection==='flow')return 'pinion';
    if(name==='BODY'||name==='WINGS')return 'violet';
    if(name==='Plumage'||name==='Feather')return code==='bird'?'raven':code==='raptor'?'eagle':'owl';
  }
  if(code==='dragon'){
    if(name==='Dorsal shields')return 'ridge';
    if(name==='Scales'||name==='Plates')return 'hide';
    if(name==='Membrane_Torn'||motion==='dragon-sail')return 'sail';
  }
  if((code==='butterfly'||code==='moth')&&(motion==='flutter'||motion==='portrait-flight'||name==='Butterfly'))return 'dust';
  return '';
}

export function lightFlight(mat,layer){
  if(!layer||!mat.isMeshStandardMaterial)return;
  const down=['pinion','covert','raven','owl','eagle','violet'].includes(layer);
  const dim=layer==='raven'||layer==='hide'||layer==='sail';
  const ridge=down?'.195':'.255';
  const membrane=mat.name==='Membrane_Torn';
  const gorget=mat.name==='BODY'&&layer==='violet';
  const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-flight-1-'+layer+(membrane?'-web':gorget?'-throat':'');
  mat.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    if(membrane||gorget){
      // A thin fold midway between the wing bones catches more light. The
      // hummingbird's collar changes colour from the throat to the breast.
      const field=membrane?`
        float support=max(max(skinWeight.x,skinWeight.y),max(skinWeight.z,skinWeight.w));
        vFlightTint=1.-smoothstep(.397,.963,support);`:`
        vFlightTint=smoothstep(.111,.266,position.z)*smoothstep(.19,.406,position.y)
          *(1.-smoothstep(.478,.581,position.y));`;
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying float vFlightTint;')
        .replace('#include <begin_vertex>','#include <begin_vertex>'+field);
      const shift=membrane?`
          float webLight=vFlightTint*(.71+.29*flightGrain.a);
          outgoingLight+=vec3(.057,.023,.052)*webLight;`:`
          float jewelLight=vFlightTint*(.46+.68*flightGrain.a);
          outgoingLight+=vec3(.195,.031,.078)*jewelLight;`;
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nvarying float vFlightTint;')
        .replace('#include <opaque_fragment>',shift+'\n#include <opaque_fragment>');
    }
    // Reuse the ink pass and keep all lighting and animation hooks of the rig.
    shader.fragmentShader=shader.fragmentShader
      .replace('float inkDetail=texture2D(inkPattern,vInkCoord).r-.5;',
        'vec4 flightGrain=texture2D(inkPattern,vInkCoord); float inkDetail=flightGrain.r-.5;')
      .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        float featherLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
        ${layer==='eagle'?'diffuseColor.rgb=vec3(featherLuma);':''}
        ${dim?`diffuseColor.rgb*=1.+.63*(1.-smoothstep(.0,.165,featherLuma));
          diffuseColor.rgb+=${layer==='raven'?'vec3(.006,.0065,.010)':'vec3(.011,.008,.014)'}*(.78+.66*inkDetail);`:''}
        ${layer==='violet'?'diffuseColor.rgb*=vec3(1.147,1.085,1.29);':''}
        diffuseColor.rgb*=1.+.211*inkDetail;`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 grainX=dFdx(vInkCoord),grainY=dFdy(vInkCoord);
        vec3 dpdyA=cross(dFdy(-vViewPosition),normal);
        vec3 dpdxA=cross(normal,dFdx(-vViewPosition));
        vec3 tangentA=dpdyA*grainX.x+dpdxA*grainY.x;
        vec3 tangentB=dpdyA*grainX.y+dpdxA*grainY.y;
        float magnitude=max(dot(tangentA,tangentA),dot(tangentB,tangentB));
        vec2 fibreSlope=(flightGrain.gb-.5)*${ridge};
        normal=normalize(normal+(tangentA*fibreSlope.x+tangentB*fibreSlope.y)*inversesqrt(max(1.e-12,magnitude)));
        roughnessFactor=clamp(roughnessFactor+.078-.232*flightGrain.a,.27,.93);`)
      .replace('#include <opaque_fragment>',`
        float featherEdge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float edgeLight=featherEdge*featherEdge*(.38+.62*flightGrain.a);
        vec3 edgeTint=${layer==='raven'?'vec3(.042,.054,.084)':layer==='violet'?'vec3(.202,.123,.242)':
          layer==='sail'||layer==='hide'?'vec3(.09,.054,.119)':layer==='covert'||layer==='ridge'?'vec3(.026,.031,.048)':layer==='eagle'?'vec3(.137)':'vec3(.128,.129,.147)'};
        outgoingLight+=edgeTint*edgeLight+diffuseColor.rgb*${dim?'.151':'.064'};
        #include <opaque_fragment>`);
  };
}
