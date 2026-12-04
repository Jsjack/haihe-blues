'use strict';

let renderer, camera, mirror, water, waterMaterial, mirrorImage, sceneImage, finalPass, postScene, screenCamera;
let moveActors, frameWidth, frameHeight;
const filmCanvas=document.querySelector('#view');
const filmDuration=Number(document.getElementById('film').dataset.duration);
const filmState={time:0,ready:false};
const glslNoise=`
  float hash21(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
  }
  float noise2(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
               mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
  }
  float fbm(vec2 p){return .55*noise2(p)+.27*noise2(p*2.04+17.)+.13*noise2(p*4.13-8.)+.05*noise2(p*8.25+11.);}
`;
function buildSky(){
  const sky=new T.Mesh(new T.SphereGeometry(8000,48,22),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 vDirection;void main(){vDirection=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`varying vec3 vDirection;`+glslNoise+`
    void main(){
      vec3 dir=normalize(vDirection);float h=dir.y;
      float east=smoothstep(-.60,.78,dir.x);
      vec3 line=mix(vec3(.12,.36,.56),vec3(.68,.72,.77),east);
      vec3 upper=mix(vec3(.018,.32,.595),vec3(.034,.53,.76),east);
      vec3 sky=mix(line,upper,1.-exp(-max(h,0.)*6.8));
      sky=mix(sky,vec3(.013,.25,.52),smoothstep(.36,1.0,h)*.54);
      vec2 uv=vec2(atan(dir.x,-dir.z),h);
      float haze=fbm(uv*vec2(4.5,22.)+vec2(.6,.82));
      float veil=smoothstep(.40,.75,haze)*exp(-abs(h-.105)*8.)*(.08+.25*east);
      sky=mix(sky,vec3(.73,.79,.83),veil);
      float cirrus=fbm(uv*vec2(13.,67.)+vec2(4.3,-3.1)+haze*.85);
      sky+=vec3(.11,.10,.105)*(cirrus-.48)*exp(-abs(h-.18)*5.)*(.25+.75*east);
      sky=mix(sky,line,1.-smoothstep(-.12,.02,h));
      gl_FragColor=vec4(pow(max(sky,.0),vec3(2.18)),1.);
      #include <colorspace_fragment>
    }`
  }));sky.name='暮色天空';sky.renderOrder=-50;sky.frustumCulled=false;world.add(sky);
}
function makeGlows(){
  const positions=[],colors=[],sizes=[];
  for(const [p,c,s] of lightPoints){positions.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);sizes.push(s);}
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
  const mat=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{framePixels:{value:1080}},
    vertexShader:`attribute float size;uniform float framePixels;varying vec3 vTint;
    void main(){vTint=color;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(size*framePixels*projectionMatrix[1][1]/max(2.,-2.*v.z),2.0,66.);}`,
    fragmentShader:`varying vec3 vTint;void main(){vec2 s=gl_PointCoord-.5;float rr=dot(s,s);
    float a=exp(-rr*38.)*.24+exp(-rr*285.)*.48;gl_FragColor=vec4(vTint,a);}`
  });
  const pts=new T.Points(geo,mat);pts.name='灯具光晕';pts.renderOrder=5;world.add(pts);
  return mat;
}
let glowMaterial,riverGlints;
function reflectedEnvironment(){
  const env=canvasMap(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#38749f');grad.addColorStop(.43,'#acb5c5');grad.addColorStop(.53,'#84756e');
    grad.addColorStop(.69,'#504753');grad.addColorStop(1,'#322e38');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.drawImage(materials.cityscape.map.image,0,146,w,181);
    for(let i=0;i<33;i++){const x=(i*97)%1024;g.fillStyle=i%4?'#c29970':'#f1d4a8';g.fillRect(x,279+(i%3)*6,1+i%3,5+i%5);}
  },false);
  env.mapping=T.EquirectangularReflectionMapping;
  const gen=new T.PMREMGenerator(renderer);
  world.environment=gen.fromEquirectangular(env).texture;gen.dispose();env.dispose();
  world.add(new T.HemisphereLight('#e8edff','#716366',1.55));
  const key=new T.DirectionalLight('#ffe7c9',1.25);key.position.set(60,110,26);world.add(key);
}
function buildWater(){
  waterMaterial=new T.ShaderMaterial({
    uniforms:{mirrorMap:{value:null},mirrorVP:{value:new T.Matrix4()},uTime:{value:0},eye:{value:vec()},wake0:{value:new T.Vector4()},wake1:{value:new T.Vector4()}},
    vertexShader:`uniform mat4 mirrorVP;varying vec3 wPos;varying vec4 vReflect;
    void main(){vec4 w=modelMatrix*vec4(position,1.);wPos=w.xyz;vReflect=mirrorVP*w;
    gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`
    uniform sampler2D mirrorMap;uniform float uTime;uniform vec3 eye;uniform vec4 wake0,wake1;
    varying vec3 wPos;varying vec4 vReflect;
    `+glslNoise+`
    float shipWake(vec4 ship,vec2 p,float scale){
      vec2 d=p-ship.xy;float aft=-dot(d,ship.zw);
      float side=abs(dot(d,vec2(-ship.w,ship.z)));
      float trail=max(aft-5.8*scale,0.), start=smoothstep(-1.,7.*scale,aft);
      float width=1.4*scale+.19*trail;
      float reach=(side-width)/(.38+.018*trail);
      float line=exp(-reach*reach);
      float center=exp(-side*side/(1.7+.07*trail))*exp(-trail/12.);
      return (line*.75+center*.75)*start*exp(-trail/(25.*scale));
    }
    void main(){
      vec2 p=wPos.xz;float t=uTime;
      float dist=length(eye-wPos);
      float r1=noise2(p*vec2(.17,.43)+vec2(.32*t,-.23*t));
      float r2=noise2(p*vec2(.48,1.22)+vec2(-.3*t,.42*t));
      float phase=p.y*2.34+p.x*.42+4.8*r1+t*1.48;
      float wave=sin(phase)+.53*sin(phase*1.72-r2*6.+t*.36);
      float fine=sin(p.y*7.64+p.x*1.72+6.28*r2+t*3.4)*exp(-dist*.0024);
      vec2 slope=vec2((r1-.5)*.62+(r2-.5)*.54+.16*sin(p.x*.48+p.y*.19+t),
                       .48*wave+.33*fine+(r1-.5)*.55);
      vec3 view=normalize(eye-wPos);float grazing=1.-clamp(view.y,0.,1.);
      vec2 uv=vReflect.xy/vReflect.w*.5+.5;
      float amplitude=mix(.004,.015,grazing);
      uv+=slope*vec2(amplitude,amplitude*1.40);
      uv=clamp(uv,vec2(.002),vec2(.998));
      float rough=1.2+1.25*r1+.55*grazing;
      vec3 reflected=textureLod(mirrorMap,uv,rough).rgb*.42;
      reflected+=textureLod(mirrorMap,clamp(uv+vec2(.0007,.0046),.002,.998),rough+.4).rgb*.24;
      reflected+=textureLod(mirrorMap,clamp(uv-vec2(.0009,.0057),.002,.998),rough+.6).rgb*.22;
      reflected+=textureLod(mirrorMap,clamp(uv+vec2(.0003,.0109),.002,.998),rough+1.).rgb*.12;
      float luma=dot(reflected,vec3(.25,.57,.18));
      float warm=smoothstep(.012,.25,reflected.r-.68*reflected.b);
      float bright=smoothstep(.30,.92,luma);
      float spec=(.41+.30*grazing+.064*wave)*(.057+.84*warm+.50*bright);
      vec3 base=vec3(.0022,.0061,.0118)*(1.+.23*r1);
      vec3 river=base+reflected*vec3(.83,.89,.98)*spec;
      river+=reflected*bright*(.22+.24*max(0.,wave));
      float wake=shipWake(wake0,p,1.)+shipWake(wake1,p,.73);
      float foam=clamp(wake*(.23+1.05*r2)*(.54+.40*fine),0.,.72);
      river=mix(river,vec3(.40,.50,.53),foam);
      gl_FragColor=vec4(river,1.);
      #include <colorspace_fragment>
    }`
  });
  water=new T.Mesh(new T.PlaneGeometry(4400,5100),waterMaterial);
  water.rotation.x=-Math.PI/2;water.position.set(0,0,-1050);water.name='海河水面';world.add(water);
}
function postProcessing(){
  const targetOptions={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
  mirrorImage=new T.WebGLRenderTarget(2,2,targetOptions);
  mirrorImage.texture.generateMipmaps=true;mirrorImage.texture.minFilter=T.LinearMipmapLinearFilter;
  sceneImage=new T.WebGLRenderTarget(2,2,{...targetOptions,samples:4});
  sceneImage.texture.generateMipmaps=true;sceneImage.texture.minFilter=T.LinearMipmapLinearFilter;
  waterMaterial.uniforms.mirrorMap.value=mirrorImage.texture;
  postScene=new T.Scene();screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  finalPass=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{image:{value:sceneImage.texture},pixel:{value:new T.Vector2()}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D image;uniform vec2 pixel;varying vec2 vUv;
    void main(){
      vec3 c=texture2D(image,vUv).rgb;
      vec3 bloom=max(min(textureLod(image,vUv,3.6).rgb,2.0)-.36,0.)*.19+max(min(textureLod(image,vUv,5.2).rgb,2.0)-.21,0.)*.10;
      c+=bloom;
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(l),c,1.046);
      c=max(c,0.)*vec3(1.035,1.008,1.018);
      c=c*(1.+.065*c)/(1.+.145*c);
      vec2 q=(vUv-.5)*vec2(1.08,.85);
      c*=1.-.22*dot(q,q);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb+=grain/325.;
    }`});
  postScene.add(new T.Mesh(new T.PlaneGeometry(2,2),finalPass));
}
function resizeFilm(w,h){
  frameWidth=Math.max(2,Math.round(w));frameHeight=Math.max(2,Math.round(h));
  renderer.setSize(frameWidth,frameHeight,false);
  sceneImage.setSize(frameWidth,frameHeight);
  mirrorImage.setSize(Math.max(2,Math.round(frameWidth*.72)),Math.max(2,Math.round(frameHeight*.72)));
  finalPass.uniforms.pixel.value.set(1/frameWidth,1/frameHeight);
}
function cameraAt(t){
  const openingDuration=10;
  const u=clamp(t/openingDuration,0,1);
  const extensionDuration=filmDuration-openingDuration;
  const v=clamp((t-openingDuration)/extensionDuration,0,1);
  const settle=v*v*(3-2*v);
  // Carry the incoming velocity through the join. Both the drift and the
  // upward tilt ease to rest as the stonework and clock face fill the shot.
  const carry=extensionDuration*v*(1-v)*(1-v);
  const s=u*.14+.86*(u*u*(3-2*u))+(.14/openingDuration)*carry;
  const x=mix(36*s*s+3.8*Math.sin(s*Math.PI*1.1),55.0,settle);
  const y=mix(110-100.7*(s+.17*Math.sin(Math.PI*s)),9.35,settle);
  const z=mix(-262.0*s,-277.3,settle);
  const yaw=mix(.27*s*s+.022*Math.sin(Math.PI*s),.123,settle);
  const pitch=T.MathUtils.degToRad(13)*settle;
  camera.position.set(x,y,z);
  camera.rotation.set(pitch,-yaw,0,'YXZ');
  camera.fov=mix(mix(50.4,52.4,s),52.9,settle);camera.aspect=frameWidth/frameHeight;
  camera.updateProjectionMatrix();
  const horizon=mix(mix(.39,.538,s),.585,settle);
  camera.projectionMatrix.elements[9]=2*horizon-1;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld();
  mirror.copy(camera,false);mirror.position.y=-y;mirror.rotation.x=-pitch;mirror.projectionMatrix.copy(camera.projectionMatrix);
  mirror.projectionMatrix.elements[9]*=-1;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();mirror.updateMatrixWorld();
}
function drawFilm(t){
  filmState.time=clamp(t,0,filmDuration);
  if(!filmState.ready)return;
  cameraAt(filmState.time);moveActors(filmState.time);
  const u=waterMaterial.uniforms;
  u.uTime.value=filmState.time;u.eye.value.copy(camera.position);
  u.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  riverGlints.material.uniforms.clock.value=filmState.time;
  water.visible=false;riverGlints.visible=false;glowMaterial.uniforms.framePixels.value=mirrorImage.height;
  renderer.setRenderTarget(mirrorImage);renderer.render(world,mirror);
  water.visible=true;riverGlints.visible=true;glowMaterial.uniforms.framePixels.value=frameHeight;
  renderer.setRenderTarget(sceneImage);renderer.render(world,camera);
  renderer.setRenderTarget(null);renderer.render(postScene,screenCamera);
}
async function startFilm(){
  await makeMaterials();
  renderer=new T.WebGLRenderer({canvas:filmCanvas,antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(1);
  world.fog=new T.FogExp2('#74859e',.00038);
  camera=new T.PerspectiveCamera(50.4,16/9,.24,9100);mirror=new T.PerspectiveCamera();
  reflectedEnvironment();
  buildSky();assembleRiverbanks();urbanFabric();buildPalaces();inlandDistrict();
  bridge([1051,516],[1188,520],true);bridge([998,582],[1175,600],false);
  buildLightField();finishGeometry();buildWater();riverGlints=riversideGlints();glowMaterial=makeGlows();moveActors=actors();
  postProcessing();resizeFilm(filmCanvas.width,filmCanvas.height);
  filmState.ready=true;drawFilm(filmState.time);
  return true;
}
window.harborFilm={draw:drawFilm,resize:(w,h)=>{resizeFilm(w,h);drawFilm(filmState.time);},
  state:filmState,stats:()=>({revision:T.REVISION,width:frameWidth,height:frameHeight,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,eye:camera.position.toArray()})};
window.harborFilm.ready=startFilm();
