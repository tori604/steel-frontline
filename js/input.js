/* ---------- 入力 ---------- */
const keys={};let mouseDown=false,rDown=false,locked=false,freeLook=false,sens=.0022;
addEventListener('keydown',e=>{if(!game||!game.running)return;if(e.code==='Tab'||e.code==='Space')e.preventDefault();if(e.repeat&&e.code!=='Space')return;keys[e.code]=true;
 if(game.over||game.paused)return;
 if(e.code==='KeyE')useSkill(player,'e');if(e.code==='KeyF')useSkill(player,'f');if(e.code==='KeyQ')useSkill(player,'q');if(e.code==='KeyR')startReload(player);
 const n=+e.key;if(!player.alive&&n>=1&&n<=6){player.nextCi=n-1;renderDeadCls()}});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouseDown=rDown=false});
canvas.addEventListener('mousedown',e=>{if(!game||!game.running||game.over)return;if(!locked&&!freeLook){lock();return}if(e.button===0)mouseDown=true;if(e.button===2)rDown=true});
addEventListener('mouseup',e=>{if(e.button===0)mouseDown=false;if(e.button===2)rDown=false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(!game||!game.running||game.paused||game.over||!player.alive)return;if(!locked&&!freeLook)return;const s=CFG.sens*.00044*(player.zoomed?CFG.scope/100:(rDown?CFG.ads/100:1));player.yaw-=e.movementX*s;player.pitch=clamp(player.pitch-e.movementY*s,-1.45,1.45)});
function lock(){try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{freeLook=true;resume()})}catch(e){freeLook=true;resume()}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;if(!game||!game.running||game.over)return;if(locked)resume();else if(!freeLook){game.paused=true;$('#pause h3').textContent=online.active?'一時停止（オンライン中は試合が続いています）':'一時停止中';$('#pause').style.display='grid';mouseDown=rDown=false}});
document.addEventListener('pointerlockerror',()=>{freeLook=true;resume()});
function resume(){if(!game)return;game.paused=false;$('#pause').style.display='none'}
$('#resume').onclick=()=>{lock();if(freeLook)resume()};
$('#quit').onclick=()=>toMenu();
$('#again').onclick=()=>{if(online.active)toMenu();else startGame()};
$('#tomenu').onclick=()=>toMenu();
$('#go').onclick=()=>{try{localStorage.setItem('sf-set',JSON.stringify(settings))}catch(e){}initAudio();startGame()};


/* ---------- 設定（感度・視野角・クロスヘア） ---------- */
const CFG0={sens:5,scope:35,ads:80,fov:75,style:'cross',color:'#ffffff',size:8,thick:2,gap:4,opacity:100,outline:true,dot:false};
const CFG=Object.assign({},CFG0);try{Object.assign(CFG,JSON.parse(localStorage.getItem('sf-cfg')||'{}'))}catch(e){}
function saveCfg(){try{localStorage.setItem('sf-cfg',JSON.stringify(CFG))}catch(e){}}
const CSTY=[['cross','十字'],['tee','T字'],['dot','点のみ'],['circle','円'],['circlecross','円＋十字']];
const CCOL=['#ffffff','#4dff6a','#ffe14d','#4de8ff','#ff4dd2','#ff4d4d'];
function crossSVG(c){const L=c.size,T=c.thick,G=c.gap,R=G+L+T+3;const st=`fill="var(--cc)" ${c.outline?'stroke="#000" stroke-opacity=".75" stroke-width="1" paint-order="stroke"':''}`;let e='';
 const bar=(x,y,w,h)=>e+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${st}/>`;
 if(c.style==='cross'||c.style==='tee'||c.style==='circlecross'){if(c.style!=='tee')bar(-T/2,-G-L,T,L);bar(-T/2,G,T,L);bar(-G-L,-T/2,L,T);bar(G,-T/2,L,T)}
 if(c.style==='circle'||c.style==='circlecross')e+=`<circle r="${G+L/2}" fill="none" stroke="${c.outline?'#000':'none'}" stroke-opacity=".75" stroke-width="${T+2}"/><circle r="${G+L/2}" fill="none" stroke="var(--cc)" stroke-width="${T}"/>`;
 if(c.dot||c.style==='dot')e+=`<circle r="${Math.max(1.2,T*.8)}" ${st}/>`;
 return `<svg width="${2*R}" height="${2*R}" viewBox="${-R} ${-R} ${2*R} ${2*R}" style="opacity:${c.opacity/100}">${e}</svg>`}
function applyCross(){for(const id of['#cross','#cross2']){const el=$(id);el.innerHTML=crossSVG(CFG);el.style.setProperty('--cc',CFG.color)}}
const SL=[['sens','マウス感度',1,20,.5,''],['ads','右クリック時の感度',20,100,5,'%'],['scope','スコープ時の感度',10,100,5,'%'],['fov','視野角',65,105,1,'°'],
 ['size','線の長さ',2,20,1,''],['thick','線の太さ',1,6,1,''],['gap','中心のすき間',0,14,1,''],['opacity','不透明度',20,100,5,'%']];
function renderCfg(){const sl=k=>{const[,n,mn,mx,st,u]=SL.find(x=>x[0]===k);return`<label class="row2"><span>${n}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${CFG[k]}" data-k="${k}"><output>${CFG[k]}${u}</output></label>`};
 $('#cfgform').innerHTML=`<h4>操作</h4>${sl('sens')}${sl('ads')}${sl('scope')}${sl('fov')}
 <h4>クロスヘアの形</h4><div class="chips" data-g="style">${CSTY.map(([v,n])=>`<button aria-pressed="${CFG.style===v}" data-v="${v}">${n}</button>`).join('')}</div>
 <h4>色</h4><div class="chips" data-g="color">${CCOL.map(c=>`<button class="sw" aria-label="${c}" aria-pressed="${CFG.color===c}" data-v="${c}" style="background:${c}"></button>`).join('')}<label class="row2" style="grid-template-columns:auto auto;margin:0 0 0 6px"><span style="font-size:13px">好きな色</span><input type="color" value="${CFG.color}" data-k="color" style="width:44px;height:38px;border:0;background:none"></label></div>
 <h4>大きさ</h4>${sl('size')}${sl('thick')}${sl('gap')}${sl('opacity')}
 <h4>オプション</h4><div class="chips"><button data-t="outline" aria-pressed="${CFG.outline}">黒いふち取り</button><button data-t="dot" aria-pressed="${CFG.dot}">中心に点</button></div>`;applyCross()}
$('#cfgform').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;CFG[k]=e.target.type==='range'?+e.target.value:e.target.value;
 if(e.target.type==='range'){const u=SL.find(x=>x[0]===k)[5];e.target.nextElementSibling.textContent=CFG[k]+u}else $('#cfgform').querySelectorAll('[data-g=color] button').forEach(b=>b.setAttribute('aria-pressed','false'));saveCfg();applyCross()});
$('#cfgform').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const g=b.parentElement.dataset.g;
 if(g){CFG[g]=b.dataset.v;saveCfg();renderCfg()}else if(b.dataset.t){CFG[b.dataset.t]=!CFG[b.dataset.t];saveCfg();renderCfg()}});
function openCfg(){renderCfg();$('#cfg').style.display='grid'}
$('#opencfg').onclick=openCfg;$('#cfgp').onclick=openCfg;$('#cfgok').onclick=()=>{$('#cfg').style.display='none'};
$('#cfgreset').onclick=()=>{Object.assign(CFG,CFG0);saveCfg();renderCfg()};
applyCross();

