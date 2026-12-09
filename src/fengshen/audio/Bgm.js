// 背景音樂：內建曲目為程式即時合成（五聲音階、古箏撥弦、笛、鼓、低音、氛圍墊音，不需音檔）；
// 也可用 GM 編輯器上傳的自訂音樂（IndexedDB）。場景：menu 選角、village 村落／探索、battle 戰鬥、boss Boss 戰、clear 通關。
import { getMusic } from './musicStore.js';

export const BGM_CONFIG = {
  enabled: true, master: 0.5, fade: 1.2,
  // 每一關只用一首曲子（探索、戰鬥、Boss、通關都同一首）；file：可放該關自己的音檔（例：music/stage3.mp3），進那一關才下載，失敗就改用 track 的合成曲
  scenes: {
    menu: { track: 'xuanjiang', volume: 0.7, file: 'music/menu.mp3' }, sandbox: { track: 'zhangu', volume: 0.7 },
    stage1: { track: 'tianbing', volume: 0.75, file: 'music/stage1.mp3' }, stage2: { track: 'kx3', volume: 0.75, file: 'music/stage2.mp3' }, stage3: { track: 'leizhen', volume: 0.75, file: 'music/stage3.mp3' }, stage4: { track: 'shichao', volume: 0.75, file: 'music/stage4.mp3' }, stage5: { track: 'jiuwei', volume: 0.8, file: 'music/stage5.mp3' },
    stage6: { track: 'yingzhai', volume: 0.75, file: 'music/stage6.mp3' }, stage7: { track: 'jueZhen', volume: 0.75, file: 'music/stage7.mp3' }, stage8: { track: 'shabao', volume: 0.75, file: 'music/stage8.mp3' }, stage9: { track: 'jianyu', volume: 0.75, file: 'music/stage9.mp3' }, stage10: { track: 'tongtian', volume: 0.85, file: 'music/stage10.mp3' },
  },

  // 內建曲目參數：bpm 速度、root 主音（MIDI）、minor 小調五聲、density 旋律密度 0～1、drums 鼓量 0～1、zheng／flute／pad／bass 各樂器音量
  tracks: {
    guyun: { name: '古韻山村', bpm: 76, root: 62, minor: false, density: 0.55, drums: 0.15, zheng: 0.8, flute: 0.6, pad: 0.3, bass: 0.5, seed: 3 },
    zhangu: { name: '戰鼓催征', bpm: 118, root: 57, minor: true, density: 0.7, drums: 0.9, zheng: 0.7, flute: 0.35, pad: 0.2, bass: 0.7, seed: 11 },
    yaohu: { name: '妖狐魅舞', bpm: 132, root: 58, minor: true, density: 0.85, drums: 1, zheng: 0.8, flute: 0.5, pad: 0.6, bass: 0.8, seed: 29 },
    donghai: { name: '東海潮聲', bpm: 84, root: 60, minor: false, density: 0.5, drums: 0.25, zheng: 0.7, flute: 0.8, pad: 0.5, bass: 0.5, seed: 41 },
    longwei: { name: '龍威怒濤', bpm: 138, root: 55, minor: true, density: 0.8, drums: 1, zheng: 0.7, flute: 0.6, pad: 0.7, bass: 0.9, seed: 53 },
    leiming: { name: '燕山雷鳴', bpm: 92, root: 57, minor: true, density: 0.45, drums: 0.55, zheng: 0.6, flute: 0.4, pad: 0.8, bass: 0.7, seed: 67 },
    kuigu: { name: '夔鼓', bpm: 146, root: 52, minor: true, density: 0.75, drums: 1, zheng: 0.6, flute: 0.3, pad: 0.6, bass: 1, seed: 79 },
    guzhong: { name: '軒轅孤塚', bpm: 66, root: 50, minor: true, density: 0.35, drums: 0.2, zheng: 0.55, flute: 0.7, pad: 0.9, bass: 0.6, seed: 89 },
    zhiji: { name: '九首焚天', bpm: 140, root: 53, minor: true, density: 0.8, drums: 1, zheng: 0.75, flute: 0.4, pad: 0.6, bass: 0.95, seed: 97 },
    zhaoge: { name: '朝歌烽火', bpm: 104, root: 55, minor: true, density: 0.6, drums: 0.8, zheng: 0.7, flute: 0.55, pad: 0.6, bass: 0.8, seed: 103 },
    jiuwei: { name: '九尾天狐', bpm: 152, root: 58, minor: true, density: 0.9, drums: 1, zheng: 0.85, flute: 0.6, pad: 0.75, bass: 1, seed: 113 },
    jinji: { name: '金雞嶺', bpm: 88, root: 62, minor: false, density: 0.5, drums: 0.5, zheng: 0.7, flute: 0.7, pad: 0.4, bass: 0.6, seed: 127 },
    kongque: { name: '五色神光', bpm: 136, root: 57, minor: true, density: 0.8, drums: 0.95, zheng: 0.8, flute: 0.5, pad: 0.6, bass: 0.9, seed: 131 },
    shijue: { name: '十絕陣', bpm: 72, root: 49, minor: true, density: 0.4, drums: 0.4, zheng: 0.5, flute: 0.4, pad: 1, bass: 0.7, seed: 137 },
    wentaishi: { name: '太師鞭', bpm: 144, root: 52, minor: true, density: 0.8, drums: 1, zheng: 0.6, flute: 0.4, pad: 0.7, bass: 1, seed: 139 },
    huanghe: { name: '九曲黃河', bpm: 82, root: 55, minor: false, density: 0.5, drums: 0.3, zheng: 0.8, flute: 0.8, pad: 0.6, bass: 0.5, seed: 149 },
    sanxiao: { name: '三霄怒', bpm: 140, root: 58, minor: true, density: 0.85, drums: 1, zheng: 0.9, flute: 0.6, pad: 0.6, bass: 0.9, seed: 151 },
    zhuxian: { name: '誅仙陣', bpm: 96, root: 50, minor: true, density: 0.55, drums: 0.7, zheng: 0.6, flute: 0.3, pad: 0.9, bass: 0.8, seed: 157 },
    siJian: { name: '誅仙四劍', bpm: 150, root: 53, minor: true, density: 0.85, drums: 1, zheng: 0.8, flute: 0.3, pad: 0.7, bass: 1, seed: 163 },
    tianjie: { name: '天界雲海', bpm: 80, root: 64, minor: false, density: 0.5, drums: 0.3, zheng: 0.7, flute: 0.9, pad: 0.8, bass: 0.4, seed: 167 },
    tongtian: { name: '聖人之力', bpm: 156, root: 55, minor: true, density: 0.9, drums: 1, zheng: 0.9, flute: 0.6, pad: 0.85, bass: 1, seed: 173 },
    // 各關區域戰鬥曲（每關不同）
    haizhan: { name: '怒海激戰', bpm: 124, root: 60, minor: true, density: 0.7, drums: 0.85, zheng: 0.6, flute: 0.6, pad: 0.4, bass: 0.75, seed: 181 },
    leizhen: { name: '雷陣疾行', bpm: 130, root: 53, minor: true, density: 0.75, drums: 0.95, zheng: 0.7, flute: 0.3, pad: 0.5, bass: 0.85, seed: 191 },
    shichao: { name: '屍潮夜戰', bpm: 112, root: 50, minor: true, density: 0.6, drums: 0.8, zheng: 0.5, flute: 0.45, pad: 0.8, bass: 0.8, seed: 193 },
    jinjun: { name: '禁軍圍城', bpm: 126, root: 55, minor: true, density: 0.72, drums: 1, zheng: 0.75, flute: 0.4, pad: 0.45, bass: 0.85, seed: 197 },
    yingzhai: { name: '破營斬將', bpm: 120, root: 62, minor: false, density: 0.7, drums: 0.9, zheng: 0.8, flute: 0.55, pad: 0.3, bass: 0.7, seed: 199 },
    jueZhen: { name: '絕陣殺機', bpm: 116, root: 49, minor: true, density: 0.65, drums: 0.85, zheng: 0.55, flute: 0.3, pad: 0.9, bass: 0.9, seed: 211 },
    shabao: { name: '黃沙風暴', bpm: 128, root: 57, minor: true, density: 0.75, drums: 0.95, zheng: 0.85, flute: 0.65, pad: 0.4, bass: 0.75, seed: 223 },
    jianyu: { name: '萬劍天雨', bpm: 138, root: 52, minor: true, density: 0.82, drums: 1, zheng: 0.8, flute: 0.35, pad: 0.6, bass: 0.95, seed: 227 },
    tianbing: { name: '天兵決戰', bpm: 134, root: 60, minor: false, density: 0.8, drums: 1, zheng: 0.85, flute: 0.75, pad: 0.7, bass: 0.9, seed: 229 },
    xuanjiang: { name: '封神點將', bpm: 92, root: 60, minor: false, density: 0.6, drums: 0.45, zheng: 0.85, flute: 0.7, pad: 0.5, bass: 0.55, seed: 233 },
    // 各關通關曲（每關不同）
    kx2: { name: '龍宮歸寧', bpm: 100, root: 60, minor: false, density: 0.6, drums: 0.5, zheng: 0.8, flute: 0.8, pad: 0.5, bass: 0.5, seed: 239 },
    kx3: { name: '雨過天青', bpm: 96, root: 65, minor: false, density: 0.55, drums: 0.4, zheng: 0.85, flute: 0.75, pad: 0.6, bass: 0.5, seed: 241 },
    kx4: { name: '月照孤塚', bpm: 84, root: 57, minor: false, density: 0.5, drums: 0.3, zheng: 0.7, flute: 0.9, pad: 0.7, bass: 0.45, seed: 251 },
    kx5: { name: '朝歌破曉', bpm: 104, root: 62, minor: false, density: 0.65, drums: 0.6, zheng: 0.9, flute: 0.85, pad: 0.7, bass: 0.6, seed: 257 },
    kx6: { name: '孔雀西歸', bpm: 98, root: 64, minor: false, density: 0.6, drums: 0.45, zheng: 0.8, flute: 0.7, pad: 0.55, bass: 0.5, seed: 263 },
    kx7: { name: '太師安息', bpm: 80, root: 55, minor: true, density: 0.45, drums: 0.3, zheng: 0.75, flute: 0.8, pad: 0.8, bass: 0.5, seed: 269 },
    kx8: { name: '黃河清流', bpm: 94, root: 59, minor: false, density: 0.55, drums: 0.4, zheng: 0.85, flute: 0.85, pad: 0.55, bass: 0.5, seed: 271 },
    kx9: { name: '劍歸鞘鳴', bpm: 102, root: 58, minor: false, density: 0.6, drums: 0.5, zheng: 0.8, flute: 0.6, pad: 0.6, bass: 0.6, seed: 277 },
    kx10: { name: '封神榜成', bpm: 108, root: 62, minor: false, density: 0.7, drums: 0.65, zheng: 0.95, flute: 0.9, pad: 0.8, bass: 0.65, seed: 281 },
    kaixuan: { name: '凱旋', bpm: 96, root: 64, minor: false, density: 0.6, drums: 0.5, zheng: 0.6, flute: 0.8, pad: 0.4, bass: 0.6, seed: 7 },
  },
};
const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

class Synth {
  constructor(ctx, out, P) { this.ctx = ctx; this.out = out; this.P = P; this.step = 0; this.next = ctx.currentTime + 0.08; this.noise = Synth.noise(ctx); this.makePhrases(); }
  static noise(ctx) { const b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  // 4 小節樂句 A、B（AABA 結構），每 16 分音符一格；-1 為休止
  makePhrases() {
    const P = this.P, r = rng(P.seed * 7919 + 1), sc = P.minor ? MIN : MAJ;
    const make = () => { const n = []; let deg = 5 + Math.floor(r() * 3); for (let i = 0; i < 64; i++) { const strong = i % 4 === 0; if (r() < (strong ? 0.4 + P.density * 0.5 : P.density * 0.35)) { deg = Math.max(0, Math.min(11, deg + Math.floor(r() * 5) - 2)); n.push(deg); } else n.push(-1); } n[60] = -1; n[0] = n[0] < 0 ? 5 : n[0]; return n; };
    this.A = make(); this.B = make(); this.sc = sc;
    this.chords = [0, P.minor ? 3 : 4, 2, 0].map((x) => x % 5); // 低音級數
  }
  note(deg, oct = 0) { const sc = this.sc, o = Math.floor(deg / 5); return this.P.root + oct * 12 + o * 12 + sc[((deg % 5) + 5) % 5]; }
  env(t, a, d, peak) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(this.out); return g; }
  osc(type, f, t, dur, g) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); o.start(t); o.stop(t + dur + 0.05); return o; }
  zheng(m, t, v) { const g = this.env(t, 0.005, 1.4, 0.16 * v); const f = mtof(m); this.osc('triangle', f, t, 1.5, g); const g2 = this.env(t, 0.003, 0.35, 0.05 * v); this.osc('sawtooth', f * 2, t, 0.4, g2); }
  flute(m, t, dur, v) {
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * v, t + 0.08); g.gain.setValueAtTime(0.09 * v, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur); g.connect(this.out);
    const o = this.osc('sine', mtof(m), t, dur, g); const l = this.ctx.createOscillator(), lg = this.ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = mtof(m) * 0.008; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
  }
  bass(m, t, dur, v) { const g = this.env(t, 0.02, dur, 0.18 * v); this.osc('sine', mtof(m), t, dur, g); }
  pad(m, t, dur, v) { for (const det of [-6, 6]) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.025 * v, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur); const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; g.connect(f); f.connect(this.out); const o = this.osc('sawtooth', mtof(m), t, dur, g); o.detune.value = det; } }
  drum(kind, t, v) {
    const c = this.ctx;
    if (kind === 'kick' || kind === 'tom') { const g = this.env(t, 0.002, kind === 'kick' ? 0.35 : 0.22, (kind === 'kick' ? 0.5 : 0.28) * v); const o = c.createOscillator(); o.frequency.setValueAtTime(kind === 'kick' ? 110 : 190, t); o.frequency.exponentialRampToValueAtTime(kind === 'kick' ? 38 : 90, t + 0.25); o.connect(g); o.start(t); o.stop(t + 0.4); }
    else { const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = kind === 'snare' ? 1800 : 7000; const g = this.env(t, 0.001, kind === 'snare' ? 0.16 : 0.05, (kind === 'snare' ? 0.22 : 0.08) * v); s.connect(f); f.connect(g); s.start(t); s.stop(t + 0.2); }
  }
  // 排程：每次往前排 0.3 秒
  schedule() {
    const P = this.P, spb = 60 / P.bpm / 4; // 每格秒數（16 分音符）
    while (this.next < this.ctx.currentTime + 0.3) {
      const t = this.next, i = this.step, bar = Math.floor(i / 16) % 16, pos = i % 64, phrase = (bar >> 2) === 2 ? this.B : this.A, s16 = i % 16;
      const deg = phrase[pos];
      if (deg >= 0 && P.zheng > 0) this.zheng(this.note(deg, 0), t, P.zheng);
      if (P.zheng > 0 && P.density > 0.5 && s16 % 2 === 1 && (i * 7) % 5 === 0) this.zheng(this.note(this.chords[bar % 4] + 2 * ((i >> 1) % 3), -1), t, P.zheng * 0.5); // 琶音
      if (P.flute > 0 && s16 % 8 === 0 && (bar % 2 === 0 || P.density > 0.7)) { const d = phrase[(pos + 4) % 64]; if (d >= 0) this.flute(this.note(d, 1), t, spb * 7, P.flute); }
      if (P.bass > 0 && (s16 === 0 || (P.drums > 0.6 && s16 % 4 === 0))) this.bass(this.note(this.chords[bar % 4], -2), t, spb * (s16 === 0 ? 8 : 3), P.bass);
      if (P.pad > 0 && s16 === 0 && bar % 2 === 0) this.pad(this.note(this.chords[bar % 4], -1), t, spb * 32, P.pad);
      if (P.drums > 0) {
        const D = P.drums;
        if (s16 === 0 || (D > 0.6 && s16 === 8) || (D > 0.85 && s16 === 10)) this.drum('kick', t, D);
        if (D > 0.4 && (s16 === 4 || s16 === 12)) this.drum('snare', t, D);
        if (D > 0.7 && s16 % 2 === 0) this.drum('hat', t, D * 0.6);
        if (D > 0.5 && bar % 4 === 3 && s16 >= 12) this.drum('tom', t, D);
        if (D <= 0.4 && s16 === 0 && bar % 2 === 0) this.drum('tom', t, 0.5);
      }
      this.next += spb; this.step++;
    }
  }
}

class BgmPlayer {
  constructor() { this.ctx = null; this.cur = null; this.scene = null; this.ready = false; this.wantScene = null; }
  ensure() {
    if (this.ctx) return this.ctx; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); this.applyVolume();
    this.timer = setInterval(() => { if (this.cur && this.cur.synth) this.cur.synth.schedule(); }, 60);
    return this.ctx;
  }
  // 瀏覽器規定要使用者互動後才能出聲
  // 串流播放（開場主題曲）：用 <audio> 邊下載邊播，不必等整首下載完；換到別的場景時淡出
  playStream(scene) {
    const f = this.sceneFile(scene); if (!f) return Promise.resolve(false);
    const pre = window.__themeAudio; window.__themeAudio = null; // index.html 最前面已經開始串流的主題曲就直接接手
    const el = pre && scene === 'menu' ? pre : new Audio(f); el.loop = true; el.preload = 'auto'; this.stream = { el, scene, vol: (BGM_CONFIG.scenes[scene] || {}).volume || 0.7 }; this.scene = scene; this.wantScene = scene; this.applyVolume();
    if (!BGM_CONFIG.enabled) { el.pause(); return Promise.resolve(true); }
    const p = el.paused ? el.play() : null; return p ? p.then(() => true, () => false) : Promise.resolve(true);
  }
  resumeStream() { const S = this.stream; return S && S.el.paused ? S.el.play().then(() => true, () => false) : Promise.resolve(!!S); }
  stopStream() { const S = this.stream; if (!S) return; this.stream = null; const el = S.el, v0 = el.volume, t0 = performance.now(), f = (BGM_CONFIG.fade || 1) * 1000; const id = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / f); el.volume = v0 * (1 - k); if (k >= 1) { clearInterval(id); el.pause(); el.src = ''; } }, 50); }
  unlock() { const c = this.ensure(); if (c && c.state === 'suspended') c.resume(); this.resumeStream(); if (!this.ready) { this.ready = true; if (this.wantScene) { const s = this.wantScene; this.scene = null; this.play(s); } } }
  bindUnlock() { const f = () => this.unlock(); addEventListener('pointerdown', f); addEventListener('keydown', f); }
  applyVolume() { if (this.master) this.master.gain.value = BGM_CONFIG.enabled ? BGM_CONFIG.master : 0; if (this.stream) this.stream.el.volume = Math.max(0, Math.min(1, BGM_CONFIG.enabled ? BGM_CONFIG.master * this.stream.vol : 0)); }
  play(scene, force) {
    this.wantScene = scene; if (this.stream) { if (this.stream.scene === scene && !force) { this.scene = scene; return; } this.stopStream(); } // 串流中的主題曲：同場景就繼續播
    if (!this.ready) return; if (!force && this.scene === scene) return; this.scene = scene;
    const S = BGM_CONFIG.scenes[scene] || { track: 'none', volume: 0 }; this.start(S.file ? 'file:' + S.file : S.track, S.volume, S.track);
  }
  refresh() { this.applyVolume(); if (this.scene) this.play(this.scene, true); }
  stop() { this.scene = null; this.fadeOut(); }
  fadeOut() { const c = this.cur; if (!c) return; this.cur = null; const t = this.ctx.currentTime, f = BGM_CONFIG.fade || 1; c.gain.gain.cancelScheduledValues(t); c.gain.gain.setValueAtTime(c.gain.gain.value, t); c.gain.gain.linearRampToValueAtTime(0.0001, t + f); setTimeout(() => { try { c.src && c.src.stop(); } catch (e) { /* */ } c.gain.disconnect(); }, f * 1000 + 300); c.synth = null; }
  // 下載並解碼音檔（快取；開場讀取畫面會先呼叫，進關就不用再等）
  fileBuf(url) {
    const ctx = this.ensure(); if (!ctx) return Promise.reject(new Error('no audio')); this.files = this.files || {};
    if (!this.files[url]) { this.files[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((ab) => ctx.decodeAudioData(ab)); this.files[url].catch(() => { delete this.files[url]; }); }
    return this.files[url];
  }
  sceneFile(scene) { const S = BGM_CONFIG.scenes[scene]; return S && S.file || null; }
  async start(track, volume = 0.7, fallback = null) {
    const ctx = this.ensure(); if (!ctx) return; this.fadeOut();
    if (!track || track === 'none') return;
    const gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, ctx.currentTime); gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + (BGM_CONFIG.fade || 1)); gain.connect(this.master);
    const cur = { track, gain }; this.cur = cur;
    if (track.startsWith('file:')) { // 該關自己的音檔：第一次進這關才下載，之後用快取
      try {
        const buf = await this.fileBuf(track.slice(5));
        if (this.cur !== cur) return; const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); src.start(); cur.src = src; return;
      } catch (e) { console.warn('關卡音樂下載失敗，改用合成曲', e && e.message); if (this.cur !== cur) return; track = fallback || 'none'; if (track === 'none') return; }
    }
    if (track.startsWith('custom:')) {
      try {
        const rec = await getMusic(track.slice(7)); if (!rec || this.cur !== cur) return;
        const buf = await ctx.decodeAudioData(await rec.blob.arrayBuffer()); if (this.cur !== cur) return;
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); src.start(); cur.src = src;
      } catch (e) { console.warn('自訂音樂播放失敗', e && e.message); }
      return;
    }
    const P = BGM_CONFIG.tracks[track]; if (!P) return; cur.synth = new Synth(ctx, gain, P); cur.synth.schedule();
  }
}
export const Bgm = new BgmPlayer();
