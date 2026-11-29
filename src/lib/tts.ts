/**
 * 高质量 TTS 引擎 —— 四级降级策略，优先使用接近真人的云端语音。
 *
 * 优先级（由高到低）：
 * 1. StreamElements TTS API —— 免费、无需 Key、多自然人声（Brian/Amy/Emma 等）
 * 2. 浏览器 speechSynthesis —— 精确选择 en-US 高质量语音（Google/Microsoft Natural）
 * 3. Google Translate TTS —— 备用云端引擎
 * 4. 静默失败（UI 显示音标兜底）
 *
 * 全局音频队列：同一时刻只播一条，新请求自动打断前一条（cancel 语义）。
 */

export type TTSVoice = 'Brian' | 'Amy' | 'Emma' | 'Joanna' | 'Matthew' | 'Salli';

export interface SpeakOptions {
  /** 语速 0.5 ~ 1.5（默认 0.9，略慢以便学习者跟听） */
  rate?: number;
  /** 声音（仅 StreamElements 有效） */
  voice?: TTSVoice;
  /** 朗读结束回调 */
  onEnd?: () => void;
}

/* ---------------- 全局音频管理 ---------------- */

let currentAudio: HTMLAudioElement | null = null;

function stopAll(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.cancel();
  }
}

/* ---------------- 引擎 1：StreamElements TTS（自然人声） ---------------- */

const SE_VOICES: Record<TTSVoice, string> = {
  Brian: 'Brian',
  Amy: 'Amy',
  Emma: 'Emma',
  Joanna: 'Joanna',
  Matthew: 'Matthew',
  Salli: 'Salli',
};

async function speakStreamElements(text: string, opts: SpeakOptions): Promise<boolean> {
  const voice = SE_VOICES[opts.voice ?? 'Brian'];
  const url = `https://api.streamelements.com/kappa/v2/speech?voice=${voice}&text=${encodeURIComponent(text)}`;
  return playAudioUrl(url, opts);
}

/* ---------------- 引擎 2：浏览器 speechSynthesis（语音选择增强） ---------------- */

/** 缓存可用语音列表（voices 异步加载） */
let cachedVoices: SpeechSynthesisVoice[] = [];

function getBestEnVoice(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === 'undefined') return null;
  if (cachedVoices.length === 0) {
    cachedVoices = speechSynthesis.getVoices();
  }
  // 优先选择高质量 en-US 语音（自然度排序）
  const qualityOrder = [
    'Google US English',
    'Microsoft Aria Online',
    'Microsoft Jenny Online',
    'Microsoft Aria',
    'Microsoft Jenny',
    'Microsoft Zira',
    'Samantha',
    'Alex',
  ];
  for (const q of qualityOrder) {
    const match = cachedVoices.find((v) => v.name.includes(q));
    if (match) return match;
  }
  return cachedVoices.find((v) => v.lang.startsWith('en-US')) ??
         cachedVoices.find((v) => v.lang.startsWith('en')) ?? null;
}

function speakBrowser(text: string, opts: SpeakOptions): boolean {
  if (typeof speechSynthesis === 'undefined') return false;
  try {
    speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = opts.rate ?? 0.9;
    const voice = getBestEnVoice();
    if (voice) utter.voice = voice;
    if (opts.onEnd) utter.onend = opts.onEnd;
    speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

/* ---------------- 引擎 3：Google Translate TTS（备用） ---------------- */

async function speakGoogleTTS(text: string, opts: SpeakOptions): Promise<boolean> {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=en&client=tw-ob`;
  return playAudioUrl(url, opts);
}

/* ---------------- 音频播放工具 ---------------- */

function playAudioUrl(url: string, opts: SpeakOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    try {
      stopAll();
      const audio = new Audio(url);
      audio.crossOrigin = 'anonymous';
      audio.playbackRate = opts.rate ?? 0.9;
      currentAudio = audio;
      audio.onended = () => { currentAudio = null; opts.onEnd?.(); resolve(true); };
      audio.onerror = () => { currentAudio = null; resolve(false); };
      audio.play().catch(() => { currentAudio = null; resolve(false); });
    } catch {
      resolve(false);
    }
  });
}

/* ---------------- 语音列表监听（浏览器 voices 异步加载） ---------------- */

if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.addEventListener?.('voiceschanged', () => {
    cachedVoices = speechSynthesis.getVoices();
  });
  // 延迟复检
  setTimeout(() => { cachedVoices = speechSynthesis.getVoices(); }, 500);
}

/* ---------------- 对外接口 ---------------- */

/** 朗读英文文本（自动选择最佳可用引擎） */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<boolean> {
  stopAll();
  // 1. StreamElements（自然人声，优先）
  const se = await speakStreamElements(text, opts);
  if (se) return true;
  // 2. 浏览器 speechSynthesis（精确选择 en-US 高质量语音）
  const browser = speakBrowser(text, opts);
  if (browser) return true;
  // 3. Google Translate TTS（备用）
  const google = await speakGoogleTTS(text, opts);
  if (google) return true;
  // 4. 静默失败
  opts.onEnd?.();
  return false;
}

/** 停止所有朗读 */
export function stopSpeaking(): void {
  stopAll();
}

/** 检查是否有可用语音引擎 */
export function isSpeechAvailable(): boolean {
  if (typeof speechSynthesis !== 'undefined' && speechSynthesis.getVoices().length > 0) return true;
  return true; // StreamElements 始终可用（网络允许时）
}
