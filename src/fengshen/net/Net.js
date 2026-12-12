// 多人連線的傳輸層（兩種，介面相同）：
//  1. RoomTransport：在 claude.ai 上玩時，用 artifact 的 room 能力（同一個房號＝同一個 named room）。
//     只有登入 claude.ai、而且被分享到這個遊戲的人能連線（公開連結的訪客不能）。
//  2. WsTransport：自架網站時，連到隨附的伺服器（server/index.mjs，WebSocket /coop）。任何人打開網址就能連。
// 兩者都只用「每個玩家一份狀態（presence）」：自己的狀態＋事件佇列（ev）放在 presence 裡，別人收到後依序號處理。
// 這樣不需要額外的發送權限，晚加入的人也能立刻看到房主的狀態。

const MAX_BYTES = 3900; // room presence 上限 4KB（以 UTF-8 位元組計算，中文字一個 3 位元組）
const TE = new TextEncoder(), bytes = (o) => TE.encode(JSON.stringify(o)).length;

class RoomTransport {
  static async open(code) {
    const C = window.claude; if (!C || !C.use) return null;
    const room = await C.use('room'); if (!room) return null;
    const r = await room.join('fs-' + code);
    return new RoomTransport(r);
  }
  constructor(r) { this.r = r; this.kind = 'room'; this.me = null; }
  set(state) { return this.r.presence(state).catch(() => {}); }
  list() { return this.r.peers().map((p) => { if (p.isMe && p.sameTab) this.me = p.peer; return { peer: p.peer, isMe: p.isMe && p.sameTab, p: p.presence || {} }; }); }
  onChange(fn) { return this.r.onPeers(() => fn()); }
  connected() { return this.r.connected(); }
  close() { try { this.r.leave(); } catch (e) { /* ignore */ } }
}

class WsTransport {
  static open(code, url) {
    return new Promise((res) => {
      let ws; try { const endpoint = new URL(url); if (endpoint.hostname === 'shenhua-coop.a0955854038.workers.dev') endpoint.searchParams.set('room', code); ws = new WebSocket(endpoint.toString()); } catch (e) { res(null); return; }
      const t = new WsTransport(ws, code); let done = false;
      const fail = () => { if (!done) { done = true; res(null); } };
      ws.onerror = fail; setTimeout(fail, 6000);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'join', room: code }));
      ws.onmessage = (m) => { const d = JSON.parse(m.data); t.handle(d); if (d.t === 'welcome' && !done) { done = true; res(t); } };
      ws.onclose = () => { t.open = false; t.fire(); };
    });
  }
  constructor(ws, code) { this.ws = ws; this.code = code; this.kind = 'ws'; this.me = null; this.peers = new Map(); this.fns = []; this.open = true; this.mine = {}; }
  handle(d) {
    if (d.t === 'welcome') { this.me = d.id; for (const p of d.peers) this.peers.set(p.id, p.p || {}); }
    else if (d.t === 'p') this.peers.set(d.id, d.p || {});
    else if (d.t === 'leave') this.peers.delete(d.id);
    this.fire();
  }
  fire() { for (const f of this.fns) f(); }
  set(state) { this.mine = state; if (this.open && this.ws.readyState === 1) this.ws.send(JSON.stringify({ t: 'p', p: state })); }
  list() { const L = [...this.peers.entries()].filter(([id]) => id !== this.me).map(([id, p]) => ({ peer: id, isMe: false, p })); L.push({ peer: this.me, isMe: true, p: this.mine }); return L; }
  onChange(fn) { this.fns.push(fn); return () => { this.fns = this.fns.filter((f) => f !== fn); }; }
  connected() { return this.open; }
  close() { this.open = false; try { this.ws.close(); } catch (e) { /* ignore */ } }
}

// 自架伺服器的位址：?server=wss://… 指定；否則（不在 claude.ai 裡時）用目前網站的 /coop
export function wsUrl() {
  const q = new URLSearchParams(location.search).get('server'); if (q) return q;
  if (location.hostname === 'shenhua-fengshen-game.pages.dev') return 'wss://shenhua-coop.a0955854038.workers.dev/coop';
  if (location.protocol === 'http:' || location.protocol === 'https:') return location.origin.replace(/^http/, 'ws') + '/coop';
  return null;
}

// NetSession：狀態合併＋事件佇列＋去重派送
export class NetSession {
  static async open(code) {
    let t = null;
    const forceWs = new URLSearchParams(location.search).get('server');
    if (!forceWs) t = await RoomTransport.open(code).catch(() => null);
    if (!t) { const u = wsUrl(); if (u) t = await WsTransport.open(code, u); }
    return t ? new NetSession(t, code) : null;
  }
  constructor(t, code) {
    this.t = t; this.code = code; this.state = { jt: Date.now(), ev: [] }; this.seq = 0; this.out = []; this.seen = new Map(); this.handlers = {}; this.dirty = true; this.flushT = 0;
    this.unsub = t.onChange(() => { this.changed = true; });
    this.flush(true);
  }
  get kind() { return this.t.kind; }
  get me() { return this.t.me; }
  set(patch) { Object.assign(this.state, patch); this.dirty = true; }
  emit(k, d, to = null) { this.out.push({ s: ++this.seq, k, d, to, at: performance.now() }); this.dirty = true; }
  on(k, fn) { this.handlers[k] = fn; }
  // 每幀呼叫：節流送出、處理收到的事件
  update(dt, hz = 15) {
    this.flushT -= dt; if (this.dirty && this.flushT <= 0) { this.flushT = 1 / hz; this.flush(); }
    if (this.changed) { this.changed = false; this.receive(); }
  }
  flush(force) {
    const now = performance.now(); this.out = this.out.filter((e) => now - e.at < 2500).slice(-40);
    let st = { ...this.state, ev: this.out.map(({ s, k, d, to }) => (to ? { s, k, d, to } : { s, k, d })) };
    while (bytes(st) > MAX_BYTES && st.ev.length) st.ev.shift(); // 太大：先丟最舊的事件
    for (let n = 30; bytes(st) > MAX_BYTES && st.w && st.w.e && n >= 5; n -= 5) st = { ...st, w: { ...st.w, e: st.w.e.slice(0, n) } }; // 還是太大：只送離玩家最近的妖
    if (bytes(st) > MAX_BYTES && st.ui) st = { ...st, ui: { ...st.ui, d: st.ui.d ? [st.ui.d[0], String(st.ui.d[1]).slice(0, 60), st.ui.d[2]] : 0 } };
    this.t.set(st); this.dirty = false; void force;
  }
  peers() { return this.t.list(); }
  receive() {
    for (const p of this.t.list()) {
      if (p.isMe) continue; const ev = p.p.ev || [], last = this.seen.get(p.peer) || 0; let mx = last;
      for (const e of ev) { if (e.s <= last) continue; mx = Math.max(mx, e.s); if (e.to && e.to !== this.me) continue; const h = this.handlers[e.k]; if (h) try { h(e.d, p.peer, p.p); } catch (err) { console.warn('net ev', e.k, err); } }
      this.seen.set(p.peer, mx);
    }
    if (this.onPeers) this.onPeers();
  }
  close() { if (this.unsub) this.unsub(); this.t.close(); }
}
