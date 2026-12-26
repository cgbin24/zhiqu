import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Gift, RotateCcw, Settings2, ShieldCheck, TicketCheck, Trash2, Upload, User } from 'lucide-react';
import { AVATAR_STYLES, Avatar, getAvatarStyle, setAvatarStyle } from '@/components/Avatar';
import { ACHIEVEMENTS } from '@/data/achievements';
import { totalLevels } from '@/data/languages';
import { getRank } from '@/data/ranks';
import { useAdminAuth } from '@/lib/admin-auth';
import { clearRedemptions, getRedemptions, redeemCode } from '@/lib/redemption';
import { emitToast } from '@/lib/toast-bus';
import { useProgress } from '@/store/progress';

export function Profile() {
  const nickname = useProgress((s) => s.nickname);
  const setNickname = useProgress((s) => s.setNickname);
  const xp = useProgress((s) => s.xp);
  const levelStats = useProgress((s) => s.levelStats);
  const counters = useProgress((s) => s.counters);
  const streak = useProgress((s) => s.streak);
  const achievements = useProgress((s) => s.achievements);
  const activityLog = useProgress((s) => s.activityLog);
  const resetAll = useProgress((s) => s.resetAll);
  const importAll = useProgress((s) => s.importAll);

  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [nameDraft, setNameDraft] = useState(nickname);
  const [avatarStyle, setAvatarStyleState] = useState(getAvatarStyle());
  const pickAvatarStyle = (id: string) => {
    setAvatarStyle(id);
    setAvatarStyleState(id);
  };
  const [codeDraft, setCodeDraft] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemed, setRedeemed] = useState(getRedemptions());
  const { rank } = getRank(xp);
  // 管理入口只对本机保存了管理密钥的设备显示；管理员豁免状态仅已验证时显示
  const hasAdminKey = useAdminAuth((s) => Boolean(s.key));
  const adminVerified = useAdminAuth((s) => s.verified);

  const applyCode = async () => {
    if (!codeDraft.trim() || redeeming) return;
    setRedeeming(true);
    const result = await redeemCode(codeDraft);
    setRedeeming(false);
    emitToast({ kind: 'info', text: result.message });
    if (result.ok) {
      setCodeDraft('');
      setRedeemed(getRedemptions());
    }
  };

  const stats = useMemo(() => {
    const entries = Object.values(levelStats);
    const done = entries.filter((e) => e.stars > 0);
    return {
      done: done.length,
      total: totalLevels(),
      stars: done.reduce((a, e) => a + e.stars, 0),
      maxStars: totalLevels() * 3,
      threeStar: done.filter((e) => e.stars === 3).length,
    };
  }, [levelStats]);

  const exportData = () => {
    const s = useProgress.getState();
    const data = {
      exportedAt: new Date().toISOString(),
      nickname: s.nickname,
      xp: s.xp,
      levelStats: s.levelStats,
      achievements: s.achievements,
      streak: s.streak,
      counters: s.counters,
      dailyLog: s.dailyLog,
      lastLevelId: s.lastLevelId,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `codequest-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = (text: string) => {
    if (importAll(text)) {
      emitToast({ kind: 'info', text: '进度导入成功！' });
    } else {
      emitToast({ kind: 'info', text: '导入失败：文件格式不正确' });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* 名片 */}
      <div className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <div className="flex items-center gap-4">
          <Avatar name={nickname} className="h-16 w-16 shrink-0 rounded-2xl text-2xl" styleId={avatarStyle} />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <User size={14} className="text-slate-500" />
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={() => setNickname(nameDraft)}
                maxLength={16}
                className="w-40 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-lg font-bold text-slate-100 outline-none hover:border-night-600 focus:border-quest-500/60"
              />
            </div>
            <div className="brand-text mt-1 text-sm" style={{ '--brand': rank.color } as CSSProperties}>
              {rank.icon} {rank.name} · ⚡ {xp} XP
            </div>
          </div>
        </div>
        {/* 头像风格选择：迷你预览即点即换 */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-night-700 pt-3">
          <span className="text-[11px] font-semibold text-slate-500">头像风格</span>
          {AVATAR_STYLES.map((s) => (
            <button
              key={s.id}
              onClick={() => pickAvatarStyle(s.id)}
              title={s.name}
              aria-label={`头像风格：${s.name}`}
              className={`rounded-xl p-0.5 transition-all ${
                avatarStyle === s.id ? 'bg-quest-500/40 ring-2 ring-quest-400' : 'opacity-70 hover:opacity-100'
              }`}
            >
              <Avatar name={nickname} styleId={s.id} className="h-9 w-9 rounded-lg" />
            </button>
          ))}
        </div>
      </div>

      {/* 统计 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="通关关卡" value={`${stats.done}/${stats.total}`} />
        <StatCard label="累计星数" value={`★ ${stats.stars}/${stats.maxStars}`} />
        <StatCard label="3 星通关" value={String(stats.threeStar)} />
        <StatCard label="提交评测" value={String(counters.totalSubmissions)} />
        <StatCard label="运行代码" value={String(counters.totalRuns)} />
        <StatCard label="连续学习" value={`${streak.current} 天（最长 ${streak.best}）`} />
        <StatCard label="成就解锁" value={`${Object.keys(achievements).length}/${ACHIEVEMENTS.length}`} />
        <StatCard label="每日挑战" value={String(counters.dailyDone)} />
        <StatCard label="一发入魂" value={String(counters.firstTryWins)} />
        <StatCard label="测验答对" value={String(counters.quizCorrect)} />
        <StatCard label="速答最佳" value={`${counters.quizRushBest} 题/分钟`} />
        <StatCard label="活跃天数" value={`${Object.keys(activityLog).length} 天`} />
      </div>

      {/* 学习活动热力图 */}
      <div className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <div className="mb-3 flex flex-wrap items-baseline gap-2">
          <h2 className="font-bold text-slate-100">📅 学习足迹</h2>
          <span className="text-xs text-slate-500">最近 26 周 · 越亮代表当天活动越多</span>
        </div>
        <ActivityHeatmap />
      </div>

      {/* 兑换码解锁 */}
      <div className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-100">
          <Gift size={16} className="text-gold-300" /> 兑换码解锁
        </h2>
        <p className="mb-4 text-xs text-slate-500">兑换码由管理员签发，兑换后立即解锁对应课程，进度学习不受影响。</p>
        {adminVerified && (
          <p className="mb-4 flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
            <ShieldCheck size={13} className="shrink-0 text-amber-300" /> 管理员豁免生效中：本机已验证管理员身份，全部关卡直接开放。
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={codeDraft}
            onChange={(e) => setCodeDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void applyCode(); }}
            placeholder="输入管理员签发的兑换码"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-xl border border-night-600 bg-night-950 px-3 py-2.5 font-mono text-sm uppercase tracking-wide text-slate-100 outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-600 focus:border-gold-400/60"
          />
          <button
            onClick={() => { void applyCode(); }}
            disabled={!codeDraft.trim() || redeeming}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gold-400/15 px-4 py-2.5 text-sm font-semibold text-gold-300 transition-colors hover:bg-gold-400/25 disabled:opacity-40"
          >
            <TicketCheck size={14} /> {redeeming ? '校验中…' : '立即兑换'}
          </button>
        </div>
        {redeemed.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {redeemed.map((r) => (
              <div key={r.id} className="flex items-center gap-2 rounded-lg bg-night-950/60 px-3 py-1.5 text-xs">
                <span className="text-emerald-400">✓</span>
                <span className="min-w-0 flex-1 truncate text-slate-300">{r.label}</span>
                <span className="shrink-0 text-[10px] text-slate-600">{new Date(r.redeemedAt).toLocaleDateString()}</span>
              </div>
            ))}
            <button
              onClick={() => {
                if (confirm('确定撤销全部兑换解锁吗？未通过进度解锁的关卡将重新上锁。')) {
                  clearRedemptions();
                  setRedeemed([]);
                  emitToast({ kind: 'info', text: '已撤销全部兑换解锁' });
                }
              }}
              className="mt-1 flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-300/80 hover:bg-rose-500/10"
            >
              <Trash2 size={11} /> 撤销全部兑换
            </button>
          </div>
        )}
      </div>

      {/* 数据管理 */}
      <div className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 font-bold text-slate-100">数据管理</h2>
        <p className="mb-4 text-xs text-slate-500">进度保存在浏览器 localStorage 中 —— 换设备或清理浏览器前请先导出备份。</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportData} className="flex items-center gap-1.5 rounded-lg bg-quest-500/15 px-3.5 py-2 text-sm font-semibold text-quest-300 hover:bg-quest-500/25">
            <Download size={14} /> 导出进度
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg border border-night-600 px-3.5 py-2 text-sm font-semibold text-slate-300 hover:bg-night-800"
          >
            <Upload size={14} /> 导入进度
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              f.text().then(importData);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => {
              if (confirm('确定清空全部进度吗？此操作不可恢复！建议先导出备份。')) {
                resetAll();
                emitToast({ kind: 'info', text: '进度已重置，新的旅程开始！' });
              }
            }}
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3.5 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/10"
          >
            <RotateCcw size={14} /> 重置全部
          </button>
          {hasAdminKey && (
            <button
              onClick={() => navigate('/admin')}
              className="ml-auto flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:text-slate-400"
              title="管理员控制台"
            >
              <Settings2 size={13} /> 管理
            </button>
          )}
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-600">
        智码 CodeQuest · 代码在浏览器中经由云端编译服务真实执行 · 无需本地环境
      </p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-night-700 bg-night-900 p-3.5">
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="mt-0.5 text-lg font-bold text-slate-100">{value}</div>
    </div>
  );
}

/** GitHub 风格学习热力图：最近 26 周 × 7 天 */
function ActivityHeatmap() {
  const activityLog = useProgress((s) => s.activityLog);

  const weeks = useMemo(() => {
    const cells: { date: string; count: number }[][] = [];
    const today = new Date();
    // 从今天所在的周（周日起始）往回推 26 周
    const end = new Date(today);
    end.setDate(end.getDate() + (6 - end.getDay())); // 本周周六
    let cursor = new Date(end);
    cursor.setDate(cursor.getDate() - 26 * 7 - 1);
    while (cursor <= end) {
      const week: { date: string; count: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
        week.push({ date: key, count: activityLog[key] ?? 0 });
        cursor.setDate(cursor.getDate() + 1);
      }
      cells.push(week);
    }
    return cells;
  }, [activityLog]);

  const level = (n: number) => (n === 0 ? 'bg-night-800' : n <= 2 ? 'bg-quest-500/30' : n <= 5 ? 'bg-quest-500/60' : n <= 10 ? 'bg-quest-500' : 'bg-gold-400');
  const activeDays = Object.keys(activityLog).length;

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="flex gap-[3px]">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {week.map((cell) => (
                <div
                  key={cell.date}
                  title={`${cell.date}：${cell.count} 次活动`}
                  className={`h-3 w-3 rounded-[3px] ${level(cell.count)} ${
                    cell.count === 0 ? 'opacity-70' : ''
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-3 text-[10px] text-slate-500">
        <span>累计 {activeDays} 天活跃</span>
        <span className="ml-auto flex items-center gap-1">
          少
          {['bg-night-800', 'bg-quest-500/30', 'bg-quest-500/60', 'bg-quest-500', 'bg-gold-400'].map((c) => (
            <span key={c} className={`h-2.5 w-2.5 rounded-[2px] ${c}`} />
          ))}
          多
        </span>
      </div>
    </div>
  );
}
