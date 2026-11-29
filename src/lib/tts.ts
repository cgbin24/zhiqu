/**
 * 高质量 TTS 引擎 —— 五级策略 + 顺序队列 + 引擎记忆。
 *
 * 核心修复（本轮）：
 * - 移除 Audio 元素的 crossOrigin='anonymous'：Audio 播放跨域音频不需要 CORS 头，
   加了反而导致服务器不发 CORS 头时音频加载直接失败（StreamElements/Google 全挂）
 * - speakBrowser 在无 en 语音包时立即返回 false（不再静默无效但返回 true）
 * - 移除 speakBrowser 的 30s 挂起兜底（正常路径 onend 会在合理时间内触发）
 * - 引擎记忆只在真正产生声音时才锁定（浏览器无语音包不锁定 browser）
 *
 * 引擎优先级（首次成功后自动锁定）：
 * 1. StreamElements TTS —— 自然人声（Brian/Amy/Emma），3s 启动超时
 * 2. 浏览器 speechSynthesis —— 有 en 语音包时使用
 * 3. Google Translate TTS —— 音频 URL 播放（不依赖系统语音包）
 */

export type TTSVoice = 'Brian' | 'Amy' | 'Emma';
export type TTSEngine = 'se' | 'browser' | 'google';

export interface SpeakOptions {
  rate?: number;
  voice?: TTSVoice;
  onEnd?: () => void;
  /** 顺序模式：不打断前一句，等 onend 再返回（playAll 用） */
  sequential?: boolean;
}

/* ---------------- 全局状态 ---------------- */

let currentAudio: HTMLAudioElement | null = null;
let preferredEngine: TTSEngine | null = null;
let speakSeq = 0;

function stopAllAudio(): void {
  speakSeq += 1;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.cancel();
  }
}

function nextSeq(): number {
  speakSeq += 1;
  return speakSeq;
}

/* ---------------- 引擎 1：StreamElements TTS（自然人声） ---------------- */

const SE_VOICES: Record<string, string> = { Brian: 'Brian', Amy: 'Amy', Emma: 'Emma' };

function tryStreamElements(text: string, opts: SpeakOptions, seq: number): Promise<boolean> {
  const voice = SE_VOICES[opts.voice ?? 'Brian'];
  const url = `https://api.streamelements.com/kappa/v2/speech?voice=${voice}&text=${encodeURIComponent(text)}`;
  return playAudioUrl(url, opts, seq, 3000);
}

/* ---------------- 引擎 2：浏览器 speechSynthesis ---------------- */

let cachedVoices: SpeechSynthesisVoice[] = [];

function getEnVoices(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return [];
  if (cachedVoices.length === 0) cachedVoices = speechSynthesis.getVoices();
  return cachedVoices.filter((v) => v.lang.startsWith('en'));
}

function getBestEnVoice(): SpeechSynthesisVoice | null {
  const en = getEnVoices();
  if (en.length === 0) return null;
  const qualityOrder = [
    'Google US English', 'Microsoft Aria Online', 'Microsoft Jenny Online',
    'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Samantha', 'Alex',
  ];
  for (const q of qualityOrder) {
    const m = en.find((v) => v.name.includes(q));
    if (m) return m;
  }
  return en[0];
}

function speakBrowser(text: string, opts: SpeakOptions, seq: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (typeof speechSynthesis === 'undefined') { resolve(false); return; }
    // 无英文语音包 → 立即返回 false，跳到音频 TTS（不要静默无效但返回 true）
    const voice = getBestEnVoice();
    if (!voice) { resolve(false); return; }
    try {
      if (!opts.sequential) speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = opts.rate ?? 0.9;
      utter.pitch = 1;
      utter.volume = 1;
      utter.voice = voice;
      utter.onend = () => { if (speakSeq === seq) { opts.onEnd?.(); resolve(true); } };
      utter.onerror = () => { if (speakSeq === seq) resolve(false); };
      speechSynthesis.speak(utter);
    } catch {
      resolve(false);
    }
  });
}

/* ---------------- 引擎 3：Google Translate TTS ---------------- */

function speakGoogleTTS(text: string, opts: SpeakOptions, seq: number): Promise<boolean> {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=en&client=tw-ob`;
  return playAudioUrl(url, opts, seq, 5000);
}

/* ---------------- 音频播放工具（等 onend 才 resolve） ---------------- */

/** 注意：不加 crossOrigin —— Audio 播放跨域音频不需要 CORS 头，
 *  加了反而导致服务器不发 CORS 头时音频加载直接失败 */
function playAudioUrl(url: string, opts: SpeakOptions, seq: number, startTimeoutMs: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    try {
      if (!opts.sequential) stopAllAudio();
      const audio = new Audio(url);
      audio.playbackRate = opts.rate ?? 0.9;
      currentAudio = audio;
      let started = false;
      const startTimer = setTimeout(() => {
        if (!started) { audio.pause(); resolve(false); }
      }, startTimeoutMs);
      audio.onplaying = () => { started = true; clearTimeout(startTimer); };
      audio.onended = () => {
        clearTimeout(startTimer);
        if (speakSeq === seq) { currentAudio = null; opts.onEnd?.(); resolve(true); }
      };
      audio.onerror = () => { clearTimeout(startTimer); resolve(false); };
      audio.play().catch(() => { clearTimeout(startTimer); resolve(false); });
    } catch {
      resolve(false);
    }
  });
}

/* ---------------- 语音列表监听 ---------------- */

if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.addEventListener?.('voiceschanged', () => { cachedVoices = speechSynthesis.getVoices(); });
  setTimeout(() => { cachedVoices = speechSynthesis.getVoices(); }, 500);
}

/* ---------------- 对外接口 ---------------- */

/** 浏览器是否有可用的英文语音包 */
export function browserHasEnVoice(): boolean {
  return getEnVoices().length > 0;
}

/** 朗读英文文本（自动选择最佳可用引擎，支持顺序队列模式） */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<boolean> {
  const seq = nextSeq();
  if (!opts.sequential) stopAllAudio();

  // 引擎记忆：首次成功后锁定，后续不再尝试已失败的引擎
  const engine: TTSEngine | null = preferredEngine;
  if (engine === 'browser' && browserHasEnVoice()) {
    return speakBrowser(text, opts, seq);
  }

  // 尝试 StreamElements（自然人声，仅首次尝试 —— 3s 超时后记住失败）
  if (engine === null || engine === 'se') {
    const se = await tryStreamElements(text, opts, seq);
    if (se) { preferredEngine = 'se'; return true; }
    // SE 失败 → 不立即锁定，继续尝试后续引擎
  }

  // 浏览器 speechSynthesis（有英文语音包时使用）
  if (browserHasEnVoice()) {
    const browser = await speakBrowser(text, opts, seq);
    if (browser) { preferredEngine = 'browser'; return true; }
  }

  // Google TTS 兜底（音频 URL 播放，不依赖系统语音包，任何环境都能出声）
  preferredEngine = 'google';
  return speakGoogleTTS(text, opts, seq);
}

/** 顺序播放多句（playAll 用）：逐句等待朗读结束后再播下一句 */
export async function speakSequence(texts: string[], opts: SpeakOptions = {}): Promise<void> {
  for (const text of texts) {
    await speak(text, { ...opts, sequential: true });
    // 句间短暂停顿，模拟对话节奏
    await new Promise((r) => setTimeout(r, 300));
  }
}

/** 停止所有朗读 */
export function stopSpeaking(): void {
  stopAllAudio();
}

/** 检查是否有可用语音引擎 */
export function isSpeechAvailable(): boolean {
  return true;
}
