/**
 * 英语 TTS 引擎 —— 经 /api/tts Pages Function 代理的免费音频接口，简单可靠。
 *
 * 为什么走代理（浏览器直连的两大死穴，均经生产实测确认）：
 * 1. 百度翻译 TTS 按 Referer 防盗链：Audio 元素携带站点 Referer 会被返回
 *    0 字节 HTML（MediaError code 4）；服务器端请求不带 Referer 则正常。
 * 2. 有道词典 TTS 对句子请求偶发 HTTP 500（单词正常）。
 *
 * 代理返回同源音频字节 → blob → objectURL 播放（blob 播放 100% 可靠，
 * 无 CORS/Referer/防盗链问题），响应带浏览器缓存，重复朗读零延迟。
 *
 * 降级链：百度代理 → 有道代理 → 浏览器英文语音 → 浏览器双语中文语音兜底。
 *
 * 关键正确性约束：同一时刻只播一条；任何新播放先 stopAllAudio()（代际 +1 作废
 * 旧回调）再取当前代际作为本条 seq。绝不能在取 seq 之后再 bump 代际，否则成功
 * 也会被误判为失败，导致连环重试叠加播放（重复怪声/卡顿/误报不支持朗读）。
 * 顺序队列（speakSequence）：行与行之间不 bump 代际；用户直接 speak() 会 bump
 * 并清除队列令牌，队列在下一行前检测到令牌失效立即终止。
 */

export interface SpeakOptions {
  /** 语速 0.5 ~ 1.5（默认 0.9；折算为百度 spd 1-5 参数） */
  rate?: number;
  onEnd?: () => void;
}

/* ---------------- 全局状态 ---------------- */

let currentAudio: HTMLAudioElement | null = null;
/** 代际计数：任何 stop 都 +1，使旧播放的回调全部失效 */
let generation = 0;
/** 当前活动的顺序队列令牌；用户直接 speak() 时置 null 以打断队列 */
let activeSequence: symbol | null = null;

function stopAllAudio(): void {
  generation += 1;
  activeSequence = null;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.removeAttribute('src');
    currentAudio = null;
  }
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.cancel();
  }
}

/* ---------------- 代理音频抓取 ---------------- */

/** 经 /api/tts 抓取音频并转 blob objectURL；失败/超时返回 null */
async function fetchProxiedAudio(engine: 'baidu' | 'youdao', text: string, spd: number, timeoutMs: number): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`/api/tts?engine=${engine}&spd=${spd}&text=${encodeURIComponent(text)}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('audio')) return null;
    const blob = await res.blob();
    if (blob.size < 512) return null; // 代理层错误返回的是小体积 JSON
    return URL.createObjectURL(blob);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 播放单个音频 URL（blob 或 http）。seq 为调用方代际；启动超时/媒体错误视为失败。 */
function playUrl(url: string, seq: number, startTimeoutMs: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    let audio: HTMLAudioElement;
    try {
      audio = new Audio();
      audio.preload = 'auto';
      audio.src = url;
    } catch {
      resolve(false);
      return;
    }
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(startTimer);
      if (!ok) {
        audio.pause();
        audio.removeAttribute('src');
      }
      if (currentAudio === audio) currentAudio = null;
      resolve(ok && generation === seq);
    };
    const startTimer = setTimeout(() => finish(false), startTimeoutMs);
    audio.onplaying = () => clearTimeout(startTimer);
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
    currentAudio = audio;
    audio.play().catch(() => finish(false));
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

  // 1) 百度翻译 TTS（代理抓取 8s 超时 + 播放 8s 启动超时）
  let url = await fetchProxiedAudio('baidu', text, spd, 8000);
  if (url) {
    const ok = await playUrl(url, seq, 8000);
    URL.revokeObjectURL(url);
    if (ok) { onEnd?.(); return true; }
  }
  if (generation !== seq) return false;

  // 2) 有道词典 TTS（备用）
  url = await fetchProxiedAudio('youdao', text, spd, 6000);
  if (url) {
    const ok = await playUrl(url, seq, 6000);
    URL.revokeObjectURL(url);
    if (ok) { onEnd?.(); return true; }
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

/** 顺序播放多句（播放完整对话用）：逐句等 onend 再播下一句。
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
