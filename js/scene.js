/* ---------- three.js ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const canvas=renderer.domElement;$('#game').appendChild(canvas);
const scene=new THREE.Scene();
{const c=document.createElement('canvas');c.width=2;c.height=256;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#2f5f93');g.addColorStop(.55,'#8fb3cf');g.addColorStop(1,'#d7e0e2');x.fillStyle=g;x.fillRect(0,0,2,256);scene.background=new THREE.CanvasTexture(c);}
scene.fog=new THREE.Fog(0xc6d3da,70,210);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,500);camera.rotation.order='YXZ';scene.add(camera);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;
const hemi=new THREE.HemisphereLight(0xdfeeff,0x5a5040,.3);scene.add(hemi);
try{if(THREE.RoomEnvironment){const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture}}catch(e){}
const ANISO=renderer.capabilities.getMaxAnisotropy();
let composer=null,bloomPass=null,fxaa=null;
try{if(THREE.EffectComposer&&THREE.UnrealBloomPass){composer=new THREE.EffectComposer(renderer);composer.addPass(new THREE.RenderPass(scene,camera));
 bloomPass=new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.55,.4,.93);composer.addPass(bloomPass);
 if(THREE.FXAAShader){fxaa=new THREE.ShaderPass(THREE.FXAAShader);composer.addPass(fxaa)}}}catch(e){composer=null}
function sizeFx(){if(!composer)return;const pr=renderer.getPixelRatio();composer.setSize(innerWidth,innerHeight);if(fxaa)fxaa.material.uniforms.resolution.value.set(1/(innerWidth*pr),1/(innerHeight*pr))}
function applyGfx(){const q=GFX[settings.gfx];renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.pr));renderer.setSize(innerWidth,innerHeight);
 if(sun.shadow.mapSize.x!==q.sh){sun.shadow.mapSize.set(q.sh,q.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sizeFx()}
const sun=new THREE.DirectionalLight(0xfff1dc,1.05);sun.position.set(40,95,30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-95,right:95,top:62,bottom:-62,far:240});sun.shadow.bias=-.0005;scene.add(sun);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();sizeFx()});
// 太陽の光芒
{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,250,235,1)');g.addColorStop(.15,'rgba(255,240,210,.8)');g.addColorStop(1,'rgba(255,230,200,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));sp.position.set(160,300,120);sp.scale.set(90,90,1);scene.add(sp)}

