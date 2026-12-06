// 二進位資源：data URL（單檔版內嵌）、一般 fetch、發布用 .glb.json（base64 包裝）
export function dataUrlToBuffer(url) {
  const b64 = url.slice(url.indexOf(',') + 1);
  const bin = atob(b64); const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}
export async function fetchBuffer(url) {
  if (url.startsWith('data:')) return dataUrlToBuffer(url);
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  if (url.endsWith('.json')) { const j = await r.json(); return dataUrlToBuffer(',' + j.data); }
  return r.arrayBuffer();
}
