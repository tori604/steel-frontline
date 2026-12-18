/* ---------- 射撃・ダメージ ---------- */
function castShot(src,o,d,maxT){
 let best=maxT,unit=null,head=false,shield=null,t;
 for(const b of boxes){t=rayBox(o,d,b);if(t<best)best=t}
 for(const s of shields){if(s.team===src.team)continue;t=rayShield(o,d,s);if(t<best){best=t;shield=s}}
 if(game.pl){t=rayPayload(o,d);if(t<best){best=t;unit=null;shield=null}}   // カーゴは弾を止める
 for(const u of units){if(!u.alive||u.team===src.team)continue;
  const x=u.pos.x,y=u.pos.y,z=u.pos.z;
  t=raySphere(o,d,x,y+2.78,z,.5);if(t<best){best=t;unit=u;head=true;shield=null}
  for(const yy of[.7,1.4,2.05]){t=raySphere(o,d,x,y+yy,z,.82);if(t<best){best=t;unit=u;head=false;shield=null}}}
 if(d.y<0){t=-o.y/d.y;if(t<best){best=t;unit=null;shield=null}}
 return{t:best,unit,head,shield}}
function muzzle(u){if(u.isPlayer){const p=new V3(0,.03,-1.6);vm.localToWorld(p);return p}
 return eye(u).addScaledVector(hright(u),1.05).add(new V3(0,-.7,0)).addScaledVector(hfwd(u),1.2)}
const unitBox=new THREE.BoxGeometry(1,1,1);
function beam(a,b,color,w,life){const m=new THREE.Mesh(unitBox,new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(1.8),transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));m.scale.set(w,w,Math.max(.01,a.distanceTo(b)));m.position.copy(a).add(b).multiplyScalar(.5);m.lookAt(b);scene.add(m);fx.push({m,life,max:life,k:'fade'});return m}
const sphG=new THREE.SphereGeometry(1,16,12);
const SOFT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const SMOKE=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');for(let i=0;i<14;i++){const px=20+Math.random()*24,py=20+Math.random()*24,r=10+Math.random()*12;const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}return new THREE.CanvasTexture(c)})();
function puff(p,o){const add=o.add!==false;const m=new THREE.Sprite(new THREE.SpriteMaterial({map:o.smoke?SMOKE:SOFT,color:o.color,transparent:true,opacity:o.op??1,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,toneMapped:!add}));
 m.position.copy(p);m.scale.setScalar(o.size);if(o.rot)m.material.rotation=Math.random()*6.3;scene.add(m);fx.push({m,life:o.life,max:o.life,k:'spr',vel:o.vel||null,grow:o.grow||0,grav:o.grav||0,op:o.op??1,s0:o.size});return m}
function boom(p,r,color=0xffa040){const m=new THREE.Mesh(sphG,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));m.position.copy(p);m.scale.setScalar(.3);scene.add(m);fx.push({m,life:.35,max:.35,k:'boom',r});
 if(settings.gfx>1&&r<4)return;
 puff(p,{color:new THREE.Color(color).multiplyScalar(2),size:r*1.6,life:.22,grow:r*2});
 const n=Math.min(10,3+Math.round(r));for(let i=0;i<n;i++)puff(p.clone().add(new V3(rnd(-.5,.5)*r,rnd(0,.4)*r,rnd(-.5,.5)*r)),{smoke:true,add:false,color:0x6d6a64,op:.55,size:r*rnd(.6,1),life:rnd(.9,1.6),grow:r*.9,vel:new V3(rnd(-1,1),rnd(1,2.5),rnd(-1,1)),rot:true});
 for(let i=0;i<n+2;i++)puff(p,{color:new THREE.Color(0xffc070).multiplyScalar(2.5),size:.25,life:rnd(.3,.6),vel:new V3(rnd(-1,1),rnd(.3,1.4),rnd(-1,1)).normalize().multiplyScalar(rnd(6,13)),grav:16})}
function spark(p,color,r){const c=new THREE.Color(color).multiplyScalar(2);const f=puff(p,{color:c,size:r*1.8,life:.1});f.material.depthTest=false;f.renderOrder=7;
 for(let i=0;i<3;i++)puff(p,{color:c,size:.12,life:rnd(.15,.3),vel:new V3(rnd(-1,1),rnd(-.2,1),rnd(-1,1)).multiplyScalar(6),grav:10})}
function spreadDir(d,s){if(!s)return d.clone();return d.clone().add(new V3(rnd(-s,s),rnd(-s,s),rnd(-s,s))).normalize()}
function startReload(u){if(u.reloadT>0||u.ammo===u.c.wpn.mag)return;u.reloadT=u.c.wpn.reload}
function breakStealth(u){if(u.buf.stealth>0)u.buf.stealth=0}
function fire(u){
 const w=u.c.wpn;if(u.fireT>0||u.reloadT>0||u.buf.beam>0||u.dashT>0)return;
 if(u.ammo<=0){startReload(u);return}
 u.ammo--;u.fireT=w.rate*(u.buf.od>0?.6:1);u.recoil=1;breakStealth(u);
 const o=eye(u),d=aimDir(u),col=TEAMCOL[rel(u.team)].shot,mz=muzzle(u);
 const ends=[];
 if(w.proj){spawnProj(u,o.clone().addScaledVector(d,1.5),d.clone().multiplyScalar(w.proj.spd),w.dmg,w.proj.r,w.proj.grav,0xffb347,.35)}
 else{const n=w.pellets||1;for(let i=0;i<n;i++){
  const dd=spreadDir(d,w.spread*(u.zoomed?0:1)*(u.isPlayer?1:1.2));const h=castShot(u,o,dd,w.range);
  const end=o.clone().addScaledVector(dd,Math.min(h.t,w.range));ends.push(end);
  if(h.unit){let dm=w.dmg*(h.head?(w.head||1.5):1);if(w.pellets){const dist=h.t;dm*=dist<12?1:Math.max(.35,1-(dist-12)/30)}damage(h.unit,dm,u,{head:h.head,pt:end,kind:'h'});if(u.isPlayer)spark(end,h.head?0xffd45a:0xffffff,h.head?.9:.6)}
  else{if(h.shield)hitShield(h.shield,w.dmg);if(u.isPlayer&&h.t<w.range)spark(end,0x9a948a,.35)}
  beam(mz,end,col,w.zoom?.12:.04,w.zoom?.22:.05)}}
 if(online.active&&!u.proxy)netEvt({k:'shot',u:u.uid,m:[r1(mz.x),r1(mz.y),r1(mz.z)],e:ends.map(p=>[r1(p.x),r1(p.y),r1(p.z)])});
 if(!u.isPlayer||!u.zoomed){const fl=puff(mz,{color:new THREE.Color(w.zoom?TEAMCOL[rel(u.team)].glow:0xffd28a).multiplyScalar(2.2),size:w.proj?1.3:.9,life:.05});if(u.isPlayer){fl.material.depthTest=false;fl.renderOrder=8}}
 sfx(w.snd,u.isPlayer?1:.7,u.isPlayer?null:u.pos);
 if(u.ammo<=0)startReload(u);
}
function hitShield(s,dm){s.hp-=dm;s.flash=.1;if(online.active)netShieldHit(s,dm)}
function heal(u,src,amt){if(!u.alive)return;if(online.active&&!netAuth())return; // HP はホストだけが変える
 const a=Math.min(amt,u.maxhp-u.hp);if(a<=0)return;u.hp+=a;if(src){if(online.active&&src.proxy)online.ultAcc[src.uid]=(online.ultAcc[src.uid]||0)+a*.08;else src.ult=Math.min(100,src.ult+a*.08)}} // 持ち主が別の人なら、必殺技ゲージは持ち主へ送る
function damage(t,amt,src,opt={}){
 if(!t.alive||game.over)return;
 if(online.active&&!netAuth()){netReportDamage(t,amt,src,opt);return} // 非ホスト：撃った側は報告だけ。HPはホストが確定する
 damageAuth(t,amt,src,opt)}
function damageAuth(t,amt,src,opt={}){
 if(!t.alive||game.over)return;
 if(t.buf.od>0)amt*=.6;
 if(t.tshield>0){const a=Math.min(t.tshield,amt);t.tshield-=a;amt-=a}
 t.hp-=amt;t.hurtT=.4;if(src){t.lastBy=src;src.dmg+=amt;src.ult=Math.min(100,src.ult+amt*.07)}
 if(t.ai&&src&&!t.ai.target&&src.alive){t.ai.target=src;t.ai.react=game.diff.react*.6}
 if(src&&src.isPlayer){hitMarker(opt.head,t.hp<=0);sfx(opt.head?'head':'hit');dmgNum(t,amt,opt.pt||new V3(t.pos.x,t.pos.y+2.2,t.pos.z),opt.head,t.hp<=0);if(t.hp<=0)killBanner(t.name)}
 t.flashT=.12;
 if(t.isPlayer)hurt();
 if(t.hp<=0)kill(t,src);
}
function kill(t,src){
 if(online.active){if(t.proxy)t.needDeadSnap=true;if(netAuth())netEvt({k:'kill',t:t.uid,s:src?src.uid:-1})}
 t.alive=false;t.hp=0;t.deaths++;t.respawnT=game.pl?(t.team===atkOf()?3:10):atkOf()>=0?(t.team===atkOf()?4:8):6;
 if(t.mech)t.mech.marker.visible=false;
 if(!motionDie(t)){boom(new V3(t.pos.x,t.pos.y+1.6,t.pos.z),3.2,0xff8a3a);sfx('boom',.7,t.pos)} // 機体の見た目がある場合は、崩れ落ちてから爆発（mech.js）
 if(src&&src!==t){src.kills++;game.kills[src.team]++;src.ult=Math.min(100,src.ult+12);if(src.isPlayer)sfx('kill')}
 feed(src,t);
 if(t.isPlayer){showDead(src)}
}
function explode(p,owner,dmg,r,pid){
 boom(p,r);sfx('boom',1,p);
 if(online.active&&!owner.proxy)netEvt({k:'ex',u:owner.uid,i:pid||0,p:[r1(p.x),r1(p.y),r1(p.z)],r});
 const up=p.clone();up.y+=.3;
 for(const u of units){if(!u.alive||u.team===owner.team)continue;
  const c=new V3(u.pos.x,u.pos.y+1.5,u.pos.z);const d=c.distanceTo(p);if(d>r+.8)continue;if(!los(up,c))continue;
  const k=1-Math.max(0,d-.8)/r*.6;damage(u,dmg*k,owner,{kind:'p'});
  if(!u.proxy)knockback(u,c,p)}
 for(const s of shields)if(s.team!==owner.team&&Math.hypot(s.x-p.x,s.z-p.z)<r+2)hitShield(s,dmg*.7);
}
function knockback(u,c,p){const kb=c.clone().sub(p).setY(0);if(kb.lengthSq()>.01){kb.normalize();u.vel.x+=kb.x*7;u.vel.z+=kb.z*7}u.vel.y+=3}
const projG=new THREE.SphereGeometry(1,10,8);
function spawnProj(u,pos,vel,dmg,r,grav,color,size,vis,id){let pid=id||0;if(online.active&&!vis&&!u.proxy){pid=netId(u);netEvt({k:'proj',u:u.uid,i:pid,p:[r1(pos.x),r1(pos.y),r1(pos.z)],v:[r1(vel.x),r1(vel.y),r1(vel.z)],d:dmg,r,g:grav,c:color,s:size})}
 const m=new THREE.Mesh(projG,new THREE.MeshBasicMaterial({color}));m.scale.setScalar(size);m.position.copy(pos);scene.add(m);projs.push({owner:u,pos,vel,dmg,r,grav,m,life:6,vis:!!vis,id:pid})}
function updateProjs(dt){
 for(let i=projs.length-1;i>=0;i--){const p=projs[i];p.life-=dt;
  if(p.frozen){if(p.life<=0){scene.remove(p.m);p.m.material.dispose();projs.splice(i,1)}continue} // 他人の弾：着弾したら爆発イベントを待つ
  p.vel.y-=p.grav*dt;
  const st=p.vel.clone().multiplyScalar(dt);const n=Math.ceil(st.length()/.5)||1;st.multiplyScalar(1/n);let hit=p.life<=0;
  for(let k=0;k<n&&!hit;k++){p.pos.add(st);
   if(p.pos.y<=.05)hit=true;
   if(!hit)for(const b of boxes)if(p.pos.x>b.minx&&p.pos.x<b.maxx&&p.pos.z>b.minz&&p.pos.z<b.maxz&&p.pos.y<b.maxy&&p.pos.y>b.miny){hit=true;break}
   if(!hit)for(const s of shields)if(s.team!==p.owner.team&&inShield(p.pos,s)){hit=true;break}
   if(!hit&&game.pl&&inPayload(p.pos))hit=true;
   if(!hit)for(const u of units){if(!u.alive||u.team===p.owner.team)continue;const dx=p.pos.x-u.pos.x,dz=p.pos.z-u.pos.z,dy=p.pos.y-u.pos.y;if(dx*dx+dz*dz<1.3&&dy>-.2&&dy<3.3){hit=true;break}}}
  p.m.position.copy(p.pos);
  if(hit&&p.vis){if(p.life<=0){scene.remove(p.m);p.m.material.dispose();projs.splice(i,1)}else{p.frozen=true;p.life=Math.min(p.life,.8)}continue}
  if(hit){explode(p.pos,p.owner,p.dmg,p.r,p.id);scene.remove(p.m);p.m.material.dispose();projs.splice(i,1)}}
}

