/* ---------- HUD ---------- */
const mini=$('#mini').getContext('2d');let msgT=0;
function say(t,dur){$('#msg').textContent=t;msgT=dur}
function feed(a,b){const el=document.createElement('div');el.innerHTML=a&&a!==b?`<span class="t${rel(a.team)}"></span> ▸ <span class="t${rel(b.team)}"></span>`:`<span class="t${rel(b.team)}"></span> 自滅`;
 const s=el.querySelectorAll('span');if(a&&a!==b){s[0].textContent=a.name;s[1].textContent=b.name}else s[0].textContent=b.name;
 $('#feed').prepend(el);setTimeout(()=>el.remove(),5000);while($('#feed').children.length>6)$('#feed').lastChild.remove()}
let hitT=0;function hitMarker(head,killed){const h=$('#hitm');h.style.borderColor=killed?'#ff4d4d':head?'#ffd45a':'#fff';h.style.opacity=1;hitT=killed?.4:.2;h.style.setProperty('--s',killed?1.6:head?1.35:1.2)}
const dnums=[];
function dmgNum(t,amt,pt,head,killed){const now=game.time;let d=dnums.find(x=>x.t===t&&now-x.born<.25&&!x.killed);
 if(!d){const el=document.createElement('div');el.className='dn';$('#hud').append(el);d={t,el,amt:0,born:now,life:.9,pt:pt.clone().add(new V3(rnd(-.6,.6),rnd(0,.4),rnd(-.6,.6))),killed:false};dnums.push(d)}
 d.amt+=amt;d.life=.9;d.head=d.head||head;d.killed=killed;d.el.textContent=Math.round(d.amt)+(killed?'  撃破':'');d.el.className='dn'+(d.head?' hd':'')+(killed?' kl':'')}
const _pv=new V3();
function updateDnums(dt){for(let i=dnums.length-1;i>=0;i--){const d=dnums[i];d.life-=dt;d.pt.y+=dt*1.4;
 _pv.copy(d.pt).project(camera);if(d.life<=0||_pv.z>1){d.el.remove();dnums.splice(i,1);continue}
 d.el.style.left=((_pv.x+1)/2*innerWidth)+'px';d.el.style.top=((1-_pv.y)/2*innerHeight)+'px';d.el.style.opacity=Math.min(1,d.life*2.5)}}
let killT=0;function killBanner(name){const k=$('#killc');k.textContent='撃破　'+name;k.style.opacity=1;killT=1.4}
let hurtV=0;function hurt(){hurtV=1}
// スキルのアイコン（24x24 の線画）
const SKI={'グレネード':'<circle cx="12" cy="14" r="6"/><path d="M12 8V4h3"/>','スラスターダッシュ':'<path d="M5 6l6 6-6 6M12 6l6 6-6 6"/>','シールド展開':'<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>','ショルダーチャージ':'<path d="M3 12h12M11 7l5 5-5 5M20 5v14"/>',
 'ハイジャンプ':'<path d="M12 20V6M6 12l6-6 6 6M6 20h12"/>','索敵ビーコン':'<circle cx="12" cy="15" r="1.8"/><path d="M7.5 15a4.5 4.5 0 0 1 9 0M4 15a8 8 0 0 1 16 0"/>','リペアフィールド':'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>','緊急修復':'<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
 'ヒートブレード':'<path d="M5 19L19 5M14 5h5v5M7 17l-2 2"/>','光学迷彩':'<circle cx="12" cy="12" r="8" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="2"/>','クラスターミサイル':'<path d="M3 7h7l2 2-2 2H3zM3 13h7l2 2-2 2H3z"/><circle cx="18" cy="12" r="3"/>','ホバー':'<ellipse cx="12" cy="8" rx="7" ry="3"/><path d="M8 14v5M12 14v6M16 14v5"/>'};
let hudIco='';
function buildSkillHud(){const c=player?player.c:CLASSES[settings.cls];
 $('#skills').innerHTML=[['E',c.e.name],['F',c.f.name]].map(([k,n])=>`<div class="sk" id="sk${k}" title="${n}"><div class="cd"></div><svg viewBox="0 0 24 24">${SKI[n]||''}</svg><span class="k">${k}</span><span class="c"></span></div>`).join('');
 $('#ult .n').textContent=c.q.name;hudIco='';}
// 上中央のスコア帯：試合の種類が変わったときだけ作り直し、あとは文字と色だけ更新する
let objKey=null;
function buildObj(G){if(G.pl){objKey=G;const atkMe=G.pl.atk===myTeam;
  $('#obj').innerHTML=`<div class="tb"><div class="side a"><span class="tag">${atkMe?'攻撃':'防衛'}</span><span class="sc" id="oa"></span></div><div class="mid"><div class="tm" id="ot"></div><div class="sub" id="ol"></div></div><div class="side e"><span class="sc" id="oe"></span><span class="tag">${atkMe?'防衛':'攻撃'}</span></div></div><div class="plbar"><b id="pb"></b><i style="left:33.33%"></i><i style="left:66.67%"></i><em id="pbm"></em></div>`;return}
 const cap=!!G.cap;objKey=G;
 $('#obj').innerHTML=`<div class="tb"><div class="side a"><span class="tag">${cap?(G.cap.atk===myTeam?'攻撃':'防衛'):'味方'}</span><span class="sc" id="oa"></span></div><div class="mid"><div class="tm" id="ot"></div><div class="sub" id="ol"></div></div><div class="side e"><span class="sc" id="oe"></span><span class="tag">${cap?(G.cap.atk===myTeam?'防衛':'攻撃'):'敵'}</span></div></div>`
  +(cap?'<div class="cbar"><b id="ob"></b></div>':'')+`<div class="pts">${G.points.map((p,i)=>`<div class="pp" id="pp${i}"><span>${p.label}</span></div>`).join('')}</div>`}
const setT=(sel,t)=>{const e=$(sel);if(e.textContent!==t)e.textContent=t};
function updateObj(G){
 if(objKey!==G)buildObj(G);
 if(G.pl){const P=G.pl,atkMe=P.atk===myTeam;setT('#oa',atkMe?'ATTACK':'DEFEND');setT('#oe',atkMe?'DEFEND':'ATTACK');$('#oa').style.fontSize=$('#oe').style.fontSize='15px';
  setT('#ot',fmt(P.time));const pct=Math.round(P.s/P.L*100);
  const txt=P.st===2?'争奪中　CONTESTED':P.ot?'延長戦　OVERTIME':P.st===3?'後退中　RETREATING':P.st===1?'前進中　'+pct+'%':'停止中　'+pct+'%';setT('#ol',txt);$('#ol').style.color=P.st===2?'var(--gold)':P.st===3?'#bbb':'';
  const b=$('#pb');b.style.width=(P.s/P.L*100)+'%';b.style.background=P.st===2?'var(--gold)':atkMe?'var(--ally)':'var(--foe)';$('#pbm').style.left=(P.s/P.L*100)+'%';return}
 if(G.cap){const C=G.cap,atkMe=C.atk===myTeam;setT('#oa',atkMe?'ATTACK':'DEFEND');setT('#oe',atkMe?'DEFEND':'ATTACK');$('#oa').style.fontSize=$('#oe').style.fontSize='15px';
  setT('#ot',fmt(C.time));setT('#ol','拠点 '+Math.min(C.idx+1,G.points.length)+' / '+G.points.length);const b=$('#ob');b.style.width=C.prog+'%';b.style.background=atkMe?'var(--ally)':'var(--foe)';
  G.points.forEach((p,i)=>{const e=$('#pp'+i),cur=i===C.idx,done=i<C.idx;e.style.setProperty('--p',done?100:cur?C.prog:0);e.style.setProperty('--c',cur?(p.contested?'#ffd45a':atkMe?'#5db4ff':'#ff7a45'):done?(atkMe?'#5db4ff':'#ff7a45'):'#888');e.classList.toggle('ct',cur&&p.contested);e.style.opacity=cur||done?1:.5})}
 else{setT('#oa',String(G.score[myTeam]));setT('#oe',String(G.score[1-myTeam]));setT('#ot',fmt(G.time));setT('#ol','経過 ／ 目標 120');
  G.points.forEach((p,i)=>{const e=$('#pp'+i);const own=p.owner>=0,mine=p.owner===myTeam,col=p.contested?'#ffd45a':own?(mine?'#5db4ff':'#ff7a45'):(p.prog!==0?((p.prog>0)===(myTeam===0)?'#5db4ff':'#ff7a45'):'#ddd');
   e.style.setProperty('--p',own?100:Math.abs(p.prog));e.style.setProperty('--c',col);e.classList.toggle('ct',p.contested);e.classList.toggle('own',own)})}
}
// 拠点の目印：実際の位置に浮かべて距離を出す。画面の外にあるときは端に寄せて矢印で方向を示す
function updatePmarks(G){
 const box=$('#pmarks');
 if(box._g!==G){box.innerHTML='';for(const p of G.points){const d=document.createElement('div');d.className='pm';d.innerHTML='<i class="ar"></i><div class="ring"></div><b></b><span></span>';d.querySelector('b').textContent=p.label;p.pm=d;box.append(d)}box._g=G}
 const W=innerWidth,H=innerHeight,u=player,L=70,R=W-70,T=100,B=H-150;
 for(const p of G.points){const d=p.pm;if(!p.g.visible){d.style.display='none';continue}d.style.display='';
  _pv.set(p.x,4.5,p.z).project(camera);let x=_pv.x,y=_pv.y;const behind=_pv.z>1;if(behind){x=-x;y=-y}
  let sx=(x+1)/2*W,sy=(1-y)/2*H;const on=!behind&&sx>L&&sx<R&&sy>T&&sy<B;let ang=0;
  if(!on){const cx=(L+R)/2,cy=(T+B)/2;let dx=sx-cx,dy=sy-cy;if(Math.abs(dx)<1&&Math.abs(dy)<1)dy=1;const k=Math.min((R-L)/2/Math.max(Math.abs(dx),1e-6),(B-T)/2/Math.max(Math.abs(dy),1e-6));ang=Math.atan2(dy,dx);sx=cx+dx*k;sy=cy+dy*k}
  let col,prog;
  if(G.pl){const i=G.points.indexOf(p),atkC=G.pl.atk===myTeam?'#5db4ff':'#ff7a45';prog=p.isCargo?p.prog:0;col=p.isCargo?(p.contested?'#ffd45a':atkC):i-1<G.pl.cp?'#6a7480':i===3?atkC:'#f2f6fa'}
  else if(G.cap){col=p.contested?'#ffd45a':G.cap.atk===myTeam?'#5db4ff':'#ff7a45';prog=G.cap.prog}
  else{prog=p.owner>=0?100:Math.abs(p.prog);col=p.contested?'#ffd45a':p.owner>=0?(p.owner===myTeam?'#5db4ff':'#ff7a45'):(p.prog!==0?((p.prog>0)===(myTeam===0)?'#5db4ff':'#ff7a45'):'#ddd')}
  d.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;d.classList.toggle('off',!on);d.style.setProperty('--a',ang+'rad');d.style.setProperty('--c',col);d.style.setProperty('--p',prog);
  const dist=Math.round(Math.hypot(p.x-u.pos.x,p.z-u.pos.z))+'m';if(d._d!==dist){d._d=dist;d.querySelector('span').textContent=dist}}
}
function fmt(t){t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
let hudT=0;
function updateHud(dt){
 const u=player,G=game;hudT-=dt;
 if(hitT>0){hitT-=dt;if(hitT<=0)$('#hitm').style.opacity=0}
 if(killT>0){killT-=dt;if(killT<=0)$('#killc').style.opacity=0}
 updateDnums(dt);
 hurtV=Math.max(0,hurtV-dt*1.6);$('#vig').style.boxShadow=`inset 0 0 140px 30px rgba(255,30,30,${(hurtV*.5+(u.alive&&u.hp<u.maxhp*.3?.25:0)).toFixed(2)})`;
 if(msgT>0){msgT-=dt;if(msgT<=0)$('#msg').textContent=''}
 $('#od').style.display=u.buf.od>0||u.buf.frenzy>0?'block':'none';
 $('#scope').style.display=u.zoomed?'block':'none';$('#cross').style.display=u.zoomed?'none':'block';vm.visible=!u.zoomed&&u.alive;
 updatePmarks(G);
 if(hudT>0)return;hudT=.05;
 if(hudIco!==u.c.id){hudIco=u.c.id;$('#hpico').src=ART[u.c.id];$('#hpbox .cn').innerHTML='';$('#hpbox .cn').append(document.createTextNode(u.c.name.toUpperCase()),Object.assign(document.createElement('small'),{textContent:u.c.role}))}
 $('#hpbox').classList.toggle('low',u.alive&&u.hp<u.maxhp*.3);
 $('#hpbox .bar b').style.width=(u.hp/u.maxhp*100)+'%';$('#hpbox .bar s').style.width=Math.min(100,u.tshield/u.maxhp*100)+'%';
 $('#hpbox .hpn').innerHTML=Math.ceil(u.hp)+'<span>/ '+u.maxhp+'</span>';
 $('#hpbox .bst b').style.width=u.boost+'%';
 const am=$('#ammo');am.classList.toggle('rl',u.reloadT>0);am.classList.toggle('empty',u.reloadT<=0&&u.ammo<=0);
 am.innerHTML=u.reloadT>0?'<div class="n">RELOAD</div>':'<div class="n">'+u.ammo+'<small>/ '+u.c.wpn.mag+'</small></div>';const ad=document.createElement('div');ad.className='w';ad.textContent=u.c.wpn.name;am.append(ad);
 for(const k of['e','f']){const el=$('#sk'+k.toUpperCase());if(!el)continue;const cd=u.cd[k],mx=u.c[k].cd;el.querySelector('.cd').style.setProperty('--c',cd>0?cd/mx*100:0);el.querySelector('.c').textContent=cd>0?Math.ceil(cd):'';el.classList.toggle('cool',cd>0)}
 const ul=$('#ult'),pc=Math.min(100,u.ult);ul.classList.toggle('ready',pc>=100);ul.querySelector('.pg').style.strokeDashoffset=251.3*(1-pc/100);ul.querySelector('.p').textContent=pc>=100?'READY':Math.floor(pc)+'%';ul.querySelector('.p').style.fontSize=pc>=100?'17px':'';
 updateObj(G);
 // ターゲット情報
 const ti=$('#tinfo');if(u.alive){const h=castShot(u,eye(u),aimDir(u),150);$('#cross').classList.toggle('on',!!h.unit);if(h.unit){ti.innerHTML='';const n=document.createElement('div');n.className='t1';n.textContent=h.unit.name+'　'+h.unit.c.name;const b=document.createElement('div');b.className='b';b.innerHTML=`<b style="width:${h.unit.hp/h.unit.maxhp*100}%"></b>`;ti.append(n,b)}else ti.innerHTML=''}else ti.innerHTML='';
 // スコアボード
 const bd=$('#board');if(keys.Tab){bd.style.display='block';let s='';for(const t of[myTeam,1-myTeam]){s+=`<h4 class="t${rel(t)}" style="margin:6px 0">${t===myTeam?'味方チーム':'敵チーム'}　撃破 ${G.kills[t]}</h4><table><tr><th>名前</th><th>機体</th><th>撃破</th><th>被撃破</th><th>与ダメージ</th></tr>`;
   for(const x of units.filter(x=>x.team===t))s+=`<tr class="${x.isPlayer?'me':''}"><td>${x.name}</td><td>${x.c.name}</td><td>${x.kills}</td><td>${x.deaths}</td><td>${Math.round(x.dmg)}</td></tr>`;s+='</table>'}bd.innerHTML=s}else bd.style.display='none';
 drawMini();
}
function drawMini(){const W=240,Hh=172,sx=W/(2*MX+4),sz=Hh/(2*MZ+4),X=x=>(x+MX+2)*sx,Z=z=>(z+MZ+2)*sz,c=mini,AL='93,180,255',FO='255,122,69';
 c.clearRect(0,0,W,Hh);
 // 出撃エリア（左右の端）を、その側のチームの色でうっすら
 for(const t of[0,1]){const s=sideOf(t),x0=s<0?X(-MX):X(MX-12);c.fillStyle=`rgba(${rel(t)===0?AL:FO},.10)`;c.fillRect(x0,0,12*sx,Hh)}
 // 建物：細い線と、高さに応じた薄い塗り
 c.lineWidth=1;for(const b of boxes)if(!b.wall){const a=.05+Math.min(b.maxy,18)/18*.16;c.fillStyle=`rgba(170,215,255,${a.toFixed(2)})`;c.strokeStyle='rgba(170,215,255,.32)';
  const x=X(b.minx),z=Z(b.minz),w=(b.maxx-b.minx)*sx,h=(b.maxz-b.minz)*sz;c.fillRect(x,z,w,h);c.strokeRect(x+.5,z+.5,w-1,h-1)}
 // 拠点：細いリングと、占拠の進みを示す円弧
 if(game.pl){const P=game.pl,pp=P.mesh?plBuildPath().P:null;
  c.strokeStyle='rgba(255,255,255,.42)';c.lineWidth=2;c.setLineDash([5,4]);c.beginPath();pp.forEach((q,i)=>i?c.lineTo(X(q[0]),Z(q[1])):c.moveTo(X(q[0]),Z(q[1])));c.stroke();c.setLineDash([]);
  const atkC=P.atk===myTeam?AL:FO;c.strokeStyle=`rgb(${atkC})`;c.lineWidth=2.6;c.beginPath();for(let i=0;i<=P.s&&i<pp.length;i++){const q=pp[i];i?c.lineTo(X(q[0]),Z(q[1])):c.moveTo(X(q[0]),Z(q[1]))}c.stroke();
  P.marks.forEach((m,i)=>{const cx=X(m.x),cz=Z(m.z),done=i<P.cp;c.fillStyle=i===2?`rgb(${atkC})`:done?'rgba(120,130,140,.9)':'rgba(255,255,255,.95)';c.beginPath();c.arc(cx,cz,i===2?4.2:3.2,0,7);c.fill();c.fillStyle='#07101a';c.font='700 6px Oxanium,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i===2?'G':String(i+1),cx,cz+.4)});
  const vx=X(P.x),vz=Z(P.z);c.strokeStyle=P.st===2?'rgba(255,212,90,.8)':`rgba(${atkC},.6)`;c.lineWidth=1;c.beginPath();c.arc(vx,vz,PL.RANGE*sx,0,7);c.stroke();
  c.save();c.translate(vx,vz);c.rotate(-P.yaw);c.fillStyle=P.st===2?'#ffd45a':`rgb(${atkC})`;c.fillRect(-3,-5.5,6,11);c.fillStyle='#fff';c.fillRect(-1.2,-5.5,2.4,3);c.restore()}
 else for(const p of game.points){if(!p.g.visible)continue;const r=PR*sx,cx=X(p.x),cz=Z(p.z);
  let col,prog;if(game.cap){col=p.contested?'255,212,90':game.cap.atk===myTeam?AL:FO;prog=game.cap.prog}
  else{prog=p.owner>=0?100:Math.abs(p.prog);col=p.contested?'255,212,90':p.owner>=0?(p.owner===myTeam?AL:FO):p.prog!==0?((p.prog>0)===(myTeam===0)?AL:FO):'220,220,220'}
  c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=1;c.beginPath();c.arc(cx,cz,r,0,7);c.stroke();
  if(prog>0){c.strokeStyle=`rgb(${col})`;c.lineWidth=2.5;c.beginPath();c.arc(cx,cz,r,-PI/2,-PI/2+prog/100*2*PI);c.stroke()}
  c.fillStyle=`rgba(${col},.9)`;c.font='600 11px Oxanium,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(p.label,cx,cz+.5)}
 // 機体：味方は青い点＋向き、見えている敵はオレンジのひし形
 for(const u of units){if(!u.alive||u.isPlayer)continue;const vis=u.team===myTeam||u.spotted>0||u.revealT>0;if(!vis)continue;const x=X(u.pos.x),z=Z(u.pos.z);
  if(u.team===myTeam){c.fillStyle=`rgb(${AL})`;c.beginPath();c.arc(x,z,2.6,0,7);c.fill();c.strokeStyle=`rgba(${AL},.8)`;c.lineWidth=1;c.beginPath();c.moveTo(x,z);c.lineTo(x-Math.sin(u.yaw)*6,z-Math.cos(u.yaw)*6);c.stroke()}
  else{c.fillStyle=`rgb(${FO})`;c.beginPath();c.moveTo(x,z-3.4);c.lineTo(x+3.4,z);c.lineTo(x,z+3.4);c.lineTo(x-3.4,z);c.closePath();c.fill()}}
 // 自機：白い三角と、視界の扇形
 const p=player;if(p.alive){c.save();c.translate(X(p.pos.x),Z(p.pos.z));c.rotate(-p.yaw);
  const g=c.createRadialGradient(0,0,0,0,0,34);g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,34,-PI/2-.62,-PI/2+.62);c.closePath();c.fill();
  c.fillStyle='#fff';c.beginPath();c.moveTo(0,-6);c.lineTo(4,4.5);c.lineTo(0,2.2);c.lineTo(-4,4.5);c.closePath();c.fill();c.restore()}}
function renderDeadCls(){$('#deadcls').innerHTML=CLASSES.map((c,i)=>`<button data-i="${i}" class="${player.nextCi===i?'on':''}">${i+1}. ${c.name}</button>`).join('')}
$('#deadcls').onclick=e=>{const b=e.target.closest('button');if(b){player.nextCi=+b.dataset.i;renderDeadCls()}};
function showDead(src){$('#dead').style.display='grid';$('#deadby').textContent=src&&src!==player?`${src.name}（${src.c.name}）に撃破されました`:'';renderDeadCls()}

