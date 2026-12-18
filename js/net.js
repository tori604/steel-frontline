/* ---------- オンライン（ロビー） ---------- */
// 段階2：部屋の作成・参加、チーム／機体選択、ホストの開始まで。
// 試合中の同期（位置・戦闘など）は段階3以降。今は他プレイヤーの機体もこの端末のボットが動かす仮の状態。
const online = { ws: null, id: 0, lobby: null, active: false, roster: null, saved: null, myTeam: 0, hostId: 0, units: [], off: {}, sendT: 0, outAll: [], outHost: [], dmgAcc: {}, shdAcc: {}, hpSent: {}, win: {}, seq: 0, ultAcc: {}, gT: 0 };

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
  else if (m.t === 'left') netPlayerLeft(m.id, m.hostId);
  else if (m.t === 'start') startOnline(m);
  else if (m.t === 'relay') netRelay(m.from, m.d);
}

/* --- ロビー画面 --- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NET_MODES = [['dom', 'ドミネーション'], ['cap', 'ポイントキャプチャー（Aが攻撃）'], ['pla', 'ペイロード（Aが攻撃）'], ['pld', 'ペイロード（Aが防衛）']];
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
  settings.mode = { dom: 0, cap: 1, pla: 3, pld: 4 }[L.mode] ?? 0;   // ポイントキャプチャー・ペイロードは、チームAが攻撃側（pld はAが防衛側）
  online.myTeam = me.team; online.hostId = L.hostId; online.roster = roster; online.active = true;
  $('#lobby').style.display = 'none';
  initAudio(); startGame();
}

// 試合を抜けたとき（toMenu から呼ばれる）：設定を戻し、まだ接続していればロビーへ
function netGameExit() {
  if (online.saved) { settings.mode = online.saved.mode; settings.diff = online.saved.diff; online.saved = null; renderMenu() }
  const was = online.active; online.active = false; online.roster = null; online.units = []; online.off = {};
  if (!was) return;
  if (online.ws) { if (isHost()) netSend({ t: 'reset' }); $('#lobby').style.display = 'grid' }
}
