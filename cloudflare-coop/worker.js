export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return new Response('ok');
    if (url.pathname !== '/coop') return new Response('Not found', { status: 404 });
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('WebSocket required', { status: 426 });
    const room = (url.searchParams.get('room') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
    if (!room) return new Response('Room required', { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request);
  }
};

export class GameRoom {
  constructor(ctx) { this.ctx = ctx; }
  fetch() {
    if (this.ctx.getWebSockets().length >= 8) return new Response('Room full', { status: 429 });
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    server.serializeAttachment({ id: crypto.randomUUID(), joined: false, p: {} });
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  send(ws, data) { try { ws.send(JSON.stringify(data)); } catch {} }
  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > 65536) { ws.close(1009, 'Message too large'); return; }
    let m; try { m = JSON.parse(raw); } catch { return; }
    const me = ws.deserializeAttachment();
    if (!me || !m || typeof m !== 'object') return;
    const all = this.ctx.getWebSockets();
    if (m.t === 'join' && !me.joined) {
      const peers = all.filter(other => other !== ws).map(other => other.deserializeAttachment()).filter(p => p && p.joined).map(p => ({ id: p.id, p: p.p }));
      me.joined = true; ws.serializeAttachment(me);
      this.send(ws, { t: 'welcome', id: me.id, peers });
    } else if (m.t === 'p' && me.joined && m.p && typeof m.p === 'object' && !Array.isArray(m.p)) {
      me.p = m.p; ws.serializeAttachment(me);
      for (const other of all) { const peer = other.deserializeAttachment(); if (other !== ws && peer && peer.joined) this.send(other, { t: 'p', id: me.id, p: me.p }); }
    }
  }
  webSocketClose(ws, code) {
    const me = ws.deserializeAttachment();
    if (me && me.joined) for (const other of this.ctx.getWebSockets()) { const peer = other.deserializeAttachment(); if (other !== ws && peer && peer.joined) this.send(other, { t: 'leave', id: me.id }); }
    try { if (code !== 1006) ws.close(code, 'closed'); } catch {}
  }
  webSocketError(ws) { try { ws.close(1011, 'error'); } catch {} }
}
