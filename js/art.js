/* ---------- マップ用の自作テクスチャ：外壁・看板（すべてこのゲームのオリジナルのデザイン） ---------- */
const ACCENTS=['#5cf2ff','#ffb347','#ff5ad2'];
const facadeCache={};
// 外壁の1タイル（512px = 横8m × 縦8m = 2階分）。map=色、emi=発光（窓の明かりと差し色のライン）、bump=凹凸
function facadeTex(variant,acc){
 const key=variant+'|'+acc;if(facadeCache[key])return facadeCache[key];
 const mk=()=>{const c=document.createElement('canvas');c.width=c.height=512;return c},cm=mk(),ce=mk(),cb=mk(),m=cm.getContext('2d'),e=ce.getContext('2d'),b=cb.getContext('2d'),A=ACCENTS[acc];
 m.fillStyle='#c9ced4';m.fillRect(0,0,512,512);b.fillStyle='#808080';b.fillRect(0,0,512,512);e.fillStyle='#000';e.fillRect(0,0,512,512);
 const glass=(x,y,w,h,lit,tint)=>{const g=m.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#5d7a94');g.addColorStop(.5,'#2c4157');g.addColorStop(1,'#1c2836');m.fillStyle=g;m.fillRect(x,y,w,h);m.fillStyle='rgba(255,255,255,.14)';m.fillRect(x+3,y+3,w*.35,3);
  b.fillStyle='#404040';b.fillRect(x,y,w,h);if(lit){e.fillStyle=lit;e.fillRect(x+2,y+2,w-4,h-4);m.fillStyle='rgba(255,230,170,.35)';m.fillRect(x,y,w,h)}};
 const lit=()=>Math.random()<.2?(Math.random()<.7?'#ffd9a0':A):null;
 const seam=(x,y,w,h)=>{m.fillStyle='rgba(30,36,44,.55)';m.fillRect(x,y,w,h);b.fillStyle='#303030';b.fillRect(x,y,w,h)};
 for(let fl=0;fl<2;fl++){const y0=fl*256;
  // 腰壁のパネル：1m×1mの継ぎ目と、パネルごとの濃淡、ボルト
  for(let px=0;px<512;px+=64)for(let py=0;py<256;py+=64){const t=rnd(-.07,.07);m.fillStyle=t>0?`rgba(255,255,255,${t})`:`rgba(0,0,0,${-t})`;m.fillRect(px,y0+py,64,64)}
  for(let px=0;px<512;px+=128)seam(px,y0,3,256);for(let py=0;py<256;py+=64)seam(0,y0+py,512,2);
  for(let px=0;px<512;px+=128)for(let py=8;py<256;py+=128){m.fillStyle='#4a5058';m.fillRect(px+8,y0+py,3,3);m.fillRect(px+117,y0+py,3,3)}
  if(variant===0){ // 帯状の窓（リボンウィンドウ）
   m.fillStyle='#454c55';m.fillRect(0,y0+56,512,8);m.fillRect(0,y0+176,512,8);b.fillStyle='#b0b0b0';b.fillRect(0,y0+52,512,6);b.fillRect(0,y0+178,512,6);
   for(let k=0;k<4;k++)glass(k*128+3,y0+64,122,112,lit());
   for(let k=0;k<=4;k++){m.fillStyle='#39414a';m.fillRect(k*128-2,y0+64,5,112);b.fillStyle='#c0c0c0';b.fillRect(k*128-2,y0+64,5,112)}
  }else if(variant===1){ // 縦のスリット窓と柱
   for(let k=0;k<8;k++){const x=k*64+20;glass(x,y0+22,24,212,lit());m.fillStyle='#b9bfc6';m.fillRect(k*64,y0,16,256);b.fillStyle='#c8c8c8';b.fillRect(k*64,y0,16,256)}
  }else{ // 窓が並ぶ格子
   for(let k=0;k<4;k++){const x=k*128+22;m.fillStyle='#3a424b';m.fillRect(x-6,y0+50,96,128);b.fillStyle='#a0a0a0';b.fillRect(x-6,y0+50,96,128);glass(x,y0+56,84,110,lit());m.fillStyle='#9aa3ad';m.fillRect(x-8,y0+176,100,8);m.fillStyle='#2b323a';m.fillRect(x+41,y0+56,3,110)}
  }
  // スラブ（階の境目）：影のライン
  m.fillStyle='rgba(20,26,34,.55)';m.fillRect(0,y0+250,512,6);b.fillStyle='#e0e0e0';b.fillRect(0,y0+246,512,10);
 }
 // 差し色の発光ライン（2階分ごとに1本）。細い線の上下に薄い光のにじみ
 e.fillStyle=A;e.fillRect(0,504,512,6);e.globalAlpha=.25;e.fillRect(0,498,512,18);e.globalAlpha=1;
 if(variant===1){e.fillStyle=A;for(let k=0;k<8;k+=2)e.fillRect(k*64+4,0,3,512)}
 // 汚れ（縦の筋）
 for(let i=0;i<40;i++){m.fillStyle=`rgba(40,36,30,${rnd(.02,.06)})`;m.fillRect(rnd(0,512),rnd(0,512),rnd(1,3),rnd(30,120))}
 const mkT=c=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ANISO;return t};
 const r={map:mkT(cm),emi:mkT(ce),bump:mkT(cb)};return facadeCache[key]=r}

/* ---------- 看板スクリーン（架空の広告。実在の企業・商品とは関係ありません） ---------- */
const AD_FONT=`'Oxanium','M PLUS 1p',sans-serif`;
const ADS=[
 {n:'STEEL FRONTLINE',d(x,W,H){x.fillStyle='#06101c';x.fillRect(0,0,W,H);
  for(let i=0;i<14;i++){x.strokeStyle=`rgba(93,180,255,${.05+i*.012})`;x.lineWidth=2;x.beginPath();x.moveTo(0,H*.18+i*22);x.lineTo(W,H*.18+i*22-60);x.stroke()}
  const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'#bcd2e6');g.addColorStop(.5,'#ffffff');g.addColorStop(1,'#9fb6cc');x.fillStyle=g;x.font=`700 ${H*.22}px ${AD_FONT}`;x.textAlign='center';x.fillText('STEEL',W/2,H*.5);
  x.fillStyle='#ff7a45';x.font=`700 ${H*.22}px ${AD_FONT}`;x.fillText('FRONTLINE',W/2,H*.74);x.fillStyle='#5db4ff';x.fillRect(W*.2,H*.8,W*.6,4);
  x.fillStyle='#bcd2e6';x.font=`500 ${H*.07}px ${AD_FONT}`;x.fillText('6 vs 6  MECH TEAM SHOOTER',W/2,H*.9)}},
 {n:'KAGEROU ARMS',d(x,W,H){x.fillStyle='#14090a';x.fillRect(0,0,W,H);x.strokeStyle='#ff5a3a';x.lineWidth=H*.03;x.beginPath();x.moveTo(W*.14,H*.2);x.lineTo(W*.14,H*.8);x.moveTo(W*.14,H*.5);x.lineTo(W*.32,H*.2);x.moveTo(W*.14,H*.5);x.lineTo(W*.32,H*.8);x.stroke();
  x.fillStyle='#ffd9c9';x.textAlign='left';x.font=`700 ${H*.17}px ${AD_FONT}`;x.fillText('KAGEROU',W*.4,H*.44);x.fillStyle='#ff5a3a';x.fillText('ARMS',W*.4,H*.64);x.fillStyle='#caa';x.font=`500 ${H*.075}px ${AD_FONT}`;x.fillText('精密こそ、最強の盾。',W*.4,H*.8)}},
 {n:'ASTRA-9',d(x,W,H){const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#04141a');g.addColorStop(1,'#0a2a2e');x.fillStyle=g;x.fillRect(0,0,W,H);x.strokeStyle='#5cf2ff';x.lineWidth=H*.025;for(let r=1;r<=3;r++){x.beginPath();x.arc(W*.22,H*.5,H*.1*r,0,7);x.stroke()}
  x.fillStyle='#5cf2ff';x.beginPath();x.arc(W*.22,H*.5,H*.045,0,7);x.fill();x.fillStyle='#d8fbff';x.textAlign='left';x.font=`700 ${H*.2}px ${AD_FONT}`;x.fillText('ASTRA-9',W*.42,H*.5);x.fillStyle='#5cf2ff';x.font=`500 ${H*.085}px ${AD_FONT}`;x.fillText('次世代融合炉エネルギー',W*.42,H*.68);x.fillText('ENERGY FOR THE NEXT CENTURY',W*.42,H*.8)}},
 {n:'NEOTRANS',d(x,W,H){x.fillStyle='#120a1c';x.fillRect(0,0,W,H);for(let i=0;i<5;i++){x.fillStyle=`rgba(255,90,210,${.15+i*.15})`;x.beginPath();x.moveTo(W*.08+i*W*.05,H*.25);x.lineTo(W*.17+i*W*.05,H*.5);x.lineTo(W*.08+i*W*.05,H*.75);x.lineTo(W*.12+i*W*.05,H*.75);x.lineTo(W*.21+i*W*.05,H*.5);x.lineTo(W*.12+i*W*.05,H*.25);x.fill()}
  x.fillStyle='#ffd6f3';x.textAlign='left';x.font=`700 ${H*.2}px ${AD_FONT}`;x.fillText('NEOTRANS',W*.4,H*.5);x.fillStyle='#ff5ad2';x.font=`500 ${H*.09}px ${AD_FONT}`;x.fillText('都市を、もっと速く。',W*.4,H*.7)}},
 {n:'SORA ZERO-G',d(x,W,H){x.fillStyle='#0a1830';x.fillRect(0,0,W,H);x.fillStyle='#ffd45a';x.fillRect(W*.1,H*.12,W*.16,H*.76);x.fillStyle='#0a1830';x.fillRect(W*.12,H*.3,W*.12,H*.3);x.fillStyle='#ffd45a';x.font=`700 ${H*.08}px ${AD_FONT}`;x.textAlign='center';x.fillText('0G',W*.18,H*.5);
  x.textAlign='left';x.fillStyle='#fff3c8';x.font=`700 ${H*.19}px ${AD_FONT}`;x.fillText('SORA',W*.36,H*.44);x.fillStyle='#ffd45a';x.fillText('ZERO-G',W*.36,H*.64);x.fillStyle='#bcd';x.font=`500 ${H*.08}px ${AD_FONT}`;x.fillText('重力を忘れる、一口。',W*.36,H*.82)}},
 {n:'HELIX MEDICAL',d(x,W,H){x.fillStyle='#07161a';x.fillRect(0,0,W,H);x.strokeStyle='#7dffb0';x.lineWidth=H*.02;for(let k=0;k<2;k++){x.beginPath();for(let t=0;t<=1;t+=.02){const px=W*.08+t*W*.2,py=H*.5+Math.sin(t*6.28+k*3.14)*H*.22;t?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()}
  x.fillStyle='#d8ffe8';x.textAlign='left';x.font=`700 ${H*.17}px ${AD_FONT}`;x.fillText('HELIX',W*.4,H*.46);x.fillStyle='#7dffb0';x.fillText('MEDICAL',W*.4,H*.66);x.fillStyle='#9cb';x.font=`500 ${H*.075}px ${AD_FONT}`;x.fillText('あなたの未来を修復する',W*.4,H*.82)}}];
const adCache={};
function adTexture(i,w=1024,h=512){i%=ADS.length;if(adCache[i])return adCache[i];const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');ADS[i%ADS.length].d(x,w,h);
 // 走査線とフチ
 x.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<h;y+=4)x.fillRect(0,y,w,1);x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=6;x.strokeRect(3,3,w-6,h-6);
 const t=new THREE.CanvasTexture(c);t.anisotropy=ANISO;return adCache[i]=t}
