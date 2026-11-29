/**
 * 英语 TTS 引擎 —— 国内可直达的免费音频接口优先，简单可靠。
 *
 * 端点优先级（全部无需 Key，Audio 元素直接播放跨域音频，不加 crossOrigin）：
 * 1. 百度翻译 TTS —— 国内秒开，发音自然（首选）
 * 2. 有道词典 TTS —— 备用英文朗读
 * 3. 浏览器 speechSynthesis —— 系统语音兜底（等待异步 voices 加载）
 *
 * 关键正确性约束：同一时刻只播一条；任何新播放先 stopAllAudio()（代际 +1 作废
 * 旧回调）再取当前代际作为本条 seq —— 播放完成的 onended 用「当前代际 === seq」
 * 判定成功。绝不能在取 seq 之后再 bump 代际，否则成功也会被误判为失败，
 * 导致连环重试叠加播放（重复怪声/卡顿/误报不支持朗读）。
 *
 * 顺序队列（speakSequence）：行与行之间不 bump 代际；任何用户触发的 speak()
 * 会 bump 并清除队列令牌，队列在下一行前检测到令牌失效立即终止。
 */

export interface SpeakOptions {
  /** 语速 0.5 ~ 1.5（默认 0.9；音频端点的语速已折算进 URL 参数，勿再二次减速） */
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

/* ---------------- 音频 TTS 端点 ---------------- */

function baiduTTS(text: string, rate: number): string {
  const spd = Math.max(1, Math.min(5, Math.round(rate * 3.33)));
  return `https://fanyi.baidu.com/gettts?lan=en&text=${encodeURIComponent(text)}&spd=${spd}&source=web`;
}

function youdaoTTS(text: string): string {
  return `https://dict.youdao.com/dictvoice?type=2&audio=${encodeURIComponent(text)}`;
}

/** 播放单个音频 URL。seq 为调用方代际；启动超时/加载错误视为端点不可用。 */
function playAudioUrl(url: string, seq: number, startTimeoutMs: number): Promise<boolean> {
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
      const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
      if (voices.length === 0) { resolve(false); return; }
      const qualityOrder = ['Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Samantha', 'Alex'];
      const voice = qualityOrder.map((q) => voices.find((v) => v.name.includes(q))).find(Boolean) ?? voices[0];
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate;
      utter.voice = voice;
      utter.onend = () => resolve(generation === seq);
      utter.onerror = () => resolve(false);
      speechSynthesis.speak(utter);
    } catch {
      resolve(false);
    }
  });
}

/* ---------------- 内部：按既定代际朗读一句（三轮降级） ---------------- */

/** 不修改代际地播放一句；被打断（generation !== seq）或全部端点失败返回 false */
async function speakAt(text: string, rate: number, seq: number, onEnd?: () => void): Promise<boolean> {
  // 1) 百度翻译 TTS（国内最稳，8s 启动超时）
  if (await playAudioUrl(baiduTTS(text, rate), seq, 8000)) { onEnd?.(); return true; }
  if (generation !== seq) return false;

  // 2) 有道词典 TTS（备用，5s 启动超时）
  if (await playAudioUrl(youdaoTTS(text), seq, 5000)) { onEnd?.(); return true; }
  if (generation !== seq) return false;

  // 3) 浏览器 speechSynthesis（等待 voices 异步加载后兜底）
  if (await waitForVoices(1500)) {
    const browser = await speakBrowser(text, rate, seq);
    if (browser) { onEnd?.(); return true; }
  }
  return false;
}

/* ---------------- 对外接口 ---------------- */

/** 朗读英文文本 —— 百度 TTS 首选，有道备用，浏览器系统语音兜底 */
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
