import type { CourseId, ExecutorConfig, LanguageDef, LanguageId } from '@/types';

/**
 * 语言注册表 —— 可扩展架构的核心：
 * 新增语言 = 增加一个 LanguageDef + 对应章节内容文件，其余零改动。
 *
 * 执行引擎：Godbolt 为主（编译器版本最新），Wandbox 为备；JS 为浏览器本地执行（零延迟）。
 */
export const LANGUAGES: LanguageDef[] = [
  {
    id: 'arkts',
    name: 'ArkTS',
    tagline: '鸿蒙应用开发语言（本地模拟器）',
    color: '#0a59f7',
    gradient: 'from-blue-600 to-sky-400',
    monaco: 'typescript',
    fileName: 'Index.ets',
    executor: { provider: 'local' },
    learnable: false,
    // 模拟器（src/judge/arkts-sim.ts）从 @Entry @Component struct Index 页面组件启动：
    // 顶层语句不会被执行，模板必须给出真实可运行的入口组件。
    // 模板演示状态驱动：手机画面里点按钮 → @State 变化 → 界面与渲染树实时更新，
    // console.log 输出到「输出」面板 —— 让「运行 ↔ 模拟器」的联动看得见
    template: [
      '// 鸿蒙 ArkTS 练习模板 —— 模拟器从 @Entry @Component struct Index 页面组件启动',
      '// 下方手机画面实时预览渲染树；点手机里的按钮，看 @State 驱动界面自动更新',
      '',
      '@Entry',
      '@Component',
      'struct Index {',
      '  @State count: number = 0',
      '',
      '  aboutToAppear() {',
      "    console.log('ArkTS 模拟器就绪');",
      '  }',
      '',
      '  build() {',
      '    Column({ space: 16 }) {',
      '      Text(`点击次数：${this.count}`)',
      '        .fontSize(24)',
      '        .fontWeight(FontWeight.Bold)',
      "        .fontColor('#e2e8f0')",
      "      Button('点我 +1')",
      '        .onClick(() => {',
      '          this.count = this.count + 1;',
      "          console.log('count =', this.count);",
      '        })',
      '    }',
      "    .width('100%')",
      "    .height('100%')",
      '    .justifyContent(FlexAlign.Center)',
      '  }',
      '}',
    ].join('\n'),
  },
  {
    id: 'go',
    name: 'Go',
    tagline: '简洁、高效、为并发而生',
    color: '#00add8',
    gradient: 'from-cyan-500 to-sky-400',
    monaco: 'go',
    fileName: 'main.go',
    executor: { godboltId: 'gl1260', wandboxId: 'go-1.23.2' },
    template: `package main

import "fmt"

func main() {
	fmt.Println("Hello, Go Quest!")
}
`,
  },
  {
    id: 'rust',
    name: 'Rust',
    tagline: '无畏并发，内存安全',
    color: '#f74c00',
    gradient: 'from-orange-500 to-amber-400',
    monaco: 'rust',
    fileName: 'main.rs',
    executor: { godboltId: 'r1990', wandboxId: 'rust-1.69.0' },
    template: `fn main() {
    println!("Hello, Rust Quest!");
}
`,
  },
  {
    id: 'cpp',
    name: 'C++',
    tagline: '极致性能，掌控一切',
    color: '#659ad2',
    gradient: 'from-blue-500 to-indigo-400',
    monaco: 'cpp',
    fileName: 'main.cpp',
    executor: { godboltId: 'g162', godboltArgs: '-std=c++20', wandboxId: 'gcc-13.2.0' },
    template: `#include <iostream>

int main() {
    std::cout << "Hello, C++ Quest!" << std::endl;
    return 0;
}
`,
  },
  {
    id: 'bash',
    name: 'Bash',
    tagline: 'Linux 命令行（本地模拟执行）',
    color: '#89e051',
    gradient: 'from-lime-500 to-green-400',
    monaco: 'shell',
    fileName: 'commands.sh',
    executor: { provider: 'local' },
    learnable: false,
    template: `# Linux 命令在本地模拟器中执行
pwd
ls
`,
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    tagline: '浏览器原生语言，本地瞬时执行',
    color: '#eab308',
    gradient: 'from-yellow-400 to-amber-500',
    monaco: 'javascript',
    fileName: 'main.js',
    executor: { provider: 'local' },
    learnable: false,
    template: `// JavaScript 在浏览器内直接执行，无需等待云端
// stdin 已按行注入：readline() 读一行，readInts() 读一行整数数组
const n = Number(readline());
console.log("Hello, JS Quest! n =", n);
console.log("平方：", n * n);
`,
  },
  {
    id: 'prompt',
    name: 'Prompt 规格',
    tagline: 'AI 协作文档（要素体检判题）',
    color: '#f472b6',
    gradient: 'from-pink-500 to-rose-400',
    monaco: 'markdown',
    fileName: 'prompt.md',
    executor: { provider: 'local' },
    learnable: false,
    template: `<!-- AI 协作课程：以 Markdown 文档作答，判题引擎检查关键要素 -->
# 任务

<!-- 你要 AI 做什么，一句话说清 -->

## 约束

<!-- 技术栈 / 边界 / 不要做的事 -->
`,
  },
  {
    id: 'cron',
    name: '定时任务',
    tagline: 'cron 调度与服务器安全监控（本地模拟器）',
    color: '#14b8a6',
    gradient: 'from-teal-500 to-emerald-400',
    monaco: 'shell',
    fileName: 'monitor.sh',
    executor: { provider: 'local' },
    learnable: false,
    template: '# 定时任务与服务器监控在本地模拟器中执行\ncron add "0 2 * * *" 备份数据库\nmonitor disk',
  },
  {
    id: 'kb',
    name: '知识库',
    tagline: 'PARA 方法论（本地知识库模拟器）',
    color: '#f59e0b',
    gradient: 'from-amber-500 to-yellow-500',
    monaco: 'shell',
    fileName: 'kb.sh',
    executor: { provider: 'local' },
    learnable: false,
    template: '# 知识库命令在本地 PARA 模拟器中执行\nkb init\nkb tree',
  },
  {
    id: 'git',
    name: 'Git',
    tagline: '版本控制命令（本地仓库模拟器）',
    color: '#f05133',
    gradient: 'from-orange-600 to-rose-500',
    monaco: 'shell',
    fileName: 'git.sh',
    executor: { provider: 'local' },
    learnable: false,
    template: `# Git 命令在本地仓库模拟器中执行
git init
git status
`,
  },
  {
    id: 'english',
    name: 'English',
    tagline: '英语闯关：拼写 · 听说 · 阅读 · 翻译，一站式高效习得',
    color: '#10b981',
    gradient: 'from-emerald-500 to-teal-400',
    monaco: 'plaintext',
    fileName: 'answers.json',
    executor: { provider: 'local' },
    learnable: false,
    template: `在自由模式里写英文，点「运行」查看文本分析（词数/句数/词汇标注）。

Hello, this is my English playground.
I want to practice a little every day.`,
  },
  {
    id: '3d',
    name: '3D 可视化',
    tagline: 'Three.js 交互式 3D 与数据大屏：沙箱即改即看',
    color: '#38bdf8',
    gradient: 'from-sky-500 to-cyan-400',
    monaco: 'html',
    fileName: 'scene.html',
    executor: { provider: 'local' },
    learnable: false,
    template: [
      '<!-- 3D 沙箱：右侧实时渲染。改代码试试：颜色 / 尺寸 / 旋转速度 -->',
      '<!DOCTYPE html>',
      '<html>',
      '<head><meta charset="utf-8">',
      '<style>html,body{margin:0;height:100%;background:#0b1020;overflow:hidden}</style>',
      '<script type="importmap">{"imports":{"three":"/vendor/three.module.js?v=2"}}</script>',
      '</head>',
      '<body>',
      '<script type="module">',
      "import * as THREE from 'three';",
      'const scene = new THREE.Scene();',
      'scene.background = new THREE.Color(0x0b1020);',
      'const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 200);',
      'camera.position.set(3.4, 2.6, 4.6);',
      'camera.lookAt(0, 0, 0);',
      'const renderer = new THREE.WebGLRenderer({ antialias: true });',
      'renderer.setSize(innerWidth, innerHeight);',
      'document.body.appendChild(renderer.domElement);',
      'const cube = new THREE.Mesh(',
      '  new THREE.BoxGeometry(1.7, 1.7, 1.7),',
      '  new THREE.MeshStandardMaterial({ color: 0x7c5cf0, roughness: 0.35, metalness: 0.25 })',
      ');',
      'scene.add(cube);',
      'scene.add(new THREE.AmbientLight(0xffffff, 0.55));',
      'const key = new THREE.DirectionalLight(0xffffff, 1.6);',
      'key.position.set(4, 6, 5);',
      'scene.add(key);',
      'renderer.setAnimationLoop(() => {',
      '  cube.rotation.x += 0.01;',
      '  cube.rotation.y += 0.014;',
      '  renderer.render(scene, camera);',
      '});',
      '</script>',
      '</body>',
      '</html>',
    ].join('\n'),
  },
  {
    id: 'math',
    name: '实用数学',
    tagline: '贴近生活的算账课：利润、税费、工资、房贷、单位换算',
    color: '#f43f5e',
    gradient: 'from-rose-500 to-orange-400',
    monaco: 'plaintext',
    fileName: '📝 练习',
    executor: { provider: 'local' },
    learnable: false,
    // 关卡页是交互式练习面板（答案不手敲，由公式库求出）；练习场里是 10 个交互实验台
    template: '实用数学：在闯关页作答，在自由练习场里玩实验台。',
  },
  {
    id: 'career',
    name: '求职谈判',
    tagline: 'AI 时代的求职全流程：简历 · 择业 · 投递 · 面试 · 谈薪 · 维权',
    color: '#a3e635',
    gradient: 'from-lime-500 to-emerald-400',
    monaco: 'plaintext',
    fileName: '🎯 练习',
    executor: { provider: 'local' },
    learnable: false,
    // 关卡页是情景练习面板（选择 / 判断 / 计算）；练习场里是求职用的互动工具
    template: '求职谈判：在闯关页作答，在自由练习场里用简历体检、年总包对比等工具。',
  },
];

export const LANG_MAP: Record<LanguageId, LanguageDef> = Object.fromEntries(
  LANGUAGES.map((l) => [l.id, l]),
) as Record<LanguageId, LanguageDef>;

export function getLang(id: string | undefined): LanguageDef | undefined {
  return LANGUAGES.find((l) => l.id === id);
}

/* ---------- 课程轨道（语言课 + 算法课） ---------- */

/** 课程轨道的统一展示定义 */
export interface CourseDef {
  id: CourseId;
  name: string;
  tagline: string;
  icon: string;
  color: string;
  gradient: string;
  /** 关卡作答使用的执行语言集合 */
  execLangs: LanguageId[];
  /** 品牌 logo（内联 SVG 渲染） */
  logo?: 'go' | 'rust' | 'cpp' | 'linux' | 'algo' | 'agentdev' | 'collab' | 'git' | 'kb' | 'cron' | 'harmony' | 'math' | 'career';
  /** 课程级模块名覆盖（如 Linux 课的"文件与目录"） */
  moduleNames?: Partial<Record<string, string>>;
  /** 课程级模块副标题覆盖 */
  moduleSubtitles?: Partial<Record<string, string>>;
}

/** 算法课：语言无关，作答语言可切换（JS 本地执行，其余云端） */
/** Linux 课程：模拟终端判题 */
export const LINUX_TRACK: CourseDef = {
  id: 'linux',
  name: 'Linux',
  tagline: '命令行实战，虚拟终端真实判题',
  icon: '🐧',
  color: '#a3e635',
  gradient: 'from-lime-500 to-green-500',
  execLangs: ['bash'],
  logo: 'linux',
  moduleNames: {
    basic: '文件与目录',
    paradigm: '文本处理与管道',
    advanced: '权限与进程',
    tips: 'Shell 脚本入门',
    best: '系统管理',
    integration: '综合实战',
  },
  moduleSubtitles: {
    basic: '目录、文件与路径，命令行第一步',
    paradigm: 'grep / sort / uniq / wc 管道组合',
    advanced: '权限位、查找与身份',
    tips: '从命令到可执行脚本',
    best: '系统管理常用操作',
    integration: '真实日志分析场景',
  },
};

export const ALGO_TRACK: CourseDef = {
  id: 'algo',
  name: '算法',
  tagline: '从入门到实战，可视化理解每一步',
  icon: '🧮',
  color: '#c084fc',
  gradient: 'from-purple-500 to-indigo-400',
  execLangs: ['javascript', 'go', 'rust', 'cpp'],
  logo: 'algo',
};

/** Agent 开发实战课：Mock LLM 本地判题 */
export const AGENTDEV_TRACK: CourseDef = {
  id: 'agentdev',
  name: 'Agent 实战',
  tagline: '从提示词到多智能体，真实模式离线跑',
  icon: '🤖',
  color: '#38bdf8',
  gradient: 'from-sky-500 to-cyan-400',
  execLangs: ['javascript'],
  logo: 'agentdev',
  moduleNames: {
    basic: 'LLM 基础调用',
    paradigm: 'Prompt 工程',
    advanced: '工具调用与循环',
    tips: '记忆与 RAG',
    best: '多智能体与评估',
    integration: '综合实战',
  },
  moduleSubtitles: {
    basic: '消息、Token 与采样',
    paradigm: 'Few-shot / CoT / 结构化输出',
    advanced: 'Function Calling 与 Agent Loop',
    tips: '会话记忆与检索增强',
    best: '多智能体、护栏与评测',
    integration: '真实场景综合',
  },
};

export const LEARNABLE_LANGS = LANGUAGES.filter((l) => l.learnable !== false);

/** 定时任务实战课：cron 调度与服务器安全监控，本地模拟器真实判题 */
export const CRON_TRACK: CourseDef = {
  id: 'cron',
  name: '定时任务实战',
  tagline: 'cron 调度与服务器安全监控，本地模拟器真实判题',
  icon: '⏰',
  color: '#14b8a6',
  gradient: 'from-teal-500 to-emerald-400',
  execLangs: ['cron'],
  logo: 'cron',
  moduleNames: {
    basic: 'cron 调度基础',
    paradigm: '服务器巡检',
    advanced: '安全监控',
    tips: '告警与通知',
    best: '定时备份与清理',
    integration: '综合实战',
  },
  moduleSubtitles: {
    basic: 'cron 表达式、添加任务与手动触发',
    paradigm: '磁盘/内存/证书/HTTP 四大巡检项',
    advanced: 'SSH 爆破/端口/入侵迹象监控',
    tips: '阈值分级、告警推送与防误报',
    best: '定时备份、日志清理与轮转',
    integration: '完整服务器监控体系搭建',
  },
};

/** 知识库工程课：PARA 方法论，本地知识库模拟器真实判题 */
export const KB_TRACK: CourseDef = {
  id: 'kb',
  name: '知识库工程',
  tagline: '从零搭建真实可运行的个人知识库，PARA 方法论全程实战',
  icon: '📚',
  color: '#f59e0b',
  gradient: 'from-amber-500 to-yellow-500',
  execLangs: ['kb'],
  logo: 'kb',
  moduleNames: {
    basic: '方案与初始化',
    paradigm: '记录与链接',
    advanced: '检索与发现',
    tips: '迁移与归类',
    best: '规范与工作流',
    integration: '综合实战',
  },
  moduleSubtitles: {
    basic: 'PARA 架构、front-matter 与第一条知识',
    paradigm: '双链、标签与 inbox 处理流',
    advanced: 'search / tags 知识发现引擎',
    tips: '迁移归类、生命周期与去重合并',
    best: '命名规范、MOC 与每周维护',
    integration: '从零到一完整搭建演练',
  },
};

/** Git 实战课：本地仓库模拟器真实判题 */
export const GIT_TRACK: CourseDef = {
  id: 'git',
  name: 'Git 实战',
  tagline: '版本控制从入门到团队协作，本地模拟器真实判题',
  icon: '🌿',
  color: '#f05133',
  gradient: 'from-orange-600 to-rose-500',
  execLangs: ['git'],
  logo: 'git',
  moduleNames: {
    basic: '仓库与提交',
    paradigm: '分支与切换',
    advanced: '合并与历史',
    tips: '差异与暂存',
    best: '团队协作规范',
    integration: '综合实战',
  },
  moduleSubtitles: {
    basic: 'init / add / commit 核心工作流',
    paradigm: 'branch / switch 并行开发',
    advanced: 'merge / log / tag 历史管理',
    tips: 'diff / stash / .gitignore 日常技巧',
    best: '提交规范与远程协作',
    integration: '完整 feature 工作流演练',
  },
};

/** AI 协作开发课：以真实项目为主线，提交「给 AI 的文档」做要素判题 */
export const COLLAB_TRACK: CourseDef = {  id: 'collab',
  name: 'AI 协作开发',
  tagline: '与 AI 结对，从需求到落地的系统方法',
  icon: '🤝',
  color: '#f472b6',
  gradient: 'from-pink-500 to-rose-400',
  execLangs: ['prompt'],
  logo: 'collab',
  moduleNames: {
    basic: '协作心智',
    paradigm: '精确提问',
    advanced: '计划与拆解',
    tips: '迭代与反馈',
    best: '工具与流程',
    integration: '综合实战',
  },
  moduleSubtitles: {
    basic: '认清 AI 的能力边界与分诊方法',
    paradigm: '把模糊需求写成精确规格',
    advanced: '方案、里程碑与 Phase 规约',
    tips: '有效反馈、报错打包与渐进修复',
    best: '工具选型、工作流与审核点',
    integration: '从 0 到 1 的完整项目演练',
  },
};

/** 闯关地图顶部的课程卡片列表（语言课 + 算法课） */

/** 鸿蒙应用开发课：ArkTS 声明式 UI 与真实应用实战，本地模拟器真实判题 */
export const HONGMENG_TRACK: CourseDef = {
  id: 'harmony',
  name: '鸿蒙应用开发',
  tagline: 'ArkTS 声明式 UI 与真实应用实战，本地模拟器真实判题',
  icon: '📱',
  color: '#0a59f7',
  gradient: 'from-blue-600 to-sky-400',
  execLangs: ['arkts'],
  logo: 'harmony',
  moduleNames: {
    basic: 'ArkTS 与首个页面',
    paradigm: '状态驱动与列表',
    advanced: '组件进阶与导航',
    tips: '高频踩坑实战',
    best: '性能调优',
    integration: '综合实战：口袋记账',
  },
  moduleSubtitles: {
    basic: '声明式 UI 的第一性原理',
    paradigm: '状态是 UI 的唯一驱动源',
    advanced: '页面栈、生命周期与全局状态',
    best: '让每一次渲染都有意义',
    tips: '真实项目里最容易翻车的地方',
    integration: '从需求到落地的完整小应用',
  },
};

/** 英语闯关课：拼写/听说/阅读/翻译一站式，本地判题 + TTS 交互 */
export const ENGLISH_TRACK: CourseDef = {
  id: 'english',
  name: '英语闯关',
  tagline: '拼写 · 听说 · 阅读 · 翻译 —— 关卡式高效习得一门外语',
  icon: '🌍',
  color: '#10b981',
  gradient: 'from-emerald-500 to-teal-400',
  execLangs: ['english'],
  moduleNames: {
    basic: '生存英语',
    paradigm: '日常对话进阶',
    advanced: '阅读与翻译精进',
    tips: '听力特训营',
    best: '职场与社交实战',
    integration: '综合毕业挑战',
  },
  moduleSubtitles: {
    basic: '打招呼 · 咖啡馆 · 问路 · 作息 · 打电话 · 打车',
    paradigm: '餐厅 · 购物 · 闲聊 · 计划 · 看病 · 邻里',
    advanced: '通知阅读 · 长难句 · 生活应用句翻译',
    tips: '数字时间 · 问答反应 · 听力选择 · 机场 · 线上生活',
    best: '面试 · 邮件 · 酒店 · 文化 · 会议 · 远程办公',
    integration: '每日一句 · 实时新闻 · 机场全流程 · 毕业终章',
  },
};

/** 3D 课程轨道：Three.js 交互式 3D 与数据大屏 */
export const THREE3D_TRACK: CourseDef = {
  id: '3d',
  name: '3D 可视化',
  tagline: 'Three.js 交互式 3D · 大屏数据可视化 · 沙箱即改即看',
  icon: '🧊',
  color: '#38bdf8',
  gradient: 'from-sky-500 to-cyan-400',
  execLangs: ['3d'],
  moduleNames: {
    basic: '3D 世界入门',
    paradigm: '交互与动画',
    advanced: '大屏数据可视化',
    tips: '综合实战',
    best: '行业最佳实践',
    integration: '跨领域融会贯通',
  },
  moduleSubtitles: {
    basic: '三要素 · 几何材质 · 灯光阴影',
    paradigm: '动画循环 · 轨道交互 · 鼠标拾取',
    advanced: '3D 柱状图 · 数据驾驶舱 · 映射思维',
    tips: '粒子系统 · 程序化地球 · 毕业综合',
    best: '代码规范 · 错误处理 · 实例化性能',
    integration: '实时驾驶舱 · 交互展示 · 毕业终章',
  },
};

/** 实用数学课：生活中的算账 —— 买卖、利润、税费、单位换算、钱的时间价值、工作里的数据 */
export const MATH_TRACK: CourseDef = {
  id: 'math',
  name: '实用数学',
  tagline: '贴近生活的算账课 —— 利润、税费、工资与离职补偿、房贷利率、期权，一道题一个真实场景',
  icon: '🧮',
  color: '#f43f5e',
  gradient: 'from-rose-500 to-orange-400',
  execLangs: ['math'],
  logo: 'math',
  moduleNames: {
    basic: '买卖与算账',
    paradigm: '生意与利润',
    advanced: '税费、工资与劳动权益',
    tips: '单位换算与比例',
    best: '利率、期权与钱的时间价值',
    integration: '工作与综合实战',
  },
  moduleSubtitles: {
    basic: '单价比价 · 折扣真相 · 优惠叠加 · AA 分账 · 涨价与降价',
    paradigm: '成本利润率 · 毛利率 · 加成率 · 目标毛利定价 · 盈亏平衡',
    advanced: '价税分离 · 个税累进 · 累计预扣 · 年终奖 · 加班费 · 五险一金 · 离职补偿 · 试用期 · 未休年假',
    tips: '重量体积 · 长度面积速度 · 汇率 · 浓度配比 · 能耗油耗',
    best: '单利复利 · 72 法则 · 房贷 · 分期真实年化 · 通胀与现值 · 存款利息 · LPR · 借贷边界 · 期权盈亏 · 员工期权',
    integration: '增长率 · 漏斗获客 · ROI 回本 · 报价周转 · 数据直觉 · 奶茶店毕业账',
  },
};

/** 求职谈判课：AI 时代的求职全流程 —— 看清局面、写简历、筛公司、面试、谈薪、反问核查与维权 */
export const CAREER_TRACK: CourseDef = {
  id: 'career',
  name: '求职谈判',
  tagline: '面向技术岗位的求职全流程实战 —— 简历 · 择业 · 投递 · 面试 · 谈薪 · 维权',
  icon: '🎯',
  color: '#a3e635',
  gradient: 'from-lime-500 to-emerald-400',
  execLangs: ['career'],
  logo: 'career',
  moduleNames: {
    basic: '看清局面与择业',
    paradigm: '简历：把履历写成证据',
    advanced: '筛选公司与投递',
    tips: '面试问答与常见的"坑"',
    best: '谈薪资与争取权益',
    integration: '反问核查与综合演练',
  },
  moduleSubtitles: {
    basic: '读数据 · AI 对岗位的影响 · 换行还是扩技能 · 用 JD 做调研 · 择业决策 · 持续应对变化',
    paradigm: '简历的目的 · 职责改成果 · 项目经历 · 关键词匹配 · AI 辅助与红线',
    advanced: '公司尽调 · 读懂招聘信息 · 外包与派遣 · 投递漏斗 · 招聘骗局 · 校招、实习与转正',
    tips: '自我介绍 · 项目深挖 · 高频难题 · 压价话术 · 背调与隐私 · AI 面试 · 技术面试',
    best: '年总包 · 市场区间与底线 · 谁先报价 · 可谈的筹码 · 书面确认 · offer 比较 · 签字之前',
    integration: '反问清单 · 判断业务前景 · 入职避坑与维权 · 从投递到 offer 演练',
  },
};

export const COURSES: CourseDef[] = [
  ...LEARNABLE_LANGS.map((l) => ({
    id: l.id as CourseId,
    name: l.name,
    tagline: l.tagline,
    icon: l.id === 'go' ? '🐹' : l.id === 'rust' ? '🦀' : '🐉',
    color: l.color,
    gradient: l.gradient,
    execLangs: [l.id],
    logo: (l.id === 'go' || l.id === 'rust' || l.id === 'cpp') ? l.id : undefined,
  })),
  ALGO_TRACK,
  LINUX_TRACK,
  AGENTDEV_TRACK,
  COLLAB_TRACK,
  GIT_TRACK,
  KB_TRACK,
  CRON_TRACK,
  HONGMENG_TRACK,
  ENGLISH_TRACK,
  THREE3D_TRACK,
  MATH_TRACK,
  CAREER_TRACK,
];

export const COURSE_MAP: Record<CourseId, CourseDef> = Object.fromEntries(
  COURSES.map((c) => [c.id, c]),
) as Record<CourseId, CourseDef>;

export function getCourse(id: string | undefined): CourseDef | undefined {
  return id ? COURSE_MAP[id as CourseId] : undefined;
}

/** 关卡执行配置（语言课直接取语言；算法课由作答语言决定） */
export function getModuleName(course: CourseDef, moduleId: string): string {
  return course.moduleNames?.[moduleId] ?? '';
}

export function getModuleSubtitle(course: CourseDef, moduleId: string, fallback: string): string {
  return course.moduleSubtitles?.[moduleId] ?? fallback;
}

export function executorOf(course: CourseId, execLang?: LanguageId): ExecutorConfig {
  if (course === 'linux') {
    return LANG_MAP['bash'].executor;
  }
  if (course === 'agentdev') {
    return LANG_MAP['javascript'].executor;
  }
  if (course === 'collab') {
    return LANG_MAP['prompt'].executor;
  }
  if (course === 'git') {
    return LANG_MAP['git'].executor;
  }
  if (course === 'kb') {
    return LANG_MAP['kb'].executor;
  }
  if (course === 'cron') {
    return LANG_MAP['cron'].executor;
  }
  if (course === 'algo') {
    const lang = execLang ?? 'javascript';
    return LANG_MAP[lang].executor;
  }
  return LANG_MAP[course === 'harmony' ? 'arkts' : course].executor;
}
