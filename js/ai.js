/* ---------- 経路探索（ボット用の2mグリッドA*） ---------- */
const NG=2,NX0=-88,NZ0=-50,NXc=88,NZc=50;let WALK=null;
function buildNav(){WALK=new Uint8Array(NXc*NZc);for(let j=0;j<NZc;j++)for(let i=0;i<NXc;i++){const x=NX0+(i+.5)*NG,z=NZ0+(j+.5)*NG;
 const inside=Math.abs(z)<=MZ-1&&(Math.abs(x)<=MX-1||(Math.abs(z)<15&&Math.abs(x)<MX+6.5));WALK[j*NXc+i]=inside&&!blocked(x,z,0)?1:0}}
const cellOf=(x,z)=>[clamp(Math.floor((x-NX0)/NG),0,NXc-1),clamp(Math.floor((z-NZ0)/NG),0,NZc-1)];
function nearestWalk(i,j){if(WALK[j*NXc+i])return j*NXc+i;for(let r=1;r<6;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<NXc&&b<NZc&&WALK[b*NXc+a])return b*NXc+a}return -1}
function findPath(fx,fz,tx,tz){const[a,b]=cellOf(fx,fz),[c,d]=cellOf(tx,tz);const s=nearestWalk(a,b),t=nearestWalk(c,d);if(s<0||t<0)return null;
 const N=NXc*NZc,g=new Float32Array(N).fill(1e9),f=new Float32Array(N).fill(1e9),came=new Int32Array(N).fill(-1),closed=new Uint8Array(N);
 const tI=t%NXc,tJ=(t/NXc)|0,h=k=>{const di=Math.abs(k%NXc-tI),dj=Math.abs(((k/NXc)|0)-tJ);return Math.max(di,dj)+.414*Math.min(di,dj)};
 const open=[s];g[s]=0;f[s]=h(s);
 while(open.length){let bi=0;for(let q=1;q<open.length;q++)if(f[open[q]]<f[open[bi]])bi=q;const cur=open[bi];open[bi]=open[open.length-1];open.pop();
  if(cur===t)break;if(closed[cur])continue;closed[cur]=1;const ci=cur%NXc,cj=(cur/NXc)|0;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=NXc||nj>=NZc)continue;const n=nj*NXc+ni;
   if(!WALK[n]||closed[n])continue;if(di&&dj&&(!WALK[cj*NXc+ni]||!WALK[nj*NXc+ci]))continue;const ng=g[cur]+(di&&dj?1.414:1);if(ng<g[n]){g[n]=ng;f[n]=ng+h(n);came[n]=cur;open.push(n)}}}
 if(s!==t&&came[t]<0)return null;const pts=[];for(let k=t;k!==s&&k>=0;k=came[k])pts.push(new V3(NX0+(k%NXc+.5)*NG,0,NZ0+(((k/NXc)|0)+.5)*NG));pts.reverse();pts.push(new V3(tx,0,tz));return pts}
function walkLine(a,b){const L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(L);for(let k=1;k<=n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n;const[i,j]=cellOf(x,z);if(!WALK[j*NXc+i])return false}return true}

/* ---------- ボットAI ---------- */
function chooseGoal(u){const G=game;let P;
 if(G.pl)P=plGoal(u);
 else if(G.cap){const p=G.points[G.cap.idx],atk=u.team===G.cap.atk;let n=0;for(const a of units)if(a.alive&&a.team===u.team&&a.pos.x>p.x-34)n++;
  if(atk&&n<4&&u.pos.x<p.x-14)P=new V3(p.x-24+rnd(-3,3),0,rnd(-2,2));else P=new V3(p.x+rnd(-5,5)+(atk?0:3),0,p.z+rnd(-5,5));}
 else{const c=G.points.filter(p=>p.owner!==u.team);const list=c.length?c:G.points;let best=null,bs=1e9;
  for(const p of list){const s=Math.hypot(p.x-u.pos.x,p.z-u.pos.z)+Math.random()*30+(p.owner>=0&&p.owner!==u.team?-6:0);if(s<bs){bs=s;best=p}}
  P=new V3(best.x+rnd(-5,5),0,best.z+rnd(-5,5))}
 if(u.c.id==='mender'){let hurtA=null,hv=.65;for(const a of units)if(a!==u&&a.alive&&a.team===u.team&&a.hp/a.maxhp<hv&&a.pos.distanceTo(u.pos)<30){hv=a.hp/a.maxhp;hurtA=a}if(hurtA)P=new V3(hurtA.pos.x+rnd(-2,2),0,hurtA.pos.z+rnd(-2,2))}
 if(u.c.id==='falcon'&&Math.random()<.6)P.x=clamp(P.x+sideOf(u.team)*rnd(6,14),-66,66);
 return P}
function findTarget(u){const o=eye(u);let best=null,bd=1e9;const rng=Math.min(u.c.wpn.range*1.1,110);
 for(const e of units){if(!e.alive||e.team===u.team)continue;const d=e.pos.distanceTo(u.pos);if(d>rng||d>=bd)continue;if(e.buf.stealth>0&&d>6)continue;
  if(!los(o,new V3(e.pos.x,e.pos.y+1.8,e.pos.z)))continue;best=e;bd=d}
 if(best&&u.team===myTeam)best.spotted=1.2;return best}
function botThink(u,dt){
 const ai=u.ai,D=game.diff;ai.t-=dt;ai.scan-=dt;ai.skillT-=dt;ai.errT-=dt;ai.jump-=dt;
 if(ai.scan<=0){ai.scan=.2+Math.random()*.15;const t=findTarget(u);if(t!==ai.target){if(t&&!ai.target)ai.react=D.react*(u.c.id==='falcon'?1.4:1);ai.target=t}}
 if(ai.target&&(!ai.target.alive))ai.target=null;
 if(ai.t<=0){ai.t=2.5+Math.random()*2;ai.goal=chooseGoal(u);ai.path=u.pos.y<1?findPath(u.pos.x,u.pos.z,ai.goal.x,ai.goal.z):null;ai.pi=0}
 let goal=ai.goal;
 if(ai.path&&ai.path.length){ai.smT=(ai.smT||0)-dt;if(ai.smT<=0){ai.smT=.25;while(ai.pi+1<ai.path.length&&walkLine(u.pos,ai.path[ai.pi+1]))ai.pi++}
  let wp=ai.path[ai.pi];if(Math.hypot(wp.x-u.pos.x,wp.z-u.pos.z)<1.3&&ai.pi<ai.path.length-1){ai.pi++;wp=ai.path[ai.pi]}goal=wp}
 if(ai.detourT>0){ai.detourT-=dt;goal=ai.detour}
 const to=new V3(goal.x-u.pos.x,0,goal.z-u.pos.z),dist=to.length(),wish=new V3();
 if(dist>2)wish.copy(to).normalize();
 const tg=ai.target;
 if(tg){
  ai.strafeT-=dt;if(ai.strafeT<=0){ai.strafeT=.5+Math.random()*1.2;ai.strafe=Math.random()<.5?-1:1}
  const dx=tg.pos.x-u.pos.x,dz=tg.pos.z-u.pos.z,dd=Math.hypot(dx,dz)||1;
  wish.multiplyScalar(plPull(u,dist)).add(new V3(-dz/dd*ai.strafe*.85,0,dx/dd*ai.strafe*.85));
  if(u.c.id==='phantom'&&dd>4)wish.add(new V3(dx/dd*1.2,0,dz/dd*1.2));
  if(u.c.id==='falcon'&&dd<18)wish.add(new V3(-dx/dd,0,-dz/dd));
  if(wish.lengthSq())wish.normalize();
  if(ai.errT<=0){ai.errT=.35;ai.headAim=Math.random()<D.head*(u.c.id==='falcon'?2:1);const m=D.aim*dd*(u.c.id==='falcon'?1.3:1);ai.err.set(rnd(-m,m),rnd(-m,m)*.6,rnd(-m,m))}
  const ty=tg.pos.y+(ai.headAim?2.78:1.6);
  const ax=tg.pos.x+ai.err.x-u.pos.x,ay=ty+ai.err.y-(u.pos.y+2.6),az=tg.pos.z+ai.err.z-u.pos.z;
  const dy=Math.atan2(-ax,-az),dp=Math.atan2(ay,Math.hypot(ax,az));
  u.yaw+=angDiff(u.yaw,dy)*Math.min(1,D.turn*dt);u.pitch+=(dp-u.pitch)*Math.min(1,D.turn*dt);
  ai.react-=dt;const off=Math.abs(angDiff(u.yaw,dy))+Math.abs(dp-u.pitch);
  if(ai.react<=0&&off<(dd<10?.25:.08)&&dd<u.c.wpn.range)fire(u);
  if(ai.skillT<=0){ai.skillT=.5+Math.random()*.8;botSkills(u,tg,dd)}
 }else{
  if(wish.lengthSq()){const dy=Math.atan2(-wish.x,-wish.z);u.yaw+=angDiff(u.yaw,dy)*Math.min(1,5*dt)}u.pitch*=.9;
  if(u.ammo<u.c.wpn.mag*.4)startReload(u);
  if(ai.skillT<=0){ai.skillT=1;if(u.c.id==='mender'){if(u.hp<u.maxhp*.6)useSkill(u,'f');let n=0;for(const a of units)if(a.alive&&a.team===u.team&&a.hp<a.maxhp*.7&&a.pos.distanceTo(u.pos)<6)n++;if(n>=1)useSkill(u,'e')}
   if(u.c.id==='phantom'&&dist>25&&Math.random()<.3)useSkill(u,'f')}
 }
 ai.stuckT+=dt;if(ai.stuckT>.7){if(u.pos.distanceTo(ai.lastPos)<1.4&&dist>3&&u.dashT<=0){const p=new V3(-to.z,0,to.x).normalize().multiplyScalar(rnd(7,12)*(Math.random()<.5?-1:1));ai.detour.copy(u.pos).add(p);ai.detourT=1.1;ai.jump=.45;ai.t=Math.min(ai.t,1.2)}ai.lastPos.copy(u.pos);ai.stuckT=0}
 const sprint=!tg&&dist>14&&u.boost>45;
 locomote(u,wish,sprint,ai.jump>0,dt);
}
function botSkills(u,tg,dd){const id=u.c.id,r=Math.random();
 if(u.ult>=100&&r<.5){if(id==='mender'){let n=0;for(const a of units)if(a.alive&&a.team===u.team&&a.hp<a.maxhp*.5)n++;if(n>=2)useSkill(u,'q')}else if(id!=='falcon'||dd<80)useSkill(u,'q');return}
 if(id==='striker'){if(dd>10&&dd<32&&r<.4)useSkill(u,'e');else if(r<.15)useSkill(u,'f')}
 if(id==='bulwark'){if(u.hp<u.maxhp*.75&&r<.5)useSkill(u,'e');else if(dd<12&&r<.4)useSkill(u,'f')}
 if(id==='falcon'){if(r<.25)useSkill(u,'f');else if(r<.35)useSkill(u,'e')}
 if(id==='mender'){if(u.hp<u.maxhp*.6)useSkill(u,'f');if(r<.3)useSkill(u,'e')}
 if(id==='phantom'){if(dd<5)useSkill(u,'e');else if(dd>14&&r<.3)useSkill(u,'f')}
 if(id==='howitzer'){if(r<.35)useSkill(u,'e');else if(r<.42)useSkill(u,'f')}
}

