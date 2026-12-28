import { MODULES } from '@/data/modules';
import type { CourseId, Level, ModuleId, TestCase } from '@/types';
import { isRedemptionCovering } from '@/lib/redemption';
import { GO_BASIC } from './go/basic';
import { GO_PARADIGM } from './go/paradigm';
import { GO_ADVANCED } from './go/advanced';
import { GO_TIPS } from './go/tips';
import { GO_BEST } from './go/best';
import { GO_INTEGRATION } from './go/integration';
import { RUST_BASIC } from './rust/basic';
import { RUST_PARADIGM } from './rust/paradigm';
import { RUST_ADVANCED } from './rust/advanced';
import { RUST_TIPS } from './rust/tips';
import { RUST_BEST } from './rust/best';
import { RUST_INTEGRATION } from './rust/integration';
import { CPP_BASIC } from './cpp/basic';
import { CPP_PARADIGM } from './cpp/paradigm';
import { CPP_ADVANCED } from './cpp/advanced';
import { CPP_TIPS } from './cpp/tips';
import { CPP_BEST } from './cpp/best';
import { CPP_INTEGRATION } from './cpp/integration';
import { ALGO_BASIC } from '../algo/basic';
import { ALGO_PARADIGM } from '../algo/paradigm';
import { ALGO_ADVANCED } from '../algo/advanced';
import { ALGO_TIPS } from '../algo/tips';
import { ALGO_BEST } from '../algo/best';
import { ALGO_INTEGRATION } from '../algo/integration';
import { LINUX_BASIC } from '../linux/basic';
import { LINUX_TEXT } from '../linux/text';
import { LINUX_PERM } from '../linux/perm';
import { LINUX_SCRIPT } from '../linux/script';
import { LINUX_BEST } from '../linux/best';
import { LINUX_INTEGRATION } from '../linux/integration';
import { LINUX_LOGS } from '../linux/logs';
import { LINUX_OPS } from '../linux/ops';
import { AGENTDEV_BASIC } from '../agentdev/basic';
import { AGENTDEV_PARADIGM } from '../agentdev/paradigm';
import { AGENTDEV_ADVANCED } from '../agentdev/advanced';
import { AGENTDEV_TIPS } from '../agentdev/tips';
import { AGENTDEV_BEST } from '../agentdev/best';
import { AGENTDEV_INTEGRATION } from '../agentdev/integration';
import { AGENTDEV_TEAM } from '../agentdev/team';
import { AGENTDEV_TEAM_CAPSTONE } from '../agentdev/team-capstone';
import { COLLAB_BASIC } from '../collab/basic';
import { COLLAB_PARADIGM } from '../collab/paradigm';
import { COLLAB_ADVANCED } from '../collab/advanced';
import { COLLAB_TIPS } from '../collab/tips';
import { COLLAB_BEST } from '../collab/best';
import { COLLAB_INTEGRATION } from '../collab/integration';
import { GIT_BASIC } from '../git/basic';
import { GIT_PARADIGM } from '../git/paradigm';
import { GIT_ADVANCED } from '../git/advanced';
import { GIT_TIPS } from '../git/tips';
import { GIT_BEST } from '../git/best';
import { GIT_INTEGRATION } from '../git/integration';
import { KB_BASIC } from '../kb/basic';
import { KB_PARADIGM } from '../kb/paradigm';
import { KB_ADVANCED } from '../kb/advanced';
import { KB_TIPS } from '../kb/tips';
import { KB_BEST } from '../kb/best';
import { KB_INTEGRATION } from '../kb/integration';
import { CRON_BASIC } from '../cron/basic';
import { CRON_PARADIGM } from '../cron/paradigm';
import { CRON_ADVANCED } from '../cron/advanced';
import { CRON_TIPS } from '../cron/tips';
import { CRON_BEST } from '../cron/best';
import { CRON_INTEGRATION } from '../cron/integration';
import { CRON_AUDIT } from '../cron/audit';
import { CRON_OPS } from '../cron/ops';
import { HARMONY_BASIC } from '../harmony/basic';
import { HARMONY_PARADIGM } from '../harmony/paradigm';
import { HARMONY_ADVANCED } from '../harmony/advanced';
import { HARMONY_TIPS } from '../harmony/tips';
import { HARMONY_BEST } from '../harmony/best';
import { HARMONY_INTEGRATION } from '../harmony/integration';
import { EN_BASIC } from '../english/levels';
import { EN_PARADIGM } from '../english/levels';
import { EN_ADVANCED } from '../english/levels';
import { EN_TIPS } from '../english/levels';
import { EN_BEST } from '../english/levels';
import { EN_INTEGRATION } from '../english/levels';
import { TD_BASIC, TD_INTERACTION, TD_DASHBOARD, TD_CAPSTONE, TD_PRACTICE, TD_CROSS } from '../three3d/levels';
import { MX_SHOP } from '../math/shop';
import { MX_PROFIT } from '../math/profit';
import { MX_TAX } from '../math/tax';
import { MX_COMP } from '../math/comp';
import { MX_UNITS } from '../math/units';
import { MX_MONEY } from '../math/money';
import { MX_RATES } from '../math/rates';
import { MX_OPTIONS } from '../math/options';
import { MX_WORK } from '../math/work';
import { CJ_MARKET } from '../career/market';
import { CJ_RESUME } from '../career/resume';
import { CJ_COMPANY } from '../career/company';
import { CJ_INTERVIEW } from '../career/interview';
import { CJ_NEGOTIATE } from '../career/negotiate';
import { CJ_REVERSE } from '../career/reverse';

/** 章节文件注册表：新增语言/章节在这里追加一行即可 */
const CHAPTER_FILES: Level[][] = [
  GO_BASIC, GO_PARADIGM, GO_ADVANCED, GO_TIPS, GO_BEST, GO_INTEGRATION,
  RUST_BASIC, RUST_PARADIGM, RUST_ADVANCED, RUST_TIPS, RUST_BEST, RUST_INTEGRATION,
  CPP_BASIC, CPP_PARADIGM, CPP_ADVANCED, CPP_TIPS, CPP_BEST, CPP_INTEGRATION,
  ALGO_BASIC, ALGO_PARADIGM, ALGO_ADVANCED, ALGO_TIPS, ALGO_BEST, ALGO_INTEGRATION,
  LINUX_BASIC, LINUX_TEXT, LINUX_PERM, LINUX_SCRIPT, LINUX_BEST, LINUX_INTEGRATION,
  LINUX_LOGS, LINUX_OPS,
  AGENTDEV_BASIC, AGENTDEV_PARADIGM, AGENTDEV_ADVANCED, AGENTDEV_TIPS, AGENTDEV_BEST, AGENTDEV_INTEGRATION,
  AGENTDEV_TEAM, AGENTDEV_TEAM_CAPSTONE,
  COLLAB_BASIC, COLLAB_PARADIGM, COLLAB_ADVANCED, COLLAB_TIPS, COLLAB_BEST, COLLAB_INTEGRATION,
  GIT_BASIC, GIT_PARADIGM, GIT_ADVANCED, GIT_TIPS, GIT_BEST, GIT_INTEGRATION,
  KB_BASIC, KB_PARADIGM, KB_ADVANCED, KB_TIPS, KB_BEST, KB_INTEGRATION,
  CRON_BASIC, CRON_PARADIGM, CRON_ADVANCED, CRON_TIPS, CRON_BEST, CRON_INTEGRATION,
  CRON_AUDIT, CRON_OPS,
  HARMONY_BASIC, HARMONY_PARADIGM, HARMONY_ADVANCED, HARMONY_TIPS, HARMONY_BEST, HARMONY_INTEGRATION,
  EN_BASIC, EN_PARADIGM, EN_ADVANCED, EN_TIPS, EN_BEST, EN_INTEGRATION,
  TD_BASIC, TD_INTERACTION, TD_DASHBOARD, TD_CAPSTONE, TD_PRACTICE, TD_CROSS,
  MX_SHOP, MX_PROFIT, MX_TAX, MX_COMP, MX_UNITS, MX_MONEY, MX_RATES, MX_OPTIONS, MX_WORK,
  CJ_MARKET, CJ_RESUME, CJ_COMPANY, CJ_INTERVIEW, CJ_NEGOTIATE, CJ_REVERSE,
];

/** 全部关卡（扁平，含课程内全局顺序） */
export const LEVELS: Level[] = CHAPTER_FILES.flat();

const BY_ID = new Map<string, Level>(LEVELS.map((l) => [l.id, l]));

/** 课程内顺序：同一课程按模块顺序 + 章节内顺序 */
const COURSE_ORDER: Record<CourseId, Level[]> = {
  go: [],
  rust: [],
  cpp: [],
  javascript: [],
  algo: [],
  linux: [],
  agentdev: [],
  collab: [],
  git: [],
  kb: [],
  cron: [],
  harmony: [],
  english: [],
  '3d': [],
  math: [],
  career: [],
};
for (const course of ['go', 'rust', 'cpp', 'javascript', 'algo', 'linux', 'agentdev', 'collab', 'git', 'kb', 'cron', 'harmony', 'english', '3d', 'math', 'career'] as CourseId[]) {
  for (const m of MODULES) {
    for (const l of LEVELS) {
      if (l.lang === course && l.module === m.id) COURSE_ORDER[course].push(l);
    }
  }
}

export function getLevel(id: string | undefined): Level | undefined {
  return id ? BY_ID.get(id) : undefined;
}

export function levelsOfCourse(course: CourseId): Level[] {
  return COURSE_ORDER[course];
}

/** 兼容旧调用名 */
export const levelsOfLang = levelsOfCourse;

export function levelsOfChapter(course: CourseId, module: ModuleId): Level[] {
  return LEVELS.filter((l) => l.lang === course && l.module === module);
}

export function totalLevels(): number {
  return LEVELS.length;
}

/** 关卡是否解锁：课程内前一关已通关（首关永远解锁） */
export function isLevelUnlocked(level: Level, completedIds: Set<string>): boolean {
  const list = COURSE_ORDER[level.lang];
  const idx = list.findIndex((l) => l.id === level.id);
  if (idx <= 0) return true;
  if (completedIds.has(list[idx - 1].id)) return true;
  // 兑换码解锁：全站 / 全语言 / 该关所属模块（我的页面兑换后立即生效）
  return isRedemptionCovering(level.lang, level.module);
}

/** 下一关（课程内顺序） */
export function nextLevel(level: Level): Level | undefined {
  const list = COURSE_ORDER[level.lang];
  const idx = list.findIndex((l) => l.id === level.id);
  return idx >= 0 && idx + 1 < list.length ? list[idx + 1] : undefined;
}

/* ---------------- 每日挑战 ---------------- */

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 按日期确定性选取每日挑战关（总在 2~3 星难度池里挑，且必可玩） */
export function dailyLevel(dateStr = todayStr()): Level {
  let h = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    h ^= dateStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const pool = LEVELS.filter((l) => l.difficulty <= 3);
  return pool[Math.abs(h) % pool.length];
}

export function todayKey(): string {
  return todayStr();
}

/** 测试用例数量与隐藏数统计（关卡地图展示） */
export function testCaseSummary(tests: TestCase[]): string {
  const hidden = tests.filter((t) => t.hidden).length;
  return hidden > 0 ? `${tests.length - hidden} + ${hidden} 隐藏` : `${tests.length}`;
}
