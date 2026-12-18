/* ---------- オンライン試合中の同期（位置・戦闘） ---------- */
// 方針：
//  ・自分が動かす機体（自分＋ホストならボット）の操作・当たり判定は、その持ち主のブラウザで行う。
//  ・ダメージは「撃った側が報告 → ホストが検証して確定 → HP/撃破を全員へ配信」。HP・撃破・復活の権限はホスト。
//  ・射撃の軌跡・弾・爆発・シールド・回復領域・スキルは、持ち主がイベントとして送り、他の人は見た目だけ再現する。
const NET_HZ = 20, INTERP_MS = 100;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const netAuth = () => !online.active || online.hostId === online.id;     // ホスト（または1人用）か
const netId = u => u.uid * 100000 + (++online.seq);                     // 弾・シールドの通し番号（全員で共通）
const netEvt = d => { online.outAll.push(d) };                            // 全員へのイベント（次の送信でまとめて送る）
function netToHost(d) { if (netAuth()) hostHandle(online.id, d); else online.outHost.push(d) }
function netInitMatch() {
  online.units = []; online.off = {}; online.outAll = []; online.outHost = []; online.dmgAcc = {}; online.shdAcc = {}; online.hpSent = {}; online.win = {}; online.seq = 0; online.sendT = 0; online.ultAcc = {}; online.gT = 0;
}

/* --- 送信（秒間20回）：位置 + イベントをまとめて1通 --- */
function netTick(now) {
  if (!game || !online.ws || now - online.sendT < 1000 / NET_HZ) return;
  online.sendT = now;
  const list = [];
  for (const u of online.units) {
    if (u.proxy) continue;
    const f = (u.onGround ? 1 : 0) | (u.thrust ? 2 : 0) | (u.sprinting ? 4 : 0) | (u.dashT > 0 ? 8 : 0) | (u.alive ? 16 : 0) | (u.buf.stealth > 0 ? 32 : 0);
    list.push([u.uid, r2(u.pos.x), r2(u.pos.y), r2(u.pos.z), r2(u.yaw), r2(u.pitch), r2(u.vel.x), r2(u.vel.y), r2(u.vel.z), f, u.ci]);
  }
  // 継続ダメージ（ビーム）とシールドへのダメージは、ここでまとめてホストへ報告
  for (const k in online.dmgAcc) { const a = online.dmgAcc[k]; if (a.a > 0) netToHost({ k: 'dmg', t: a.t, s: a.s, a: r1(a.a), h: 0, d: a.d }) }
  online.dmgAcc = {};
  for (const id in online.shdAcc) netToHost({ k: 'shd', i: +id, a: r1(online.shdAcc[id]) });
  online.shdAcc = {};
  if (netAuth()) {
    sendHp();
    if (now - online.gT >= 100) { online.gT = now; netEvt(gEvent()) }   // 拠点・スコア・時間・撃破数などを秒間10回配る
    for (const id in online.ultAcc) { const u = online.units[id]; if (u && u.owner !== online.id) netSend({ t: 'relay', to: u.owner, d: { k: 'ult', u: +id, a: r1(online.ultAcc[id]) } }) }
    online.ultAcc = {};
  }
  const d = { k: 's', t: now, u: list };
  if (online.outAll.length) { d.e = online.outAll; online.outAll = [] }
  netSend({ t: 'relay', to: 'all', d });
  if (online.outHost.length) { netSend({ t: 'relay', to: 'host', d: { k: 'h', e: online.outHost } }); online.outHost = [] }
}
// ホストが持つ試合の状態（拠点・スコア・時間・撃破数・全員の成績）
function gEvent() {
  const G = game, e = { k: 'g', sc: G.score.slice(), st: r2(G.scoreT), kl: G.kills.slice(), p: G.points.map(p => [p.owner, r1(p.prog), p.contested ? 1 : 0]), s: online.units.map(u => [u.kills, u.deaths, Math.round(u.dmg)]) };
  if (G.cap) e.c = [G.cap.idx, r1(G.cap.prog), r1(G.cap.time)];
  if (G.pl) e.pl = [r2(G.pl.s), G.pl.cp, r1(G.pl.time), r1(G.pl.idle), G.pl.st, G.pl.ot ? 1 : 0];
  return e;
}
function applyG(e) {
  const G = game; if (!G || netAuth()) return;
  G.score = e.sc.slice(); G.scoreT = e.st; G.kills = e.kl.slice();
  G.points.forEach((p, i) => {
    const q = e.p[i]; if (!q) return;
    const was = p.owner; p.owner = q[0]; p.prog = q[1]; p.contested = !!q[2];
    if (!G.cap && was !== p.owner && p.owner >= 0) say('拠点' + p.label + 'を' + (p.owner === myTeam ? '確保し' : '奪取され') + 'ました', 1.8);
  });
  if (G.cap && e.c) {
    const C = G.cap;
    if (e.c[0] !== C.idx) {
      if (G.points[C.idx]) G.points[C.idx].g.visible = false;
      C.idx = e.c[0]; if (G.points[C.idx]) G.points[C.idx].g.visible = true;
      say(C.atk === myTeam ? '拠点を確保しました。次の拠点へ！' : '拠点を奪われました。次の拠点で迎え撃ちましょう', 2.5);
    }
    C.prog = e.c[1]; C.time = e.c[2];
  }
  if (G.pl && e.pl) {
    const P = G.pl;
    P.sNet = e.pl[0]; P.time = e.pl[2]; P.idle = e.pl[3]; P.st = e.pl[4]; P.ot = !!e.pl[5];
    if (e.pl[1] !== P.cp) { P.cp = e.pl[1]; plPassed(P) }
  }
  e.s.forEach((s, i) => { const u = online.units[i]; if (u) { u.kills = s[0]; u.deaths = s[1]; u.dmg = s[2] } });
}

/* --- 参加者が抜けたとき：その人の機体はボットになり、ホストが抜けたら次の人がホストを引き継ぐ --- */
function netPlayerLeft(id, hostId) {
  if (!online.active || !game) { online.hostId = hostId; return }
  const was = online.hostId; online.hostId = hostId;
  const me = hostId === online.id;
  for (const u of online.units) {
    if (u.owner !== id) continue;
    u.owner = hostId;
    if (me) {   // 引き継ぎ：最後に受け取った位置から、ボットとして動かし始める
      u.proxy = false; u.snaps = null; u.ai = newAI(); u.needDeadSnap = false;
      u.ai.lastPos.copy(u.pos);
      if (!u.alive) u.respawnT = 3;
    } else if (u.proxy) u.snaps = [];
  }
  if (me && was !== online.id) {
    if (game.pl) { game.pl.s = game.pl.sNet; game.pl.idle = game.pl.idle || 0 }   // 護送の進み具合は直近の配信から続ける
    online.hpSent = {}; online.dmgAcc = {}; online.shdAcc = {};
    say('ホストを引き継ぎました。ボットと試合の進行はこの端末が担当します', 4); netMsg('ホストを引き継ぎました');
  } else if (was !== hostId) netMsg('ホストが交代しました');
}

function sendHp() {   // ホストだけ：HP・シールド・生死が変わった機体を配る
  const list = [];
  for (const u of units) {
    const key = r1(u.hp) + '|' + (u.tshield | 0) + '|' + (u.alive ? 1 : 0);
    if (online.hpSent[u.uid] !== key) { online.hpSent[u.uid] = key; list.push([u.uid, r1(u.hp), u.tshield | 0, u.alive ? 1 : 0]) }
  }
  if (list.length) netEvt({ k: 'hp', u: list });
}

/* --- 撃った側：ダメージの報告（HPは変えない） --- */
function netReportDamage(t, amt, src, opt) {
  if (!src || src.proxy) return;
  if (src.isPlayer) { hitMarker(opt.head, false); sfx(opt.head ? 'head' : 'hit'); dmgNum(t, amt, opt.pt || new V3(t.pos.x, t.pos.y + 2.2, t.pos.z), opt.head, false) }  // 手応えは即座に出す
  src.dmg += amt; src.ult = Math.min(100, src.ult + amt * .07);
  const kind = opt.kind || 'h';
  if (opt.cont) { const k = t.uid + '|' + src.uid; (online.dmgAcc[k] || (online.dmgAcc[k] = { t: t.uid, s: src.uid, a: 0, d: kind })).a += amt }
  else netToHost({ k: 'dmg', t: t.uid, s: src.uid, a: r1(amt), h: opt.head ? 1 : 0, d: kind });
}
function netShieldHit(s, dm) {
  if (s.id === undefined) return;
  if (netAuth()) shieldCheck(s); else online.shdAcc[s.id] = (online.shdAcc[s.id] || 0) + dm;
}
function shieldCheck(s) { if (s.hp <= 0 && !s.dead) { s.dead = true; netEvt({ k: 'shx', i: s.id }) } }

/* --- 受信 --- */
function netRelay(from, d) {
  if (!online.active || !game || !d) return;
  if (d.k === 's') {
    const now = performance.now(), dl = now - d.t, o = online.off[from];
    online.off[from] = o === undefined || dl < o ? dl : o + (dl - o) * 0.02;   // 送信側の時計との差（最小値に寄せる）
    for (const e of d.u) {
      const u = online.units[e[0]]; if (!u || !u.proxy || u.owner !== from) continue;
      if (u.needDeadSnap) { if (e[9] & 16) continue; u.needDeadSnap = false }   // 撃破より前の「生存」データは捨てる
      u.snaps.push({ t: d.t, x: e[1], y: e[2], z: e[3], yaw: e[4], pitch: e[5], vx: e[6], vy: e[7], vz: e[8], f: e[9], ci: e[10] });
      if (u.snaps.length > 30) u.snaps.shift();
    }
    if (d.e) for (const e of d.e) evtApply(from, e);
  } else if (d.k === 'ult') {   // メンダーの回復領域で増えた必殺技ゲージ（ホストが計算して持ち主へ）
    const u = online.units[d.u]; if (u && u.owner === online.id && from === online.hostId) u.ult = Math.min(100, u.ult + clamp(+d.a || 0, 0, 30));
  } else if (d.k === 'h' && netAuth()) for (const e of d.e) hostHandle(from, e);
}

// 全員が受け取るイベント：見た目の再現と、ホストが配ったHP・撃破の反映
function evtApply(from, e) {
  const u = online.units[e.u];
  switch (e.k) {
    case 'shot': {
      if (!u) return; const mz = new V3(e.m[0], e.m[1], e.m[2]), w = u.c.wpn, T = TEAMCOL[rel(u.team)];
      for (const p of e.e) beam(mz, new V3(p[0], p[1], p[2]), T.shot, w.zoom ? .12 : .04, w.zoom ? .22 : .05);
      puff(mz, { color: new THREE.Color(w.zoom ? T.glow : 0xffd28a).multiplyScalar(2.2), size: w.proj ? 1.3 : .9, life: .05 });
      sfx(w.snd, .7, mz); u.recoil = 1; break }   // 反動の動き（mech.js）
    case 'proj': if (u && u.c.wpn.proj && e.d === u.c.wpn.dmg) u.recoil = 1;   // 主武器の弾なら反動
      if (u) spawnProj(u, new V3(e.p[0], e.p[1], e.p[2]), new V3(e.v[0], e.v[1], e.v[2]), e.d, e.r, e.g, e.c, e.s, true, e.i); break;
    case 'ex': {
      const P = new V3(e.p[0], e.p[1], e.p[2]), i = projs.findIndex(p => p.vis && p.id === e.i);
      if (i >= 0) { scene.remove(projs[i].m); projs[i].m.material.dispose(); projs.splice(i, 1) }
      boom(P, e.r); sfx('boom', 1, P);
      if (!u) return; const up = P.clone(); up.y += .3;
      for (const t of units) {   // 爆風の押し返しは、その機体を動かしている側が自分で受ける
        if (t.proxy || !t.alive || t.team === u.team) continue;
        const c = new V3(t.pos.x, t.pos.y + 1.5, t.pos.z);
        if (c.distanceTo(P) > e.r + .8 || !los(up, c)) continue;
        knockback(t, c, P)
      }
      break }
    case 'g': applyG(e); break;
    case 'end': if (!netAuth()) endGame(e.w); break;
    case 'shield': if (u) addShield(u, e); break;
    case 'zone': if (u) addZone(u, e); break;
    case 'shx': for (const s of shields) if (s.id === e.i) s.hp = 0; break;
    case 'sk': {
      if (!u) return; const id = u.c.id;
      if (id === 'falcon' && e.key === 'f') SK.falcon.f(u);
      else if (id === 'falcon' && e.key === 'q') u.buf.beam = 3;
      else if (id === 'mender' && e.key === 'q') {
        for (const a of units) if (a.team === u.team && a.alive) {
          boom(new V3(a.pos.x, a.pos.y + 1.6, a.pos.z), 2.2, 0x6dffb0);
          if (netAuth()) { a.hp = a.maxhp; a.tshield = 100; a.tshieldT = 8 }   // 実際の回復はホストが行う
        }
      }
      else if (id === 'phantom' && e.key === 'e') { sfx('dash', 1, u.pos); later(.14, () => melee(u)) }
      else if (e.key === 'f' && (id === 'striker' || id === 'bulwark')) sfx('dash', 1, u.pos);
      break }
    case 'hp':   // ホストが確定した HP（生死の状態が食い違うときは、復活・撃破の途中なので無視）
      for (const [id, hp, ts, al] of e.u) {
        const t = online.units[id]; if (!t || t.alive !== !!al) continue;
        if (hp < t.hp - .01) { t.flashT = .12; t.hurtT = .4; if (t.isPlayer) hurt() }
        t.hp = hp; t.tshield = ts;
      }
      break;
    case 'kill': {
      const t = online.units[e.t], src = e.s >= 0 ? online.units[e.s] : null;
      if (!t || !t.alive) return;
      kill(t, src);
      if (src && src.isPlayer) killBanner(t.name);
      break }
  }
}

/* --- ホストだけが処理するもの：ダメージの検証と確定 --- */
const HIT_CAP = { p: 200, m: 115, c: 45, b: 40 };   // 1回の報告で認めるダメージの上限
function hostHandle(from, e) {
  if (!game || game.over) return;
  if (e.k === 'dmg') {
    const src = online.units[e.s], t = online.units[e.t], a = +e.a;
    if (!src || !t || src.owner !== from || !src.alive || !t.alive || t.team === src.team) return;   // 他人の機体になりすました・敵でない・死んでいる
    if (!(a > 0) || !isFinite(a)) return;
    const kind = e.d, w = src.c.wpn, dist = src.pos.distanceTo(t.pos);
    if (kind === 'h') { if (a > w.dmg * (w.head || 1.5) * 1.05 || dist > w.range + 25) return }   // 1発の上限・射程外
    else if (kind === 'm') { if (src.c.id !== 'phantom' || a > HIT_CAP.m || dist > 14) return }
    else if (kind === 'c') { if (src.c.id !== 'bulwark' || a > HIT_CAP.c || dist > 14) return }
    else if (kind === 'b') { if (src.c.id !== 'falcon' || a > HIT_CAP.b) return }
    else if (kind === 'p') { if (a > HIT_CAP.p) return }
    else return;
    const W = online.win[from] || (online.win[from] = { t: 0, a: 0 }), now = performance.now();   // 1秒あたりの合計にも上限
    if (now - W.t > 1000) { W.t = now; W.a = 0 }
    if (W.a + a > 900) return; W.a += a;
    damageAuth(t, a, src, { head: !!e.h, kind });
  } else if (e.k === 'shd') {
    const s = shields.find(x => x.id === e.i), a = +e.a;
    if (!s || !(a > 0) || a > 400) return;
    s.hp -= a; s.flash = .1; shieldCheck(s);
  } else if (e.k === 'heal') {
    const t = online.units[e.t], a = +e.a;
    if (!t || t.owner !== from || t.c.id !== 'mender' || !(a > 0) || a > 90) return;
    heal(t, null, a);
  }
}

/* --- 他人の機体：受信した状態を約100ms遅らせて補間して表示（毎フレーム） --- */
function proxyUpdate(u, dt) {
  const b = u.snaps; if (!b.length) return;
  const off = online.off[u.owner]; if (off === undefined) return;
  const tt = performance.now() - off - INTERP_MS;
  while (b.length > 2 && b[1].t <= tt) b.shift();
  const a = b[0], c = b[1] || b[0];
  let k = c.t > a.t ? clamp((tt - a.t) / (c.t - a.t), 0, 1) : 1;
  let x, y, z, yaw, pitch;
  if (Math.hypot(c.x - a.x, c.z - a.z) > 12 || ((a.f ^ c.f) & 16)) k = 1;   // 出撃・復活など：補間せず移動
  if (b.length === 1 || (tt > c.t && !b[2])) {   // 届くのが遅れているときは、速度で最大150msだけ先を予測する
    const ex = Math.min(Math.max(tt - c.t, 0), 150) / 1000;
    x = c.x + c.vx * ex; y = c.y + c.vy * ex; z = c.z + c.vz * ex; yaw = c.yaw; pitch = c.pitch;
  } else {
    x = a.x + (c.x - a.x) * k; y = a.y + (c.y - a.y) * k; z = a.z + (c.z - a.z) * k;
    yaw = a.yaw + angDiff(a.yaw, c.yaw) * k; pitch = a.pitch + (c.pitch - a.pitch) * k;
  }
  const alive = !!(c.f & 16);
  if (alive && !u.alive) {   // 復活（持ち主が出撃し直した）
    if (c.ci !== u.ci) { u.nextCi = c.ci; setClass(u, c.ci) }
    u.alive = true; u.hp = u.maxhp; u.tshield = 0; u.pos.set(x, y, z);
    if (u.mech) { u.mech.g.visible = true; setOpacity(u.mech, 1); motionReset(u.mech) }
  }
  if (!u.alive) return;
  u.pos.set(x, y, z); u.yaw = yaw; u.pitch = pitch; u.vel.set(c.vx, c.vy, c.vz);
  const f = c.f; u.onGround = !!(f & 1); u.thrust = !!(f & 2); u.sprinting = !!(f & 4); u.dashT = (f & 8) ? .1 : 0; u.buf.stealth = (f & 32) ? 1 : 0;
}
