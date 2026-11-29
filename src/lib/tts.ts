/**
 * 英语 TTS 引擎 —— 经 /api/tts Pages Function 代理的免费音频接口 + Web Audio 播放。
 *
 * 为什么走代理（浏览器直连的两大死穴，均经生产实测确认）：
 * 1. 百度翻译 TTS 按 Referer 防盗链：Audio 元素携带站点 Referer 会被返回
 *    0 字节 HTML（MediaError code 4）；服务器端请求不带 Referer 则正常。
 * 2. 有道词典 TTS 对含 !/? 标点的句子返回 HTTP 500（单词正常）。
 *
 * 为什么用 Web Audio API 而不是 HTMLAudioElement（生产实测确认）：
 * 每句新建 Audio 元素时，输出通道「关闭→重新打开」的瞬间会产生爆音/破音
 * （"信号不好"般的 click）。AudioContext 常驻一次创建、通道始终打开，
 * BufferSource 播放解码后的 PCM，首尾 60/100ms 淡入淡出消除一切边界爆音；
 * 解码结果按文本缓存，重复朗读零延迟。
 *
 * 降级链：百度代理(Web Audio) → 有道代理(Web Audio) → 浏览器英文语音 → 双语中文语音兜底。
 *
 * 关键正确性约束：同一时刻只播一条；任何新播放先 stopAllAudio()（代际 +1 作废
 * 旧回调）再取当前代际作为本条 seq。绝不能在取 seq 之后再 bump 代际，否则成功
 * 也会被误判为失败，导致连环重试叠加播放。
 * 顺序队列（speakSequence）：行与行之间不 bump 代际；用户直接 speak() 会 bump
 * 并清除队列令牌，队列在下一行前检测到令牌失效立即终止。
 */

export interface SpeakOptions {
  /** 语速 0.5 ~ 1.5（默认 0.9；折算为百度 spd 1-5 参数） */
  rate?: number;
  onEnd?: () => void;
}

/* ---------------- 全局状态 ---------------- */

/** 代际计数：任何 stop 都 +1，使旧播放的回调全部失效 */
let generation = 0;
/** 当前活动的顺序队列令牌；用户直接 speak() 时置 null 以打断队列 */
let activeSequence: symbol | null = null;
/** 当前播放中的 Web Audio 源（stop 用） */
let currentSource: AudioBufferSourceNode | null = null;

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

/* ---------------- 常驻 AudioContext 与解码缓存 ---------------- */

let audioCtx: AudioContext | null = null;
/** key: engine|spd|text → 已解码 PCM（重复朗读零解码零网络延迟） */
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

/** 经 /api/tts 抓取音频并解码为 PCM；失败/超时返回 null */
async function fetchDecoded(engine: 'baidu' | 'youdao', text: string, spd: number, timeoutMs: number): Promise<AudioBuffer | null> {
  const key = `${engine}|${spd}|${text}`;
  const hit = bufferCache.get(key);
  if (hit) return hit;

  const ctx = getCtx();
  if (!ctx) return null;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`/api/tts?engine=${engine}&spd=${spd}&text=${encodeURIComponent(text)}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('audio')) return null;
    const ab = await res.arrayBuffer();
    if (ab.byteLength < 512) return null; // 代理层错误返回的是小体积 JSON
    const decoded = await ctx.decodeAudioData(ab);
    if (bufferCache.size >= BUFFER_CACHE_MAX) {
      const first = bufferCache.keys().next().value;
      if (first !== undefined) bufferCache.delete(first);
    }
    bufferCache.set(key, decoded);
    return decoded;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Web Audio 播放解码 PCM：首尾淡入淡出消除边界爆音 */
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
      const fadeIn = Math.min(0.06, dur / 4);
      const fadeOut = Math.min(0.1, dur / 4);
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
      // 优先英文语音包；无英文包时用中文双语语音兜底（Windows 中文语音可读英文，有声胜于无声）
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

/* ---------------- 内部：按既定代际朗读一句（多级降级） ---------------- */

/** 不修改代际地播放一句；被打断（generation !== seq）或全部端点失败返回 false */
async function speakAt(text: string, rate: number, seq: number, onEnd?: () => void): Promise<boolean> {
  const spd = Math.max(1, Math.min(5, Math.round(rate * 3.33)));

  // 1) 百度翻译 TTS（代理抓取+解码 8s 超时）
  let buffer = await fetchDecoded('baidu', text, spd, 8000);
  if (buffer) {
    const ok = await playBuffer(buffer, seq, onEnd);
    if (ok) return true;
  }
  if (generation !== seq) return false;

  // 2) 有道词典 TTS（备用）
  buffer = await fetchDecoded('youdao', text, spd, 6000);
  if (buffer) {
    const ok = await playBuffer(buffer, seq, onEnd);
    if (ok) return true;
  }
  if (generation !== seq) return false;

  // 3) 浏览器 speechSynthesis（英文语音包优先，中文双语兜底）
  if (await waitForVoices(1500)) {
    const browser = await speakBrowser(text, rate, seq);
    if (browser) { onEnd?.(); return true; }
  }
  return false;
}

/* ---------------- 对外接口 ---------------- */

/** 朗读英文文本 —— 百度代理首选，有道备用，浏览器系统语音兜底 */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<boolean> {
  const clean = text.trim();
  stopAllAudio(); // 打断一切（含顺序队列）并 bump 代际
  if (!clean) { opts.onEnd?.(); return false; }
  const rate = Math.max(0.5, Math.min(1.5, opts.rate ?? 0.9));

  const seq = generation;
  const ok = await speakAt(clean, rate, seq, opts.onEnd);
  if (!ok && generation === seq) {
    // 仅在未被新请求打断时清理残留状态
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
    if (activeSequence !== token) break; // 令牌失效 → 用户打断
    const seq = generation;
    const played = await speakAt(text, rate, seq, opts.onEnd);
    if (!played && activeSequence === token) break; // 环境无法朗读 → 终止队列
    if (activeSequence !== token) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  if (activeSequence === token) activeSequence = null;
}

/** 停止所有朗读（含顺序队列） */
export function stopSpeaking(): void {
  stopAllAudio();
}
