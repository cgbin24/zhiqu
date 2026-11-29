import { useEffect, useState } from 'react';

/**
 * 用户头像 —— DiceBear 开放接口自动生成。
 *
 * seed = 昵称：同昵称头像稳定一致，改昵称即换新形象；
 * 风格可选（持久化到本机），接口不可达时自动降级为本地字母头像。
 */

export const AVATAR_STYLES: { id: string; name: string }[] = [
  { id: 'adventurer', name: '冒险家' },
  { id: 'big-smile', name: '笑脸' },
  { id: 'micah', name: '手绘' },
  { id: 'bottts', name: '机器人' },
  { id: 'pixel-art', name: '像素' },
  { id: 'fun-emoji', name: '趣表情' },
];

const STYLE_KEY = 'zhiqu.avatar.style';
const DEFAULT_STYLE = 'adventurer';

export function getAvatarStyle(): string {
  try {
    return localStorage.getItem(STYLE_KEY) ?? DEFAULT_STYLE;
  } catch {
    return DEFAULT_STYLE;
  }
}

export function setAvatarStyle(id: string): void {
  try {
    localStorage.setItem(STYLE_KEY, id);
  } catch { /* 忽略 */ }
}

export function Avatar({ name, className, styleId }: { name: string; className?: string; styleId?: string }) {
  const style = styleId ?? getAvatarStyle();
  const seed = encodeURIComponent(name.trim() || 'quest');
  const url = `https://api.dicebear.com/9.x/${style}/svg?seed=${seed}&backgroundType=gradientLinear&backgroundColor=7c5cf0,00add8`;
  const [failed, setFailed] = useState(false);

  // 昵称/风格变化后重新尝试加载（旧的失败状态不复用）
  useEffect(() => {
    setFailed(false);
  }, [name, style]);

  if (failed) {
    return (
      <span className={`grid place-items-center bg-gradient-to-br from-quest-500 to-fuchsia-500 font-black text-white shadow-lg shadow-quest-500/30 ${className ?? ''}`}>
        {name.trim().slice(0, 1) || '客'}
      </span>
    );
  }
  return (
    <span className={`block overflow-hidden bg-gradient-to-br from-quest-500 to-fuchsia-500 shadow-lg shadow-quest-500/30 ${className ?? ''}`}>
      <img
        src={url}
        alt={`${name} 的头像`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
