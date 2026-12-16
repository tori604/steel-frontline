/* ---------- スキル ---------- */
function moveOrFwd(u){if(u.isPlayer){const w=new V3(),f=hfwd(u),r=hright(u);if(keys.KeyW)w.add(f);if(keys.KeyS)w.sub(f);if(keys.KeyD)w.add(r);if(keys.KeyA)w.sub(r);if(w.lengthSq())return w.normalize()}return hfwd(u)}
function addShield(u,dat){const f=hfwd(u);const s={team:u.team,x:u.pos.x+f.x*2.6,z:u.pos.z+f.z*2.6,y0:u.pos.y,yaw:u.yaw,hw:2.4,hp:600,life:10,flash:0};
 if(dat){s.x=dat.x;s.z=dat.z;s.y0=dat.y;s.yaw=dat.yaw;s.id=dat.i}else if(online.active&&!u.proxy){s.id=netId(u);netEvt({k:'shield',u:u.uid,i:s.id,x:r2(s.x),z:r2(s.z),y:r2(s.y0),yaw:r2(s.yaw)})}
 s.m=new THREE.Mesh(new THREE.BoxGeometry(4.8,3.6,.16),new THREE.MeshBasicMaterial({color:TEAMCOL[rel(u.team)].glow,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide}));
 s.m.position.set(s.x,s.y0+1.8,s.z);s.m.rotation.y=s.yaw;scene.add(s.m);shields.push(s)}
function addZone(u,dat){const z={team:u.team,owner:u,pos:dat?new V3(dat.x,dat.y,dat.z):new V3(u.pos.x,u.pos.y,u.pos.z),r:6,life:6};
 if(!dat&&online.active&&!u.proxy)netEvt({k:'zone',u:u.uid,x:r2(u.pos.x),y:r2(u.pos.y),z:r2(u.pos.z)});
 z.m=new THREE.Mesh(new THREE.CylinderGeometry(6,6,2.4,40,1,true),new THREE.MeshBasicMaterial({color:0x6dffb0,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));
 z.m.position.set(z.pos.x,z.pos.y+1.2,z.pos.z);scene.add(z.m);zones.push(z)}
function melee(u){if(!u.alive)return;const f=hfwd(u);const dmg=85*(u.buf.frenzy>0?1.3:1);sfx('blade',1,u.isPlayer?null:u.pos);
 const arc=new THREE.Mesh(new THREE.RingGeometry(1.4,4.6,20,1,0,PI),new THREE.MeshBasicMaterial({color:0xff8a3a,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));
  const gq=new THREE.Group();gq.position.set(u.pos.x,u.pos.y+1.9,u.pos.z);gq.rotation.y=u.yaw;arc.rotation.set(-PI/2,0,0);gq.add(arc);scene.add(gq);fx.push({m:gq,mat:arc.material,life:.2,max:.2,k:'grp'});
 if(!u.proxy)for(const e of units){if(!e.alive||e.team===u.team)continue;const dx=e.pos.x-u.pos.x,dz=e.pos.z-u.pos.z,d=Math.hypot(dx,dz);if(d>4.9||Math.abs(e.pos.y-u.pos.y)>3)continue;if(d>.5&&(dx*f.x+dz*f.z)/d<.35)continue;damage(e,dmg,u,{melee:true,kind:'m'})}}
const SK={
 striker:{e(u){const d=aimDir(u);d.y+=.22;d.normalize();spawnProj(u,eye(u).addScaledVector(d,1.4),d.multiplyScalar(28),65,4.5,20,0x9ccf3a,.3);return true},
  f(u){u.dashDir=moveOrFwd(u);u.dashSpd=34;u.dashT=.26;sfx('dash',1,u.isPlayer?null:u.pos);return true},
  q(u){u.buf.od=8;return true}},
 bulwark:{e(u){addShield(u);return true},
  f(u){u.dashDir=hfwd(u);u.dashSpd=28;u.dashT=.45;u.charge={t:.5,hit:new Set()};sfx('dash',1,u.isPlayer?null:u.pos);return true},
  q(u){const o=eye(u),d=aimDir(u);const h=castShot(u,o,d,90);const P=o.addScaledVector(d,Math.max(2,h.t-.5));
   for(let i=0;i<14;i++)later(.4+i*.12,()=>{if(game.over)return;spawnProj(u,new V3(P.x+rnd(-5.5,5.5),45,P.z+rnd(-5.5,5.5)),new V3(0,-60,0),45,3.4,0,0xff7733,.4)});return true}},
 falcon:{e(u){u.vel.y=19;u.onGround=false;u.airT=1;sfx('dash',1,u.isPlayer?null:u.pos);return true},
  f(u){let n=0;for(const e of units)if(e.team!==u.team&&e.alive&&e.pos.distanceTo(u.pos)<45){e.revealT=6;n++}boom(new V3(u.pos.x,u.pos.y+2,u.pos.z),8,0x7fe8ff);return true},
  q(u){u.buf.beam=3;return true}},
 mender:{e(u){addZone(u);return true},f(u){if(u.hp>=u.maxhp)return false;if(online.active&&!netAuth())netToHost({k:'heal',t:u.uid,a:90});else heal(u,null,90);return true},
  q(u){for(const a of units)if(a.team===u.team&&a.alive){a.hp=a.maxhp;a.tshield=100;a.tshieldT=8;boom(new V3(a.pos.x,a.pos.y+1.6,a.pos.z),2.2,0x6dffb0)}return true}},
 phantom:{e(u){u.dashDir=hfwd(u);u.dashSpd=30;u.dashT=.16;breakStealth(u);later(.14,()=>melee(u));return true},
  f(u){u.buf.stealth=5;return true},q(u){u.buf.frenzy=6;return true}},
 howitzer:{e(u){const r=hright(u);for(let i=0;i<4;i++)later(i*.09,()=>{if(!u.alive)return;const dd=aimDir(u).addScaledVector(r,(i-1.5)*.06);dd.y+=.03;dd.normalize();spawnProj(u,eye(u).addScaledVector(dd,1.4).add(new V3(0,.4,0)),dd.multiplyScalar(52),38,2.6,0,0xffd166,.22)});return true},
  f(u){u.buf.hover=3;u.vel.y=Math.max(u.vel.y,6);return true},
  q(u){later(.45,()=>{if(!u.alive)return;const d=aimDir(u);spawnProj(u,eye(u).addScaledVector(d,1.8),d.multiplyScalar(75),190,8,0,0xff4040,.9);sfx('rocket',1.5,u.isPlayer?null:u.pos)});return true}},
};
function useSkill(u,k){if(!u.alive||game.over)return false;
 if(k==='q'){if(u.ult<100)return false;if(SK[u.c.id].q(u)){u.ult=0;if(online.active&&!u.proxy)netEvt({k:'sk',u:u.uid,key:'q'});if(u.isPlayer)say(u.c.q.name+'！',1.2);return true}return false}
 if(u.cd[k]>0)return false;if(!SK[u.c.id][k](u))return false;if(online.active&&!u.proxy)netEvt({k:'sk',u:u.uid,key:k});
 u.cd[k]=(u.c.id==='phantom'&&k==='e'&&u.buf.frenzy>0)?.7:u.c[k].cd;return true}
const beamM=new THREE.Mesh(unitBox,new THREE.MeshBasicMaterial({color:0xbff6ff,transparent:true,opacity:.85,depthWrite:false}));beamM.visible=false;scene.add(beamM);
const beamPool=[];
function updateBeams(dt){let used=0;
 for(const u of units){if(!u.alive||u.buf.beam<=0)continue;
  const o=eye(u),d=aimDir(u);let block=200;for(const b of boxes){const t=rayBox(o,d,b);if(t<block)block=t}
  for(const s of shields){if(s.team===u.team)continue;const t=rayShield(o,d,s);if(t<block){block=t;if(!u.proxy)hitShield(s,260*dt)}}
  if(d.y<0)block=Math.min(block,-o.y/d.y);
  for(const e of units){if(!e.alive||e.team===u.team)continue;const t=Math.min(raySphere(o,d,e.pos.x,e.pos.y+1.4,e.pos.z,1.1),raySphere(o,d,e.pos.x,e.pos.y+2.6,e.pos.z,.7));if(t<block&&!u.proxy)damage(e,230*dt,u,{cont:true,kind:'b'})}
  let m=beamPool[used];if(!m){m=new THREE.Mesh(unitBox,new THREE.MeshBasicMaterial({color:TEAMCOL[rel(u.team)].glow,transparent:true,opacity:.8,depthWrite:false}));scene.add(m);beamPool.push(m)}
  used++;const a=muzzle(u),b=o.clone().addScaledVector(d,block);m.visible=true;m.scale.set(.5,.5,a.distanceTo(b));m.position.copy(a).add(b).multiplyScalar(.5);m.lookAt(b)}
 for(let i=used;i<beamPool.length;i++)beamPool[i].visible=false}

