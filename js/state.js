/* ---------- 状態 ---------- */
let game=null,player=null;
const units=[],projs=[],shields=[],zones=[],fx=[];
const eye=u=>new V3(u.pos.x,u.pos.y+2.6,u.pos.z);
const aimDir=u=>new V3(-Math.sin(u.yaw)*Math.cos(u.pitch),Math.sin(u.pitch),-Math.cos(u.yaw)*Math.cos(u.pitch));
const hfwd=u=>new V3(-Math.sin(u.yaw),0,-Math.cos(u.yaw));
const hright=u=>new V3(Math.cos(u.yaw),0,-Math.sin(u.yaw));
const later=(t,fn)=>game.timers.push({t,fn});
// データ上は team 0 = Aチーム、team 1 = Bチームで固定。見た目の敵味方は myTeam から相対で決める（rel）
let myTeam=0;const rel=t=>t===myTeam?0:1;
// 出撃側：ポイントキャプチャーは攻撃側が左(-)・防衛側が右(+)、ドミネーションはAが左
const atkOf=()=>game?(game.cap?game.cap.atk:game.pl?game.pl.atk:-1):-1;
const sideOf=team=>atkOf()>=0?(team===atkOf()?-1:1):(team===0?-1:1);

