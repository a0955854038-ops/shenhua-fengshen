// 神話封神：Cloudflare Pages 的伺服器端程式（_worker.js，進階模式）
// ・/api/ping   遊戲每 30 秒、進關、過關、離開時送來（匿名 ID，不收個人資料），寫進 D1 資料庫
// ・/api/stats  後台統計（/stats.html 用），要帶管理密碼 ?key=
// ・其他網址照常回傳遊戲檔案（env.ASSETS）
// 需要在 Cloudflare Pages 專案設定：
//   1. 綁定 D1 資料庫，變數名稱 DB（Settings → Bindings → D1 database）
//   2. 環境變數 ADMIN_KEY＝後台密碼（Settings → Variables and Secrets，選 Secret）
// 資料表第一次呼叫時自動建立。沒綁 DB 時遊戲照常運作，統計只是不記錄。

const ACTIVE_GAP = 45; // 兩次心跳相隔超過這麼久（秒）只算 45 秒（手機切到背景、電腦睡眠不算遊玩時間）
const ONLINE_WINDOW = 75; // 最後一次心跳在這麼多秒內＝在線
const TZ = 8 * 3600; // 依台灣時間分日

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS sess (sid TEXT PRIMARY KEY, uid TEXT, t0 INTEGER, t1 INTEGER, act INTEGER DEFAULT 0, soul TEXT, stage TEXT, mobile INTEGER, coop INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS visit (vid TEXT PRIMARY KEY, sid TEXT, uid TEXT, stage TEXT, soul TEXT, t0 INTEGER, t1 INTEGER, act INTEGER DEFAULT 0, deaths INTEGER DEFAULT 0, result TEXT)`,
  `CREATE INDEX IF NOT EXISTS sess_t1 ON sess(t1)`, `CREATE INDEX IF NOT EXISTS sess_t0 ON sess(t0)`,
  `CREATE INDEX IF NOT EXISTS visit_t0 ON visit(t0)`, `CREATE INDEX IF NOT EXISTS visit_stage ON visit(stage)`,
];
let schemaReady = false;
async function ensureSchema(db) { if (schemaReady) return; await db.batch(SCHEMA.map((q) => db.prepare(q))); schemaReady = true; }

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const id = (v) => (typeof v === 'string' && /^[a-z0-9]{6,40}$/i.test(v) ? v : null);
const word = (v) => (typeof v === 'string' && /^[a-z0-9_]{1,24}$/i.test(v) ? v : null);

async function ping(req, env) {
  if (!env.DB) return json({ ok: false, reason: 'no-db' }); // 還沒綁資料庫：安靜略過
  let b; try { b = await req.json(); } catch { return json({ ok: false }, 400); }
  const sid = id(b.sid), uid = id(b.uid); if (!sid || !uid) return json({ ok: false }, 400);
  const now = Math.floor(Date.now() / 1000), soul = word(b.soul), stage = word(b.stage), vid = id(b.vid);
  const result = ['clear', 'fail', 'leave'].includes(b.result) ? b.result : null, death = b.ev === 'death' ? 1 : 0;
  await ensureSchema(env.DB);
  const q = [env.DB.prepare(`INSERT INTO sess (sid, uid, t0, t1, act, soul, stage, mobile, coop) VALUES (?1, ?2, ?3, ?3, 0, ?4, ?5, ?6, ?7)
      ON CONFLICT(sid) DO UPDATE SET act = act + MIN(MAX(?3 - t1, 0), ${ACTIVE_GAP}), t1 = ?3, soul = COALESCE(?4, soul), stage = ?5, coop = MAX(coop, ?7)`)
    .bind(sid, uid, now, soul, stage, b.mobile ? 1 : 0, b.coop ? 1 : 0)];
  if (vid && stage) q.push(env.DB.prepare(`INSERT INTO visit (vid, sid, uid, stage, soul, t0, t1, act, deaths, result) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, 0, ?7, ?8)
      ON CONFLICT(vid) DO UPDATE SET act = act + MIN(MAX(?6 - t1, 0), ${ACTIVE_GAP}), t1 = ?6, deaths = deaths + ?7, result = COALESCE(result, ?8)`)
    .bind(vid, sid, uid, stage, soul, now, death, result));
  await env.DB.batch(q);
  return json({ ok: true });
}

async function stats(req, env) {
  const u = new URL(req.url);
  if (!env.ADMIN_KEY) return json({ ok: false, reason: '還沒設定 ADMIN_KEY（Pages 專案的環境變數）' }, 403);
  if (u.searchParams.get('key') !== env.ADMIN_KEY) return json({ ok: false, reason: '密碼錯誤' }, 403);
  if (!env.DB) return json({ ok: false, reason: '還沒綁定 D1 資料庫（變數名稱要叫 DB）' }, 500);
  await ensureSchema(env.DB);
  const now = Math.floor(Date.now() / 1000), days = Math.min(90, Math.max(1, +u.searchParams.get('days') || 7));
  const today0 = Math.floor((now + TZ) / 86400) * 86400 - TZ, since = today0 - (days - 1) * 86400;
  const one = async (q, ...a) => (await env.DB.prepare(q).bind(...a).first()) || {};
  const all = async (q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results || [];
  const [online, onlineBy, tot, today, daily, stages, souls, hours, devices] = await Promise.all([
    one(`SELECT COUNT(*) n, COUNT(DISTINCT uid) u FROM sess WHERE t1 >= ?1`, now - ONLINE_WINDOW),
    all(`SELECT COALESCE(stage, 'menu') stage, COUNT(*) n FROM sess WHERE t1 >= ?1 GROUP BY 1 ORDER BY 2 DESC`, now - ONLINE_WINDOW),
    one(`SELECT COUNT(DISTINCT uid) players, COUNT(*) sessions, SUM(act) act, AVG(act) avgAct FROM sess WHERE t1 >= ?1`, since),
    one(`SELECT COUNT(DISTINCT uid) players, COUNT(*) sessions, SUM(act) act FROM sess WHERE t1 >= ?1`, today0),
    all(`SELECT (t0 + ${TZ}) / 86400 d, COUNT(DISTINCT uid) players, COUNT(*) sessions, SUM(act) act FROM sess WHERE t0 >= ?1 GROUP BY 1 ORDER BY 1`, since),
    all(`SELECT stage, COUNT(DISTINCT uid) players, COUNT(*) visits, SUM(act) act, AVG(act) avgAct, SUM(deaths) deaths,
         SUM(result = 'clear') clears, SUM(result = 'fail') fails, SUM(result = 'leave') leaves, COUNT(DISTINCT CASE WHEN result = 'clear' THEN uid END) clearPlayers
         FROM visit WHERE t0 >= ?1 GROUP BY stage`, since),
    all(`SELECT COALESCE(soul, '?') soul, COUNT(*) visits, SUM(act) act FROM visit WHERE t0 >= ?1 GROUP BY 1 ORDER BY 3 DESC`, since),
    all(`SELECT t0, t1 FROM sess WHERE t1 >= ?1 AND t0 <= ?2`, now - 86400, now),
    one(`SELECT SUM(mobile) mobile, COUNT(*) n, SUM(coop) coop FROM sess WHERE t1 >= ?1`, since),
  ]);
  // 最近 24 小時每小時有多少人在玩（那一小時內有在線的連線數）
  const h0 = Math.floor(now / 3600) * 3600 - 23 * 3600, hourly = [];
  for (let i = 0; i < 24; i++) { const a = h0 + i * 3600, b = a + 3600; hourly.push({ t: a, n: hours.filter((s) => s.t0 < b && s.t1 >= a).length }); }
  return json({ ok: true, now, days, since, online: { sessions: online.n || 0, players: online.u || 0, byStage: onlineBy }, total: tot, today, daily: daily.map((r) => ({ ...r, d: r.d * 86400 - TZ })), stages, souls, hourly, devices });
}

export default {
  async fetch(req, env, ctx) {
    const p = new URL(req.url).pathname;
    try {
      if (p === '/api/ping' && req.method === 'POST') return await ping(req, env);
      if (p === '/api/stats') return await stats(req, env);
    } catch (e) { return json({ ok: false, reason: String(e && e.message || e) }, 500); }
    return env.ASSETS.fetch(req);
  },
};
