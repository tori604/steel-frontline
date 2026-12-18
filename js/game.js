/* ---------- ゲーム進行 ---------- */
function clearWorld(){for(const d of dnums)d.el.remove();dnums.length=0;for(const u of units)if(u.mech){scene.remove(u.mech.g);scene.remove(u.mech.marker)}units.length=0;
 for(const a of[projs,shields,zones])for(const x of a)scene.remove(x.m);projs.length=shields.length=zones.length=0;
 for(const f of fx)scene.remove(f.m);fx.length=0;if(game){plClear();for(const p of game.points)scene.remove(p.g)}}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function startGame(){applyGfx();
 clearWorld();const mid=MODES[settings.mode].id;myTeam=online.active?online.myTeam:0;
 game={running:true,paused:false,over:false,diff:DIFFS[settings.diff],timers:[],score:[0,0],scoreT:0,time:0,kills:[0,0],points:[],cap:null,pl:null,spotT:0};
 if(mid==='dom')game.points=[[-47.5,0,'A'],[0,0,'B'],[47.4,0,'C']].map(p=>makePoint(...p));
 else if(mid==='pla'||mid==='pld'){const r=plCreate(mid==='pla'?0:1);game.pl=r.pl;game.points=r.points}
 else{game.cap={atk:mid==='atk'?0:1,idx:0,prog:0,time:240};game.points=[[0,0,'1'],[47.4,0,'2']].map(p=>makePoint(...p));game.points[1].g.visible=false}
 if(online.active){ // オンライン：ロビーで決めた編成（net.js）
  netInitMatch();
  online.roster.forEach((r,i)=>{const u=createUnit(r.team,r.cls,!!r.me,r.name);u.uid=i;u.owner=r.owner;online.units.push(u);
   if(r.me)player=u;else if(r.owner!==online.id){u.proxy=true;u.ai=null;u.snaps=[]} // 他人（またはホスト）が動かす機体は受信した位置で表示する
  });online.sendT=0;
 }else{
 player=createUnit(0,settings.cls,true,'あなた');
 const rest=shuffle([0,1,2,3,4,5].filter(i=>i!==settings.cls));rest.forEach((ci,i)=>createUnit(0,ci,false,'ALPHA-'+(i+2)));
 shuffle([0,1,2,3,4,5]).forEach((ci,i)=>createUnit(1,ci,false,'BRAVO-'+(i+1)));
 }
 $('#menu').style.display='none';$('#result').style.display='none';$('#dead').style.display='none';$('#hud').style.display='block';$('#feed').innerHTML='';
 buildSkillHud();
 say(mid==='dom'?'拠点A・B・Cを確保し、先に120点を目指しましょう':mid==='pla'?'攻撃側：輸送ユニット『カーゴ』のそばで守り、ゴールまで護送せよ':mid==='pld'?'防衛側：カーゴを止めろ。範囲内に入って進行を阻め':mid==='atk'?'攻撃側：制限時間内に拠点1、続けて拠点2を確保せよ':'防衛側：拠点を守り抜け',3.5);
 if(!freeLook)lock();
}
function endGame(win){if(game.over)return;game.over=true;mouseDown=false;
 if(online.active&&netAuth()){netEvt(gEvent());netEvt({k:'end',w:win})} // 最終スコアと勝敗を全員へ
 setTimeout(()=>{try{document.exitPointerLock()}catch(e){}
  $('#rest').textContent=win===myTeam?'勝利':'敗北';$('#rest').style.color=win===myTeam?'#7fe8ff':'#ff9a6a';
  $('#ress').textContent=win===myTeam?'見事な勝利です。優雅な戦いぶりでした。':'惜しい戦いでした。機体や作戦を変えて再挑戦しましょう。';
  $('#resb').innerHTML=`<p class="num" style="font-size:22px">撃破 ${player.kills}　/　被撃破 ${player.deaths}　/　与ダメージ ${Math.round(player.dmg)}</p><p>チーム撃破数：味方 ${game.kills[myTeam]}　敵 ${game.kills[1-myTeam]}</p>`;
  $('#result').style.display='grid';$('#dead').style.display='none'},1200);
 say(win===myTeam?'勝利！':'敗北…',3)}
function toMenu(){if(game){game.running=false}try{document.exitPointerLock()}catch(e){}clearWorld();game=null;
 for(const id of['#hud','#pause','#dead','#result'])$(id).style.display='none';$('#menu').style.display='grid';renderMenu();netGameExit()}

function updateUnits(dt){
 for(const u of units){
  if(!u.alive){if(u.mech&&u.mech.dieT>0)animateMech(u,dt);if(u.proxy){proxyUpdate(u,dt);continue}if(!game.over){u.respawnT-=dt;if(u.respawnT<=0){spawn(u);if(u.isPlayer){$('#dead').style.display='none';buildSkillHud()}}}continue}
  for(const k in u.buf)if(u.buf[k]>0)u.buf[k]-=dt;
  u.cd.e=Math.max(0,u.cd.e-dt);u.cd.f=Math.max(0,u.cd.f-dt);u.fireT-=dt;u.recoil=Math.max(0,u.recoil-dt*8);
  u.ult=Math.min(100,u.ult+dt*.6);u.revealT-=dt;u.spotted-=dt;
  if(u.tshieldT>0){u.tshieldT-=dt;if(u.tshieldT<=0)u.tshield=0}
  if(u.reloadT>0){u.reloadT-=dt;if(u.reloadT<=0){u.reloadT=0;u.ammo=u.c.wpn.mag}}
  if(Math.abs(u.pos.x-sideOf(u.team)*80)<6.5&&Math.abs(u.pos.z)<16)heal(u,null,70*dt);
  if(u.isPlayer)playerControl(dt);else if(u.proxy)proxyUpdate(u,dt);else if(!game.over)botThink(u,dt);else locomote(u,new V3(),false,false,dt);
  if(u.charge){u.charge.t-=dt;for(const e of units){if(!e.alive||e.team===u.team||u.charge.hit.has(e))continue;if(Math.hypot(e.pos.x-u.pos.x,e.pos.z-u.pos.z)<2.6&&Math.abs(e.pos.y-u.pos.y)<3){u.charge.hit.add(e);damage(e,40,u,{kind:'c'});e.vel.x+=u.dashDir.x*18;e.vel.z+=u.dashDir.z*18;e.vel.y+=6}}if(u.charge.t<=0)u.charge=null}
  if(!u.proxy)physics(u,dt);
  if(u.mech){const m=u.mech;m.g.position.copy(u.pos);m.g.rotation.y=u.yaw;const sp=Math.hypot(u.vel.x,u.vel.z);u.phase+=sp*dt*.9;const sw=u.onGround?Math.sin(u.phase)*.55*Math.min(1,sp/9):.25;
   m.legL.rotation.x=sw;m.legR.rotation.x=-sw;m.torso.rotation.x=0;m.gun.rotation.x=u.pitch*.6;animateMech(u,dt);
   if(u.flashT>0){u.flashT-=dt;const f=Math.max(0,u.flashT/.12);m.mats[0].emissive.setRGB(f,f*.6,f*.4);m.mats[1].emissive.setRGB(f,f*.6,f*.4);m.flashing=true}else if(m.flashing){m.mats[0].emissive.setRGB(0,0,0);m.mats[1].emissive.setRGB(0,0,0);m.flashing=false}
   const op=u.buf.stealth>0?(u.team===myTeam?.35:.06):1;if(m.op!==op){setOpacity(m,op);m.op=op}
   if((u.thrust||u.sprinting||u.dashT>0)&&settings.gfx<2){u.flameT=(u.flameT||0)-dt;if(u.flameT<=0){u.flameT=.035;const b=hfwd(u).multiplyScalar(-.9),r=hright(u);for(const sd of[-.45,.45])puff(new V3(u.pos.x+b.x+r.x*sd,u.pos.y+(u.thrust?2.0:2.3),u.pos.z+b.z+r.z*sd),{color:new THREE.Color(TEAMCOL[rel(u.team)].glow).multiplyScalar(2),size:.55,life:.18,grow:-.4,vel:new V3(b.x*3,u.thrust?-6:-1,b.z*3)})}}
   m.marker.position.set(u.pos.x,u.pos.y+4.7,u.pos.z);m.marker.visible=u.team===myTeam||(u.revealT>0)}
 }
}
function playerControl(dt){
 const u=player,f=hfwd(u),r=hright(u),w=new V3(),fz=game.paused; // オンライン中のポーズは自分の操作だけ止める
 if(!game.over&&!fz){if(keys.KeyW)w.add(f);if(keys.KeyS)w.sub(f);if(keys.KeyD)w.add(r);if(keys.KeyA)w.sub(r);if(w.lengthSq())w.normalize()}
 u.zoomed=!!(rDown&&u.c.wpn.zoom&&u.reloadT<=0&&u.buf.beam<=0);
 locomote(u,w,!game.over&&!fz&&(keys.ShiftLeft||keys.ShiftRight),!game.over&&!fz&&keys.Space,dt);
 if(mouseDown&&!game.over&&!fz)fire(u);
}
function updateWorld(dt){
 for(let i=shields.length-1;i>=0;i--){const s=shields[i];s.life-=dt;s.flash-=dt;s.m.material.opacity=s.flash>0?.6:.25+.15*(s.hp/600);if(s.life<=0||s.hp<=0){scene.remove(s.m);shields.splice(i,1)}}
 for(let i=zones.length-1;i>=0;i--){const z=zones[i];z.life-=dt;z.m.material.opacity=.15+.08*Math.sin(game.time*5);
  for(const a of units)if(a.alive&&a.team===z.team&&Math.hypot(a.pos.x-z.pos.x,a.pos.z-z.pos.z)<z.r&&Math.abs(a.pos.y-z.pos.y)<4)heal(a,z.owner,40*dt);
  if(z.life<=0){scene.remove(z.m);zones.splice(i,1)}}
 for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.life-=dt;const k=Math.max(0,f.life/f.max);
  if(f.k==='spr'){if(f.vel){f.vel.y-=f.grav*dt;f.m.position.addScaledVector(f.vel,dt);if(!f.grav)f.vel.multiplyScalar(1-dt*1.5)}f.m.scale.setScalar(f.s0+(1-k)*f.grow);f.m.material.opacity=f.op*k}
  else if(f.k==='boom'){f.m.scale.setScalar(.3+(1-k)*f.r);f.m.material.opacity=k*.5}else if(f.k==='grp')f.mat.opacity=k*.7;else f.m.material.opacity=k*.9;
  if(f.life<=0){scene.remove(f.m);(f.mat||f.m.material).dispose();fx.splice(i,1)}}
 for(let i=game.timers.length-1;i>=0;i--){const t=game.timers[i];t.t-=dt;if(t.t<=0){game.timers.splice(i,1);t.fn()}}
 game.spotT-=dt;if(game.spotT<=0&&player.alive){game.spotT=.25;const o=eye(player),d=aimDir(player);for(const e of units){if(e.team===myTeam||!e.alive)continue;const v=new V3(e.pos.x,e.pos.y+1.8,e.pos.z);const dd=v.clone().sub(o);const L=dd.length();if(L<130&&dd.dot(d)/L>.55&&los(o,v))e.spotted=1.2}}
}
let deathCam=0;
function updateCamera(dt){const u=player;
 if(u.alive){camera.position.set(u.pos.x,u.pos.y+2.6,u.pos.z);camera.rotation.set(u.pitch,u.yaw,0);
  const bob=u.onGround?Math.sin(u.phase*1.3)*.02:0;u.phase+=Math.hypot(u.vel.x,u.vel.z)*dt*.9;
  vm.position.set(.26,-.24+bob,-.5+u.recoil*.04);vm.rotation.x=u.recoil*.06;
  const tf=u.zoomed?26:(rDown&&!u.c.wpn.zoom?CFG.fov*.83:u.sprinting?CFG.fov+7:CFG.fov);camera.fov+=(tf-camera.fov)*Math.min(1,dt*12);camera.updateProjectionMatrix()}
 else{deathCam+=dt*.3;const p=u.pos;camera.position.set(p.x+Math.sin(deathCam)*12,p.y+10,p.z+Math.cos(deathCam)*12);camera.lookAt(p.x,p.y+1,p.z);$('#deadt').textContent=`撃破されました　再出撃まで ${Math.ceil(u.respawnT)}`}}
let last=performance.now();
function simStep(dt){if(!game.paused||online.active){game.time+=dt;updateUnits(dt);updateProjs(dt);updateBeams(dt);updateWorld(dt);if(!game.over)updateMode(dt)}}
let lastRaf=performance.now();
let fpsN=0,fpsT=0;
function fpsUpdate(now){const el=$('#fpsbox');if(!settings.fps){el.style.display='none';return}
 el.style.display='block';fpsN++;if(now-fpsT>=500){const i=renderer.info.render;el.textContent=Math.round(fpsN*1000/(now-fpsT))+' FPS\n'+i.calls+' calls  '+(i.triangles/1000|0)+'k tris';fpsN=0;fpsT=now}}
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.033,(now-last)/1000);last=now;lastRaf=now;
 if(game&&game.running){simStep(dt);updateCamera(dt);updateHud(dt);if(typeof mapTick==='function')mapTick(now);if(online.active)netTick(now)}
 else{const t=now/1000;camera.position.set(Math.sin(t*.08)*60,22,Math.cos(t*.08)*45);camera.lookAt(0,2,0);camera.fov=60;camera.updateProjectionMatrix()}
 renderer.info.reset();if(composer&&GFX[settings.gfx].bloom)composer.render();else renderer.render(scene,camera);fpsUpdate(now)}
// タブが裏に回ると requestAnimationFrame が止まる。オンライン中は Web Worker のタイマーで計算と送信だけ回し続ける（描画はしない）
try{const bw=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'])));
 bw.onmessage=()=>{if(!online.active||!game||!game.running)return;const now=performance.now();if(now-lastRaf<250)return;const dt=Math.min(.05,(now-last)/1000);last=now;simStep(dt);netTick(now)}}catch(e){}
buildNav();applyGfx();
requestAnimationFrame(loop);
window.__sf={boxes,blocked,groundAt,sim(n){for(let i=0;i<n;i++){game.time+=1/30;updateUnits(1/30);updateProjs(1/30);updateBeams(1/30);updateWorld(1/30);if(!game.over)updateMode(1/30)}},get game(){return game},get player(){return player},units,startGame,settings};
