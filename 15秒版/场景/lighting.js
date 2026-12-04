'use strict';

// The two channels track pools of architectural light and soft ground shadows.
// Sampling this map in world space keeps illumination attached to the street.
const practicals=[],shadeFootprints=[],gardenShadows=[],glitterSources=[];
function buildLightField(){
  const N=2048,left=-390,back=-690,sx=820,sz=630;
  const X=x=>(x-left)*N/sx,Z=z=>(z-back)*N/sz;
  const surf=document.createElement('canvas');surf.width=surf.height=N;const g=surf.getContext('2d');
  g.fillStyle='black';g.fillRect(0,0,N,N);g.globalCompositeOperation='lighter';
  function softSpot(x,z,r,power){
    const px=X(x),py=Z(z),rx=r*N/sx,rz=r*N/sz;
    if(px< -rx||px>N+rx||py< -rz||py>N+rz)return;
    g.save();g.translate(px,py);g.scale(rx,rz);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,'rgba(255,0,0,'+power+')');grad.addColorStop(.30,'rgba(255,0,0,'+(power*.75)+')');
    grad.addColorStop(.62,'rgba(255,0,0,'+(power*.28)+')');grad.addColorStop(1,'rgba(255,0,0,0)');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  for(const [p,r,power] of practicals)softSpot(p.x,p.z,r,power);
  const amb=document.createElement('canvas');amb.width=amb.height=N;const a=amb.getContext('2d');
  a.fillStyle='#00ff00';a.fillRect(0,0,N,N);
  for(const [ring,h] of shadeFootprints){
    a.save();a.filter='blur(4px)';a.fillStyle='rgb(0,132,0)';
    a.beginPath();const extend=Math.min(h*.2,6.3);
    ring.forEach((p,i)=>{const x=X(p.x-extend*.62),z=Z(p.z+extend);i?a.lineTo(x,z):a.moveTo(x,z);});
    a.closePath();a.fill();a.restore();
  }
  for(const [p,h] of gardenShadows){
    a.save();a.translate(X(p.x-.45),Z(p.z+1.0));a.scale(N/sx*h*.58,N/sz*h*.36);
    const gr=a.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(0,45,0,.83)');gr.addColorStop(1,'rgba(0,30,0,0)');
    a.fillStyle=gr;a.fillRect(-1,-1,2,2);a.restore();
  }
  g.drawImage(amb,0,0);
  const f=new T.CanvasTexture(surf);f.colorSpace=T.NoColorSpace;f.anisotropy=4;
  function illuminate(m,type){
    const previous=m.onBeforeCompile;
    m.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      shader.uniforms.districtLight={value:f};
      shader.vertexShader='varying vec3 lightPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nlightPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 lightPosition;\nuniform sampler2D districtLight;\n'+shader.fragmentShader;
      const pre=`vec2 fieldUV=vec2((lightPosition.x+390.)/820.,1.-(lightPosition.z+690.)/630.);
      vec2 field=texture2D(districtLight,clamp(fieldUV,.001,.999)).rg;
      float poolLight=field.r*field.r*.72+field.r*.34;float ao=field.g;`;
      const text={
        ground:`
          vec3 ambient=vec3(.29,.33,.48);
          diffuseColor.rgb*=ambient*(.44+.56*ao)+poolLight*vec3(1.74,1.02,.44);
          diffuseColor.rgb+=vec3(.022,.011,.003)*poolLight*poolLight;
        `,
        road:`
          float grit=.65+.35*sin(lightPosition.x*2.81+sin(lightPosition.z*1.55)*1.9)*sin(lightPosition.z*4.2);
          diffuseColor.rgb*=vec3(.30,.36,.51)*(.51+.49*ao)+poolLight*vec3(1.24,.88,.47);
          diffuseColor.rgb+=vec3(.064,.035,.012)*poolLight*poolLight*(.60+.40*grit);
        `,
        tree:`
          diffuseColor.rgb*=vec3(.48,.61,.65)+poolLight*vec3(1.1,.70,.24);
        `,
        roof:`
          float alongEave=.48+.52*pow(clamp(.5+.5*cos(vMapUv.x*5.9),0.,1.),2.);
          float upwash=exp(-2.8*clamp(vMapUv.y,0.,3.))*alongEave;
          diffuseColor.rgb*=vec3(.65,.66,.81)+upwash*vec3(2.45,1.1,.39);
          diffuseColor.rgb+=upwash*vec3(.075,.019,.004);
        `,
        arcade:`
          float ridge=pow(clamp(.5+.5*cos(vMapUv.x*62.83185),0.,1.),2.4);
          float uplight=(.30+.70*ridge)*(.32+.74*exp(-3.1*abs(vMapUv.y-.45)));
          diffuseColor.rgb=diffuseColor.rgb*(vec3(.90,.92,1.00)+vec3(1.22,1.09,.52)*uplight);
        `,
        object:`
          vec3 n=normalize(cross(dFdx(lightPosition),dFdy(lightPosition)));
          float skylight=.44+.36*max(0.,dot(n,normalize(vec3(.51,.72,.36))));
          float lum=dot(diffuseColor.rgb,vec3(.23,.62,.15));
          vec3 exposure=vec3(.84,.87,1.00)*skylight+vec3(.83,.49,.20)*poolLight*exp(-max(0.,lightPosition.y-4.)*.084);
          diffuseColor.rgb*=mix(exposure,vec3(1.),smoothstep(.65,1.25,lum));
        `
      }[type];
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pre+text);
    };
    m.customProgramCacheKey=()=>type;
  }
  for(const key of ['paving','grass','stone'])illuminate(materials[key],'ground');
  illuminate(materials.road,'road');illuminate(materials.roof,'roof');illuminate(materials.arcade,'arcade');
  illuminate(materials.solid,'object');
  illuminate(materials.tree0,'tree');illuminate(materials.tree1,'tree');
}
function riversideGlints(){
  const pos=[],tc=[],rgb=[],distances=[],indices=[];
  glitterSources.forEach(([p,col,length,width],i)=>{
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
      pos.push(p.x,.032,p.z);tc.push(u,v);const c=color(col);rgb.push(c.r,c.g,c.b);distances.push(length,width);
    }
    for(const j of [0,1,2,0,2,3])indices.push(i*4+j);
  });
  const geometry=new T.BufferGeometry();geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(tc,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geometry.setAttribute('spread',new T.Float32BufferAttribute(distances,2));
  const mat=new T.ShaderMaterial({
   vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock:{value:0}},
   vertexShader:`attribute vec2 spread;varying vec3 tint;varying vec2 st,waterPos;
   void main(){vec2 direction=normalize(cameraPosition.xz-position.xz),side=vec2(direction.y,-direction.x);
   float dist=length(cameraPosition.xz-position.xz);
   float len=spread.x*clamp(dist/230.,.38,1.55);
   vec2 pt=position.xz+direction*(uv.y*len-.40)+side*uv.x*spread.y*(.60+.86*uv.y);
   waterPos=pt;st=uv;tint=color;gl_Position=projectionMatrix*viewMatrix*vec4(pt.x,.036,pt.y,1.);}`,
   fragmentShader:`varying vec3 tint;varying vec2 st,waterPos;uniform float clock;`+glslNoise+`
   void main(){float m=noise2(vec2(waterPos.x*.69+clock*.34,waterPos.y*3.5+clock*.81));
   float stripe=.5+.5*sin(waterPos.y*9.+waterPos.x*1.85+clock*2.7+9.*m);
   float body=exp(-3.6*st.x*st.x)*pow(clamp(1.-st.y,0.,1.),1.72)*smoothstep(.0,.07,st.y);
   float spark=smoothstep(.35,.86,.52*stripe+.67*m);
   gl_FragColor=vec4(tint,body*spark*(.55+.35*stripe));
   #include <colorspace_fragment>
   }`
  });
  const mesh=new T.Mesh(geometry,mat);mesh.frustumCulled=false;mesh.renderOrder=3;mesh.name='岸灯在波面上的碎光';world.add(mesh);return mesh;
}
