const $=s=>document.querySelector(s);
const V3=THREE.Vector3, PI=Math.PI;
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const angDiff=(a,b)=>{let d=(b-a)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};

/* ---------- データ ---------- */
const CLASSES=[
 {id:'striker',name:'ストライカー',role:'アサルト',hp:250,speed:9.5,
  wpn:{name:'アサルトライフル',dmg:13,rate:.1,mag:30,reload:1.6,spread:.012,range:90,snd:'shot'},
  e:{name:'グレネード',cd:8},f:{name:'スラスターダッシュ',cd:6},q:{name:'オーバードライブ'},
  desc:'連射と機動力で前線を押し上げる万能機'},
 {id:'bulwark',name:'ブルワーク',role:'タンク',hp:450,speed:8,
  wpn:{name:'ガトリング',dmg:8,rate:.065,mag:80,reload:2.6,spread:.035,range:55,snd:'gat'},
  e:{name:'シールド展開',cd:12},f:{name:'ショルダーチャージ',cd:8},q:{name:'制圧砲撃'},
  desc:'防壁で味方を守る重装甲機'},
 {id:'falcon',name:'ファルコン',role:'スナイパー',hp:200,speed:9,
  wpn:{name:'ロングビームライフル',dmg:80,rate:1.1,mag:5,reload:2.2,spread:0,range:200,zoom:true,head:2,snd:'snipe'},
  e:{name:'ハイジャンプ',cd:7},f:{name:'索敵ビーコン',cd:14},q:{name:'照射ビーム'},
  desc:'頭部への狙撃で一撃を狙う長距離機'},
 {id:'mender',name:'メンダー',role:'サポート',hp:230,speed:9.5,
  wpn:{name:'サブマシンガン',dmg:9,rate:.075,mag:40,reload:1.5,spread:.025,range:60,snd:'shot'},
  e:{name:'リペアフィールド',cd:12},f:{name:'緊急修復',cd:10},q:{name:'フルリストア'},
  desc:'回復領域で部隊を支える支援機'},
 {id:'phantom',name:'ファントム',role:'フランカー',hp:220,speed:10.5,
  wpn:{name:'ショットガン',dmg:9,rate:.75,mag:6,reload:1.9,spread:.07,pellets:9,range:35,snd:'shotgun'},
  e:{name:'ヒートブレード',cd:5},f:{name:'光学迷彩',cd:13},q:{name:'ブレードラッシュ'},
  desc:'姿を消して背後から斬り込む奇襲機'},
 {id:'howitzer',name:'ハウザー',role:'砲撃',hp:240,speed:8.5,
  wpn:{name:'ロケットランチャー',dmg:70,rate:.85,mag:6,reload:2.2,spread:.004,range:120,proj:{spd:48,r:3.6,grav:0},snd:'rocket'},
  e:{name:'クラスターミサイル',cd:9},f:{name:'ホバー',cd:10},q:{name:'ギガキャノン'},
  desc:'爆風で拠点の敵をまとめて崩す砲撃機'},
];
const MODES=[{id:'dom',name:'ドミネーション'},{id:'atk',name:'ポイントキャプチャー（攻撃）'},{id:'def',name:'ポイントキャプチャー（防衛）'},{id:'pla',name:'ペイロード（攻撃）'},{id:'pld',name:'ペイロード（防衛）'}];
const DIFFS=[{name:'やさしい',aim:.05,react:.5,turn:8,head:.05},{name:'ふつう',aim:.028,react:.3,turn:12,head:.15},{name:'つよい',aim:.015,react:.16,turn:17,head:.3}];
const settings={cls:0,mode:0,diff:1,gfx:1,fps:0,ssao:0};   // 初めて遊ぶ人の画質は「標準」。保存済みの設定があればそちらを使う
const GFX=[{name:'高画質',pr:1.75,sh:4096,bloom:true},{name:'標準',pr:1.5,sh:2048,bloom:true},{name:'軽量',pr:1,sh:1024,bloom:false}];
try{const s=JSON.parse(localStorage.getItem('sf-set')||'null');if(s)Object.assign(settings,s)}catch(e){}

