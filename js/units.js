/* ---------- ユニット ---------- */
function newAI(){return{t:0,scan:Math.random()*.2,target:null,goal:new V3(),detour:new V3(),detourT:0,stuckT:0,lastPos:new V3(),strafe:1,strafeT:0,react:0,err:new V3(),errT:0,skillT:1+Math.random(),jump:0}}
function createUnit(team,ci,isPlayer,name){
 const u={team,isPlayer,name,pos:new V3(),vel:new V3(),yaw:0,pitch:0,hp:1,maxhp:1,alive:false,respawnT:0,ammo:0,reloadT:0,fireT:0,cd:{e:0,f:0},ult:0,
  buf:{od:0,stealth:0,hover:0,beam:0,frenzy:0},tshield:0,tshieldT:0,boost:100,boostCD:0,onGround:true,airT:0,dashT:0,dashDir:new V3(),dashSpd:0,charge:null,
  jumpHeld:false,kills:0,deaths:0,dmg:0,revealT:0,spotted:0,phase:0,recoil:0,hurtT:0,nextCi:ci};
 if(!isPlayer)u.ai=newAI();
 units.push(u);setClass(u,ci);spawn(u);return u;
}
function setClass(u,ci){u.ci=ci;u.c=CLASSES[ci];u.maxhp=u.c.hp;
 if(u.mech){scene.remove(u.mech.g);scene.remove(u.mech.marker);u.mech=null}
 if(!u.isPlayer){u.mech=buildMech(u.c.id,u.team);scene.add(u.mech.g)}else{buildViewmodel(u.c.id);buildSkillHud()}}
function spawnPoint(team){const s=sideOf(team);
 if(game.cap&&game.cap.idx>=1&&team===game.cap.atk)return new V3(rnd(-14,-8),0,rnd(-2,2));
 if(game.pl){const p=plSpawn(team);if(p)return p}
 return new V3(s*rnd(75,84),0,rnd(-12,12))}
function spawn(u){if(u.ci!==u.nextCi)setClass(u,u.nextCi);
 u.pos.copy(spawnPoint(u.team));u.vel.set(0,0,0);u.hp=u.maxhp;u.ammo=u.c.wpn.mag;u.reloadT=0;u.fireT=0;u.alive=true;u.tshield=0;u.dashT=0;u.charge=null;
 for(const k in u.buf)u.buf[k]=0;u.boost=100;u.yaw=sideOf(u.team)<0?-PI/2:PI/2;u.pitch=0;
 if(u.mech){u.mech.g.visible=true;setOpacity(u.mech,1);motionReset(u.mech)}
 if(u.ai){u.ai.t=0;u.ai.target=null;u.ai.lastPos.copy(u.pos)}}

/* ---------- 移動 ---------- */
function locomote(u,wish,sprint,jump,dt){
 let sp=u.c.speed*(u.buf.od>0?1.3:1)*(u.buf.frenzy>0?1.25:1)*(u.buf.beam>0?.35:1)*(u.zoomed?.55:1);
 u.sprinting=false;u.thrust=false;
 if(sprint&&u.boost>1&&wish.lengthSq()>0){sp*=1.7;u.boost-=30*dt;u.boostCD=.7;u.sprinting=true}
 if(u.dashT>0){u.dashT-=dt;u.vel.x=u.dashDir.x*u.dashSpd;u.vel.z=u.dashDir.z*u.dashSpd;if(u.vel.y<0)u.vel.y*=.5}
 else{const k=Math.min(1,(u.onGround?11:3)*dt);u.vel.x+=(wish.x*sp-u.vel.x)*k;u.vel.z+=(wish.z*sp-u.vel.z)*k}
 if(u.buf.hover>0){u.vel.y+=((jump?5:0)-u.vel.y)*Math.min(1,4*dt);u.thrust=true}
 else{
  if(jump&&u.onGround&&!u.jumpHeld){u.vel.y=9.5;u.onGround=false;u.airT=0}
  else if(jump&&!u.onGround&&u.airT>.22&&u.boost>1){u.vel.y=Math.min(8,u.vel.y+40*dt);u.boost-=32*dt;u.boostCD=.7;u.thrust=true}
  u.vel.y-=GRAV*dt}
 u.jumpHeld=jump;
 if(u.boostCD>0)u.boostCD-=dt;else u.boost=Math.min(100,u.boost+38*dt);
}
function physics(u,dt){
 const m=Math.max(Math.abs(u.vel.x),Math.abs(u.vel.y),Math.abs(u.vel.z))*dt;const n=Math.min(10,Math.ceil(m/.3)||1),h=dt/n;
 for(let i=0;i<n;i++){
  const nx=u.pos.x+u.vel.x*h;if(!blocked(nx,u.pos.z,Math.max(u.pos.y,groundAt(nx,u.pos.z,u.pos.y))))u.pos.x=nx;else u.vel.x=0;
  const nz=u.pos.z+u.vel.z*h;if(!blocked(u.pos.x,nz,Math.max(u.pos.y,groundAt(u.pos.x,nz,u.pos.y))))u.pos.z=nz;else u.vel.z=0;
  const py=u.pos.y;u.pos.y+=u.vel.y*h;if(u.vel.y>0){const r=R*.7;for(const bx of boxes)if(bx.miny>=py+H-.05&&bx.miny<u.pos.y+H&&u.pos.x+r>bx.minx&&u.pos.x-r<bx.maxx&&u.pos.z+r>bx.minz&&u.pos.z-r<bx.maxz){u.pos.y=bx.miny-H;u.vel.y=0}}
  const g=groundAt(u.pos.x,u.pos.z,u.pos.y);
  if(u.pos.y<=g){u.pos.y=g;if(u.vel.y<0)u.vel.y=0;u.onGround=true}else u.onGround=false}
 if(u.pos.y>CEIL){u.pos.y=CEIL;if(u.vel.y>0)u.vel.y=0;if(u.isPlayer&&msgT<=0)say('高度制限：これ以上は上昇できません',.8)}
 u.airT=u.onGround?0:u.airT+dt;
}

