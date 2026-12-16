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
function buildSkillHud(){const c=player?player.c:CLASSES[settings.cls];
 $('#skills').innerHTML=[['E',c.e.name],['F',c.f.name],['Q',c.q.name]].map(([k,n],i)=>`<div class="sk${i===2?' ult':''}" id="sk${k}"><span class="k">${k}</span><div class="cd"></div><span class="n">${n}</span><span class="c"></span></div>`).join('')}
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
 if(hudT>0)return;hudT=.05;
 $('#hpbox .cn').innerHTML='';$('#hpbox .cn').append(document.createTextNode(u.c.name),Object.assign(document.createElement('small'),{textContent:u.c.role}));
 $('#hpbox .bar b').style.width=(u.hp/u.maxhp*100)+'%';$('#hpbox .bar s').style.width=Math.min(100,u.tshield/u.maxhp*100)+'%';
 $('#hpbox .hpn').innerHTML=`${Math.ceil(u.hp)}<span style="font-size:18px;color:#9aa7b6"> / ${u.maxhp}</span>`;
 $('#hpbox .bst b').style.width=u.boost+'%';
 $('#ammo').innerHTML=u.reloadT>0?`<small>リロード中</small>`:`${u.ammo}<small> / ${u.c.wpn.mag}</small>`;
 const ad=document.createElement('div');ad.textContent=u.c.wpn.name;$('#ammo').append(ad);
 for(const k of['e','f']){const el=$('#sk'+k.toUpperCase());if(!el)continue;const cd=u.cd[k],mx=u.c[k].cd;el.querySelector('.cd').style.height=(cd>0?cd/mx*100:0)+'%';el.querySelector('.c').textContent=cd>0?Math.ceil(cd):''}
 const q=$('#skQ');if(q){q.classList.toggle('ready',u.ult>=100);q.querySelector('.cd').style.height=(100-u.ult)+'%';q.querySelector('.c').textContent=u.ult>=100?'':Math.floor(u.ult)+'%'}
 // 目標
 if(G.cap){const C=G.cap,atkMe=C.atk===myTeam,p=G.points[C.idx];
  $('#obj').innerHTML=`<div class="cap"><div class="lab">${atkMe?'攻撃':'防衛'}：拠点${p?p.label:''} ${p&&p.contested?'<b style="color:#ffd45a">争奪中</b>':''}</div><div class="t num">${fmt(C.time)}</div><div class="bar"><b style="width:${C.prog}%;background:${atkMe?'#2f7bff':'#ff5a1f'}"></b></div><div class="lab">拠点 ${C.idx+1} / ${G.points.length}</div></div>`}
 else{$('#obj').innerHTML=`<div class="sc t0">${G.score[myTeam]}</div>`+G.points.map(p=>{const c=p.owner<0?'#ddd':p.owner===myTeam?'#2f7bff':'#ff5a1f';const pc=Math.abs(p.prog),pcol=(p.prog>0)===(myTeam===0)?'#2f7bff':'#ff5a1f';return`<div class="pt" style="border-color:${p.contested?'#ffd45a':c}"><i style="height:${pc}%;background:${pcol}"></i><span>${p.label}</span></div>`}).join('')+`<div class="sc t1">${G.score[1-myTeam]}</div>`}
 // ターゲット情報
 const ti=$('#tinfo');if(u.alive){const h=castShot(u,eye(u),aimDir(u),150);$('#cross').classList.toggle('on',!!h.unit);if(h.unit){ti.innerHTML='';const n=document.createElement('div');n.className='t1';n.textContent=h.unit.name+'　'+h.unit.c.name;const b=document.createElement('div');b.className='b';b.innerHTML=`<b style="width:${h.unit.hp/h.unit.maxhp*100}%"></b>`;ti.append(n,b)}else ti.innerHTML=''}else ti.innerHTML='';
 // スコアボード
 const bd=$('#board');if(keys.Tab){bd.style.display='block';let s='';for(const t of[myTeam,1-myTeam]){s+=`<h4 class="t${rel(t)}" style="margin:6px 0">${t===myTeam?'味方チーム':'敵チーム'}　撃破 ${G.kills[t]}</h4><table><tr><th>名前</th><th>機体</th><th>撃破</th><th>被撃破</th><th>与ダメージ</th></tr>`;
   for(const x of units.filter(x=>x.team===t))s+=`<tr class="${x.isPlayer?'me':''}"><td>${x.name}</td><td>${x.c.name}</td><td>${x.kills}</td><td>${x.deaths}</td><td>${Math.round(x.dmg)}</td></tr>`;s+='</table>'}bd.innerHTML=s}else bd.style.display='none';
 drawMini();
}
function drawMini(){const W=200,Hh=144,sx=W/(2*MX+4),sz=Hh/(2*MZ+4),X=x=>(x+MX+2)*sx,Z=z=>(z+MZ+2)*sz;
 mini.clearRect(0,0,W,Hh);mini.fillStyle='#ffffff30';for(const b of boxes)if(!b.wall){mini.fillStyle=`rgba(255,255,255,${(.15+Math.min(b.maxy,18)/30).toFixed(2)})`;mini.fillRect(X(b.minx),Z(b.minz),(b.maxx-b.minx)*sx,(b.maxz-b.minz)*sz)}
 for(const p of game.points){if(!p.g.visible)continue;mini.strokeStyle=p.owner===myTeam?'#2f7bff':p.owner>=0?'#ff5a1f':game.cap?'#ffd45a':'#ddd';mini.lineWidth=2;mini.beginPath();mini.arc(X(p.x),Z(p.z),PR*sx,0,7);mini.stroke()}
 for(const u of units){if(!u.alive||u.isPlayer)continue;if(u.team!==myTeam&&!(u.spotted>0||u.revealT>0))continue;mini.fillStyle=u.team===myTeam?'#6fb6ff':'#ff6a3a';mini.beginPath();mini.arc(X(u.pos.x),Z(u.pos.z),3,0,7);mini.fill()}
 const p=player;if(p.alive){mini.save();mini.translate(X(p.pos.x),Z(p.pos.z));mini.rotate(-p.yaw);mini.fillStyle='#fff';mini.beginPath();mini.moveTo(0,-6);mini.lineTo(4,4);mini.lineTo(-4,4);mini.closePath();mini.fill();mini.restore()}}
function renderDeadCls(){$('#deadcls').innerHTML=CLASSES.map((c,i)=>`<button data-i="${i}" class="${player.nextCi===i?'on':''}">${i+1}. ${c.name}</button>`).join('')}
$('#deadcls').onclick=e=>{const b=e.target.closest('button');if(b){player.nextCi=+b.dataset.i;renderDeadCls()}};
function showDead(src){$('#dead').style.display='grid';$('#deadby').textContent=src&&src!==player?`${src.name}（${src.c.name}）に撃破されました`:'';renderDeadCls()}

