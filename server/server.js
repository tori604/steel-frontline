'use strict';
// STEEL FRONTLINE 中継サーバー
// 役目は「部屋の管理」と「メッセージの中継」だけ。ゲームの判定はホスト（部屋を作った人）のブラウザが行う。
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const MAX_PLAYERS = 12, TEAM_SIZE = 6;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 紛らわしい文字（I,O,0,1）を除く
const MODES = ['dom', 'cap', 'pla', 'pld'];        // ドミネーション / ポイントキャプチャー（チームAが攻撃）
const CLASS_COUNT = 6, DIFF_COUNT = 3;

const rooms = new Map();             // code -> room
let nextId = 1;

const server = http.createServer((req, res) => {
  // Render のヘルスチェック用
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('STEEL FRONTLINE relay server: ok\n');
});
const wss = new WebSocketServer({ server, maxPayload: 64 * 1024 });

const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>&"']/g, '').trim().slice(0, 12) || 'PLAYER';
const int = (v, lo, hi, d) => { v = Number(v); return Number.isInteger(v) && v >= lo && v <= hi ? v : d; };

function newCode() {
  for (;;) {
    let c = '';
    for (let i = 0; i < 6; i++) c += CODE_CHARS[Math.random() * CODE_CHARS.length | 0];
    if (!rooms.has(c)) return c;
  }
}
const teamCount = (room, t) => [...room.players.values()].filter(p => p.team === t).length;

function lobbyState(room) {
  return {
    t: 'lobby', code: room.code, hostId: room.hostId, started: room.started,
    mode: room.mode, diff: room.diff, max: MAX_PLAYERS, teamSize: TEAM_SIZE,
    players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, team: p.team, cls: p.cls }))
  };
}
function broadcast(room, msg, exceptId) {
  const s = JSON.stringify(msg);
  for (const p of room.players.values()) if (p.id !== exceptId && p.ws.readyState === 1) p.ws.send(s);
}
const pushLobby = room => broadcast(room, lobbyState(room));

function leaveRoom(ws) {
  const room = ws.room; if (!room) return;
  const me = ws.player; ws.room = null; ws.player = null;
  room.players.delete(me.id);
  if (room.players.size === 0) { rooms.delete(room.code); return; }
  if (room.hostId === me.id) room.hostId = room.players.keys().next().value; // 先に入った人へホスト移譲
  broadcast(room, { t: 'left', id: me.id, hostId: room.hostId });
  pushLobby(room);
}

function addPlayer(ws, room, name) {
  const team = teamCount(room, 0) <= teamCount(room, 1) ? 0 : 1;
  const p = { id: nextId++, name: cleanName(name), team, cls: Math.random() * CLASS_COUNT | 0, ws };
  room.players.set(p.id, p);
  ws.room = room; ws.player = p;
  send(ws, { t: 'welcome', id: p.id });
  pushLobby(room);
}

const handlers = {
  create(ws, m) {
    if (ws.room) return;
    const room = { code: newCode(), hostId: 0, players: new Map(), mode: 'dom', diff: 1, started: false };
    rooms.set(room.code, room);
    addPlayer(ws, room, m.name);
    room.hostId = ws.player.id;
    pushLobby(room);
  },
  join(ws, m) {
    if (ws.room) return;
    const room = rooms.get(String(m.code || '').toUpperCase().trim());
    if (!room) return send(ws, { t: 'err', msg: '部屋が見つかりません' });
    if (room.started) return send(ws, { t: 'err', msg: 'この部屋はすでに開始しています' });
    if (room.players.size >= MAX_PLAYERS) return send(ws, { t: 'err', msg: '部屋が満員です（最大12人）' });
    addPlayer(ws, room, m.name);
  },
  team(ws, m) {
    const room = ws.room; if (!room || room.started) return;
    const t = int(m.team, 0, 1, -1); if (t < 0 || t === ws.player.team) return;
    if (teamCount(room, t) >= TEAM_SIZE) return send(ws, { t: 'err', msg: 'そのチームは満員です（最大6人）' });
    ws.player.team = t; pushLobby(room);
  },
  cls(ws, m) {
    const room = ws.room; if (!room || room.started) return;
    ws.player.cls = int(m.cls, 0, CLASS_COUNT - 1, ws.player.cls); pushLobby(room);
  },
  opts(ws, m) {
    const room = ws.room; if (!room || room.started || room.hostId !== ws.player.id) return;
    if (MODES.includes(m.mode)) room.mode = m.mode;
    room.diff = int(m.diff, 0, DIFF_COUNT - 1, room.diff);
    pushLobby(room);
  },
  start(ws) {
    const room = ws.room; if (!room || room.started || room.hostId !== ws.player.id) return;
    room.started = true;
    pushLobby(room);
    broadcast(room, { t: 'start', seed: Math.random() * 2 ** 31 | 0 });
  },
  // 試合が終わったらロビーに戻す（ホストのみ）
  reset(ws) {
    const room = ws.room; if (!room || room.hostId !== ws.player.id) return;
    room.started = false; pushLobby(room);
  },
  leave(ws) { leaveRoom(ws); },
  // 段階3以降で使う汎用中継：to = 'host' | 'all' | プレイヤーID
  relay(ws, m) {
    const room = ws.room; if (!room) return;
    const out = JSON.stringify({ t: 'relay', from: ws.player.id, d: m.d });
    if (m.to === 'host') { const h = room.players.get(room.hostId); if (h && h.id !== ws.player.id) h.ws.send(out); }
    else if (m.to === 'all') { for (const p of room.players.values()) if (p !== ws.player) p.ws.send(out); }
    else { const p = room.players.get(Number(m.to)); if (p && p !== ws.player) p.ws.send(out); }
  }
};

wss.on('connection', ws => {
  ws.alive = true; ws.room = null; ws.player = null;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', data => {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (!m || typeof m.t !== 'string' || !Object.prototype.hasOwnProperty.call(handlers, m.t)) return;
    try { handlers[m.t](ws, m); } catch (e) { console.error(e); }
  });
  ws.on('close', () => leaveRoom(ws));
  ws.on('error', () => {});
});

// 無通信の接続を切る（Render の無料枠でも接続を保つための ping も兼ねる）
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 25000);

server.listen(PORT, () => console.log('listening on :' + PORT));
