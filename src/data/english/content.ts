import type { EngCheckSpec, EngItem, EngWord } from './types';

/**
 * 英语课程内容池与练习条目构建器。
 *
 * 每个条目自带判题规格（check），关卡数据用它生成 TestCase（规格序列化进
 * TestCase.stdin，参考答案进 TestCase.expected）—— 数据、交互面板、判题三方共用。
 * 答案归一化规则见 src/judge/english-sim.ts（大小写/标点/空白容错）。
 */

let seq = 0;
function uid(base: string): string {
  seq += 1;
  return `${base}-${seq}`;
}

/** 拼写条目：中文释义 + 音标 + 例句 → 输入单词 */
export function spell(word: EngWord, title?: string): EngItem {
  const id = uid('spell');
  const item: EngItem = {
    kind: 'spell',
    id,
    title: title ?? `拼写：${word.zh}（${word.word}）`,
    word,
    check: { mode: 'text', accept: [word.word], itemId: id, ref: word.word },
  };
  return item;
}

/** 听写条目：TTS 播放英文 → 输入听到的句子 */
export function dictation(id: string, en: string, zh: string, title?: string): EngItem {
  const item: EngItem = {
    kind: 'dictation',
    id,
    title: title ?? `听写：${zh}`,
    en,
    zh,
    check: { mode: 'text', accept: [en], itemId: id, ref: en },
  };
  return item;
}

/** 带读跟读条目：TTS 分块朗读 + 默写校验 */
export function readaloud(id: string, title: string, en: string, zh: string, chunks: string[]): EngItem {
  const item: EngItem = {
    kind: 'readaloud',
    id,
    title,
    en,
    zh,
    chunks,
    check: { mode: 'text', accept: [en], itemId: id, ref: en },
  };
  return item;
}

/** 选择条目：语法 / 词汇 / 听力选择（audio 存在时自动朗读题干原句） */
export function choice(id: string, title: string, q: string, options: string[], answer: number, audio?: string): EngItem {
  const item: EngItem = {
    kind: 'choice',
    id,
    title,
    q,
    options,
    answer,
    audio,
    check: { mode: 'choice', answer: String(answer), itemId: id, ref: options[answer] },
  };
  return item;
}

/** 词义配对条目：点击英文与中文释义两两配对 */
export function match(id: string, title: string, pairs: [string, string][]): EngItem {
  const item: EngItem = {
    kind: 'match',
    id,
    title,
    pairs,
    check: { mode: 'match', pairs, itemId: id, ref: pairs.map((p) => `${p[0]}=${p[1]}`).join('，') },
  };
  return item;
}

/** 长难句翻译条目：成分拆解 + 中文 + 关键词覆盖判分 */
export function translate(
  id: string,
  title: string,
  en: string,
  zh: string,
  chunks: { label: string; text: string }[],
  keywords: string[][],
): EngItem {
  const item: EngItem = {
    kind: 'translate',
    id,
    title,
    en,
    zh,
    chunks,
    keywords,
    check: { mode: 'keywords', keywords, itemId: id, ref: en },
  };
  return item;
}

/** 完形填空条目：挖空逐空输入 + 阅读理解选择（multi 复合校验） */
export function cloze(
  id: string,
  title: string,
  passage: string,
  blanks: { answer: string; accept?: string[]; zh: string }[],
  questions: { q: string; options: string[]; answer: number }[],
): EngItem {
  const subs: EngCheckSpec[] = [
    ...blanks.map((b) => ({ mode: 'text' as const, accept: b.accept ?? [b.answer], itemId: id, ref: b.answer })),
    ...questions.map((q) => ({ mode: 'choice' as const, answer: String(q.answer), itemId: id, ref: q.options[q.answer] })),
  ];
  const item: EngItem = {
    kind: 'cloze',
    id,
    title,
    passage,
    blanks,
    questions,
    check: { mode: 'multi', subs, itemId: id, ref: blanks.map((b) => b.answer).join(' / ') },
  };
  return item;
}

/** 场景对话条目：TTS 对话流（A 为对方 / B 为学习者），挖空填词 */
export function dialogue(
  id: string,
  title: string,
  sceneZh: string,
  lines: { who: 'A' | 'B'; en: string; zh: string; blank?: { accept: string[] } }[],
): EngItem {
  const blanks = lines.filter((l) => l.blank);
  const subs: EngCheckSpec[] = blanks.map((b) => ({ mode: 'text', accept: b.blank!.accept, itemId: id, ref: b.blank!.accept.join('/') }));
  const item: EngItem = {
    kind: 'dialogue',
    id,
    title,
    sceneZh,
    lines,
    check: { mode: 'multi', subs, itemId: id, ref: blanks.map((b) => b.blank!.accept.join('/')).join(' / ') },
  };
  return item;
}

/** 新闻听读条目（精选）：TTS 听写标题 + 大意选择 */
export function newsCurated(
  id: string,
  itemTitle: string,
  news: { title: string; zh: string; words: { w: string; zh: string }[] },
  choices: { q: string; options: string[]; answer: number }[],
): EngItem {
  const subs: EngCheckSpec[] = [
    { mode: 'text', accept: [news.title], itemId: id, ref: news.title },
    ...choices.map((q) => ({ mode: 'choice' as const, answer: String(q.answer), itemId: id, ref: q.options[q.answer] })),
  ];
  const item: EngItem = {
    kind: 'news',
    id,
    title: itemTitle,
    item: news,
    choices,
    check: { mode: 'multi', subs, itemId: id, ref: news.zh },
  };
  return item;
}

/** 新闻听读条目（实时）：组件抓取 HN 热榜标题，判题端回源校验 */
export function newsLive(id: string, itemTitle: string): EngItem {
  const item: EngItem = {
    kind: 'news',
    id,
    title: itemTitle,
    live: true,
    item: { title: '', zh: '（运行时抓取当前 HN 热榜第一条标题）', words: [] },
    choices: [],
    check: { mode: 'liveNews', itemId: id, ref: '以当前 Hacker News 热榜为准' },
  };
  return item;
}

/** 文章阅读条目：分段朗读 + 逐段翻译 + 词汇表 + 阅读理解选择（multi 复合校验） */
export function article(
  id: string,
  title: string,
  itemTitle: string,
  titleZh: string,
  paragraphs: { en: string; zh: string }[],
  words: { w: string; zh: string }[],
  questions: { q: string; options: string[]; answer: number }[],
): EngItem {
  const subs: EngCheckSpec[] = questions.map((q) => ({ mode: 'choice' as const, answer: String(q.answer), itemId: id, ref: q.options[q.answer] }));
  const item: EngItem = {
    kind: 'article',
    id,
    title,
    item: { title: itemTitle, titleZh, paragraphs, words },
    questions,
    check: { mode: 'multi', subs, itemId: id, ref: `${itemTitle} · ${questions.map((q) => q.options[q.answer]).join(' / ')}` },
  };
  return item;
}

/** 每日一句条目：TTS + 词组拆解 + 默写 */
export function daily(id: string, en: string, zh: string, phrases: { p: string; zh: string }[], title?: string): EngItem {
  const item: EngItem = {
    kind: 'daily',
    id,
    title: title ?? '每日一句 · 默写',
    en,
    zh,
    phrases,
    check: { mode: 'text', accept: [en], itemId: id, ref: en },
  };
  return item;
}

/* ---------------- 内容池 ---------------- */

/** 高频词池（拼写/配对/记忆复用） */
export const EN_WORDS: Record<string, EngWord> = {
  hello: { word: 'hello', phonetic: '/həˈloʊ/', zh: '你好（问候）', example: 'Hello, nice to meet you.', exampleZh: '你好，很高兴认识你。' },
  thanks: { word: 'thanks', phonetic: '/θæŋks/', zh: '谢谢', example: 'Thanks for your help.', exampleZh: '谢谢你的帮助。' },
  morning: { word: 'morning', phonetic: '/ˈmɔːrnɪŋ/', zh: '早晨', example: 'Good morning, everyone.', exampleZh: '大家早上好。' },
  family: { word: 'family', phonetic: '/ˈfæməli/', zh: '家庭', example: 'I love my family.', exampleZh: '我爱我的家人。' },
  friend: { word: 'friend', phonetic: '/frend/', zh: '朋友', example: 'She is my best friend.', exampleZh: '她是我最好的朋友。' },
  water: { word: 'water', phonetic: '/ˈwɔːtər/', zh: '水', example: 'Would you like some water?', exampleZh: '想喝点水吗？' },
  work: { word: 'work', phonetic: '/wɜːrk/', zh: '工作', example: 'I go to work by subway.', exampleZh: '我坐地铁上班。' },
  home: { word: 'home', phonetic: '/hoʊm/', zh: '家', example: 'Welcome to my home.', exampleZh: '欢迎来我家。' },
  order: { word: 'order', phonetic: '/ˈɔːrdər/', zh: '点餐；订购', example: 'Are you ready to order?', exampleZh: '准备好点餐了吗？' },
  delicious: { word: 'delicious', phonetic: '/dɪˈlɪʃəs/', zh: '美味的', example: 'The soup is delicious.', exampleZh: '这汤很美味。' },
  journey: { word: 'journey', phonetic: '/ˈdʒɜːrni/', zh: '旅程', example: 'Life is a journey.', exampleZh: '人生是一段旅程。' },
  opportunity: { word: 'opportunity', phonetic: '/ˌɑːpərˈtuːnəti/', zh: '机会', example: 'Every failure is an opportunity.', exampleZh: '每次失败都是一次机会。' },
  experience: { word: 'experience', phonetic: '/ɪkˈspɪriəns/', zh: '经验；经历', example: 'Experience is the best teacher.', exampleZh: '经验是最好的老师。' },
  encourage: { word: 'encourage', phonetic: '/ɪnˈkɜːrɪdʒ/', zh: '鼓励', example: 'Teachers encourage us to ask questions.', exampleZh: '老师鼓励我们提问。' },
  interview: { word: 'interview', phonetic: '/ˈɪntərvjuː/', zh: '面试；访谈', example: 'I have an interview tomorrow.', exampleZh: '我明天有个面试。' },
  responsibility: { word: 'responsibility', phonetic: '/rɪˌspɑːnsəˈbɪləti/', zh: '责任', example: 'Success comes with responsibility.', exampleZh: '成功伴随着责任。' },
  restaurant: { word: 'restaurant', phonetic: '/ˈrestrɑːnt/', zh: '餐厅', example: 'This restaurant is popular.', exampleZh: '这家餐厅很受欢迎。' },
  tomorrow: { word: 'tomorrow', phonetic: '/təˈmɑːroʊ/', zh: '明天', example: 'See you tomorrow.', exampleZh: '明天见。' },
  remember: { word: 'remember', phonetic: '/rɪˈmembər/', zh: '记住', example: 'Remember to review your words.', exampleZh: '记得复习单词。' },
  improve: { word: 'improve', phonetic: '/ɪmˈpruːv/', zh: '提升', example: 'Practice improves your English.', exampleZh: '练习能提升你的英语。' },
};

/** 每日一句池（按日期确定性轮换，30 句每月不重样） */
export const EN_DAILY: { en: string; zh: string; phrases: { p: string; zh: string }[] }[] = [
  { en: 'Practice makes perfect.', zh: '熟能生巧。', phrases: [{ p: 'practice', zh: '练习' }, { p: 'makes perfect', zh: '造就完美' }] },
  { en: 'Every journey begins with a single step.', zh: '千里之行，始于足下。', phrases: [{ p: 'journey', zh: '旅程' }, { p: 'a single step', zh: '一步' }] },
  { en: 'Little by little, one goes far.', zh: '积跬步，致千里。', phrases: [{ p: 'little by little', zh: '一点一点地' }, { p: 'go far', zh: '走得更远' }] },
  { en: 'Well begun is half done.', zh: '好的开始是成功的一半。', phrases: [{ p: 'well begun', zh: '良好开端' }, { p: 'half done', zh: '完成一半' }] },
  { en: 'Where there is a will, there is a way.', zh: '有志者事竟成。', phrases: [{ p: 'will', zh: '意志' }, { p: 'a way', zh: '方法/道路' }] },
  { en: 'Actions speak louder than words.', zh: '行动胜于言辞。', phrases: [{ p: 'actions', zh: '行动' }, { p: 'louder than words', zh: '比言语更响亮' }] },
  { en: 'The best time to learn is now.', zh: '学习的最佳时机就是现在。', phrases: [{ p: 'the best time', zh: '最佳时机' }, { p: 'now', zh: '现在' }] },
  { en: 'Rome was not built in a day.', zh: '罗马不是一天建成的。', phrases: [{ p: 'Rome', zh: '罗马' }, { p: 'built', zh: '建成' }, { p: 'in a day', zh: '一天之内' }] },
  { en: 'Knowledge is power.', zh: '知识就是力量。', phrases: [{ p: 'knowledge', zh: '知识' }, { p: 'power', zh: '力量' }] },
  { en: 'Never too old to learn.', zh: '活到老，学到老。', phrases: [{ p: 'never too old', zh: '从不嫌老' }, { p: 'learn', zh: '学习' }] },
  { en: 'Lost time is never found again.', zh: '岁月既往，一去不回。', phrases: [{ p: 'lost time', zh: '逝去的时光' }, { p: 'found again', zh: '找回' }] },
  { en: 'Easier said than done.', zh: '说来容易做来难。', phrases: [{ p: 'easier', zh: '更容易' }, { p: 'said', zh: '说' }, { p: 'done', zh: '做' }] },
  { en: 'Better late than never.', zh: '晚做总比不做强。', phrases: [{ p: 'better late', zh: '晚一点更好' }, { p: 'never', zh: '从不' }] },
  { en: 'Two heads are better than one.', zh: '人多智广。', phrases: [{ p: 'two heads', zh: '两个人' }, { p: 'better than', zh: '胜过' }] },
  { en: 'Practice what you preach.', zh: '言行一致。', phrases: [{ p: 'practice', zh: '实践' }, { p: 'preach', zh: '宣扬' }] },
  { en: 'The early bird catches the worm.', zh: '早起的鸟儿有虫吃。', phrases: [{ p: 'early bird', zh: '早起的鸟' }, { p: 'catches', zh: '捕捉' }, { p: 'worm', zh: '虫子' }] },
  { en: 'Many hands make light work.', zh: '人多力量大。', phrases: [{ p: 'many hands', zh: '许多帮手' }, { p: 'light work', zh: '轻省的活' }] },
  { en: 'Do not judge a book by its cover.', zh: '不要以貌取人。', phrases: [{ p: 'judge', zh: '评判' }, { p: 'cover', zh: '封面' }] },
  { en: 'When in Rome, do as the Romans do.', zh: '入乡随俗。', phrases: [{ p: 'in Rome', zh: '在罗马' }, { p: 'as the Romans do', zh: '像罗马人那样做' }] },
  { en: 'Success is a journey, not a destination.', zh: '成功是旅程，不是终点。', phrases: [{ p: 'success', zh: '成功' }, { p: 'journey', zh: '旅程' }, { p: 'destination', zh: '终点' }] },
  { en: 'Little strokes fell great oaks.', zh: '滴水穿石。', phrases: [{ p: 'little strokes', zh: '轻轻的敲击' }, { p: 'great oaks', zh: '大橡树' }] },
  { en: 'Nothing worth having comes easy.', zh: '值得拥有的从不易得。', phrases: [{ p: 'worth having', zh: '值得拥有' }, { p: 'comes easy', zh: '轻易得到' }] },
  { en: 'Every cloud has a silver lining.', zh: '乌云背后有阳光。', phrases: [{ p: 'cloud', zh: '乌云' }, { p: 'silver lining', zh: '一线银光' }] },
  { en: 'Fortune favors the bold.', zh: '好运眷顾勇者。', phrases: [{ p: 'fortune', zh: '好运' }, { p: 'favors', zh: '眷顾' }, { p: 'bold', zh: '勇敢者' }] },
  { en: 'Fall seven times, stand up eight.', zh: '跌倒七次，站起来八次。', phrases: [{ p: 'fall', zh: '跌倒' }, { p: 'stand up', zh: '站起' }] },
  { en: 'The secret of getting ahead is getting started.', zh: '领先的秘诀在于开始行动。', phrases: [{ p: 'secret', zh: '秘诀' }, { p: 'getting ahead', zh: '领先' }, { p: 'getting started', zh: '着手开始' }] },
  { en: 'Quality over quantity.', zh: '质量胜于数量。', phrases: [{ p: 'quality', zh: '质量' }, { p: 'quantity', zh: '数量' }] },
  { en: 'A little progress each day adds up to big results.', zh: '每天一点进步，累积成大成果。', phrases: [{ p: 'progress', zh: '进步' }, { p: 'adds up to', zh: '累积成' }, { p: 'results', zh: '成果' }] },
  { en: 'Dream big and dare to fail.', zh: '敢于梦想，敢于失败。', phrases: [{ p: 'dream big', zh: '敢于梦想' }, { p: 'dare to fail', zh: '敢于失败' }] },
  { en: 'Stars can not shine without darkness.', zh: '没有黑暗，星星无法闪耀。', phrases: [{ p: 'stars', zh: '星星' }, { p: 'shine', zh: '闪耀' }, { p: 'darkness', zh: '黑暗' }] },
];

/** 新闻精选池（回退内容；实时新闻走 HN API）。snippet = 英文摘要速览（可朗读） */
export const EN_NEWS_POOL: { title: string; zh: string; snippet: string; snippetZh: string; words: { w: string; zh: string }[] }[] = [
  {
    title: 'Open source community releases new AI model',
    zh: '开源社区发布全新 AI 模型',
    snippet: 'The model can write code and answer questions in 40 languages.',
    snippetZh: '该模型能用 40 种语言编写代码并回答问题。',
    words: [{ w: 'open source', zh: '开源' }, { w: 'community', zh: '社区' }, { w: 'release', zh: '发布' }, { w: 'model', zh: '模型' }],
  },
  {
    title: 'Startup raises 50 million dollars for clean energy',
    zh: '初创公司为清洁能源融资五千万美元',
    snippet: 'The money will build solar farms in three countries.',
    snippetZh: '这笔资金将在三个国家建设太阳能电站。',
    words: [{ w: 'startup', zh: '初创公司' }, { w: 'raise', zh: '融资/筹集' }, { w: 'clean energy', zh: '清洁能源' }, { w: 'solar farm', zh: '太阳能电站' }],
  },
  {
    title: 'Developers build faster tools for web apps',
    zh: '开发者构建更快的网页应用工具',
    snippet: 'The new tools load pages twice as fast as last year.',
    snippetZh: '新工具加载页面的速度比去年快一倍。',
    words: [{ w: 'developer', zh: '开发者' }, { w: 'tool', zh: '工具' }, { w: 'load', zh: '加载' }],
  },
  {
    title: 'New study shows short practice improves learning',
    zh: '新研究表明短时练习能提升学习效果',
    snippet: 'Students who practiced ten minutes daily scored 30 percent higher.',
    snippetZh: '每天练习十分钟的学生成绩高出 30%。',
    words: [{ w: 'study', zh: '研究' }, { w: 'practice', zh: '练习' }, { w: 'improve', zh: '提升' }, { w: 'score', zh: '得分' }],
  },
  {
    title: 'Remote work becomes the new normal for tech companies',
    zh: '远程办公成为科技公司的新常态',
    snippet: 'More companies now let engineers work from home three days a week.',
    snippetZh: '越来越多的公司允许工程师每周三天在家办公。',
    words: [{ w: 'remote work', zh: '远程办公' }, { w: 'normal', zh: '常态' }, { w: 'engineer', zh: '工程师' }],
  },
  {
    title: 'Solar power gets cheaper than coal in many countries',
    zh: '多国太阳能发电成本已低于煤电',
    snippet: 'The price of solar panels has fallen for the tenth year in a row.',
    snippetZh: '太阳能板价格已连续第十年下降。',
    words: [{ w: 'solar power', zh: '太阳能' }, { w: 'coal', zh: '煤' }, { w: 'in a row', zh: '连续' }],
  },
  {
    title: 'New app translates languages in real time during calls',
    zh: '新应用可在通话中实时翻译语言',
    snippet: 'The app listens to your voice and speaks the translation in seconds.',
    snippetZh: '应用听取你的语音，并在几秒内说出翻译。',
    words: [{ w: 'translate', zh: '翻译' }, { w: 'real time', zh: '实时' }, { w: 'voice', zh: '语音' }],
  },
  {
    title: 'Scientists map the ocean floor with underwater robots',
    zh: '科学家用水下机器人绘制海底地图',
    snippet: 'The robots send data back to ships while they dive.',
    snippetZh: '机器人在下潜的同时把数据传回船上。',
    words: [{ w: 'scientist', zh: '科学家' }, { w: 'ocean floor', zh: '海底' }, { w: 'underwater', zh: '水下的' }],
  },
  {
    title: 'City libraries open 24-hour study rooms for students',
    zh: '城市图书馆为学生开放 24 小时自习室',
    snippet: 'Students can book a free seat with a library card.',
    snippetZh: '学生用借书证就能免费预约座位。',
    words: [{ w: 'library', zh: '图书馆' }, { w: 'study room', zh: '自习室' }, { w: 'book', zh: '预约' }],
  },
  {
    title: 'Electric cars now travel farther on one charge',
    zh: '电动汽车单次充电续航更远',
    snippet: 'New batteries add twenty percent more range than last year.',
    snippetZh: '新电池比去年多出百分之二十的续航。',
    words: [{ w: 'electric car', zh: '电动汽车' }, { w: 'charge', zh: '充电' }, { w: 'battery', zh: '电池' }],
  },
  {
    title: 'Video games help students practice foreign languages',
    zh: '电子游戏帮助学生练习外语',
    snippet: 'Players who chat in English improve faster than silent players.',
    snippetZh: '用英语聊天的玩家比不说话的玩家进步更快。',
    words: [{ w: 'video game', zh: '电子游戏' }, { w: 'chat', zh: '聊天' }, { w: 'player', zh: '玩家' }],
  },
  {
    title: 'Free coding courses attract millions of beginners',
    zh: '免费编程课程吸引数百万初学者',
    snippet: 'The most popular course teaches Python in thirty short videos.',
    snippetZh: '最热门的课程用 30 个短视频教 Python。',
    words: [{ w: 'coding', zh: '编程' }, { w: 'course', zh: '课程' }, { w: 'beginner', zh: '初学者' }],
  },
];
