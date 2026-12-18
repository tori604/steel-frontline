/* ---------- 接続設定 ---------- */
// 更新の目印。js/css/モデルを変えたら、この値と index.html の ?v= を同じ新しい値に変える（ブラウザのキャッシュで古いファイルが読まれるのを防ぐ）
const ASSET_VER = '202612181217';
// オンライン対戦サーバーの接続先。Render にデプロイしたら、下の PROD_SERVER_URL をそのURLに書き換える（wss:// で始める）。
const PROD_SERVER_URL = 'wss://steel-frontline-1.onrender.com';
const LOCAL_SERVER_URL = 'ws://localhost:8080';
const CONFIG = {
  SERVER_URL: (['localhost', '127.0.0.1', ''].includes(location.hostname)) ? LOCAL_SERVER_URL : PROD_SERVER_URL,
  // URL に ?server=ws://… を付けると、一時的に接続先を変えられる（テスト用）
  get url() { return new URLSearchParams(location.search).get('server') || this.SERVER_URL; }
};
