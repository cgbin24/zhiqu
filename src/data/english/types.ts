/**
 * 英语课程 · 练习题数据模型
 *
 * 每个关卡由若干练习条目（EngItem）组成，序列化进 Level.runtime（JSON）；
 * 每个条目携带判题规格（EngCheckSpec），序列化进对应 TestCase.stdin ——
 * 判题引擎（src/judge/english-sim.ts）与交互组件（EnglishExercise）共用同一模型。
 */

/** 判题规格：normalize 后按模式校验 */
export interface EngCheckSpec {
  /** 校验模式 */
  mode: 'text' | 'choice' | 'keywords' | 'match' | 'multi' | 'liveNews' | 'numeric';
  /** numeric（实用数学课）：标准答案数值；unit 为 % 时是百分数数值（如 29.77 表示 29.77%） */
  value?: number;
  /** numeric：绝对容差（缺省按答案小数位推导） */
  tol?: number;
  /** numeric：同样判对的其他数值（如中间过程不做四舍五入得到的结果） */
  alt?: number[];
  /** numeric：答案单位（'%' / 'pct' 表示百分数数值，其余为展示用的单位名，如 '元'） */
  unit?: string;
  /** numeric：答案保留的小数位（输入按此位数四舍五入后比对；缺省 2 位） */
  dp?: number;
  /** 所属练习条目 id（judge 从答案集中取该条目的作答） */
  itemId?: string;
  /** text：可接受的答案集合（归一化后匹配其一） */
  accept?: string[];
  /** choice：正确选项下标（字符串数字） */
  answer?: string;
  /** keywords：关键词组数组 —— 每组内任一词出现即算命中该组，全组命中才通过 */
  keywords?: string[][];
  /** match：配对正确答案 [en, zh][] */
  pairs?: [string, string][];
  /** multi：子检查数组（answer 为对齐的 JSON 数组） */
  subs?: EngCheckSpec[];
  /** 提示用的参考答案文本（仅展示，不参与判定） */
  ref?: string;
}

export interface EngWord {
  word: string;
  phonetic: string;
  zh: string;
  example?: string;
  exampleZh?: string;
}

export interface EngChoice {
  q: string;
  options: string[];
  /** 正确选项下标 */
  answer: number;
  /** 听力选择：TTS 朗读的英文原句（会自动播放） */
  audio?: string;
}

export type EngItem =
  /** 带领拼写：中文释义 + 音标 + 例句，输入单词（逐字母提示） */
  | { kind: 'spell'; id: string; title: string; word: EngWord; check: EngCheckSpec }
  /** 听写：TTS 播放英文，输入听到的句子 */
  | { kind: 'dictation'; id: string; title: string; en: string; zh: string; check: EngCheckSpec }
  /** 带读跟读：TTS 朗读 + 分块跟读 + 默写校验 */
  | { kind: 'readaloud'; id: string; title: string; en: string; zh: string; chunks: string[]; check: EngCheckSpec }
  /** 选择题：语法 / 词汇 / 听力选择（audio 存在时自动朗读题干原句） */
  | { kind: 'choice'; id: string; title: string; q: string; options: string[]; answer: number; audio?: string; check: EngCheckSpec }
  /** 词义配对：点击英文与中文释义两两配对 */
  | { kind: 'match'; id: string; title: string; pairs: [string, string][]; check: EngCheckSpec }
  /** 长难句翻译：成分拆解 + 中文 + 关键词覆盖判分 */
  | { kind: 'translate'; id: string; title: string; en: string; zh: string; chunks: { label: string; text: string }[]; keywords: string[][]; check: EngCheckSpec }
  /** 短文阅读：完形填空（挖空逐空输入）+ 阅读理解选择 */
  | { kind: 'cloze'; id: string; title: string; passage: string; blanks: { answer: string; accept?: string[]; zh: string }[]; questions: EngChoice[]; check: EngCheckSpec }
  /** 场景对话：TTS 对话流（A 为对方 / B 为学习者），挖空填词或选择回应 */
  | { kind: 'dialogue'; id: string; title: string; sceneZh: string; lines: { who: 'A' | 'B'; en: string; zh: string; blank?: { accept: string[] } }[]; check: EngCheckSpec }
  /** 新闻听读：TTS 听写标题 + 大意选择（live = 抓取实时新闻标题，判题端回源校验） */
  | { kind: 'news'; id: string; title: string; live?: boolean; item: { title: string; zh: string; snippet?: string; snippetZh?: string; words: { w: string; zh: string }[] }; choices: EngChoice[]; check: EngCheckSpec }
  /** 文章阅读：分段朗读 + 逐段翻译 + 词汇表 + 阅读理解选择 */
  | { kind: 'article'; id: string; title: string; item: { title: string; titleZh: string; paragraphs: { en: string; zh: string }[]; words: { w: string; zh: string }[] }; questions: EngChoice[]; check: EngCheckSpec }
  /** 每日一句：TTS + 词组拆解 + 默写 */
  | { kind: 'daily'; id: string; title: string; en: string; zh: string; phrases: { p: string; zh: string }[]; check: EngCheckSpec };

export interface EngRuntime {
  items: EngItem[];
}

/** 练习答案集：itemId → 用户答案（复合题为 JSON 字符串） */
export type EngAnswers = Record<string, string>;
