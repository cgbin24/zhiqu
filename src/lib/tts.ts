/**
 * 英语 TTS 引擎 —— 经 /api/tts Pages Function 代理的多引擎音频 + Web Audio 播放。
 *
 * 破音根因（生产实测确认）：百度对多词句子只提供 24kbps/16kHz 低码率 MP3，
 * 编解码伪音产生"信号不好"式破音（单词才有 128kbps 高音质）；有道句子请求
 * 常 500。因此代理提供按音质排序的多引擎，服务器端从 CF 边缘请求：
 *
 * 1. se      StreamElements（Amazon Polly 人声 Brian）——最自然，句内停顿保留
 * 2. google  Google Translate TTS —— 音质良好（客户端直连被墙也无妨，走代理）
 * 3. baidu   百度翻译 TTS —— 句子 24kbps，仅回退
 * 4. youdao  有道词典 TTS —— 常 500，末位回退
 * 5. 浏览器 speechSynthesis —— 最终兜底（英文语音包优先，中文双语次之）
 *
 * 首次成功的引擎会被记忆，后续优先使用（避免反复失败等待）。
 *
 * 播放用常驻 AudioContext（通道永不开关，消除 Audio 元素的开关爆音）+
 * 音频清洗：去直流偏移、裁剪首尾静音、首尾淡入淡出，边界零爆音；
 * 清洗后的 PCM 按文本缓存（上限 80 条），重复朗读零网络零解码延迟。
 *
 * 关键正确性约束：同一时刻只播一条；任何新播放先 stopAllAudio()（代际 +1 作废
 * 旧回调）再取当前代际作为本条 seq。顺序队列行间不 bump 代际；用户直接 speak()
 * 会 bump 并清除队列令牌，队列在下一行前检测到令牌失效立即终止。
 */

export interface SpeakOptions {
  /** 语速 0.5 ~ 1.5（默认 0.9；折算为百度/Google 的速度参数） */
  rate?: number;
  onEnd?: () => void;
}

type TtsEngine = 'se' | 'google' | 'baidu' | 'youdao';
const ENGINE_ORDER: TtsEngine[] = ['se', 'google', 'baidu', 'youdao'];
/** 引擎抓取超时（ms） */
const ENGINE_TIMEOUT: Record<TtsEngine, number> = { se: 8000, google: 7000, baidu: 8000, youdao: 6000 };

/* ---------------- 全局状态 ---------------- */

let generation = 0;
let activeSequence: symbol | null = null;
let currentSource: AudioBufferSourceNode | null = null;
/** 记忆首个成功的引擎，后续优先尝试 */
let preferredEngine: TtsEngine | null = null;

function stopAllAudio(): void {
  generation += 1;
  activeSequence = null;
  if (currentSource) {
    try { currentSource.onended = null; currentSource.stop(); } catch { /* 已停止 */ }
    currentSource = null;
  }
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.cancel();
  }
}

/* ---------------- 常驻 AudioContext、清洗与缓存 ---------------- */

let audioCtx: AudioContext | null = null;
/** key: engine|spd|text → 清洗后的 PCM（重复朗读零延迟） */
const bufferCache = new Map<string, AudioBuffer>();
const BUFFER_CACHE_MAX = 80;

function getCtx(): AudioContext | null {
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

/** 音频清洗：去直流偏移 + 裁剪首尾静音（头留 12ms / 尾留 150ms 自然衰减） */
function cleanBuffer(buf: AudioBuffer): AudioBuffer {
  try {
    const ctx = getCtx();
    if (!ctx) return buf;
    const sr = buf.sampleRate;
    const src = buf.getChannelData(0);
    const threshold = 0.012;
    // 去直流偏移（直流偏移会让起播/收尾产生咔哒声）
    let mean = 0;
    for (let i = 0; i < src.length; i++) mean += src[i];
    mean /= src.length;
    // 找语音起点（连续 10ms 高于阈值）
    const sustain = Math.round(sr * 0.01);
    let head = 0;
    for (let i = 0; i < src.length - sustain; i++) {
      if (Math.abs(src[i] - mean) > threshold) {
        let ok = true;
        for (let j = 1; j < sustain; j++) { if (Math.abs(src[i + j] - mean) <= threshold) { ok = false; break; } }
        if (ok) { head = i; break; }
      }
    }
    // 找语音终点
    let tail = src.length;
    for (let i = src.length - 1; i > sustain; i--) {
      if (Math.abs(src[i] - mean) > threshold) { tail = i + 1; break; }
    }
    const padHead = Math.round(sr * 0.012);
    const padTail = Math.round(sr * 0.15);
    const start = Math.max(0, head - padHead);
    const end = Math.min(src.length, tail + padTail);
    const len = end - start;
    if (len < sr * 0.2) return buf; // 清洗结果过短（异常音频）→ 保留原样
    const out = ctx.createBuffer(1, len, sr);
    const dst = out.getChannelData(0);
    for (let i = 0; i < len; i++) dst[i] = src[start + i] - mean;
    // 峰值过高时温和压限（防削波爆音）
    let peak = 0;
    for (let i = 0; i < len; i++) { const a = Math.abs(dst[i]); if (a > peak) peak = a; }
    if (peak > 0.97) {
      const g = 0.9 / peak;
      for (let i = 0; i < len; i++) dst[i] *= g;
    }
    return out;
  } catch {
    return buf;
  }
}

/** 经 /api/tts 抓取音频 → 解码 → 清洗 → 缓存；失败/超时返回 null */
async function fetchDecoded(engine: TtsEngine, text: string, spd: number): Promise<AudioBuffer | null> {
  const key = `${engine}|${spd}|${text}`;
  const hit = bufferCache.get(key);
  if (hit) return hit;

  const ctx = getCtx();
  if (!ctx) return null;

  // 有道不支持标点（500），去掉标点保留空格
  const urlText = engine === 'youdao'
    ? text.replace(/[.,!?;:'"()—–]/g, ' ').replace(/\s+/g, ' ').trim()
    : text;
  if (!urlText) return null;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ENGINE_TIMEOUT[engine]);
  try {
    const res = await fetch(`/api/tts?engine=${engine}&spd=${spd}&text=${encodeURIComponent(urlText)}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('audio')) return null;
    const ab = await res.arrayBuffer();
    if (ab.byteLength < 512) return null;
    const decoded = await ctx.decodeAudioData(ab);
    const cleaned = cleanBuffer(decoded);
    if (bufferCache.size >= BUFFER_CACHE_MAX) {
      const first = bufferCache.keys().next().value;
      if (first !== undefined) bufferCache.delete(first);
    }
    bufferCache.set(key, cleaned);
    return cleaned;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Web Audio 播放清洗后的 PCM：首尾淡入淡出消除边界爆音 */
function playBuffer(buffer: AudioBuffer, seq: number, onEnd?: () => void): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const ctx = getCtx();
    if (!ctx) { resolve(false); return; }
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      const t0 = ctx.currentTime + 0.02;
      const dur = buffer.duration;
      const fadeIn = Math.min(0.015, dur / 8);
      const fadeOut = Math.min(0.05, dur / 6);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(1, t0 + fadeIn);
      gain.gain.setValueAtTime(1, t0 + dur - fadeOut);
      gain.gain.linearRampToValueAtTime(0, t0 + dur);
      src.connect(gain);
      gain.connect(ctx.destination);
      currentSource = src;
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (currentSource === src) currentSource = null;
        const done = ok && generation === seq;
        if (done) onEnd?.();
        resolve(done);
      };
      src.onended = () => finish(true);
      src.start(t0);
      // 淡出收尾时刻兜底（onended 偶发不触发时）
      setTimeout(() => finish(true), (t0 - ctx.currentTime + dur) * 1000 + 400);
    } catch {
      resolve(false);
    }
  });
}

/* ---------------- 浏览器 speechSynthesis 兜底 ---------------- */

function waitForVoices(timeout = 1500): Promise<boolean> {
  if (typeof speechSynthesis === 'undefined') return Promise.resolve(false);
  if (speechSynthesis.getVoices().length > 0) return Promise.resolve(true);
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      speechSynthesis.removeEventListener('voiceschanged', handler);
      resolve(speechSynthesis.getVoices().length > 0);
    }, timeout);
    const handler = () => {
      clearTimeout(timer);
      speechSynthesis.removeEventListener('voiceschanged', handler);
      resolve(speechSynthesis.getVoices().length > 0);
    };
    speechSynthesis.addEventListener('voiceschanged', handler);
  });
}

function speakBrowser(text: string, rate: number, seq: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (typeof speechSynthesis === 'undefined') { resolve(false); return; }
    try {
      const voices = speechSynthesis.getVoices();
      if (voices.length === 0) { resolve(false); return; }
      const en = voices.filter((v) => v.lang.startsWith('en'));
      const qualityOrder = ['Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Samantha', 'Alex'];
      const voice = qualityOrder.map((q) => en.find((v) => v.name.includes(q))).find(Boolean)
        ?? en[0]
        ?? voices.find((v) => v.lang.startsWith('zh'))
        ?? null;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = voice && voice.lang.startsWith('en') ? 'en-US' : (voice?.lang ?? 'en-US');
      utter.rate = rate;
      if (voice) utter.voice = voice;
      utter.onend = () => resolve(generation === seq);
      utter.onerror = () => resolve(false);
      speechSynthesis.speak(utter);
    } catch {
      resolve(false);
    }
  });
}

/* ---------------- 内部：按既定代际朗读一句（按音质降级） ---------------- */

async function speakAt(text: string, rate: number, seq: number, onEnd?: () => void): Promise<boolean> {
  const spd = Math.max(1, Math.min(5, Math.round(rate * 3.33)));

  const order: TtsEngine[] = [...ENGINE_ORDER];
  if (preferredEngine) {
    const idx = order.indexOf(preferredEngine);
    if (idx > 0) order.splice(0, 0, order.splice(idx, 1)[0]);
  }
  for (const engine of order) {
    const buffer = await fetchDecoded(engine, text, spd);
    if (buffer) {
      const ok = await playBuffer(buffer, seq, onEnd);
      if (ok) { preferredEngine = engine; return true; }
    }
    if (generation !== seq) return false;
  }

  // 全部音频引擎失败 → 浏览器语音兜底
  if (await waitForVoices(1500)) {
    const browser = await speakBrowser(text, rate, seq);
    if (browser) { onEnd?.(); return true; }
  }
  return false;
}

/* ---------------- 对外接口 ---------------- */

/** 朗读英文文本 —— Polly 人声首选，Google/百度/有道回退，浏览器兜底 */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<boolean> {
  const clean = text.trim();
  stopAllAudio();
  if (!clean) { opts.onEnd?.(); return false; }
  const rate = Math.max(0.5, Math.min(1.5, opts.rate ?? 0.9));

  const seq = generation;
  const ok = await speakAt(clean, rate, seq, opts.onEnd);
  if (!ok && generation === seq) {
    stopAllAudio();
  }
  return ok;
}

/** 顺序播放多句（播放完整对话/文章用）：逐句等 onend 再播下一句。
 *  期间任何用户触发的 speak()/stopSpeaking() 会令队列立即终止；
 *  某一句所有端点都失败时整体终止（避免长时间空等）。 */
export async function speakSequence(texts: string[], opts: SpeakOptions = {}): Promise<void> {
  const cleanTexts = texts.map((t) => t.trim()).filter(Boolean);
  stopAllAudio();
  const token = Symbol('sequence');
  activeSequence = token;
  const rate = Math.max(0.5, Math.min(1.5, opts.rate ?? 0.9));

  for (const text of cleanTexts) {
    if (activeSequence !== token) break;
    const seq = generation;
    const played = await speakAt(text, rate, seq, opts.onEnd);
    if (!played && activeSequence === token) break;
    if (activeSequence !== token) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  if (activeSequence === token) activeSequence = null;
}

/** 停止所有朗读（含顺序队列） */
export function stopSpeaking(): void {
  stopAllAudio();
}
