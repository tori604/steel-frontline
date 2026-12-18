/* ---------- 拠点 ---------- */
const PCOL=[0x2f7bff,0xff5a1f],NEU=0xdddddd;
function labelSprite(t){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='rgba(10,16,24,.75)';x.beginPath();x.arc(64,64,50,0,7);x.fill();x.fillStyle='#fff';x.font='bold 72px Rajdhani,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,64,68);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.scale.set(3,3,1);s.renderOrder=8;return s}
function makePoint(x,z,label){const g=new THREE.Group();g.position.set(x,0,z);
 const ringM=new THREE.MeshBasicMaterial({color:NEU,side:THREE.DoubleSide});const ring=new THREE.Mesh(new THREE.RingGeometry(PR-.4,PR,64),ringM);ring.rotation.x=-PI/2;ring.position.y=.06;g.add(ring);
 const diskM=new THREE.MeshBasicMaterial({color:NEU,transparent:true,opacity:.15,depthWrite:false});const disk=new THREE.Mesh(new THREE.CircleGeometry(PR-.4,48),diskM);disk.rotation.x=-PI/2;disk.position.y=.05;g.add(disk);
 const colM=new THREE.MeshBasicMaterial({color:NEU,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide});const col=new THREE.Mesh(new THREE.CylinderGeometry(PR,PR,7,48,1,true),colM);col.position.y=3.5;g.add(col);
 const lab=labelSprite(label);lab.position.y=9;lab.visible=false;g.add(lab);scene.add(g);
 return{x,z,label,g,ringM,diskM,colM,owner:-1,prog:0,contested:false}}
function countOn(p){const c=[0,0];for(const u of units)if(u.alive&&Math.hypot(u.pos.x-p.x,u.pos.z-p.z)<PR&&u.pos.y<4)c[u.team]++;return c}
function capRate(n){return 10+4*Math.min(n,3)}
function updateMode(dt){
 if(game.pl)return payloadUpdate(dt);
 const G=game,auth=netAuth(); // 拠点・スコア・時間・勝敗はホスト（または1人用）だけが計算。他の人はホストからの配信（netplay.js の applyG）を表示するだけ
 if(G.cap){const C=G.cap,p=G.points[C.idx];if(!p)return;const c=countOn(p);const a=c[C.atk],d=c[1-C.atk];
  if(auth){p.contested=a>0&&d>0;
   if(a>0&&d===0)C.prog=Math.min(100,C.prog+dt*capRate(a));
   C.time-=dt;
   if(C.prog>=100){p.g.visible=false;C.idx++;C.prog=0;
    if(C.idx>=G.points.length)return endGame(C.atk);
    C.time+=150;G.points[C.idx].g.visible=true;say(C.atk===myTeam?'拠点を確保しました。次の拠点へ！':'拠点を奪われました。次の拠点で迎え撃ちましょう',2.5);
    for(const u of units)if(u.ai)u.ai.t=0}
   if(C.time<=0){C.time=0;if(a===0)return endGame(1-C.atk)}}
  else C.time=Math.max(0,C.time-dt); // 配信の合間は時計だけ進めて滑らかに見せる
  const col=p.contested?0xffd45a:PCOL[rel(C.atk)];const pul=.12+.08*Math.sin(G.time*6);p.ringM.color.setHex(col);p.colM.color.setHex(col);p.diskM.color.setHex(col);p.colM.opacity=a>0?pul+.06:.1}
 else{for(const p of G.points){
   if(auth){const c=countOn(p);p.contested=c[0]>0&&c[1]>0;
    if(c[0]>0&&c[1]===0)p.prog=Math.min(100,p.prog+dt*capRate(c[0]));
    if(c[1]>0&&c[0]===0)p.prog=Math.max(-100,p.prog-dt*capRate(c[1]));
    const was=p.owner;
    if(p.prog>=100)p.owner=0;else if(p.prog<=-100)p.owner=1;else if((p.owner===0&&p.prog<=0)||(p.owner===1&&p.prog>=0))p.owner=-1;
    if(was!==p.owner&&p.owner>=0)say(`拠点${p.label}を${p.owner===myTeam?'確保し':'奪取され'}ました`,1.8)}
   const col=p.contested?0xffd45a:p.owner<0?NEU:PCOL[rel(p.owner)];p.ringM.color.setHex(col);p.diskM.color.setHex(col);p.colM.color.setHex(col)}
  if(auth){G.scoreT+=dt;if(G.scoreT>=1){G.scoreT-=1;for(const p of G.points)if(p.owner>=0)G.score[p.owner]++;
   if(G.score[0]>=120)return endGame(0);if(G.score[1]>=120)return endGame(1)}}}
}
