// js / css / models をコミットするとき、ASSET_VER（js/config.js と index.html の ?v=）を自動で上げる（.githooks/pre-commit から実行）
const { execSync } = require('child_process'), fs = require('fs');
const sh = c => execSync(c, { encoding: 'utf8' }).trim();
const staged = sh('git diff --cached --name-only').split('\n').filter(Boolean);
if (!staged.some(f => /^(js|css|models)\//.test(f))) process.exit(0);          // 対象外の変更だけなら何もしない
const cfg = fs.readFileSync('js/config.js', 'utf8'), m = cfg.match(/ASSET_VER = '(\w+)'/);
if (!m) { console.error('js/config.js に ASSET_VER が見つかりません'); process.exit(1) }
const old = m[1];
let prev = ''; try { prev = (sh('git show HEAD:js/config.js').match(/ASSET_VER = '(\w+)'/) || [])[1] || '' } catch (e) {}
if (old !== prev) process.exit(0);                                              // すでに手で上げてある
const dirty = sh('git diff --name-only -- js/config.js index.html');
if (dirty) { console.error('js/config.js か index.html に未ステージの変更があります。先に add するか退避してから、もう一度コミットしてください（ASSET_VER を自動で上げられません）'); process.exit(1) }
const d = new Date(), p = n => String(n).padStart(2, '0');
let nv = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}`;
if (nv === old) nv += 'x';
for (const f of ['js/config.js', 'index.html']) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split(old).join(nv));
sh('git add js/config.js index.html');
console.log(`ASSET_VER を自動で上げました：${old} → ${nv}`);
