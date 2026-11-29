import { useCallback, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { speak as ttsSpeak } from '@/lib/tts';

/**
 * 发音按钮组件 —— 统一使用 TTS 引擎（src/lib/tts.ts）。
 *
 * 引擎降级策略（由 tts.ts 内部处理）：
 * 1. 百度翻译 TTS（国内直达，自然人声）
 * 2. 有道词典 TTS（备用）
 * 3. 浏览器 speechSynthesis（系统语音兜底）
 *
 * 本组件负责 UI 状态管理（speaking 动画 / 错误提示）。
 */

interface SpeakState {
  speaking: boolean;
  error: string | null;
}

export function useSpeak() {
  const [state, setState] = useState<SpeakState>({ speaking: false, error: null });
  // 调用序号：只有最新一次调用有权更新状态（旧调用被打断后的回调全部忽略）
  const callRef = useRef(0);

  const speak = useCallback(async (text: string) => {
    const id = ++callRef.current;
    setState({ speaking: true, error: null });
    const ok = await ttsSpeak(text, {
      rate: 0.9,
      onEnd: () => { if (id === callRef.current) setState({ speaking: false, error: null }); },
    });
    if (!ok && id === callRef.current) {
      setState({ speaking: false, error: '当前环境不支持语音朗读，请参考音标' });
    }
  }, []);

  return { speak, ...state, hasEnVoice: true, hasAnyVoice: true };
}

/** 发音按钮组件 —— 带动画与错误提示 */
export function SpeakButton({ text, size = 'md' }: { text: string; size?: 'sm' | 'md' }) {
  const { speak, speaking, error } = useSpeak();

  const dim = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  const iconSize = size === 'sm' ? 13 : 16;

  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        onClick={() => speak(text)}
        title={error ?? `点击发音 ${text}`}
        aria-label={`发音 ${text}`}
        className={`${dim} grid shrink-0 place-items-center rounded-lg border transition-colors ${
          speaking
            ? 'animate-pulse border-quest-500/60 bg-quest-500/25 text-quest-300'
            : 'border-quest-500/30 bg-quest-500/10 text-quest-400 hover:bg-quest-500/20'
        }`}
      >
        <Volume2 size={iconSize} className={speaking ? 'animate-pulse' : undefined} />
      </button>
      {error && <span className="whitespace-nowrap text-[10px] text-rose-400">{error}</span>}
    </span>
  );
}
