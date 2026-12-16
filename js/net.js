/* ---------- オンライン（ロビー） ---------- */
// 段階2：部屋の作成・参加、チーム／機体選択、ホストの開始まで。
// 試合中の同期（位置・戦闘など）は段階3以降。今は他プレイヤーの機体もこの端末のボットが動かす仮の状態。
const online = { ws: null, id: 0, lobby: null, active: false, roster: null, saved: null, myTeam: 0, units: [], off: {}, sendT: 0 };

function netMsg(text) {
  const el = $('#netmsg'); el.textContent = text; el.style.display = 'block';
  clearTimeout(netMsg.t); netMsg.t = setTimeout(() => { el.style.display = 'none' }, 5000);
}
const netSend = m => { if (online.ws && online.ws.readyState === 1) online.ws.send(JSON.stringify(m)) };
const isHost = () => !!online.lobby && online.lobby.hostId === online.id;

// つながるまで自動で再試行する（Render の無料プランは眠っていると起動に最大1分ほどかかる）
const NET_RETRY_MS = 90000, NET_ATTEMPT_MS = 8000, NET_WAIT_MS = 2000;
let netTry = 0;
function netConnect(onopen) {
  const token = ++netTry, t0 = Date.now(), local = /^ws:/.test(CONFIG.url);
  const status = t => { $('#lb-err').textContent = t };
  const attempt = () => {
    if (token !== netTry) return;
    status(local ? '接続しています…' : 'サーバー起動中…（最大1分）');
    let ws, opened = false, timer;
    const retry = () => {
      clearTimeout(timer);
      if (token !== netTry) return;
      if (Date.now() - t0 > NET_RETRY_MS) { status('サーバーに接続できませんでした。しばらくしてからもう一度お試しください'); return }
      setTimeout(attempt, NET_WAIT_MS);
    };
    try { ws = new WebSocket(CONFIG.url) } catch (e) { retry(); return }
    online.ws = ws;
    // 眠っているサーバーは応答が遅いので、一定時間でやり直す
    timer = setTimeout(() => { if (!opened) { ws.onclose = null; try { ws.close() } catch (e) {} online.ws = null; retry() } }, NET_ATTEMPT_MS);
    ws.onopen = () => { if (token !== netTry) { ws.close(); return } opened = true; clearTimeout(timer); status(''); onopen() };
    ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data) } catch (e) { return } netHandle(m) };
    ws.onclose = () => {
      if (!opened) { if (online.ws === ws) online.ws = null; retry(); return }
      if (online.ws !== ws) return;
      online.ws = null; online.lobby = null;
      netMsg('接続が切れました');
      $('#lobby').style.display = 'none';
      if (game) toMenu(); else netGameExit();
    };
  };
  attempt();
}
function netClose() { netTry++; const ws = online.ws; online.ws = null; online.lobby = null; if (ws) try { ws.close() } catch (e) {} }

function netHandle(m) {
  if (m.t === 'welcome') online.id = m.id;
  else if (m.t === 'lobby') {
    const was = online.lobby; online.lobby = m;
    $('#lb-conn').style.display = 'none'; $('#lb-room').style.display = 'block';
    if (!online.active) $('#lobby').style.display = 'grid';   // 試合中は画面を出さない
    renderLobby();
  }
  else if (m.t === 'err') { $('#lb-err').textContent = m.msg; $('#lb-rerr').textContent = m.msg }
  else if (m.t === 'start') startOnline(m);
  else if (m.t === 'relay') netRelay(m.from, m.d);
}

/* --- ロビー画面 --- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NET_MODES = [['dom', 'ドミネーション'], ['cap', 'ポイントキャプチャー（Aが攻撃）']];
function renderLobby() {
  const L = online.lobby; if (!L) return;
  const me = L.players.find(p => p.id === online.id), host = isHost();
  $('#lb-rcode').textContent = L.code;
  for (const [t, el, cn] of [[0, '#lb-ta', '#lb-na'], [1, '#lb-tb', '#lb-nb']]) {
    const ps = L.players.filter(p => p.team === t);
    let h = ps.map(p => `<div class="pl ${p.id === online.id ? 'me' : ''}"><span>${esc(p.name)}</span>${p.id === L.hostId ? '<span class="tag">ホスト</span>' : ''}${p.id === online.id ? '<span class="tag">あなた</span>' : ''}<span class="cn">${CLASSES[p.cls].name}</span></div>`).join('');
    for (let i = ps.length; i < L.teamSize; i++) h += `<div class="pl bot"><span>BOT</span></div>`;
    $(el).innerHTML = h; $(cn).textContent = `(${ps.length}/${L.teamSize})`;
  }
  $('#lb-ja').disabled = !me || me.team === 0 || L.players.filter(p => p.team === 0).length >= L.teamSize;
  $('#lb-jb').disabled = !me || me.team === 1 || L.players.filter(p => p.team === 1).length >= L.teamSize;
  $('#lb-cls').innerHTML = CLASSES.map((c, i) => `<button data-i="${i}" aria-pressed="${me && me.cls === i}">${mechIcon(i)}<span>${c.name}<br><small>${c.role}</small></span></button>`).join('');
  $('#lb-mode').innerHTML = NET_MODES.map(([id, nm]) => `<button data-v="${id}" aria-pressed="${L.mode === id}" ${host ? '' : 'disabled'}>${nm}</button>`).join('');
  $('#lb-diff').innerHTML = DIFFS.map((d, i) => `<button data-v="${i}" aria-pressed="${L.diff === i}" ${host ? '' : 'disabled'}>ボット：${d.name}</button>`).join('');
  const st = $('#lb-start'); st.disabled = !host || L.started;
  st.textContent = host ? (L.started ? '試合中…' : '開始する') : 'ホストの開始待ち';
}
$('#lb-cls').onclick = e => { const b = e.target.closest('button'); if (b) netSend({ t: 'cls', cls: +b.dataset.i }) };
$('#lb-mode').onclick = e => { const b = e.target.closest('button'); if (b && isHost()) netSend({ t: 'opts', mode: b.dataset.v, diff: online.lobby.diff }) };
$('#lb-diff').onclick = e => { const b = e.target.closest('button'); if (b && isHost()) netSend({ t: 'opts', mode: online.lobby.mode, diff: +b.dataset.v }) };
$('#lb-ja').onclick = () => netSend({ t: 'team', team: 0 });
$('#lb-jb').onclick = () => netSend({ t: 'team', team: 1 });
$('#lb-start').onclick = () => { if (isHost()) netSend({ t: 'start' }) };
$('#lb-copy').onclick = () => { try { navigator.clipboard.writeText(online.lobby.code); netMsg('部屋コードをコピーしました') } catch (e) {} };
$('#lb-leave').onclick = leaveLobby;
$('#lb-back').onclick = leaveLobby;
function leaveLobby() { netClose(); $('#lobby').style.display = 'none'; $('#lb-conn').style.display = 'block'; $('#lb-room').style.display = 'none'; $('#lb-err').textContent = '' }

const savedName = () => { try { return localStorage.getItem('sf-name') || '' } catch (e) { return '' } };
const myName = () => { const n = $('#lb-name').value.trim() || 'PLAYER'; try { localStorage.setItem('sf-name', n) } catch (e) {} return n };
$('#online').onclick = () => {
  $('#lb-name').value = savedName(); $('#lb-err').textContent = ''; $('#lb-rerr').textContent = '';
  $('#lb-conn').style.display = 'block'; $('#lb-room').style.display = 'none'; $('#lobby').style.display = 'grid';
};
$('#lb-create').onclick = () => { const n = myName(); netClose(); netConnect(() => netSend({ t: 'create', name: n })) };
$('#lb-join').onclick = () => {
  const code = $('#lb-code').value.trim().toUpperCase();
  if (code.length !== 6) { $('#lb-err').textContent = '部屋コードは6文字です'; return }
  const n = myName(); netClose(); netConnect(() => netSend({ t: 'join', name: n, code }));
};
$('#lb-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#lb-join').click() });

/* --- 試合開始：ロビーの内容から編成を作る --- */
// チーム番号は絶対（0 = Aチーム・左側出撃、1 = Bチーム・右側出撃）。見た目の敵味方は myTeam からの相対（state.js の rel）。
// 全員が同じ編成・同じ並び（= 機体の uid）になるよう、ボットの機体はサーバーが配った seed から決める。
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function startOnline(m) {
  const L = online.lobby, me = L.players.find(p => p.id === online.id); if (!me) return;
  const rng = mulberry32(m.seed | 0), roster = [];
  for (const t of [0, 1]) {
    const hs = L.players.filter(p => p.team === t).sort((x, y) => x.id - y.id);
    for (const p of hs) roster.push({ team: t, cls: p.cls, name: p.name, owner: p.id, me: p.id === online.id });
    for (let i = hs.length; i < L.teamSize; i++) roster.push({ team: t, cls: rng() * CLASSES.length | 0, name: (t === 0 ? 'ALPHA-' : 'BRAVO-') + (i + 1), bot: true, owner: L.hostId });  // ボットはホストが動かす
  }
  online.saved = { mode: settings.mode, diff: settings.diff };
  settings.diff = L.diff;
  settings.mode = L.mode === 'dom' ? 0 : 1;   // ポイントキャプチャーはチームAが攻撃側
  online.myTeam = me.team; online.roster = roster; online.active = true;
  $('#lobby').style.display = 'none';
  initAudio(); startGame();
}

/* --- 位置の同期（秒間20回） --- */
// 各ブラウザは「自分が動かす機体」の状態だけを送る：自分の機体、ホストならさらにボット全員。
// 受け取った側は約100ms遅らせて補間して表示する（proxy 機体）。
const NET_HZ = 20, INTERP_MS = 100;
const r2 = v => Math.round(v * 100) / 100;
function netTick(now) {
  if (!game || !online.ws || now - online.sendT < 1000 / NET_HZ) return;
  online.sendT = now;
  const list = [];
  for (const u of online.units) {
    if (u.proxy) continue;
    const f = (u.onGround ? 1 : 0) | (u.thrust ? 2 : 0) | (u.sprinting ? 4 : 0) | (u.dashT > 0 ? 8 : 0) | (u.alive ? 16 : 0) | (u.buf.stealth > 0 ? 32 : 0);
    list.push([u.uid, r2(u.pos.x), r2(u.pos.y), r2(u.pos.z), r2(u.yaw), r2(u.pitch), r2(u.vel.x), r2(u.vel.y), r2(u.vel.z), f, u.ci]);
  }
  netSend({ t: 'relay', to: 'all', d: { k: 's', t: now, u: list } });
}
function netRelay(from, d) {
  if (!online.active || !game || !d) return;
  if (d.k === 's') {
    const now = performance.now(), dl = now - d.t, o = online.off[from];
    online.off[from] = o === undefined || dl < o ? dl : o + (dl - o) * 0.02;   // 送信側の時計との差（最小値に寄せる）
    for (const e of d.u) {
      const u = online.units[e[0]]; if (!u || !u.proxy || u.owner !== from) continue;
      u.snaps.push({ t: d.t, x: e[1], y: e[2], z: e[3], yaw: e[4], pitch: e[5], vx: e[6], vy: e[7], vz: e[8], f: e[9], ci: e[10] });
      if (u.snaps.length > 30) u.snaps.shift();
    }
  }
}
// 受信した状態を、約100ms前の時刻に合わせて補間して機体に反映する（毎フレーム）
function proxyUpdate(u, dt) {
  const b = u.snaps; if (!b.length) return;
  const off = online.off[u.owner]; if (off === undefined) return;
  const tt = performance.now() - off - INTERP_MS;
  while (b.length > 2 && b[1].t <= tt) b.shift();
  const a = b[0], c = b[1] || b[0];
  let k = c.t > a.t ? clamp((tt - a.t) / (c.t - a.t), 0, 1) : 1;
  let x, y, z, yaw, pitch, last = c;
  if (Math.hypot(c.x - a.x, c.z - a.z) > 12 || ((a.f ^ c.f) & 16)) k = 1;   // 出撃・復活など：補間せず移動
  if (b.length === 1 || (tt > c.t && !b[2])) {   // 届くのが遅れているときは、速度で最大150msだけ先を予測する
    const ex = Math.min(Math.max(tt - c.t, 0), 150) / 1000;
    x = c.x + c.vx * ex; y = c.y + c.vy * ex; z = c.z + c.vz * ex; yaw = c.yaw; pitch = c.pitch;
  } else {
    x = a.x + (c.x - a.x) * k; y = a.y + (c.y - a.y) * k; z = a.z + (c.z - a.z) * k;
    yaw = a.yaw + angDiff(a.yaw, c.yaw) * k; pitch = a.pitch + (c.pitch - a.pitch) * k;
  }
  const alive = !!(last.f & 16);
  if (alive && !u.alive) {   // 復活
    if (last.ci !== u.ci) { u.nextCi = last.ci; setClass(u, last.ci) }
    u.alive = true; u.hp = u.maxhp; u.pos.set(x, y, z);
    if (u.mech) { u.mech.g.visible = true; setOpacity(u.mech, 1) }
  } else if (!alive && u.alive) {   // 撃破（段階4でホストの確定に置き換える）
    u.alive = false; if (u.mech) { u.mech.g.visible = false; u.mech.marker.visible = false }
    boom(new V3(u.pos.x, u.pos.y + 1.6, u.pos.z), 3.2, 0xff8a3a);
  }
  if (!u.alive) return;
  u.pos.set(x, y, z); u.yaw = yaw; u.pitch = pitch; u.vel.set(last.vx, last.vy, last.vz);
  const f = last.f; u.onGround = !!(f & 1); u.thrust = !!(f & 2); u.sprinting = !!(f & 4); u.dashT = (f & 8) ? .1 : 0; u.buf.stealth = (f & 32) ? 1 : 0;
}
// 試合を抜けたとき（toMenu から呼ばれる）：設定を戻し、まだ接続していればロビーへ
function netGameExit() {
  if (online.saved) { settings.mode = online.saved.mode; settings.diff = online.saved.diff; online.saved = null; renderMenu() }
  const was = online.active; online.active = false; online.roster = null; online.units = []; online.off = {};
  if (!was) return;
  if (online.ws) { if (isHost()) netSend({ t: 'reset' }); $('#lobby').style.display = 'grid' }
}
