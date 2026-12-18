/* ---------- 機体モデル ---------- */
const TEAMCOL=[{body:0xe6ebf1,trim:0x2f7bff,glow:0x7fe8ff,shot:0x7fe8ff},{body:0x3b3f47,trim:0xff5a1f,glow:0xffb020,shot:0xffa94d}];
function markerTex(color){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=color;x.strokeStyle='#000';x.lineWidth=4;x.beginPath();x.moveTo(32,56);x.lineTo(10,16);x.lineTo(54,16);x.closePath();x.stroke();x.fill();return new THREE.CanvasTexture(c)}
const MK=[markerTex('#6fb6ff'),markerTex('#ff6a3a')];
const PALS={striker:{body:0xe6e7e3,sec:0x8d9196,dark:0x3c3f44},bulwark:{body:0x585b5f,sec:0x9a9270,dark:0x34363a},falcon:{body:0xd3d6da,sec:0x3d4759,dark:0x2b2f36},
 mender:{body:0xe3e5e1,sec:0x8fb5ae,dark:0x3d4246},phantom:{body:0x3b3e45,sec:0xd8d9d4,dark:0x24272c},howitzer:{body:0x5f6e45,sec:0x8a7d55,dark:0x3b3d3a}};
function buildMech(cid,team){
 const T=TEAMCOL[rel(team)],P=PALS[cid],root=new THREE.Group(),g=new THREE.Group(),mats=[];root.add(g); // root：位置と向き／g：全身の動き（足元が支点）
 const S=(c,o)=>{const m=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.5,metalness:.35,envMapIntensity:.6},o||{}));mats.push(m);return m};
 const Gl=c=>{const m=new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.7),toneMapped:false});mats.push(m);return m};
 const body=S(P.body),sec=S(P.sec),dark=S(P.dark,{roughness:.8}),trim=S(T.trim,{roughness:.45}),glow=Gl(T.glow);
 const B=(w,h,d,m,x,y,z,p=g,rx=0,ry=0,rz=0)=>{const me=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);me.position.set(x,y,z);me.rotation.set(rx,ry,rz);me.castShadow=true;p.add(me);return me};
 const C=(r,h,m,x,y,z,p=g,rx=0,ry=0,rz=0)=>{const me=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),m);me.position.set(x,y,z);me.rotation.set(rx,ry,rz);me.castShadow=true;p.add(me);return me};
 const grp=(x,y,z,p=g)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);return q};
 const leg=(x,hy,w,tl,sl,m1,m2,foot,knee)=>{const l=grp(x,hy,0);B(w,tl,w*1.1,m1,0,-tl/2,0,l);B(w*.85,.26,w*.5,knee||dark,0,-tl,-w*.45,l);B(w*1.05,sl,w*1.15,m2,0,-tl-sl/2-.05,0,l);B(w*1.2,.28,foot,dark,0,-hy+.14,-.12,l);return l};
 let legL,legR,torso,gun;
 const arms=(x,up,fa,mu,mf,yo=0)=>{for(const s of[-1,1]){B(up,.5,up*1.1,mu,s*x,-.2+yo,0,torso);B(fa,.58,fa*1.1,mf,s*x,-.72+yo,0,torso)}};
 if(cid==='striker'){
  legL=leg(-.45,1.25,.5,.55,.5,body,body,.85,trim);legR=leg(.45,1.25,.5,.55,.5,body,body,.85,trim);
  B(1.1,.4,.7,dark,0,1.35,0);for(const s of[-1,1])B(.5,.45,.12,body,s*.32,1.2,-.38);
  torso=grp(0,1.95,0);B(1.4,.9,.95,body,0,0,0,torso);B(.5,.3,.2,trim,0,.25,-.45,torso);for(const s of[-1,1])B(.38,.16,.08,trim,s*.38,.02,-.5,torso);B(.8,.35,.7,dark,0,-.55,0,torso);
  B(.5,.45,.5,body,0,.75,0,torso);B(.4,.09,.05,glow,0,.76,-.26,torso);B(.12,.12,.12,trim,0,1.02,-.12,torso);
  for(const s of[-1,1]){B(.62,.5,.72,body,s*1,.25,0,torso);B(.64,.12,.74,trim,s*1,.43,0,torso);
   B(.55,1.15,.6,body,s*.58,.85,.62,torso,0,0,s*-.15);B(.36,.38,.05,dark,s*.6,.95,.31,torso,0,0,s*-.15);B(.3,.08,.05,glow,s*.6,.85,.28,torso,0,0,s*-.15)}
  B(.12,1.5,.4,body,1.38,-.05,.6,torso,0,0,.28);
  arms(1,.3,.38,dark,body);gun=grp(1,-.88,-.2,torso);B(.22,.28,1.4,dark,0,0,-.55,gun);B(.1,.32,.16,dark,0,-.25,-.3,gun);B(.06,.06,.06,trim,0,.17,-.9,gun);
 }
 if(cid==='bulwark'){
  g.scale.setScalar(1.1);
  legL=leg(-.52,1.2,.62,.45,.5,body,body,.95,sec);legR=leg(.52,1.2,.62,.45,.5,body,body,.95,sec);
  B(1.3,.45,.8,dark,0,1.3,0);B(.5,.5,.12,sec,0,1.15,-.42);
  torso=grp(0,1.95,0);B(1.9,1.1,1.15,body,0,.05,0,torso);B(.9,.4,.12,sec,0,-.25,-.58,torso);for(const s of[-1,1])B(.25,.1,.06,trim,s*.6,.25,-.59,torso);
  B(.95,.5,.45,sec,0,.55,.15,torso);B(.5,.42,.5,body,0,.55,-.15,torso);B(.36,.08,.05,glow,0,.56,-.41,torso);
  for(const s of[-1,1]){B(.82,.75,.95,body,s*1.32,.3,0,torso);B(.84,.2,.97,sec,s*1.32,.62,0,torso);B(.08,.3,.97,trim,s*1.75,.3,0,torso);B(.32,.5,.32,dark,s*.55,.75,.45,torso)}
  B(.4,.5,.45,dark,1.32,-.35,0,torso);B(.58,.62,.68,body,1.32,-.85,-.1,torso);B(.6,.14,.7,sec,1.32,-.62,-.1,torso);
  gun=grp(1.32,-.98,-.6,torso);C(.26,.4,sec,0,0,0,gun,PI/2);for(let i=0;i<6;i++){const a=i/6*2*PI;C(.055,1.05,dark,Math.cos(a)*.15,Math.sin(a)*.15,-.65,gun,PI/2)}C(.2,.08,dark,0,0,-1.15,gun,PI/2);
  B(.4,.9,.45,body,-1.32,-.6,0,torso);const sh=grp(-1.78,-.55,-.15,torso);B(.22,2.6,1.25,body,0,0,0,sh);for(const y of[-1.22,1.22])B(.24,.16,1.3,sec,0,y,0,sh);B(.24,1.1,.7,sec,0,.2,0,sh);B(.25,.1,.3,trim,0,.85,-.4,sh);
 }
 if(cid==='falcon'){
  legL=leg(-.38,1.45,.36,.65,.6,body,body,.8,sec);legR=leg(.38,1.45,.36,.65,.6,body,body,.8,sec);
  for(const L of[legL,legR])B(.3,.45,.06,sec,0,-.95,-.22,L);
  B(.8,.35,.55,dark,0,1.5,0);for(const s of[-1,1])B(.3,.5,.08,sec,s*.25,1.3,-.3);
  torso=grp(0,2.05,0);B(1.1,.75,.7,sec,0,0,0,torso);B(.5,.3,.1,body,0,-.25,-.36,torso);for(const s of[-1,1])B(.25,.08,.06,dark,s*.3,.05,-.36,torso);B(.5,.4,.45,dark,0,-.5,0,torso);
  B(.36,.4,.4,body,0,.62,0,torso);B(.3,.2,.06,sec,0,.56,-.21,torso);C(.075,.06,glow,.1,.67,-.23,torso,PI/2);B(.08,.04,.03,glow,-.08,.67,-.22,torso);
  B(.035,.85,.035,dark,0,1.2,0,torso);for(const s of[-1,1])B(.04,.4,.15,body,s*.2,.88,0,torso,0,0,s*-.2);
  for(const s of[-1,1]){B(.5,.35,.55,sec,s*.75,.2,0,torso);B(.52,.06,.57,trim,s*.75,.3,0,torso);B(.06,.38,.15,sec,s*.97,.5,.1,torso);B(.12,.5,.12,body,s*.35,.55,.33,torso)}
  for(const s of[-1,1]){B(.22,.6,.24,body,s*.75,-.3,0,torso);B(.26,.6,.28,body,s*.75,-.9,0,torso);B(.28,.08,.3,sec,s*.75,-.75,0,torso)}
  gun=grp(.75,-1.15,-.25,torso);B(.12,.16,2.6,dark,0,0,-1,gun);C(.07,.55,dark,0,.17,-.45,gun,PI/2);B(.08,.08,.06,glow,0,.17,-.75,gun);B(.06,.3,.06,dark,0,-.2,-1.6,gun,.3);
 }
 if(cid==='mender'){
  const pack=S(0xc8cac6),green=Gl(0x6dffb0);
  legL=leg(-.45,1.25,.55,.5,.55,body,body,.85,sec);legR=leg(.45,1.25,.55,.5,.55,body,body,.85,sec);
  B(1.05,.4,.7,dark,0,1.35,0);for(const s of[-1,1])B(.22,.3,.3,sec,s*.6,1.35,-.1);
  torso=grp(0,1.95,0);B(1.45,.85,1,body,0,0,0,torso);B(.9,.3,.1,sec,0,-.25,-.51,torso);for(const s of[-1,1])B(.25,.06,.05,green,s*.35,.15,-.51,torso);B(.8,.35,.7,dark,0,-.55,0,torso);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(.32,16,12),body);hd.position.set(0,.76,0);hd.castShadow=true;torso.add(hd);B(.42,.13,.06,glow,0,.72,-.3,torso);for(const s of[-1,1])B(.08,.18,.18,sec,s*.32,.74,0,torso);
  for(const s of[-1,1]){B(.66,.55,.76,body,s*1.03,.22,0,torso);B(.68,.06,.4,green,s*1.03,.5,-.12,torso);B(.68,.1,.78,trim,s*1.03,.02,0,torso);
   B(.3,.5,.34,dark,s*1.03,-.25,0,torso);B(.44,.6,.48,body,s*1.03,-.78,0,torso);B(.46,.1,.5,sec,s*1.03,-.6,0,torso);
   B(.08,.6,.08,body,s*.48,1,.72,torso,0,0,s*-.4);B(.08,.45,.08,body,s*.66,1.38,.62,torso,0,0,s*.6);B(.16,.12,.1,dark,s*.5,1.5,.55,torso)}
  B(1.3,1.1,.6,pack,0,.25,.8,torso);B(.9,.08,.05,green,0,.45,1.11,torso);
  gun=grp(1.03,-.98,-.25,torso);B(.18,.24,.9,dark,0,0,-.35,gun);B(.08,.25,.12,dark,0,-.2,-.1,gun);
 }
 if(cid==='phantom'){
  const cloth=S(0x3e4239,{roughness:1,metalness:0}),blade=Gl(0xff7a2a);
  legL=leg(-.4,1.3,.4,.55,.6,body,body,.85,sec);legR=leg(.4,1.3,.4,.55,.6,body,body,.85,sec);
  for(const L of[legL,legR])B(.3,.45,.06,sec,0,-.95,-.25,L);
  B(.85,.35,.55,dark,0,1.4,0);B(.6,.95,.05,cloth,0,.95,-.36);for(const s of[-1,1])B(.05,1.05,.6,cloth,s*.5,.9,0,g,0,0,s*.15);B(.85,1.05,.05,cloth,0,.9,.36);
  torso=grp(0,1.95,0);B(1.25,.85,.8,body,0,0,0,torso);B(.8,.4,.1,sec,0,.1,-.41,torso);for(const s of[-1,1])B(.2,.05,.04,glow,s*.3,-.06,-.44,torso);B(.6,.4,.6,dark,0,-.55,0,torso);
  B(.38,.45,.42,body,0,.75,0,torso);B(.3,.22,.22,dark,0,.66,-.24,torso);B(.27,.05,.04,glow,0,.76,-.37,torso);B(.07,.3,.07,body,.13,1.04,0,torso,0,0,-.45);
  for(const s of[-1,1]){B(.55,.45,.65,body,s*.9,.25,0,torso,0,0,s*.2);B(.2,.08,.2,trim,s*1.05,.47,-.18,torso);B(.06,1.45,.75,cloth,s*1.18,-.45,.18,torso,0,0,s*.12);
   B(.24,.5,.27,body,s*.9,-.2,0,torso);B(.3,.58,.32,sec,s*.9,-.72,0,torso)}
  const bl=grp(.9,-1.05,-.15,torso);B(.08,.18,1.9,blade,0,0,-.9,bl,.45);B(.14,.14,.3,dark,0,0,-.05,bl);
  gun=grp(-.9,-1.02,-.25,torso);B(.16,.2,1.05,dark,0,0,-.4,gun);B(.12,.12,.35,sec,0,-.14,-.55,gun);
 }
 if(cid==='howitzer'){
  legL=leg(-.55,1.25,.6,.5,.55,sec,body,.95,body);legR=leg(.55,1.25,.6,.5,.55,sec,body,.95,body);
  for(const s of[-1,1]){B(.1,1.4,.1,dark,s*1.15,.65,0,g,0,0,s*.35);B(.38,.1,.42,dark,s*1.38,.05,0);B(.13,.35,.13,trim,s*1.02,1.0,0,g,0,0,s*.35)}
  B(1.2,.45,.75,dark,0,1.32,0);B(.45,.5,.12,body,0,1.15,-.4);
  torso=grp(0,1.95,0);B(1.6,.95,1.05,body,0,0,0,torso);for(const s of[-1,1])B(.5,.4,.1,sec,s*.45,.05,-.53,torso);
  C(.27,.06,dark,0,-.05,-.54,torso,PI/2);C(.2,.08,glow,0,-.05,-.57,torso,PI/2);B(.8,.35,.7,dark,0,-.58,0,torso);
  B(.42,.4,.45,body,0,.68,0,torso);B(.3,.06,.05,glow,0,.68,-.24,torso);
  for(const s of[-1,1]){B(.72,.6,.8,sec,s*1.08,.25,0,torso);B(.12,.12,.05,trim,s*.6,.4,-.53,torso);
   B(.32,.5,.36,dark,s*1.08,-.25,0,torso);B(.46,.6,.5,sec,s*1.08,-.78,0,torso);
   B(.55,.5,.6,body,s*.62,.75,.45,torso);for(const o of[-.15,.15])C(.08,1.9,dark,s*.62+o,1.7,.4,torso,0,0,s*-.22)}
  gun=grp(1.02,.72,-.25,torso);B(.6,.6,2.2,body,0,0,-.3,gun);B(.62,.62,.3,sec,0,0,-1.2,gun);B(.55,.55,.05,dark,0,0,-1.42,gun);B(.62,.62,.08,trim,0,0,-.95,gun);
 }
 const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:MK[rel(team)],depthTest:false,transparent:true}));marker.scale.set(.9,.9,1);marker.renderOrder=9;scene.add(marker);
 const mech={g:root,pose:g,cid,mats,legL,legR,torso,gun,marker,an:null,dieT:0};
 if(GLB_MODELS.includes(cid))attachModel(mech,cid,team);
 return mech;
}
function setOpacity(m,o){for(const x of m.mats){x.transparent=o<1;x.opacity=o;x.depthWrite=o>=1;if(x.uniforms&&x.uniforms.uo)x.uniforms.uo.value=o}}

/* ---------- GLB モデル（models/<機体ID>.glb があれば箱モデルの代わりに使う） ---------- */
const GLB_MODELS=['striker','bulwark','falcon','mender','phantom','howitzer'];            // GLB を用意した機体。読み込み中・失敗時は箱モデルのまま
const MECH_H=3.3;                         // 箱モデルの背丈（m）に合わせる
// 機体ごとの調整：yaw=正面を -Z に向ける回転（glTF の正面は +Z のことが多い）／s=背丈の倍率／k=輪郭の太さの倍率
const GLB_CFG={striker:{yaw:Math.PI},bulwark:{yaw:Math.PI,s:1.1},falcon:{yaw:Math.PI,k:.8},mender:{yaw:Math.PI},phantom:{yaw:Math.PI},howitzer:{yaw:Math.PI,s:1.35,k:.6}};   // howitzer は砲身を除いた体の高さで 3.3m（砲身は上へはみ出す）
const OUTLINE_K=.003, OUTLINE_MIN=.02;   // 輪郭の太さ：距離に比例する分（見た目の角度）と、近くでの最小値（m）
const glbCache={};
function loadGlb(cid){
 if(!glbCache[cid])glbCache[cid]=new Promise(res=>{
  if(!THREE.GLTFLoader){res(null);return}
  new THREE.GLTFLoader().load('models/'+cid+'.glb?v='+ASSET_VER,gl=>{
   try{const root=gl.scene,box=new THREE.Box3().setFromObject(root),sz=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
    root.position.set(-c.x,-box.min.y,-c.z);                // 足元を y=0、水平は中央に
    const holder=new THREE.Group();holder.add(root);const cf=GLB_CFG[cid]||{};holder.scale.setScalar(MECH_H*(cf.s||1)/sz.y);holder.rotation.y=cf.yaw||0;
    res(holder)}catch(e){res(null)}},undefined,err=>{console.warn('GLB の読み込みに失敗（箱モデルで表示します）:',cid,err&&err.message||err);res(null)})});
 return glbCache[cid]}
// 輪郭：少し膨らませた裏面だけのメッシュ（inverted hull）。膨らみは画面上でほぼ一定の太さになるよう距離に比例させる
function outlineMat(color,kk){return new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:true,fog:false,
 uniforms:{col:{value:new THREE.Color(color).multiplyScalar(1.6)},uo:{value:1},k:{value:OUTLINE_K*kk},mn:{value:OUTLINE_MIN*kk}},
 vertexShader:'uniform float k,mn;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);mv.xyz+=n*(mn+k*(-mv.z));gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform vec3 col;uniform float uo;void main(){gl_FragColor=vec4(col,uo);}'})}
function attachModel(mech,cid,team){
 loadGlb(cid).then(tpl=>{
  if(!tpl)return;
  const m=tpl.clone(true),meshes=[],ms=[],om=outlineMat(TEAMCOL[rel(team)].trim,(GLB_CFG[cid]||{}).k||1);
  m.traverse(o=>{if(o.isMesh)meshes.push(o)});
  for(const o of meshes){o.material=o.material.clone();o.castShadow=true;ms.push(o.material);const ol=new THREE.Mesh(o.geometry,om);ol.frustumCulled=false;o.add(ol)}
  if(!ms.length)return;
  for(const c of[...mech.pose.children]){mech.pose.remove(c);c.traverse(o=>{if(o.geometry)o.geometry.dispose()})}   // 箱モデルを外す（脚・胴などの参照は動かしても無害）
  mech.pose.add(m);
  mech.mats.splice(0,mech.mats.length,ms[0],ms[1]||ms[0],...ms.slice(2),om);
  setOpacity(mech,mech.op===undefined?1:mech.op);mech.glb=true})}
GLB_MODELS.forEach(loadGlb);



/* ---------- 全身の動き（骨を使わず、モデル全体を揺らす・傾ける。見た目だけで当たり判定・同期には影響しない） ---------- */
// 入力は位置・速度・接地・スラスター・射撃・被弾だけなので、オンラインの他人の機体も受信した状態から同じ動きになる。
// 機体ごとの大きさ：bob=歩行の上下(m) sway=左右の体重移動(m) lean=前傾 roll=旋回の傾き land=着地の沈み込み
//  kick=射撃の反動 hurt=被弾のよろめき resp=戻りの速さ（小さいほど重い） damp=揺れの収まりやすさ（大きいほど揺り返しが少ない）
const MOTION_CFG={
 striker: {bob:.06, sway:.05, lean:1,   roll:1,   land:1,   kick:1,   hurt:1,   resp:1,    damp:.55},
 bulwark: {bob:.09, sway:.08, lean:.55, roll:.55, land:1.4, kick:.45, hurt:.45, resp:.62,  damp:.75},
 falcon:  {bob:.05, sway:.04, lean:1,   roll:1,   land:.9,  kick:1,   hurt:1,   resp:1.05, damp:.55},
 mender:  {bob:.06, sway:.05, lean:.9,  roll:.9,  land:1,   kick:.9,  hurt:1,   resp:1,    damp:.55},
 phantom: {bob:.035,sway:.03, lean:1.35,roll:1.4, land:.7,  kick:1.1, hurt:1.25,resp:1.35, damp:.45},
 howitzer:{bob:.09, sway:.08, lean:.5,  roll:.5,  land:1.4, kick:.7,  hurt:.45, resp:.62,  damp:.75},
};
const DIE_T=.5;   // 撃破されてから爆発するまでの崩れ落ちる時間（秒）
const spr=()=>({x:0,v:0});
// ばね：目標 t に向かって、固有角速度 w・減衰比 z で追従する（少しだけ揺り返す）
function sprStep(s,t,w,z,dt){s.v+=((t-s.x)*w*w-2*z*w*s.v)*dt;s.x+=s.v*dt}
function motionReset(m){m.dieT=0;m.an=null;m.pose.position.set(0,0,0);m.pose.rotation.set(0,0,0)}
function motionDie(u){const m=u.mech;if(!m)return false;
 if(!m.an)m.an=motionState(u);
 m.dieT=DIE_T;m.an.fall=Math.random()<.5?-1:1;m.an.side=Math.random()<.5?-1:1;m.an.p0=m.an.pitch.x;m.an.r0=m.an.roll.x;return true}
function motionState(u){return{pitch:spr(),roll:spr(),y:spr(),gait:0,fv:0,sv:0,fr:0,sr:0,yawPrev:u.yaw,yawRate:0,air:false,fallV:0,rc:u.recoil}}
function animateMech(u,dt){
 const m=u.mech,C=MOTION_CFG[m.cid]||MOTION_CFG.striker,P=m.pose;if(!m.an)m.an=motionState(u);const a=m.an;
 if(m.dieT>0){   // 撃破：膝から崩れつつ前か後ろへ倒れ込み、最後に爆発
  m.dieT-=dt;const k=clamp(1-m.dieT/DIE_T,0,1),e=k*k;
  P.rotation.set(a.p0*(1-k)+a.fall*(.15*Math.sin(k*PI)+.85*e)*.9,0,a.r0*(1-k)+a.side*.35*e);   // 撃たれた瞬間の傾きから、倒れる向きへ移っていく
  P.position.set(0,-.9*e*(m.cid==='bulwark'?1.1:1),0);
  if(m.dieT<=0){m.dieT=0;m.g.visible=false;const p=m.g.position;boom(new V3(p.x,p.y+1.6,p.z),3.2,0xff8a3a);sfx('boom',.7,p)}
  return}
 const sp=Math.hypot(u.vel.x,u.vel.z),fw=-Math.sin(u.yaw),fz=-Math.cos(u.yaw);
 const vf=u.vel.x*fw+u.vel.z*fz,vr=u.vel.x*-fz+u.vel.z*fw;          // 前後・左右の速度（機体の向き基準）
 const q=k=>Math.min(1,k*dt),R=C.resp;   // R：瞬間的な揺れは戻りの速さに比例させる（重い機体ほど小さく、ゆっくり）
 a.fv+=(vf-a.fv)*q(12);a.sv+=(vf-a.sv)*q(3);a.fr+=(vr-a.fr)*q(12);a.sr+=(vr-a.sr)*q(3);  // 速い平均−遅い平均＝加速の目安（受信データのガタつきも吸収）
 const yr=clamp(angDiff(a.yawPrev,u.yaw)/Math.max(dt,1e-4),-4,4);a.yawPrev=u.yaw;a.yawRate+=(yr-a.yawRate)*q(8);
 const run=Math.min(1,sp/u.c.speed),gnd=u.onGround&&u.dashT<=0;
 a.gait+=((gnd?run:0)-a.gait)*q(6);
 // 着地：空中で一番速かった落下速度に応じて沈み込む
 if(!u.onGround){if(!a.air){a.air=true;a.fallV=0}a.fallV=Math.min(a.fallV,u.vel.y)}
 else if(a.air){a.air=false;const imp=Math.min(20,-a.fallV);if(imp>2){a.y.v-=imp*.45*C.land*R;a.pitch.v-=imp*.06*C.land*R}}
 // 射撃の反動（u.recoil が跳ね上がったら1発）。威力の大きい武器ほど大きくのけぞる
 if(u.recoil>a.rc+.05){const w=u.c.wpn;a.pitch.v+=2.6*C.kick*R*clamp(w.dmg*(w.pellets||1)/70,.2,1.2)}
 a.rc=u.recoil;
 // 被弾（hurtT はダメージ時に立つ。ホストでも受信側でも同じ）：後ろへのけぞり、左右どちらかへよろめく
 if(u.hurtT>0){u.hurtT=0;a.pitch.v+=2.2*C.hurt*R;a.roll.v+=(Math.random()<.5?-1:1)*2*C.hurt*R;a.y.v-=.6*C.hurt*R}
 let tp=-(.028*(a.fv-a.sv)+.006*clamp(vf,-20,20))*C.lean;          // 加速で前傾・減速で起き上がる（＋走行中の軽い前傾）
 if(u.thrust)tp+=.13;                                                // スラスター上昇中は後ろへ反る
 let tr=-.025*(a.fr-a.sr)*C.lean+a.yawRate*.07*C.roll*(.3+.7*run); // 横への加速の逆へ・旋回の内側へ傾く
 tp=clamp(tp,-.28,.25);tr=clamp(tr,-.22,.22);
 const w=9*C.resp;
 sprStep(a.pitch,tp,w,C.damp,dt);sprStep(a.roll,tr,w,C.damp,dt);sprStep(a.y,0,w*1.3,C.damp,dt);
 // 歩行：1歩ごとに沈んで浮く（脚が開いたとき低い）。1周期で左右へ体重移動
 const g=a.gait,ph=u.phase,bob=-C.bob*g*(1-Math.cos(2*ph))*.5*(u.sprinting?1.4:1),sw=C.sway*g*Math.cos(ph);
 P.position.set(sw,bob+a.y.x,0);
 P.rotation.set(clamp(a.pitch.x,-.5,.5),0,clamp(a.roll.x,-.45,.45)-sw*.6);
}
