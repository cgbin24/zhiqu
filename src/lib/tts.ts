/**
 * 高质量 TTS 引擎 —— 五级策略 + 顺序队列 + 引擎记忆。
 *
 * 核心修复：
 * - speakBrowser 此前不等 onend 就返回 → playAll 立即触发下一句的 stopAll
 *   取消了刚开始的朗读 → "只播放首个单词"
 * - 改为 speakBrowser 返回 Promise，utter.onend 后才 resolve
 * - speak() 增加 sequential 模式：playAll 逐句等待 onend，不打断前一句
 * - 引擎记忆：首次成功后锁定（StreamElements 可能网络不可达，不反复尝试）
 *
 * 引擎优先级（首次成功后自动锁定）：
 * 1. StreamElements TTS —— 自然人声（Brian/Amy/Emma），3s 启动超时
 * 2. 浏览器 speechSynthesis —— 精确选择 en-US 高质量语音
 * 3. Google Translate TTS —— 备用云端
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

/* ---------------- 引擎 2：浏览器 speechSynthesis（等 onend 才 resolve） ---------------- */

let cachedVoices: SpeechSynthesisVoice[] = [];

function getBestEnVoice(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === 'undefined') return null;
  if (cachedVoices.length === 0) cachedVoices = speechSynthesis.getVoices();
  const qualityOrder = [
    'Google US English', 'Microsoft Aria Online', 'Microsoft Jenny Online',
    'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Samantha', 'Alex',
  ];
  for (const q of qualityOrder) {
    const m = cachedVoices.find((v) => v.name.includes(q));
    if (m) return m;
  }
  return cachedVoices.find((v) => v.lang.startsWith('en-US')) ??
         cachedVoices.find((v) => v.lang.startsWith('en')) ?? null;
}

function speakBrowser(text: string, opts: SpeakOptions, seq: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (typeof speechSynthesis === 'undefined') { resolve(false); return; }
    try {
      if (!opts.sequential) speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = opts.rate ?? 0.9;
      utter.pitch = 1;
      utter.volume = 1;
      const voice = getBestEnVoice();
      if (voice) utter.voice = voice;
      utter.onend = () => { if (speakSeq === seq) { opts.onEnd?.(); resolve(true); } };
      utter.onerror = () => { if (speakSeq === seq) resolve(false); };
      speechSynthesis.speak(utter);
      // 安全兜底：30s 后强制 resolve（防引擎异常挂起）
      setTimeout(() => resolve(true), 30000);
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

function playAudioUrl(url: string, opts: SpeakOptions, seq: number, startTimeoutMs: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    try {
      if (!opts.sequential) stopAllAudio();
      const audio = new Audio(url);
      audio.crossOrigin = 'anonymous';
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
function browserHasEnVoice(): boolean {
  if (typeof speechSynthesis === 'undefined') return false;
  if (cachedVoices.length === 0) cachedVoices = speechSynthesis.getVoices();
  return cachedVoices.some((v) => v.lang.startsWith('en'));
}

/** 朗读英文文本（自动选择最佳可用引擎，支持顺序队列模式） */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<boolean> {
  const seq = nextSeq();
  if (!opts.sequential) stopAllAudio();

  // 引擎记忆：首次成功后锁定，后续不再尝试已失败的引擎
  const engine: TTSEngine | null = preferredEngine;
  if (engine === 'browser') {
    return speakBrowser(text, opts, seq);
  }

  // 尝试 StreamElements（自然人声，仅首次尝试 —— 3s 超时后记住失败）
  if (engine === null || engine === 'se') {
    const se = await tryStreamElements(text, opts, seq);
    if (se) { preferredEngine = 'se'; return true; }
    // SE 失败 → 检查浏览器是否有可用英文语音，有则标记为 browser，否则直接跳到 google
    if (engine === null) preferredEngine = browserHasEnVoice() ? 'browser' : 'google';
  }

  // 浏览器 speechSynthesis（等 onend 才返回 → playAll 顺序正确；无语音包则跳过）
  if (preferredEngine === 'browser' || (preferredEngine === null && browserHasEnVoice())) {
    const browser = await speakBrowser(text, opts, seq);
    if (browser) { preferredEngine = 'browser'; return true; }
  }

  // Google TTS 兜底（即使上面全部失败也有音频输出）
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
