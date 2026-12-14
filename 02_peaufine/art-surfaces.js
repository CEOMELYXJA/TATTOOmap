import * as THREE from 'three';

// Each finish is shared by all artworks of its family, including animated parts.
// Parameters: roughness, metalness, sheen, coat, repeats/unit, relief, soft edge.
const finishes = {
  fur:     [.86, 0,   .38, 0,   2.7, .42, .12],
  feather: [.68, 0,   .30, .02, 2.2, .34, .08],
  scale:   [.50, .03, .14, .14, 1.3, .38, .04],
  shell:   [.46, .08, .14, .19, 2.0, .28, .04],
  petal:   [.69, 0,   .32, .01, 2.2, .28, .19],
  skin:    [.77, 0,   .16, 0,   3.4, .23, .09],
  metal:   [.43, .46, .03, .13, 2.5, .26, .02],
  carved:  [.67, .01, .08, .04, 2.1, .31, .04]
};
const family = new Map();
function register(kind, codes) {
  for (const code of codes.split(' ')) family.set(code,kind);
}
register('fur','tiger lion cub lioness cat dog pug gorilla bear elk anubis paw');
register('feather','bird owl raptor wings');
register('scale','dragon seahorse fish betta swordfish anglerfish snake turtle');
register('shell','butterfly moth insect scorpion');
register('petal','rose flower blossom palm sunflower lotus forest');
register('skin','face lips hand greenfigure eye octopus frog jellyfish');
register('metal','compass mechanism scales helmet vehicle plane cassette');

// Periodic value noise. The two grid sizes control the direction of the fibres.
function noise(u,v,cols,rows) {
  const x=u*cols,y=v*rows,i=Math.floor(x),j=Math.floor(y);
  const s=(x-i)**2*(3-2*(x-i)),t=(y-j)**2*(3-2*(y-j));
  function sample(a,b) {
    let h=Math.imul((a+cols)%cols,374761393)+Math.imul((b+rows)%rows,668265263);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967295-.5;
  }
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(sample(i,j),sample(i+1,j),s),
    THREE.MathUtils.lerp(sample(i,j+1),sample(i+1,j+1),s),t);
}

// RG stores tangent slopes, B the fine colour variation and A the roughness.
// A single mipmapped, tileable texture per finish, generated only on first use.
function makeRelief(kind) {
  const size=128, height=new Float32Array(size*size), pixels=new Uint8Array(size*size*4);
  const byte=x=>Math.round(255*THREE.MathUtils.clamp(x,0,1));
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=x/size,v=y/size, i=y*size+x;
    const cloud=noise(u,v,5,5),grain=noise(u,v,49,49);
    const warped=u+.046*cloud+.019*Math.sin(v*2*Math.PI);
    const strand=noise(warped,v,56,9),soft=noise(warped,v,27,5);
    let h;
    switch(kind) {
      case 'fur': h=.72*strand+.35*soft+.13*grain; break;
      case 'feather': {
        const shaft=Math.abs((u*4+.5)%1-.5);
        h=.68*noise(u,v-shaft*.19,8,54)+.28*Math.exp(-shaft*shaft*370)+.12*grain;
        break;
      }
      case 'scale': {
        const row=Math.floor(v*8),dy=v*8-row;
        const dx=((u*8+.5*(row%2))%1)-.5;
        const edge=Math.sin(Math.PI*dy)*(.5+.5*Math.cos(2*Math.PI*dx));
        h=.62*edge+.11*grain+.14*cloud;
        break;
      }
      case 'petal': {
        const vein=Math.max(0,Math.cos(warped*Math.PI*16))**8;
        h=.29*vein+.36*strand+.32*soft+.08*grain;
        break;
      }
      case 'shell': h=.26*cloud+.33*grain+.38*noise(u,v,19,19); break;
      case 'metal': h=.48*noise(u,v+.007*cloud,6,58)+.18*grain+.28*cloud; break;
      case 'skin': h=.41*grain+.23*cloud-.52*Math.max(0,noise(u,v,32,32))**2; break;
      default: h=.28*cloud+.32*noise(u,v,14,14)+.40*grain;
    }
    height[i]=h;
    pixels[i*4+2]=byte(.5+.40*cloud+.52*h+.1*grain);
    pixels[i*4+3]=byte(.5+.38*grain-.46*h+.24*cloud);
  }
  const at=(x,y)=>height[((y+size)%size)*size+(x+size)%size];
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=(y*size+x)*4;
    pixels[i]=byte(.5+.56*(at(x+1,y)-at(x-1,y)));
    pixels[i+1]=byte(.5+.56*(at(x,y+1)-at(x,y-1)));
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

const varyings=`
  varying vec3 vArtPoint;
  varying vec3 vArtNormal;
  varying vec3 vArtX;
  varying vec3 vArtY;
`;
// Blend all three projections in object space. Curved sides, animated limbs and
// sculptures without UVs keep the same texel density as front-facing surfaces.
const layers=`
  vec3 artWeight = vArtNormal*vArtNormal;
  artWeight *= artWeight;
  artWeight /= max(dot(artWeight,vec3(1.0)),.00001);
  vec3 artP = vArtPoint * artProfile.x;
  vec4 artX = texture2D(artAtlas,artP.zy);
  vec4 artY = texture2D(artAtlas,artP.xz);
  vec4 artZ = texture2D(artAtlas,artP.xy);
  vec4 artSample = artWeight.x*artX + artWeight.y*artY + artWeight.z*artZ;
  diffuseColor.rgb *= 1.0 + (artSample.b - .5)*.34;
`;
const relief=`
  vec2 dxArt=(artX.rg*2.0-1.0)*artWeight.x;
  vec2 dyArt=(artY.rg*2.0-1.0)*artWeight.y;
  vec2 dzArt=(artZ.rg*2.0-1.0)*artWeight.z;
  vec3 artSlope=vec3(dyArt.x+dzArt.x,dxArt.y+dzArt.y,dxArt.x+dyArt.y);
  vec3 artDelta=mat3(vArtX,vArtY,cross(vArtX,vArtY))*artSlope;
  normal=normalize(normal - faceDirection*artProfile.y*(artDelta-normal*dot(normal,artDelta)));
`;
const materials=new Map();
export function materialFor(code) {
  const kind=family.get(code) || 'carved';
  if(materials.has(kind)) return materials.get(kind);
  const [roughness,metalness,sheen,clearcoat,frequency,depth,edge]=finishes[kind];
  const atlas=makeRelief(kind);
  const material=new THREE.MeshPhysicalMaterial({
    name:'tattoo-'+kind,vertexColors:true,roughness,metalness,sheen,
    sheenColor:0xe5d9c9,sheenRoughness:.76,clearcoat,clearcoatRoughness:.42,side:THREE.DoubleSide
  });
  material.onBeforeCompile=shader=>{
    shader.uniforms.artAtlas={value:atlas};
    shader.uniforms.artProfile={value:new THREE.Vector3(frequency,depth,edge)};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\n'+varyings)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vArtPoint=position;
        vArtNormal=normal;
        vArtX=normalize(normalMatrix[0]);
        vArtY=normalize(normalMatrix[1]);`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform sampler2D artAtlas;
        uniform vec3 artProfile;
        ${varyings}`)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+layers)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor + (artSample.a-.5)*.41,.21,.97);`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+relief)
      .replace('#include <opaque_fragment>',`
        float artRim = 1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
        outgoingLight += diffuseColor.rgb * artProfile.z * artRim * artRim;
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=> 'tattoo-triplanar-1';
  materials.set(kind,material);
  return material;
}
