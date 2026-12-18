/* ---------- ペイロード（護送）：輸送ユニット『カーゴ』 ---------- */
// 攻撃側がカーゴを決まった道に沿ってゴールまで運ぶ。道は経路探索のグリッドで作り、ホストと他の端末で同じ形になるよう乱数を使わない
const PL={RANGE:7,SPD:3.0,BACK:1.2,IDLE:10,TIME0:240,TIME_CP:120,OTMAX:60,HL:2.9,HW:1.4,H:2.7,MULT:[0,1,1.3,1.6]};
let PLPATH=null;
// 護送の道：中継点（ウェイポイント）を順に通る。間は経路探索でつなぐ。(x, z)。上＝北（z がマイナス側）
// 攻撃側の出撃地点 → 拠点Aの広場 → 北の通路（西→北→東→南→東→南）→ 中央の広場（拠点B）を縦に横切る → 南の通路（南→東→南→東→北）→ 拠点Cの広場 → 防衛側の出撃地点の手前
const PL_WAY=[[-64,1],[-36,-12],[-36,-45],[-14,-45],[-14,-32],[0,-32],[0,-12],[0,4],[0,28],[8,32],[14,44],[24,46],[36,44],[36,18],[50,3],[63,1]];
function plBuildPath(){
 if(PLPATH)return PLPATH;
 // 車体（幅3.1m）が通れるマス：中心と、その周り0.9mの8点が建物から0.9m以上離れている（＝壁から最低およそ1.8m）。広いところほど通りやすいようにコストを足す
 const RING=[[.9,0],[-.9,0],[0,.9],[0,-.9],[.64,.64],[-.64,.64],[.64,-.64],[-.64,-.64]],ok=new Uint8Array(NXc*NZc),clr=new Uint8Array(NXc*NZc);
 for(let j=0;j<NZc;j++)for(let i=0;i<NXc;i++){const cx=NX0+(i+.5)*NG,cz=NZ0+(j+.5)*NG;let g=WALK[j*NXc+i]===1;if(g)for(const[dx,dz]of RING)if(blocked(cx+dx,cz+dz,0)){g=false;break}ok[j*NXc+i]=g?1:0;
  let c=0;if(g){for(let r=1;r<=4;r++){let hit=false;for(let dj=-r;dj<=r&&!hit;dj++)for(let di=-r;di<=r;di++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=NXc||b>=NZc||!WALK[b*NXc+a]){hit=true;break}}if(hit){c=r-1;break}c=r}}clr[j*NXc+i]=c}
 const near=(x,z)=>{const[a,b]=cellOf(x,z);let best=-1,bd=1e9;for(let r=0;r<20;r++){for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const i=a+di,j=b+dj;if(i<0||j<0||i>=NXc||j>=NZc||!ok[j*NXc+i])continue;const d=di*di+dj*dj;if(d<bd){bd=d;best=j*NXc+i}}if(best>=0)break}return best};
 const astar=(s,t)=>{const N=NXc*NZc,g=new Float32Array(N).fill(1e9),f=new Float32Array(N).fill(1e9),came=new Int32Array(N).fill(-1),closed=new Uint8Array(N);
  const tI=t%NXc,tJ=(t/NXc)|0,h=q=>{const di=Math.abs(q%NXc-tI),dj=Math.abs(((q/NXc)|0)-tJ);return Math.max(di,dj)+.414*Math.min(di,dj)};
  const open=[s];g[s]=0;f[s]=h(s);
  while(open.length){let bi=0;for(let q=1;q<open.length;q++)if(f[open[q]]<f[open[bi]])bi=q;const cur=open[bi];open[bi]=open[open.length-1];open.pop();
   if(cur===t)break;if(closed[cur])continue;closed[cur]=1;const ci=cur%NXc,cj=(cur/NXc)|0;
   for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=NXc||nj>=NZc)continue;const n=nj*NXc+ni;
    if(!ok[n]||closed[n])continue;if(di&&dj&&(!ok[cj*NXc+ni]||!ok[nj*NXc+ci]))continue;
    const ng=g[cur]+(di&&dj?1.414:1)*(1+Math.max(0,3-clr[n])*.5);if(ng<g[n]){g[n]=ng;f[n]=ng+h(n);came[n]=cur;open.push(n)}}}
  if(came[t]<0&&s!==t)return null;const pts=[];for(let q=t;q>=0;q=came[q]){pts.push([NX0+(q%NXc+.5)*NG,NZ0+(((q/NXc)|0)+.5)*NG]);if(q===s)break}return pts.reverse()};
 // 中継点の間をつなぐ
 let path=[],wayIdx=[];
 for(let i=0;i+1<PL_WAY.length;i++){const s=near(PL_WAY[i][0],PL_WAY[i][1]),t=near(PL_WAY[i+1][0],PL_WAY[i+1][1]);if(s<0||t<0)throw new Error('payload waypoint '+i);
  const leg=astar(s,t);if(!leg)throw new Error('payload leg '+i);wayIdx.push(path.length);path=path.concat(i?leg.slice(1):leg)}
 wayIdx.push(path.length-1);
 // 1mごとに並べ直し → 角をなめらかに（隣との平均を重ねる）。建物に近づく点は元の位置へ引き戻す
 const raw=[],rawWay=[];for(let i=0;i+1<path.length;i++){const a=path[i],b=path[i+1],L=Math.sqrt((b[0]-a[0])**2+(b[1]-a[1])**2),n=Math.max(1,Math.round(L));if(wayIdx.includes(i))rawWay.push(raw.length);for(let k=0;k<n;k++)raw.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}raw.push(path[path.length-1]);rawWay.push(raw.length-1);
 const clear=(x,z)=>{if(blocked(x,z,0))return false;for(const[dx,dz]of RING)if(blocked(x+dx*1.2,z+dz*1.2,0))return false;return true};
 let pts=raw.map(p=>p.slice());
 for(let it=0;it<40;it++){const nx=pts.map(p=>p.slice());
  for(let i=1;i<pts.length-1;i++){let sx=0,sz=0,c=0;for(let d=-4;d<=4;d++){const q=pts[Math.max(0,Math.min(pts.length-1,i+d))];sx+=q[0];sz+=q[1];c++}
   let lam=1;const ax=sx/c,az=sz/c;for(let k=0;k<4;k++){const x=pts[i][0]+(ax-pts[i][0])*lam,z=pts[i][1]+(az-pts[i][1])*lam;if(clear(x,z)){nx[i][0]=x;nx[i][1]=z;break}lam*=.5}}
  pts=nx}
 // 車体の向きのついた箱が建物に重ならないか（壁との余裕 m ぶん広げて調べる）
 const obbFree=(x,z,yaw,m)=>{const c=Math.cos(yaw),sn=Math.sin(yaw),hw=PL.HW+m,hl=PL.HL+m;
  for(let lz=-hl;lz<=hl+.01;lz+=.3)for(let lx=-hw;lx<=hw+.01;lx+=hw/2){const px=x+lx*c+lz*sn,pz=z-lx*sn+lz*c;
   for(const b of boxes)if(!b.ramp&&b.maxy>.6&&b.miny<PL.H&&px>b.minx&&px<b.maxx&&pz>b.minz&&pz<b.maxz)return false;
   for(const q of ramps)if(px>=q.minx&&px<=q.maxx&&pz>=q.minz&&pz<=q.maxz&&rampH(q,px,pz)>.6)return false}return true};
 const yawAt=(arr,i)=>{const a=arr[Math.max(0,i-3)],b=arr[Math.min(arr.length-1,i+3)];return Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))};
 // 重なる所は、道の位置を横へずらして車体が収まる場所を探す。ずらしたあとにもう一度なめらかにして、重ならない範囲だけ採用する
 for(let round=0;round<10;round++){
  for(let i=0;i<pts.length;i++){const yaw=yawAt(pts,i);if(obbFree(pts[i][0],pts[i][1],yaw,.2))continue;
   let best=null,bd=1e9;for(let ox=-4;ox<=4.01;ox+=.5)for(let oz=-4;oz<=4.01;oz+=.5){const d=ox*ox+oz*oz;if(d>=bd)continue;if(obbFree(pts[i][0]+ox,pts[i][1]+oz,yaw,.2)){bd=d;best=[ox,oz]}}
   if(best){pts[i]=[pts[i][0]+best[0],pts[i][1]+best[1]]}}
  const nx=pts.map(p=>p.slice());
  for(let i=1;i<pts.length-1;i++){const ax=(pts[i-1][0]+pts[i][0]*2+pts[i+1][0])/4,az=(pts[i-1][1]+pts[i][1]*2+pts[i+1][1])/4;const old=obbFree(pts[i][0],pts[i][1],yawAt(pts,i),.2);if(obbFree(ax,az,yawAt(pts,i),.2)||!old){nx[i][0]=ax;nx[i][1]=az}}
  pts=nx}
 // 仕上げ：まだ重なる点があれば、ずらして解消する（向きが変わるので何度か繰り返す）
 for(let it=0;it<40;it++){let any=false;for(let i=0;i<pts.length;i++){const yaw=yawAt(pts,i);if(obbFree(pts[i][0],pts[i][1],yaw,.08))continue;any=true;
   let best=null;for(const mg of[.25,.08]){let bd=1e9;for(let ox=-4;ox<=4.01;ox+=.25)for(let oz=-4;oz<=4.01;oz+=.25){const d=ox*ox+oz*oz;if(d>=bd)continue;if(obbFree(pts[i][0]+ox,pts[i][1]+oz,yaw,mg)){bd=d;best=[ox,oz]}}if(best)break}
   if(best)pts[i]=[pts[i][0]+best[0],pts[i][1]+best[1]]}if(!any)break}
 // 弧長で等間隔（1m）に並べ直す
 const cum=[0];let acc=0;for(let i=1;i<pts.length;i++){acc+=Math.sqrt((pts[i][0]-pts[i-1][0])**2+(pts[i][1]-pts[i-1][1])**2);cum.push(acc)}
 const total=acc,n=Math.floor(total),P=[];let k=0;
 for(let i=0;i<=n;i++){const s=i;while(k<cum.length-2&&cum[k+1]<s)k++;const t=(s-cum[k])/Math.max(1e-6,cum[k+1]-cum[k]);P.push([pts[k][0]+(pts[k+1][0]-pts[k][0])*t,pts[k][1]+(pts[k+1][1]-pts[k][1])*t])}
 const way=rawWay.map(r=>{const a=cum[Math.min(r,cum.length-1)];return Math.min(n,Math.round(a))});   // 各中継点の道の上の位置（距離）
 const L=n;PLPATH={P,L,way};
 // チェックポイント：曲がり角を通り過ぎて少し先（8m）に置く。全長の1/3・2/3に近い曲がり角を選ぶ
 const corners=[];for(let i=1;i+1<way.length;i++){const a=P[Math.max(0,way[i]-10)],b=P[way[i]],c=P[Math.min(n,way[i]+10)];const h1=Math.atan2(b[1]-a[1],b[0]-a[0]),h2=Math.atan2(c[1]-b[1],c[0]-b[0]);let d=Math.abs(h2-h1);if(d>PI)d=2*PI-d;if(d>.7)corners.push(way[i])}
 const pick=f=>corners.reduce((best,s)=>Math.abs(s-L*f)<Math.abs(best-L*f)?s:best,corners[0]);
 PLPATH.corners=corners;PLPATH.cp=[pick(1/3)+8,pick(2/3)+8];return PLPATH}
// 道の上の位置（距離 s の点）と進む向き
const _pp={x:0,z:0,yaw:0};
function plAt(s,o=_pp){const{P,L}=plBuildPath();s=Math.max(0,Math.min(L,s));const i=Math.min(P.length-2,Math.floor(s)),t=s-i;o.x=P[i][0]+(P[i+1][0]-P[i][0])*t;o.z=P[i][1]+(P[i+1][1]-P[i][1])*t;
 const j=Math.min(P.length-1,i+3),i0=Math.max(0,i-3),dx=P[j][0]-P[i0][0],dz=P[j][1]-P[i0][1];o.yaw=Math.atan2(-dx,-dz);return o}
// カーゴの当たり判定（向きのついた箱）
function plLocal(x,z){const G=game.pl,c=Math.cos(G.yaw),sn=Math.sin(G.yaw),px=x-G.x,pz=z-G.z;return[px*c-pz*sn,px*sn+pz*c]}
function rayPayload(o,d){const G=game&&game.pl;if(!G)return Infinity;const c=Math.cos(G.yaw),sn=Math.sin(G.yaw),px=o.x-G.x,pz=o.z-G.z;
 _lo.set(px*c-pz*sn,o.y,px*sn+pz*c);_ld.set(d.x*c-d.z*sn,d.y,d.x*sn+d.z*c);return rayBox(_lo,_ld,{minx:-PL.HW,maxx:PL.HW,miny:.1,maxy:PL.H,minz:-PL.HL,maxz:PL.HL})}
function inPayload(p){const G=game&&game.pl;if(!G)return false;const[lx,lz]=plLocal(p.x,p.z);return Math.abs(lx)<PL.HW&&Math.abs(lz)<PL.HL&&p.y>.1&&p.y<PL.H}

/* --- 見た目：オリジナルの装甲運搬車。低く広い車体に、リブの入ったコンテナ、前に斜めのキャブ、6つの大きな車輪 --- */
function plBuildMesh(atkRel){
 const g=new THREE.Group(),col=atkRel===0?0x5db4ff:0xff7a45;
 const steel=new THREE.MeshStandardMaterial({color:0x4d5660,roughness:.5,metalness:.55,envMapIntensity:.7}),dark=new THREE.MeshStandardMaterial({color:0x252b32,roughness:.6,metalness:.4}),
  light=new THREE.MeshStandardMaterial({color:0xcfd6dd,roughness:.45,metalness:.5,envMapIntensity:.8}),
  glow=new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(1.8),toneMapped:false}),
  glass=new THREE.MeshStandardMaterial({color:0x0b1a26,roughness:.1,metalness:.8,emissive:0x0b3a55,emissiveIntensity:.8});
 const box=(w,h,d,m,x,y,z,rx=0)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.rotation.x=rx;q.castShadow=q.receiveShadow=true;g.add(q);return q};
 box(2.9,.7,6.3,dark,0,.75,0);                 // 下部フレーム
 box(3.1,.9,5.6,steel,0,1.35,.35);             // 車体
 for(let k=0;k<5;k++)box(3.28,1.35,.16,light,0,2.3,-.3+k*1.0);   // コンテナのリブ
 box(3.0,1.35,4.6,steel,0,2.3,.5);             // コンテナ本体
 box(2.6,.18,4.2,light,0,3.05,.5);             // 屋根パネル
 box(.9,.5,1.4,dark,.7,3.3,1.4);box(.9,.5,1.4,dark,-.7,3.3,1.4);   // 屋根の機器
 box(.12,1.6,.12,light,0,3.9,2.1);box(.6,.07,.07,light,0,4.35,2.1);  // アンテナ
 // キャブ：前に向かって傾く
 box(2.9,1.1,1.6,steel,0,1.95,-2.35);
 box(2.6,1.15,.1,glass,0,2.2,-2.95,.78);   // 後ろへ傾いたフロントガラス
 box(2.9,.18,1.3,light,0,2.8,-2.2);
 box(3.2,.22,.5,dark,0,.95,-3.2);              // フロントバンパー
 box(2.6,.1,.08,glow,0,1.0,-3.47);             // 前の光る帯
 // 側面の光る線と、後ろのハッチ
 for(const s of[-1,1]){box(.06,.1,4.5,glow,s*1.55,1.7,.5);box(.06,.1,4.5,glow,s*1.55,2.95,.5);box(.14,.4,5.2,dark,s*1.6,.9,.3)}
 box(2.2,1.0,.1,dark,0,2.0,3.0);box(2.0,.1,.06,glow,0,2.6,3.07);
 // 車輪：3軸×左右
 const wg=new THREE.CylinderGeometry(.62,.62,.55,16),hub=new THREE.CylinderGeometry(.3,.3,.58,12);g.userData.wheels=[];
 for(const z of[-2.2,-.1,2.0])for(const s of[-1,1]){const w=new THREE.Mesh(wg,dark);w.rotation.z=PI/2;w.position.set(s*1.5,.62,z);w.castShadow=true;g.add(w);const hb=new THREE.Mesh(hub,light);hb.rotation.z=PI/2;hb.position.copy(w.position);g.add(hb);g.userData.wheels.push(w)}
 // 運搬範囲の輪（地面に描く）
 const ringM=new THREE.MeshBasicMaterial({color:0xdddddd,side:THREE.DoubleSide,transparent:true,opacity:.7}),ring=new THREE.Mesh(new THREE.RingGeometry(PL.RANGE-.25,PL.RANGE,64),ringM);ring.rotation.x=-PI/2;ring.position.y=.07;
 const diskM=new THREE.MeshBasicMaterial({color:0xdddddd,transparent:true,opacity:.1,depthWrite:false}),disk=new THREE.Mesh(new THREE.CircleGeometry(PL.RANGE-.25,48),diskM);disk.rotation.x=-PI/2;disk.position.y=.06;
 g.scale.setScalar(.9);const root=new THREE.Group();root.add(g);ring.userData.world=true;root.add(ring);root.add(disk);
 return{root,body:g,ringM,diskM,glow,glass}}

function plCreate(atk){
 const{L,cp}=plBuildPath(),P=plBuildPath().P;
 const m=plBuildMesh(rel(atk)),pl={atk,s:0,sNet:0,cp:0,time:PL.TIME0,idle:0,st:0,ot:false,x:P[0][0],z:P[0][1],yaw:0,L,cps:cp,mesh:m,a:0,d:0,wheelPh:0,dir:1};
 plAt(0);pl.yaw=_pp.yaw;scene.add(m.root);
 // 地面の道筋（白い破線）と、チェックポイント・ゴールの目印
 const pos=[],idx=[];let vi=0;for(let s=0;s<L-1.2;s+=2.4){const a=plAt(s),ax=a.x,az=a.z,ay=a.yaw,b=plAt(s+1.2),nx=Math.cos(ay)*.28,nz=-Math.sin(ay)*.28;
  pos.push(ax-nx,.075,az-nz,ax+nx,.075,az+nz,b.x+nx,.075,b.z+nz,b.x-nx,.075,b.z-nz);idx.push(vi,vi+1,vi+2,vi,vi+2,vi+3);vi+=4}
 const gl=new THREE.BufferGeometry();gl.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gl.setIndex(idx);
 const line=new THREE.Mesh(gl,new THREE.MeshBasicMaterial({color:0xf2f6fa,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}));line.renderOrder=2;scene.add(line);pl.line=line;
 const marks=[...cp,L].map((s,i)=>{const a=plAt(s),p=makePoint(a.x,a.z,i<2?String(i+1):'G');p.cpS=s;return p});
 pl.marks=marks;
 const cargo={x:P[0][0],z:P[0][1],label:'P',g:m.root,isCargo:true,owner:-1,prog:0,contested:false};
 return{pl,points:[cargo,...marks]}}
function plClear(){const G=game;if(G&&G.pl){scene.remove(G.pl.line);G.pl.line.geometry.dispose()}}

// 運搬範囲にいる人数（攻撃・防衛）
function plCount(G){let a=0,d=0;for(const u of units)if(u.alive&&u.pos.y<4&&Math.hypot(u.pos.x-G.x,u.pos.z-G.z)<PL.RANGE){if(u.team===G.atk)a++;else d++}G.a=a;G.d=d}
// 状態コード st: 0=停止 1=前進 2=争奪中 3=後退 4=延長戦（前進/待機）
function payloadUpdate(dt){
 const G=game.pl,auth=netAuth();
 if(auth){
  plCount(G);const a=G.a,d=G.d;
  const prev=G.s;let st=0;
  if(d>0){st=2;G.idle=a>0?0:G.idle+dt}
  else if(a>0){st=1;G.idle=0;G.s=Math.min(G.L,G.s+PL.SPD*PL.MULT[Math.min(3,a)]*dt)}
  else{G.idle+=dt;if(G.idle>=PL.IDLE){st=3;const floor=G.cp>0?G.cps[G.cp-1]:0;G.s=Math.max(floor,G.s-PL.BACK*dt)}}
  G.time=Math.max(0,G.time-dt);G.ot=G.time<=0&&a>0;if(G.ot&&st===0)st=4;
  if(G.ot){G.otT=(G.otT||0)+dt;if(G.otT>=PL.OTMAX)return endGame(1-G.atk)}   // 延長戦は最長60秒（お互い範囲内に居座り続けて終わらなくなるのを防ぐ）
  G.st=st;
  if(G.cp<2&&G.s>=G.cps[G.cp]){G.cp++;G.time+=PL.TIME_CP;plPassed(G)}
  if(G.s>=G.L)return endGame(G.atk);
  if(G.time<=0&&a===0)return endGame(1-G.atk);
  for(const u of units)if(u.alive&&u.team===G.atk&&Math.hypot(u.pos.x-G.x,u.pos.z-G.z)<PL.RANGE&&u.pos.y<4)heal(u,null,10*dt);
 }else{ // 非ホスト：配信された位置へ滑らかに寄せる。時計は配信の合間も進める
  G.s+=(G.sNet-G.s)*Math.min(1,dt*8);G.time=Math.max(0,G.time-dt);plCount(G)}
 plAt(G.s);G.x=_pp.x;G.z=_pp.z;G.yaw=_pp.yaw;plVisual(G,dt);plPush(G);
}
function plPassed(G){
 say(G.atk===myTeam?'チェックポイント通過！ 制限時間 +2:00。前線が前進しました':'チェックポイントを通過されました。前線が下がります',3);
 for(const u of units)if(u.ai)u.ai.t=0}
function plVisual(G,dt){
 const m=G.mesh,r=m.root;r.position.set(G.x,0,G.z);m.body.rotation.y=G.yaw;
 const mv=G.st===1||G.st===4&&G.a>0&&G.d===0?1:G.st===3?-.6:0;G.wheelPh+=mv*dt*3;for(const w of m.body.userData.wheels)w.rotation.x=G.wheelPh;
 const atkCol=PCOL[rel(G.atk)],c=G.st===2?0xffd45a:G.st===3?0xdddddd:atkCol;
 m.ringM.color.setHex(c);m.diskM.color.setHex(c);m.ringM.opacity=G.st===2?.55+.25*Math.sin(game.time*8):.7;
 const gp=game.points[0];gp.x=G.x;gp.z=G.z;gp.prog=G.s/G.L*100;gp.contested=G.st===2;
 // チェックポイント・ゴールの色：通過済みは薄く、これから向かう所は白、ゴールは攻撃側の色
 G.marks.forEach((p,i)=>{const done=i<G.cp,goal=i===2,cur=i===G.cp;const col=done?0x6a7480:goal?atkCol:0xf2f6fa;p.ringM.color.setHex(col);p.diskM.color.setHex(col);p.colM.color.setHex(col);p.g.visible=true;p.colM.opacity=done?.04:cur?.16+.06*Math.sin(game.time*5):.1;p.ringM.opacity=1})}
// カーゴの車体に重なった機体を横へ押し出す（上に乗るのは自由）
function plPush(G){for(const u of units){if(!u.alive||u.proxy||u.pos.y>PL.H-.3)continue;const c=Math.cos(G.yaw),sn=Math.sin(G.yaw),px=u.pos.x-G.x,pz=u.pos.z-G.z;let lx=px*c-pz*sn,lz=px*sn+pz*c;
  const hx=PL.HW+R,hz=PL.HL+R;if(Math.abs(lx)>=hx||Math.abs(lz)>=hz)continue;
  const ox=hx-Math.abs(lx),oz=hz-Math.abs(lz);if(ox<oz)lx=Math.sign(lx||1)*hx;else lz=Math.sign(lz||1)*hz;
  u.pos.x=G.x+lx*c+lz*sn;u.pos.z=G.z-lx*sn+lz*c;u.vel.x*=.5;u.vel.z*=.5}}
// 攻撃側の前線出撃地点：チェックポイントを通るたびに前へ
function plSpawn(team){const G=game.pl;if(!G||team!==G.atk||G.cp<1)return null;
 const s0=Math.max(0,G.cps[G.cp-1]-16),a=plAt(s0),nx=Math.cos(a.yaw),nz=-Math.sin(a.yaw);
 for(let k=0;k<8;k++){const o=rnd(-4,4),b=rnd(-4,0),x=a.x+nx*o-Math.sin(a.yaw)*b,z=a.z+nz*o-Math.cos(a.yaw)*b;if(!blocked(x,z,0))return new V3(x,0,z)}
 return new V3(a.x,0,a.z)}
// ボットの目的地（道の上の点を基準に、少しだけ横へずらす。壁の中や、つながっていない場所を選ばないよう、ずらした先が空いているときだけ採用する）
function plGoal(u){const G=game.pl,atk=u.team===G.atk;if(u.ai.role===undefined||Math.random()<.15)u.ai.role=Math.random();const r=u.ai.role;let s;
 if(atk){ // 攻撃側：大半はカーゴのそばを守り、ときどき少し前へ出る
  if(r<.55)s=G.s+rnd(-3,5);else s=G.s+rnd(6,16)}
 else{ // 防衛側：道の先で待ち構え、カーゴが近づいたら止めに行く
  const near=Math.hypot(u.pos.x-G.x,u.pos.z-G.z);
  if(r<.12)s=G.s+rnd(-1,2);
  else s=G.s+rnd(9,30)}
 s=Math.max(0,Math.min(G.L,s));plAt(s);const px=_pp.x,pz=_pp.z,o=rnd(-1.8,1.8),x=px+Math.cos(_pp.yaw)*o,z=pz-Math.sin(_pp.yaw)*o;
 return blocked(x,z,0)?new V3(px,0,pz):new V3(x,0,z)}
// 撃ち合い中の「目的地へ向かう強さ」。ペイロードの攻撃側は、カーゴから離れたら戦闘よりもカーゴへ戻ることを優先する
function plPull(u,dist){const G=game.pl;if(G&&u.team===G.atk&&Math.hypot(u.pos.x-G.x,u.pos.z-G.z)>10)return 1.8;return dist>8?.6:.15}
