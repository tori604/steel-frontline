/* ---------- three.js ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.info.autoReset=false;   // FPS表示用に、1フレーム内の全パスの描画コールを数える
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const canvas=renderer.domElement;$('#game').appendChild(canvas);
const scene=new THREE.Scene();
{const c=document.createElement('canvas');c.width=2;c.height=256;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#2f5f93');g.addColorStop(.55,'#8fb3cf');g.addColorStop(1,'#d7e0e2');x.fillStyle=g;x.fillRect(0,0,2,256);scene.background=new THREE.CanvasTexture(c);}
const gradBg=scene.background;
scene.fog=new THREE.FogExp2(0xc3d3e0,.0062);   // 遠くへ向かって空の色にかすむ（空の地平線の色に合わせる）
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,500);camera.rotation.order='YXZ';scene.add(camera);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;
const hemi=new THREE.HemisphereLight(0xdfeeff,0x5a5040,.3);scene.add(hemi);
let roomEnv=null,hdrEnv=null;
try{if(THREE.RoomEnvironment){const pm=new THREE.PMREMGenerator(renderer);roomEnv=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;scene.environment=roomEnv}}catch(e){}
// 空と環境光：Poly Haven の HDRI（CC0）。画質「軽量」では使わない（今までの空と環境光のまま）
function applyEnv(){const hq=settings.gfx<=1&&hdrEnv;scene.environment=hq?hdrEnv:roomEnv;scene.background=hq?hdrEnv:gradBg;hemi.intensity=hq?.85:.3;hemi.groundColor.setHex(hq?0x8c8678:0x5a5040)}   // 日陰側の壁が暗くなりすぎないよう、空の光を足す
try{if(THREE.RGBELoader)new THREE.RGBELoader().setDataType(THREE.FloatType).load('assets/polyhaven/sky_kloofendal_48d_puresky_1k.hdr',t=>{
  {const d=t.image.data,k=.4,st=t.format===THREE.RGBAFormat?4:3;for(let i=0;i<d.length;i+=st){const l=d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722;d[i]=(l+(d[i]-l)*k)*1.7;d[i+1]=(l+(d[i+1]-l)*k)*1.7;d[i+2]=(l+(d[i+2]-l)*k)*1.7}t.needsUpdate=true}   // 空の青を少し薄く（彩度を下げる）
  const pm=new THREE.PMREMGenerator(renderer);hdrEnv=pm.fromEquirectangular(t).texture;t.dispose();pm.dispose();applyEnv()})}catch(e){}
const ANISO=renderer.capabilities.getMaxAnisotropy();
let composer=null,bloomPass=null,fxaa=null,ssaoPass=null;
try{if(THREE.EffectComposer&&THREE.UnrealBloomPass){composer=new THREE.EffectComposer(renderer);composer.addPass(new THREE.RenderPass(scene,camera));
 bloomPass=new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.55,.4,.93);composer.addPass(bloomPass);
 if(THREE.FXAAShader){fxaa=new THREE.ShaderPass(THREE.FXAAShader);composer.addPass(fxaa)}
 // 画質「高」だけ：SSAO（物の隙間や角の影）。爆発などの発光エフェクトは法線の描画から外す
 if(THREE.SSAOPass){ssaoPass=new THREE.SSAOPass(scene,camera,innerWidth,innerHeight);ssaoPass.kernelRadius=2.2;ssaoPass.minDistance=.0006;ssaoPass.maxDistance=.012;ssaoPass.kernelSize=16;ssaoPass.enabled=false;composer.insertPass(ssaoPass,1);
  {const ss=ssaoPass.setSize.bind(ssaoPass);ssaoPass.setSize=(w,h)=>ss(Math.max(1,w*.7|0),Math.max(1,h*.7|0));ssaoPass.setSize(innerWidth,innerHeight)}   // SSAO は縦横7割の解像度（面積では約半分）で計算する。半分（縦横1/2）だと縁がギザギザに見えたため   // SSAO は半分の解像度で計算する
  const sr=ssaoPass.render.bind(ssaoPass);ssaoPass.render=function(...a){const hid=[];if(typeof fx!=='undefined')for(const f of fx)if(f.m&&f.m.visible){f.m.visible=false;hid.push(f.m)}sr(...a);for(const m of hid)m.visible=true}}}}catch(e){composer=null}
function sizeFx(){if(!composer)return;const pr=renderer.getPixelRatio();composer.setSize(innerWidth,innerHeight);if(fxaa)fxaa.material.uniforms.resolution.value.set(1/(innerWidth*pr),1/(innerHeight*pr))}
function applyGfx(){const q=GFX[settings.gfx];if(ssaoPass)ssaoPass.enabled=!!settings.ssao&&settings.gfx<=1;   // SSAO は画質とは別の設定（初期オフ）applyEnv();if(typeof mapApplyGfx==='function')mapApplyGfx();renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.pr));renderer.setSize(innerWidth,innerHeight);
 if(sun.shadow.mapSize.x!==q.sh){sun.shadow.mapSize.set(q.sh,q.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sizeFx()}
const sun=new THREE.DirectionalLight(0xfff1dc,1.05);sun.position.set(40,95,30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-95,right:95,top:62,bottom:-62,far:240});sun.shadow.bias=-.0005;scene.add(sun);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();sizeFx()});
// 太陽の光芒
{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,250,235,1)');g.addColorStop(.15,'rgba(255,240,210,.8)');g.addColorStop(1,'rgba(255,230,200,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));sp.position.set(160,300,120);sp.scale.set(90,90,1);scene.add(sp)}

