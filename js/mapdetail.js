/* ---------- マップの見た目の追加（当たり判定 boxes と経路探索は変えない。すべて見た目だけ） ---------- */
// 画質「軽量」：道路の面だけ（今の地面と同程度）。「標準」「高」：ここで作る細部（外壁の出っ張り・発光ライン・屋上・看板・街路樹・縁石・路面標示）を表示。
const MAPFX={base:new THREE.Group(),detail:new THREE.Group(),ads:[]};scene.add(MAPFX.base);scene.add(MAPFX.detail);
/* 動かない物は、素材ごと・エリアごとにひとつのメッシュへ合体して描画コールを減らす（BufferGeometryUtils.mergeBufferGeometries）。
   エリア（60m四方）で分けるのは、見えない場所の物を描かずにすむ（視錐台カリングが効く）ようにするため */
const MG=new Map();
function mgAdd(g,material,cat,cast,line){g.computeBoundingBox();const c=g.boundingBox.getCenter(new THREE.Vector3()),k=[cat,material.uuid,!!g.index,Math.floor(c.x/60),Math.floor(c.z/60),cast?1:0,line?1:0].join('|');let b=MG.get(k);if(!b)MG.set(k,b={cat,material,cast,line,list:[]});b.list.push(g)}
function mgInst(geo,mat,cat,cast,M){const g=geo.clone();g.applyMatrix4(M);mgAdd(g,mat,cat,cast,false)}
function mgFlush(){for(const b of MG.values()){const g=THREE.BufferGeometryUtils.mergeBufferGeometries(b.list,false);if(!g)continue;const o=b.line?new THREE.LineSegments(g,b.material):new THREE.Mesh(g,b.material);if(!b.line){o.castShadow=b.cast;o.receiveShadow=true}(b.cat==='base'?scene:MAPFX.detail).add(o);b.list.forEach(x=>x.dispose())}MG.clear()}
// map.js が作った建物・階段・遠景の箱と縁取り線を、ここで回収して合体する
function mgCollectStatic(){scene.updateMatrixWorld(true);const all=scene.children.filter(o=>o.userData.stat);
 for(const o of all){scene.remove(o);const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);
  if(o.isLineSegments){mgAdd(g,o.material,'base',false,true);continue}
  if(Array.isArray(o.material)){ // 高層ビル：側面（外壁）と屋根で素材が違う
   const idx=g.index.array,part=(r)=>{const p=g.clone();p.setIndex(Array.from(r.flatMap(([a,n])=>Array.from(idx.subarray(a,a+n)))));p.clearGroups();return p};
   mgAdd(part([[0,12],[24,12]]),o.material[0],'base',true,false);mgAdd(part([[12,12]]),o.material[1],'base',true,false);continue}
  mgAdd(g,o.material,'base',o.castShadow,false)}}
mgCollectStatic();
const mrng=(()=>{let s=12345;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}})();   // 全員が同じ配置になる固定の乱数
const mr=(a,b)=>a+mrng()*(b-a);
// 道路の配置（中心線）：東西の大通り1本と、拠点A・B・Cを通る南北の通り3本
const AVE={z:0,hh:5.5},STS=[-47.5,0,47.4],SHW=4.5,FIL=3.5,XL=77,ZL=47;
const onRoad=(x,z)=>Math.abs(z-AVE.z)<AVE.hh+.5||STS.some(s=>Math.abs(x-s)<SHW+.5);
const inBox=(x,z,m)=>boxes.some(b=>x>b.minx-m&&x<b.maxx+m&&z>b.minz-m&&z<b.maxz+m);

/* --- 道路の面（アスファルト）：長方形と、交差点の角の曲線をひとつのメッシュにまとめる --- */
{const P=[],U=[],tri=(a,b,c)=>{for(const p of[a,b,c]){P.push(p[0],.02,p[1]);U.push(p[0]/4,p[1]/4)}};
 const quad=(x0,z0,x1,z1)=>{tri([x0,z0],[x0,z1],[x1,z0]);tri([x1,z0],[x0,z1],[x1,z1])};
 quad(-XL,AVE.z-AVE.hh,XL,AVE.z+AVE.hh);for(const s of STS)quad(s-SHW,-ZL,s+SHW,ZL);
 // 交差点の角：直角の隅を、半径 FIL の曲線で丸める
 const fillets=[];for(const s of STS)for(const sx of[-1,1])for(const sz of[-1,1]){const C=[s+sx*SHW,AVE.z+sz*AVE.hh];fillets.push({C,sx,sz})}
 for(const {C,sx,sz} of fillets){const O=[C[0]+FIL*sx,C[1]+FIL*sz],pts=[];for(let i=0;i<=8;i++){const f=i/8*Math.PI/2;pts.push([O[0]-FIL*sx*Math.cos(f),O[1]-FIL*sz*Math.sin(f)])}
  for(let i=0;i<8;i++)tri(C,pts[i],pts[i+1])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();
 // computeVertexNormals の向き（面の表裏）は三角形の並び次第なので、上向きに統一する
 const n=g.attributes.normal;for(let i=0;i<n.count;i++){n.setXYZ(i,0,1,0)}
 const t=new THREE.TextureLoader().load('assets/polyhaven/asphalt_02_diff_1k.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ANISO;
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,color:0xb4b8bd,roughness:.85,metalness:0,envMapIntensity:.25,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide}));m.receiveShadow=true;MAPFX.base.add(m);MAPFX.fillets=fillets}

/* --- 縁石・路面標示（白線・中央の破線・横断歩道）：細い箱をまとめて描く --- */
{const unit=new THREE.BoxGeometry(1,1,1),curbM=new THREE.MeshStandardMaterial({color:0x9aa0a6,roughness:.8}),lineM=new THREE.MeshStandardMaterial({color:0xe9ecef,roughness:.6,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 const cu=[],li=[],S=(arr,x,y,z,sx,sy,sz,ry=0)=>arr.push([x,y,z,sx,sy,sz,ry]);
 const gap=s=>[s-SHW-FIL,s+SHW+FIL];
 // 大通りの縁石と白線（交差点の部分は空ける）
 const segs=(a,b,gaps)=>{let cur=a,out=[];for(const [g0,g1] of gaps){if(g0>cur)out.push([cur,g0]);cur=Math.max(cur,g1)}if(cur<b)out.push([cur,b]);return out};
 const gx=STS.map(gap);
 for(const sz of[-1,1])for(const [a,b] of segs(-XL,XL,gx)){S(cu,(a+b)/2,.08,AVE.z+sz*(AVE.hh+.12),b-a,.16,.25);S(li,(a+b)/2,.025,AVE.z+sz*(AVE.hh-.7),b-a,.012,.12)}
 for(const [a,b] of segs(-XL,XL,gx))for(let x=a+3.8;x+3<=b-3.8;x+=6)S(li,x+1.5,.025,AVE.z,3,.012,.16);   // 横断歩道の手前までで止める
 // 南北の通り
 const gz=[AVE.z-AVE.hh-FIL,AVE.z+AVE.hh+FIL];
 for(const s of STS)for(const sx of[-1,1])for(const [a,b] of segs(-ZL,ZL,[gz])){S(cu,s+sx*(SHW+.12),.08,(a+b)/2,.25,.16,b-a);S(li,s+sx*(SHW-.7),.025,(a+b)/2,.12,.012,b-a)}
 for(const s of STS)for(const [a,b] of segs(-ZL,ZL,[gz]))for(let z=a+3.8;z+3<=b-3.8;z+=6)S(li,s,.025,z+1.5,.16,.012,3);
 // 交差点の角の縁石（円弧を短い箱でつなぐ）
 for(const {C,sx,sz} of MAPFX.fillets){const O=[C[0]+FIL*sx,C[1]+FIL*sz];for(let i=0;i<8;i++){const f0=i/8*Math.PI/2,f1=(i+1)/8*Math.PI/2,a=[O[0]-FIL*sx*Math.cos(f0),O[1]-FIL*sz*Math.sin(f0)],b=[O[0]-FIL*sx*Math.cos(f1),O[1]-FIL*sz*Math.sin(f1)];
  S(cu,(a[0]+b[0])/2,.08,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])+.05,.16,.25,-Math.atan2(b[1]-a[1],b[0]-a[0]))}}
 // 横断歩道：交差点の手前に縞模様
 for(const s of STS)for(const sx of[-1,1]){const x=s+sx*(SHW+FIL+1.8);for(let k=-AVE.hh+.9;k<=AVE.hh-.9;k+=1.1)S(li,x,.025,AVE.z+k,2.6,.012,.55)}
 for(const s of STS)for(const sz of[-1,1]){const z=AVE.z+sz*(AVE.hh+FIL+1.8);for(let k=-SHW+.9;k<=SHW-.9;k+=1.1)S(li,s+k,.025,z,.55,.012,2.6)}
 const mk=(arr,m)=>{const M=new THREE.Matrix4(),q=new THREE.Quaternion();arr.forEach(a=>{q.setFromAxisAngle(new THREE.Vector3(0,1,0),a[6]);M.compose(new THREE.Vector3(a[0],a[1],a[2]),q,new THREE.Vector3(a[3],a[4],a[5]));mgInst(unit,m,'detail',false,M)})};
 mk(cu,curbM);mk(li,lineM)}

/* --- 高層ビルの外壁の出っ張り・発光ライン・屋上の設備・看板 --- */
{const tall=boxes.filter(b=>!b.wall&&!b.ramp&&b.miny===0&&b.maxy>=13).map((b,i)=>({b,i,w:b.maxx-b.minx,d:b.maxz-b.minz,h:b.maxy,cx:(b.minx+b.maxx)/2,cz:(b.minz+b.maxz)/2,acc:i%3}));
 const unit=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(1,1,1,12),cone=new THREE.ConeGeometry(1,1,12);
 const steel=new THREE.MeshStandardMaterial({color:0x8d98a4,roughness:.55,metalness:.35,envMapIntensity:.5}),dark=new THREE.MeshStandardMaterial({color:0x4b535c,roughness:.7,metalness:.2});
 const glowM=ACCENTS.map(c=>{const m=new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.7),toneMapped:false});return m});
 const A={steel:[],cyl:[],cone:[],glow:[[],[],[]],ant:[],bea:[],dark:[]};const push=(a,x,y,z,sx,sy,sz,ry=0)=>a.push([x,y,z,sx,sy,sz,ry]);
 for(const t of tall){const {b,w,d,h,cx,cz,acc}=t;
  // 角の柱と、壁面の柱（等間隔）。外へ0.25mだけ出る
  const px=[],pz=[];for(const s of[-1,1]){px.push([cx+s*(w/2),0]);pz.push([cz+s*(d/2),0])}
  for(const sx of[-1,1])for(const sz of[-1,1])push(A.steel,cx+sx*(w/2),h/2,cz+sz*(d/2),.7,h,.7);
  const nx=Math.max(1,Math.floor(w/6)),nz=Math.max(1,Math.floor(d/6));
  for(let k=1;k<nx;k++){const x=b.minx+w*k/nx;for(const sz of[-1,1]){push(A.steel,x,h/2,cz+sz*(d/2),.4,h,.5);push(A.glow[acc],x,h/2,cz+sz*(d/2+.27),.07,h-.6,.04)}}
  for(let k=1;k<nz;k++){const z=b.minz+d*k/nz;for(const sx of[-1,1]){push(A.steel,cx+sx*(w/2),h/2,z,.5,h,.4);push(A.glow[acc],cx+sx*(w/2+.27),h/2,z,.04,h-.6,.07)}}
  // 帯状に回る発光ライン（高さ2か所）と、階のひさし
  for(const y of[h*.5,h-1.2]){push(A.glow[acc],cx,y,b.minz-.12,w+.6,.18,.06);push(A.glow[acc],cx,y,b.maxz+.12,w+.6,.18,.06);push(A.glow[acc],b.minx-.12,y,cz,.06,.18,d+.6);push(A.glow[acc],b.maxx+.12,y,cz,.06,.18,d+.6)}
  for(let y=8;y<h-2;y+=8){push(A.steel,cx,y,cz,w+.5,.25,d+.5)}
  // 屋上：パラペット、室外機、給水タンク、アンテナ
  push(A.steel,cx,h+.4,b.minz+.2,w,.8,.4);push(A.steel,cx,h+.4,b.maxz-.2,w,.8,.4);push(A.steel,b.minx+.2,h+.4,cz,.4,.8,d);push(A.steel,b.maxx-.2,h+.4,cz,.4,.8,d);
  const na=2+Math.floor(mrng()*4);for(let k=0;k<na;k++){const x=mr(b.minx+2,b.maxx-2),z=mr(b.minz+2,b.maxz-2),ry=mrng()<.5?0:Math.PI/2;push(A.dark,x,h+.55,z,2.2,1.1,1.5,ry);push(A.steel,x,h+1.15,z,2,.12,1.3,ry)}
  if(mrng()<.6){const x=mr(b.minx+2.5,b.maxx-2.5),z=mr(b.minz+2.5,b.maxz-2.5);push(A.cyl,x,h+2.3,z,1.2,2.2,1.2);push(A.cone,x,h+3.8,z,1.3,.9,1.3);for(const dx of[-.8,.8])for(const dz of[-.8,.8])push(A.dark,x+dx,h+.6,z+dz,.12,1.2,.12)}
  const nn=1+Math.floor(mrng()*2);for(let k=0;k<nn;k++){const x=mr(b.minx+1.5,b.maxx-1.5),z=mr(b.minz+1.5,b.maxz-1.5),ah=mr(5,10);push(A.ant,x,h+ah/2,z,.07,ah,.07);push(A.steel,x,h+ah*.75,z,1.4,.06,.06);push(A.bea,x,h+ah+.15,z,.28,.28,.28)}}
 const mk=(arr,geo,mat,shadow)=>{const M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);arr.forEach(a=>{q.setFromAxisAngle(Y,a[6]);M.compose(new THREE.Vector3(a[0],a[1],a[2]),q,new THREE.Vector3(a[3],a[4],a[5]));mgInst(geo,mat,'detail',!!shadow,M)})};
 mk(A.steel,unit,steel,false);mk(A.dark,unit,dark,false);mk(A.cyl,cyl,steel,true);mk(A.cone,cone,dark,false);mk(A.ant,cyl,dark,false);
 mk(A.bea,unit,new THREE.MeshBasicMaterial({color:new THREE.Color(0xff3030).multiplyScalar(2.2),toneMapped:false}),false);A.glow.forEach((a,i)=>mk(a,unit,glowM[i],false));
 MAPFX.tall=tall;

 /* --- 大型の看板スクリーン：壁から少し浮かせて、発光する枠をつける --- */
 const mats=[];let ai=0;
 const place=(t,face)=>{const {b,w,d,h,cx,cz}=t,horiz=face==='z',W=Math.min((horiz?w:d)*.78,11),H=W*.5,y=Math.min(h-H/2-2,9+H/2);
  const tex=adTexture(ai),m=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,color:new THREE.Color(1.35,1.35,1.35)});mats.push({m,ai});
  const sg=(horiz?cz<0:cx<0)?1:-1,p=new THREE.Mesh(new THREE.PlaneGeometry(W,H),m);   // 場の中心に向いた面
  if(horiz){p.position.set(cx,y,sg>0?b.maxz+.32:b.minz-.32);p.rotation.y=sg>0?0:Math.PI}else{p.position.set(sg>0?b.maxx+.32:b.minx-.32,y,cz);p.rotation.y=sg>0?Math.PI/2:-Math.PI/2}
  MAPFX.detail.add(p);mats[mats.length-1].p=p;
  const fr=new THREE.Mesh(new THREE.BoxGeometry(horiz?W+.5:.2,H+.5,horiz?.2:W+.5),new THREE.MeshStandardMaterial({color:0x242a31,roughness:.5,metalness:.5}));fr.position.copy(p.position);if(horiz)fr.position.z-=sg*.12;else fr.position.x-=sg*.12;MAPFX.detail.add(fr);ai++};
 const cand=tall.filter(t=>t.h>=16).filter((t,i)=>i%2===0);cand.forEach((t,i)=>{place(t,i%4<2?'z':'x')});   // 看板は12枚ほど（広告の絵は6種類を共有）
 MAPFX.ads=mats;
}
/* --- 街路樹・植え込み --- */
{const trunk=new THREE.CylinderGeometry(.12,.2,3.4,6),leaf=new THREE.IcosahedronGeometry(1,1),box=new THREE.BoxGeometry(1,1,1);
 const trM=new THREE.MeshStandardMaterial({color:0x5a4636,roughness:.9}),lfM=new THREE.MeshStandardMaterial({color:0x3f8a62,roughness:.85,flatShading:true}),shM=new THREE.MeshStandardMaterial({color:0x2f6e50,roughness:.9,flatShading:true}),plM=new THREE.MeshStandardMaterial({color:0x8a9096,roughness:.8});
 const tr=[],lf=[],sh=[],pl=[];const pts=[[-47.5,0],[0,0],[47.4,0]];const ok=(x,z,m)=>Math.abs(x)<XL-2&&Math.abs(z)<ZL-1&&!inBox(x,z,m)&&!onRoad(x,z)&&!pts.some(p=>Math.hypot(x-p[0],z-p[1])<PR+5);
 // 通りに沿って、歩道側に並べる
 const lines=[];for(const sz of[-1,1])lines.push({fx:t=>[t,AVE.z+sz*(AVE.hh+1.6)],a:-XL,b:XL});for(const s of STS)for(const sx of[-1,1])lines.push({fx:t=>[s+sx*(SHW+1.6),t],a:-ZL,b:ZL});
 for(const L of lines)for(let t=L.a+4;t<L.b-3;t+=mr(8,11)){const [x,z]=L.fx(t);if(!ok(x,z,1.6))continue;const s=mr(.85,1.2);tr.push([x,1.7*s,z,s]);lf.push([x,3.6*s+1.1,z,1.6*s]);pl.push([x,.25,z,1.5,.5,1.5])}
 // 建物の足元の植え込み
 for(const b of boxes){if(b.wall||b.ramp||b.maxy<7||b.maxx-b.minx<5)continue;for(let k=0;k<2;k++){const side=mrng()<.5?-1:1,x=mr(b.minx+1.5,b.maxx-1.5),z=side<0?b.minz-1:b.maxz+1;if(!ok(x,z,.8))continue;pl.push([x,.25,z,2.2,.5,1]);for(let j=-1;j<=1;j++)sh.push([x+j*.7,.8,z,.55*mr(.8,1.2)])}}
 const mk=(arr,geo,mat,fn,shadow)=>{const M=new THREE.Matrix4(),q=new THREE.Quaternion();arr.forEach(a=>{fn(M,q,a);mgInst(geo,mat,'detail',!!shadow,M)})};
 const one=new THREE.Quaternion();
 mk(tr,trunk,trM,(M,q,a)=>M.compose(new THREE.Vector3(a[0],a[1],a[2]),one,new THREE.Vector3(a[3],a[3],a[3])),true);
 mk(lf,leaf,lfM,(M,q,a)=>M.compose(new THREE.Vector3(a[0],a[1],a[2]),one,new THREE.Vector3(a[3],a[3]*.85,a[3])),true);
 mk(sh,leaf,shM,(M,q,a)=>M.compose(new THREE.Vector3(a[0],a[1],a[2]),one,new THREE.Vector3(a[3],a[3]*.7,a[3])),false);
 mk(pl,box,plM,(M,q,a)=>M.compose(new THREE.Vector3(a[0],a[1],a[2]),one,new THREE.Vector3(a[3],a[4],a[5])),false);
 MAPFX.counts={trees:tr.length,shrubs:sh.length,planters:pl.length}}

mgFlush();
// 看板の広告を、時間でゆっくり入れ替える（loop から呼ぶ）
let adT=0,adN=0;
function mapTick(now){if(!MAPFX.detail.visible||now-adT<9000)return;adT=now;adN++;MAPFX.ads.forEach((a,i)=>{if(!a.alt)a.alt=[adTexture(a.ai+1),adTexture(a.ai)];a.m.map=a.alt[(adN+i)%2];a.m.needsUpdate=true})}
function mapApplyGfx(){MAPFX.detail.visible=settings.gfx<=1}
