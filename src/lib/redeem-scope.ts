import { MODULES } from '@/data/modules';
import { COURSES, getCourse, getModuleName } from '@/data/languages/registry';
import { levelsOfCourse } from '@/data/languages';
import type { RedemptionScope } from '@/lib/redemption';

/**
 * 兑换码可签发的范围选项 —— 直接取自课程注册表：
 * 新增课程 / 课程级模块名覆盖（如 Linux 课的"文件与目录"）后，管理台下拉自动跟进，无需改这里。
 */

export interface RedeemModuleOption {
  id: string;
  name: string;
}

export interface RedeemCourseOption {
  id: string;
  name: string;
  levelCount: number;
  /** 该课程实际存在关卡的模块（按六大模块顺序） */
  modules: RedeemModuleOption[];
}

export const REDEEM_COURSES: RedeemCourseOption[] = COURSES.map((course) => {
  const levels = levelsOfCourse(course.id);
  const modules = MODULES.filter((m) => levels.some((l) => l.module === m.id)).map((m) => ({
    id: m.id,
    name: getModuleName(course, m.id) || m.name,
  }));
  return { id: course.id, name: course.name, levelCount: levels.length, modules };
});

/** 服务端返回的落库范围（旧数据 / 异常数据时 type、id 可能不在已知集合内，展示层要兜住） */
export interface StoredScope {
  type: string;
  lang?: string;
  module?: string;
}

function courseName(id: string | undefined): string {
  if (!id) return '未知课程';
  return getCourse(id)?.name ?? `未知课程（${id}）`;
}

function moduleName(courseId: string | undefined, moduleId: string | undefined): string {
  const mod = moduleId ? MODULES.find((m) => m.id === moduleId) : undefined;
  if (!mod) return moduleId ? `未知模块（${moduleId}）` : '未知模块';
  const course = courseId ? getCourse(courseId) : undefined;
  return (course && getModuleName(course, mod.id)) || mod.name;
}

/** 范围的中文描述（台账 / 核对结果 / 生成结果展示用） */
export function scopeTextZh(scope: StoredScope | undefined): string {
  if (!scope) return '范围数据异常';
  if (scope.type === 'all') return '全站全部课程';
  if (scope.type === 'lang') return `${courseName(scope.lang)} · 全课程`;
  if (scope.type === 'module') return `${courseName(scope.lang)} · ${moduleName(scope.lang, scope.module)}`;
  return '范围数据异常';
}

/** 按范围自动生成的默认备注（管理员可改） */
export function defaultRedeemLabel(scope: RedemptionScope): string {
  if (scope.type === 'all') return '全站全部课程解锁';
  if (scope.type === 'lang') return `${courseName(scope.lang)} · 全课程解锁`;
  return `${courseName(scope.lang)} · ${moduleName(scope.lang, scope.module)} 解锁`;
}
