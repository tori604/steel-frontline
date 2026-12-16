/* ---------- 状態 ---------- */
let game=null,player=null;
const units=[],projs=[],shields=[],zones=[],fx=[];
const eye=u=>new V3(u.pos.x,u.pos.y+2.6,u.pos.z);
const aimDir=u=>new V3(-Math.sin(u.yaw)*Math.cos(u.pitch),Math.sin(u.pitch),-Math.cos(u.yaw)*Math.cos(u.pitch));
const hfwd=u=>new V3(-Math.sin(u.yaw),0,-Math.cos(u.yaw));
const hright=u=>new V3(Math.cos(u.yaw),0,-Math.sin(u.yaw));
const later=(t,fn)=>game.timers.push({t,fn});
const sideOf=team=>MODES[settings.mode].id==='def'?(team===0?1:-1):(team===0?-1:1);

