import { useEffect, useState } from 'react';

/**
 * 用户头像 —— DiceBear 开放接口自动生成（adventurer 风格）。
 *
 * seed = 昵称：同昵称头像稳定一致，改昵称即换新形象；
 * 接口不可达时自动降级为本地字母头像（渐变底 + 首字），不影响使用。
 */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const seed = encodeURIComponent(name.trim() || 'quest');
  const url = `https://api.dicebear.com/9.x/adventurer/svg?seed=${seed}&backgroundType=gradientLinear&backgroundColor=7c5cf0,00add8`;
  const [failed, setFailed] = useState(false);

  // 昵称变化后重新尝试加载头像（seed 变了，旧失败状态不复用）
  useEffect(() => {
    setFailed(false);
  }, [name]);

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
