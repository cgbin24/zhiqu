import type { EngItem } from './types';
import type { Difficulty, Level, ModuleId, TestCase } from '@/types';
import {
  daily, choice, cloze, dictation, dialogue, match, newsCurated, newsLive, readaloud, spell, translate,
  EN_DAILY, EN_NEWS_POOL,
} from './content';

/** 关卡构建器：items → runtime(JSON) + tests(逐条校验规格) */
function mk(
  module: ModuleId,
  order: number,
  id: string,
  title: string,
  difficulty: Difficulty,
  xp: number,
  goals: string[],
  brief: string,
  task: string,
  items: EngItem[],
  hints: [string, string, string],
): Level {
  return {
    id,
    lang: 'english',
    module,
    order,
    title,
    difficulty,
    xp,
    goals,
    brief,
    task,
    runtime: JSON.stringify({ items }),
    tests: items.map((item) => ({
      name: item.title,
      stdin: JSON.stringify(item.check),
      expected: item.check.ref ?? '',
    })) as TestCase[],
    hints,
    solution: '参考答案见每题判题反馈（提交后逐条展示）。',
  };
}

/* ================= 模块一：词汇与拼写 ================= */

export const EN_BASIC: Level[] = [
  mk(
    'basic', 1, 'en-basic-1', '问候与介绍 · 带领拼写', 1, 15,
    ['掌握 5 个高频问候词的拼写', '听音辨认单词', '建立字母提示的拼写习惯'],
    `## 带领拼写：从"认识"到"写出"

背单词最有效的方式不是看，而是**拼写输出**：看中文释义 → 逐字母拼出 → 听音校验。

- 点 🔊 听发音（可多听几遍）
- 输入拼写后点每题的「校对」即时反馈
- 卡壳时用「提示一个字母」，但提示会降低本关星级评价

> 💡 每个词都配有例句，先读例句再拼写，记忆更牢固。`,
    `根据中文释义与例句，拼写出对应的英文单词。全部正确后点「提交评测」。`,
    [
      spell({ word: 'hello', phonetic: '/həˈloʊ/', zh: '你好（问候）', example: 'Hello, nice to meet you.', exampleZh: '你好，很高兴认识你。' }),
      spell({ word: 'thanks', phonetic: '/θæŋks/', zh: '谢谢', example: 'Thanks for your help.', exampleZh: '谢谢你的帮助。' }),
      spell({ word: 'morning', phonetic: '/ˈmɔːrnɪŋ/', zh: '早晨', example: 'Good morning, everyone.', exampleZh: '大家早上好。' }),
      spell({ word: 'friend', phonetic: '/frend/', zh: '朋友', example: 'She is my best friend.', exampleZh: '她是我最好的朋友。' }),
      daily('en-basic-1-daily', EN_DAILY[0].en, EN_DAILY[0].zh, EN_DAILY[0].phrases),
    ],
    ['先看例句理解用法，再按音节分段拼写：hel-lo、mor-ning', 'th 的咬舌音对应 th 开头，注意别写成 s', 'daily 是每日一句默写：先点 🔊 听，再默写'],
  ),
  mk(
    'basic', 2, 'en-basic-2', '日常生活词汇 · 拼写强化', 1, 15,
    ['拼写 6 个日常高频词', '完成一次词义配对挑战'],
    `## 拼写强化 + 词义配对

本关在拼写基础上加入**词义配对**：点击英文词，再点击对应的中文释义完成配对——这是百词斩、多邻国都验证过的高效巩固方式。`,
    `完成全部拼写与配对练习。`,
    [
      spell({ word: 'family', phonetic: '/ˈfæməli/', zh: '家庭', example: 'I love my family.', exampleZh: '我爱我的家人。' }),
      spell({ word: 'water', phonetic: '/ˈwɔːtər/', zh: '水', example: 'Would you like some water?', exampleZh: '想喝点水吗？' }),
      spell({ word: 'work', phonetic: '/wɜːrk/', zh: '工作', example: 'I go to work by subway.', exampleZh: '我坐地铁上班。' }),
      spell({ word: 'home', phonetic: '/hoʊm/', zh: '家', example: 'Welcome to my home.', exampleZh: '欢迎来我家。' }),
      spell({ word: 'friend', phonetic: '/frend/', zh: '朋友', example: 'She is my best friend.', exampleZh: '她是我最好的朋友。' }),
      match('en-basic-2-m1', '词义配对：连线英文与中文', [
        ['family', '家庭'], ['friend', '朋友'], ['water', '水'], ['work', '工作'],
      ]),
    ],
    ['配对题：先点英文词，再点中文释义；配错会标红', '拼不出的词先读例句找语感', 'family 的结尾是 -ly'],
  ),
  mk(
    'basic', 3, 'en-basic-3', '听写入门 · 先听后写', 2, 20,
    ['听 TTS 朗读并听写 4 个短句', '训练耳朵对整句的敏感度'],
    `## 听写：听力与拼写的桥梁

听写是被验证最有效的听力训练法（精听）。流程：🔊 播放句子 → 听懂大意 → 逐词写下 → 校对。

- 每题可以反复点 🔊，语速适中
- 注意句首大写不影响判定，标点可省略`,
    `点 🔊 听句子，把听到的英文完整输入到输入框。`,
    [
      dictation('en-basic-3-d1', 'Nice to meet you.', '很高兴认识你。'),
      dictation('en-basic-3-d2', 'Thank you very much.', '非常感谢你。'),
      dictation('en-basic-3-d3', 'See you tomorrow.', '明天见。'),
      dictation('en-basic-3-d4', 'Have a good day.', '祝你今天愉快。'),
      choice('en-basic-3-c1', '听力选择：听句子选中文意思', '🔊 听录音，选出正确释义', ['今天过得愉快', '明天见', '谢谢'], 1, 'See you tomorrow.'),
    ],
    ['听两遍再写：第一遍抓大意，第二遍补细节', 'meet you 是固定搭配', 'have a good day = 祝你愉快'],
  ),
  mk(
    'basic', 4, 'en-basic-4', '短句默写综合', 2, 20,
    ['跟读并默写 2 个实用句型', '听写 2 个句子', '综合检验模块一成果'],
    `## 默写综合：听、读、写三合一

先跟读（带读）建立语感，再默写检验记忆——读、写双通道巩固，遗忘率更低。`,
    `完成跟读打卡与默写，全部通过后提交。`,
    [
      readaloud('en-basic-4-r1', '跟读：How are you today?', 'How are you today?', '你今天好吗？', ['How are you', 'today']),
      readaloud('en-basic-4-r2', '跟读：I am fine, thank you.', 'I am fine, thank you.', '我很好，谢谢你。', ['I am fine', 'thank you']),
      dictation('en-basic-4-d1', 'What is your name?', '你叫什么名字？'),
      dictation('en-basic-4-d2', 'My name is Li Ming.', '我的名字叫李明。'),
      spell({ word: 'remember', phonetic: '/rɪˈmembər/', zh: '记住', example: 'Remember to review your words.', exampleZh: '记得复习单词。' }),
      spell({ word: 'improve', phonetic: '/ɪmˈpruːv/', zh: '提升', example: 'Practice improves your English.', exampleZh: '练习能提升你的英语。' }),
    ],
    ['How are you 与 I am fine 是最经典的问答对', 'name 前面用 My name is… 句型', 'improve：im-prove，注意中间是prove'],
  ),
];

/* ================= 模块二：句型与表达 ================= */

export const EN_PARADIGM: Level[] = [
  mk(
    'paradigm', 1, 'en-paradigm-1', '基本句型 · 主谓宾', 2, 20,
    ['掌握 SVO 主谓宾语序', '用关键词完成两句翻译'],
    `## 英语的基本语序：主语 + 谓语 + 宾语

英语是**SVO 语言**：我(I) 喜欢(like) 音乐(music) → I like music。

翻译题按**关键词覆盖**判分：只要句中包含规定的关键表达（顺序无关）即算通过——大胆组织你自己的句子。`,
    `把中文句子翻译成英文，判题按关键词覆盖计分。`,
    [
      translate('en-paradigm-1-t1', '翻译：我喜欢音乐', 'I like music.', '我喜欢音乐',
        [{ label: '主语', text: 'I' }, { label: '谓语', text: 'like' }, { label: '宾语', text: 'music' }],
        [['like'], ['music']]),
      translate('en-paradigm-1-t2', '翻译：她有一只猫', 'She has a cat.', '她有一只猫',
        [{ label: '主语', text: 'She' }, { label: '谓语', text: 'has' }, { label: '宾语', text: 'a cat' }],
        [['has', 'have'], ['cat']]),
      choice('en-paradigm-1-c1', '选择：___ a book.（我有一本书）', 'I ___ a book.', ['have', 'has', 'am'], 0),
      choice('en-paradigm-1-c2', '选择：She ___ to school.（她去上学）', 'She ___ to school.', ['go', 'goes', 'going'], 1),
    ],
    ['第三人称单数（she/he）动词要加 s：has、goes', 'like 后面直接接名词', '翻译题不用追求与参考完全一致，关键词命中即可'],
  ),
  mk(
    'paradigm', 2, 'en-paradigm-2', '时态与完形填空', 2, 20,
    ['区分一般现在时与现在进行时', '完成一篇短文完形填空'],
    `## 时态：am/is/are doing = 正在做

现在进行时 = be + 动词 ing：I **am reading**.（我正在阅读）

完形填空是阅读与语法的综合训练：先通读全文理解大意，再逐空填写。`,
    `阅读短文，把挖空处补充完整，并完成文后的理解选择题。`,
    [
      cloze('en-paradigm-2-cloze', '完形：My Morning',
        'Every morning, I ___1___ up at seven. I ___2___ a shower and have breakfast. Then I ___3___ to work by subway. My sister ___4___ to school by bike.',
        [
          { answer: 'get', zh: '起床' },
          { answer: 'take', zh: 'take a shower 洗澡' },
          { answer: 'go', zh: 'go to work 去上班' },
          { answer: 'goes', zh: '第三人称单数' },
        ],
        [
          { q: '「我」怎么去上班？', options: ['By subway', 'By bike', 'On foot'], answer: 0 },
          { q: 'Who goes to school by bike?', options: ['I', 'My sister', 'My brother'], answer: 1 },
        ]),
      choice('en-paradigm-2-c1', '选择：现在进行时结构', 'I ___ reading now.', ['am', 'is', 'are'], 0),
    ],
    ['主语 I 用 get/go；my sister 是第三人称单数用 gets/goes', 'now 提示现在进行时：am/is/are + doing', '完形先跳过生词空，把能填的填完再回头'],
  ),
  mk(
    'paradigm', 3, 'en-paradigm-3', '常用短语配对', 2, 20,
    ['掌握 8 个高频短语', '两组短语配对挑战'],
    `## 短语（Phrase）是口语的地基

母语者不说孤立的词，而是说**短语块**：get up（起床）、have breakfast（吃早餐）……记忆短语块能让你脱口而出。`,
    `完成两组短语配对。`,
    [
      match('en-paradigm-3-m1', '配对：日常作息短语', [
        ['get up', '起床'], ['have breakfast', '吃早餐'], ['go to work', '去上班'], ['go to bed', '上床睡觉'],
      ]),
      match('en-paradigm-3-m2', '配对：社交表达', [
        ['excuse me', '打扰一下'], ['of course', '当然'], ['no problem', '没问题'], ['see you later', '回头见'],
      ]),
      spell({ word: 'delicious', phonetic: '/dɪˈlɪʃəs/', zh: '美味的', example: 'The soup is delicious.', exampleZh: '这汤很美味。' }),
      spell({ word: 'restaurant', phonetic: '/ˈrestrɑːnt/', zh: '餐厅', example: 'This restaurant is popular.', exampleZh: '这家餐厅很受欢迎。' }),
    ],
    ['配对先做有把握的，再排除剩下的', 'excuse me 是打断别人前的礼貌用语', 'restaurant 的重音在第一音节 RES'],
  ),
  mk(
    'paradigm', 4, 'en-paradigm-4', '情景默写', 2, 20,
    ['听写 3 个情景句子', '完成 1 句情景翻译'],
    `## 情景默写：把句子放进场景

孤立背句子容易忘，放进**场景**（点餐、问路、告别）记忆更牢。`,
    `听 TTS 并默写句子，最后完成情景翻译。`,
    [
      dictation('en-paradigm-4-d1', 'Could I see the menu, please?', '请给我看下菜单好吗？'),
      dictation('en-paradigm-4-d2', 'How much is it?', '这个多少钱？'),
      dictation('en-paradigm-4-d3', 'It was delicious.', '它很美味。'),
      translate('en-paradigm-4-t1', '翻译：我想点一份沙拉', 'I would like a salad.', '我想点一份沙拉',
        [{ label: '礼貌表达', text: 'I would like' }, { label: '宾语', text: 'a salad' }],
        [['would like', 'want'], ['salad']]),
    ],
    ['would like 比 want 更礼貌', '点餐开头：Could I see the menu, please?', 'How much is it? 问价格万能句'],
  ),
];

/* ================= 模块三：阅读与长难句 ================= */

export const EN_ADVANCED: Level[] = [
  mk(
    'advanced', 1, 'en-advanced-1', '短文阅读入门', 2, 25,
    ['读懂 80 词短文', '完成 3 道理解选择题'],
    `## 阅读策略：先读题，再读文

先看题目带着问题读，再通读全文抓主旨——这是所有阅读考试的第一原则。

阅读时点 🔊 可以听全文朗读，训练"眼耳同步"。`,
    `阅读短文《A New Friend》，完成 3 道理解选择题。`,
    [
      cloze('en-advanced-1-cloze', '阅读理解：A New Friend',
        'Last week, I moved to a new school. At first I was ___1___ because I did not know anyone. Then a girl named Amy sat next to me and said hello. We talked about our favorite books and quickly became ___2___. Now we eat lunch together every day. Making friends is easier when you are ___3___ to others.',
        [
          { answer: 'afraid', zh: '害怕的' },
          { answer: 'friends', zh: '朋友' },
          { answer: 'kind', zh: '友善的' },
        ],
        [
          { q: 'Why was the writer afraid at first?', options: ['The school was big', 'He/She knew no one', 'Amy was unfriendly'], answer: 1 },
          { q: 'What did they talk about?', options: ['Favorite books', 'Weekend plans', 'Teachers'], answer: 0 },
          { q: 'How often do they eat lunch together?', options: ['Never', 'Every day', 'Once a week'], answer: 1 },
        ]),
      choice('en-advanced-1-c1', '主旨题：这段文字讲什么？', 'What is the passage mainly about?', ['Making a new friend', 'A school exam', 'A boring week'], 0),
    ],
    ['Last week 提示全文是过去叙述', 'be kind to others = 对他人友善', '先读三道题再读短文，效率翻倍'],
  ),
  mk(
    'advanced', 2, 'en-advanced-2', '阅读理解训练', 3, 25,
    ['读懂观点型短文', '完成 4 道理解选择题'],
    `## 阅读理解：抓观点句

观点型文章的主旨通常在**首句**或**末句**。本篇讲"短时练习优于长时突击"——与平台的设计理念一致。`,
    `阅读短文《Practice a Little Every Day》，完成 4 道理解选择题。`,
    [
      choice('en-advanced-2-q1', '主旨题', 'What does the author think works best?', ['One long practice session', 'A little practice every day', 'Practicing only before exams'], 1,
        'Practice a little every day. Short sessions help your brain remember better than one long session.'),
      choice('en-advanced-2-q2', '细节题', 'What does the brain do during sleep?', ['It forgets words', 'It organizes what you learned', 'It stops working'], 1,
        'Your brain organizes new words during sleep.'),
      choice('en-advanced-2-q3', '推断题', 'What does "give up" mean here?', ['继续练习', '放弃', '睡觉'], 1,
        'Do not give up when progress feels slow.'),
      choice('en-advanced-2-q4', '态度题', 'What is the author attitude?', ['支持每日练习', '反对练习', '无所谓'], 0),
    ],
    ['q1 的答案就是首句', 'give up = 放弃（固定短语）', '态度题看作者的用词倾向：helps / better 都是积极词'],
  ),
  mk(
    'advanced', 3, 'en-advanced-3', '长难句翻译 I', 3, 30,
    ['拆解 3 个长难句的句子成分', '按关键词完成英译'],
    `## 长难句拆解法：先切成分，再组句子

长难句不可怕，按**主谓宾定状**切块即可：
- 主语（谁）+ 谓语（做什么）+ 宾语（对象）
- 修饰成分（定语从句/介词短语）挂在被修饰词后面

每题给出成分拆解参考，按关键词覆盖判分。`,
    `阅读成分拆解参考，把中文句子翻译成英文。`,
    [
      translate('en-advanced-3-t1', '翻译：学习一门新语言需要时间和耐心。',
        'Learning a new language takes time and patience.', '学习一门新语言需要时间和耐心。',
        [{ label: '动名词主语', text: 'Learning a new language' }, { label: '谓宾', text: 'takes time and patience' }],
        [['learning', 'to learn'], ['time'], ['patience']]),
      translate('en-advanced-3-t2', '翻译：每天练习一点是进步的最好方式。',
        'Practicing a little every day is the best way to improve.', '每天练习一点是进步的最好方式。',
        [{ label: '动名词主语', text: 'Practicing a little every day' }, { label: '系表', text: 'is the best way' }],
        [['practicing', 'practice'], ['best way']]),
      translate('en-advanced-3-t3', '翻译：我喜欢的书在桌子上。', 'The book that I like is on the table.', '我喜欢的书在桌子上。',
        [{ label: '主语+定语从句', text: 'The book that I like' }, { label: '系表', text: 'is on the table' }],
        [['book'], ['table'], ['that']]),
    ],
    ['动名词（doing）可以当主语：Learning is fun', 'that I like 是定语从句，修饰 the book', '关键词命中即可，语序可自由调整'],
  ),
  mk(
    'advanced', 4, 'en-advanced-4', '长难句翻译 II', 4, 30,
    ['拆解含从句与被动语态的长难句', '完成 3 句高难度翻译'],
    `## 进阶拆解：被动语态与复杂从句

- 被动语态：be + 过去分词（The app **was built** by students.）
- when/that 引导的从句挂在主句上，先找主句主干。`,
    `完成 3 句高难度翻译。`,
    [
      translate('en-advanced-4-t1', '翻译：这个应用是由一群学生开发的。', 'This app was built by a group of students.', '这个应用是由一群学生开发的。',
        [{ label: '被动语态', text: 'was built' }, { label: '施动者', text: 'by a group of students' }],
        [['built', 'developed'], ['students']]),
      translate('en-advanced-4-t2', '翻译：当你遇到不会的单词时，试着从上下文猜意思。', 'When you meet a word you do not know, try to guess its meaning from the context.', '当你遇到不会的单词时，试着从上下文猜意思。',
        [{ label: 'when 从句', text: 'When you meet a word you do not know' }, { label: '主句', text: 'try to guess its meaning from the context' }],
        [['when'], ['guess'], ['context']]),
      translate('en-advanced-4-t3', '翻译：老师鼓励我们的方式让我难忘。', 'The way the teacher encouraged us is unforgettable.', '老师鼓励我们的方式让我难忘。',
        [{ label: '主语+定语从句', text: 'The way the teacher encouraged us' }, { label: '系表', text: 'is unforgettable' }],
        [['teacher'], ['encouraged'], ['unforgettable']]),
    ],
    ['被动语态的标志是 be + 过去分词', 'guess … from the context = 从上下文猜', 'the way 后面省略了 that 的定语从句'],
  ),
];

/* ================= 模块四：听力与跟读 ================= */

export const EN_TIPS: Level[] = [
  mk(
    'tips', 1, 'en-tips-1', '数字与时间听力', 2, 25,
    ['听写 4 个含数字/时间的句子', '训练对数字的即时反应'],
    `## 听力专项：数字与时间

数字是听力中最容易漏的信息：时刻、价格、年份。TTS 语速适中，反复听再写。`,
    `点 🔊 听句子，听写完整句子。`,
    [
      dictation('en-tips-1-d1', 'The meeting starts at nine thirty.', '会议九点半开始。'),
      dictation('en-tips-1-d2', 'The train leaves at half past six.', '火车六点半出发。'),
      dictation('en-tips-1-d3', 'Today is October the first.', '今天是十月一日。'),
      dictation('en-tips-1-d4', 'My birthday is on May the fourth.', '我的生日是五月四日。'),
    ],
    ['nine thirty = 9:30，half past six = 6:30', '日期用 on：on May the fourth', '先写数字再补句子骨架'],
  ),
  mk(
    'tips', 2, 'en-tips-2', '跟读训练 · 分块带读', 2, 25,
    ['分块跟读 3 个长句', '完成 3 句默写校验'],
    `## 跟读法：影子练习（Shadowing）

跟读是口语与听力的双训练：**听一块 → 跟读一块**，模仿语音语调。本关把长句切成短语块，逐块带读，最后整句默写校验。`,
    `先逐块点 🔊 跟读，打卡后完成整句默写。`,
    [
      readaloud('en-tips-2-r1', '跟读：The early bird catches the worm.', 'The early bird catches the worm.', '早起的鸟儿有虫吃。', ['The early bird', 'catches the worm']),
      readaloud('en-tips-2-r2', '跟读：I would like to improve my English.', 'I would like to improve my English.', '我想提升我的英语。', ['I would like to', 'improve my English']),
      readaloud('en-tips-2-r3', '跟读：Learning a language opens new doors.', 'Learning a language opens new doors.', '学习一门语言会打开新的大门。', ['Learning a language', 'opens new doors']),
    ],
    ['影子练习：落后原声 1-2 秒跟读', 'would like to + 动词原形', 'opens new doors = 打开新的大门（比喻）'],
  ),
  mk(
    'tips', 3, 'en-tips-3', '听力选择', 3, 25,
    ['完成 4 道听力选择题', '训练听音抓关键信息'],
    `## 听力选择：听音抓关键词

每题会自动播放一句英文，从四个中文选项中选出正确的翻译。听不懂就再点 🔊 重听——听力是"磨耳朵"磨出来的。`,
    `听 TTS 播放的句子，选出正确的中文翻译。`,
    [
      choice('en-tips-3-q1', '听力选择', '🔊 听录音选译文', ['她在读书', '他在看书/她喜欢书', '他们在做饭'], 1, 'She likes reading books.'),
      choice('en-tips-3-q2', '听力选择', '🔊 听录音选译文', ['他明天去北京', '他昨天去了北京', '他想去北京'], 1, 'He went to Beijing yesterday.'),
      choice('en-tips-3-q3', '听力选择', '🔊 听录音选译文', ['这个多少钱？', '现在几点了？', '你在哪里？'], 1, 'What time is it now?'),
      choice('en-tips-3-q4', '听力选择', '🔊 听录音选译文', ['请关门', '请把门打开', '请开窗'], 1, 'Please open the door.'),
    ],
    ['went 是 go 的过去式', 'What time is it now? 问时间', 'open the door = 把门打开'],
  ),
  mk(
    'tips', 4, 'en-tips-4', '听力默写综合', 3, 25,
    ['听写 3 个长句', '跟读 1 个挑战句'],
    `## 听力综合检验

模块四的收尾：长句听写 + 挑战跟读。听不懂的句子先拆块听。`,
    `完成全部听写与跟读。`,
    [
      dictation('en-tips-4-d1', 'I would like to order a cup of coffee.', '我想点一杯咖啡。'),
      dictation('en-tips-4-d2', 'The restaurant is near the train station.', '餐厅在火车站附近。'),
      dictation('en-tips-4-d3', 'Could you say that again more slowly?', '你能再说慢一点吗？'),
      readaloud('en-tips-4-r1', '跟读：Practice does not make perfect, but it makes progress.', 'Practice does not make perfect, but it makes progress.', '练习不会带来完美，但会带来进步。', ['Practice', 'does not make perfect', 'but it makes progress']),
    ],
    ['order a cup of coffee = 点一杯咖啡', 'near = 在…附近', 'Could you say that again? 是听力求助万能句'],
  ),
];

/* ================= 模块五：场景对话 ================= */

export const EN_BEST: Level[] = [
  mk(
    'best', 1, 'en-best-1', '场景对话 · 点餐', 2, 25,
    ['听读点餐对话全流程', '完成 2 处情景填空'],
    `## 场景对话：在餐厅

对话学习法：先整段听 TTS 理解场景 → 逐句跟读 → 完成挖空。A 是服务员（Waiter），B 是你（You）。`,
    `听对话流，把挖空处补充完整。`,
    [
      dialogue('en-best-1-dlg', '对话：在餐厅点餐', '场景：你在一家餐厅准备点餐', [
        { who: 'A', en: 'Good evening! Are you ready to order?', zh: '晚上好！准备好点餐了吗？' },
        { who: 'B', en: 'Yes, ___1___ see the menu, please?', zh: '是的，能看下菜单吗？', blank: { accept: ['could i', 'can i', 'may i'] } },
        { who: 'A', en: 'Of course. Here you are.', zh: '当然，给您。' },
        { who: 'B', en: 'I ___2___ a steak and a salad.', zh: '我想要一份牛排和一份沙拉。', blank: { accept: ['would like', 'want'] } },
        { who: 'A', en: 'Great choice. Anything to drink?', zh: '好选择。要喝的吗？' },
        { who: 'B', en: 'Just water, thanks.', zh: '水就好，谢谢。' },
      ]),
      choice('en-best-1-c1', '选择：服务员问 ready to order 的意思是', 'Are you ready to order? 什么意思？', ['你准备好点餐了吗？', '你准备好结账了吗？', '你想坐哪里？'], 0),
      choice('en-best-1-c2', '选择：礼貌表达"我想要…"', '哪种说法最礼貌？', ['I want a steak.', 'Give me a steak.', 'I would like a steak.'], 2),
    ],
    ['Could I… / May I… 都是礼貌请求', 'would like 比 want 更正式礼貌', 'Just water, thanks = 就水就好（简略回答）'],
  ),
  mk(
    'best', 2, 'en-best-2', '场景对话 · 问路与交通', 2, 25,
    ['听读问路对话', '完成 2 处填空 + 1 组交通短语配对'],
    `## 场景对话：问路

问路三件套：Excuse me（引起注意）→ How do I get to…?（怎么去）→ Thanks a lot（致谢）。`,
    `听问路对话，完成填空与短语配对。`,
    [
      dialogue('en-best-2-dlg', '对话：怎么去火车站？', '场景：你在陌生城市问路', [
        { who: 'B', en: 'Excuse me, how do I ___1___ to the train station?', zh: '打扰一下，怎么去火车站？', blank: { accept: ['get'] } },
        { who: 'A', en: 'Go straight and turn left at the bank.', zh: '直走，在银行那里左转。' },
        { who: 'B', en: 'Is it ___2___ from here?', zh: '离这里远吗？', blank: { accept: ['far'] } },
        { who: 'A', en: 'About ten minutes on foot.', zh: '步行大约十分钟。' },
        { who: 'B', en: 'Thanks a lot!', zh: '多谢！' },
      ]),
      match('en-best-2-m1', '配对：交通方式', [
        ['on foot', '步行'], ['by subway', '坐地铁'], ['by bus', '坐公交'], ['by taxi', '打车'],
      ]),
    ],
    ['How do I get to…? = 我怎么去…（万能问路句）', 'turn left/right = 左转/右转', 'on foot = 步行（固定搭配，不加 by）'],
  ),
  mk(
    'best', 3, 'en-best-3', '场景对话 · 面试英语', 3, 30,
    ['听读面试对话', '完成 2 处填空 + 1 句翻译'],
    `## 场景对话：英文面试

面试高频句：Self-introduction（自我介绍）→ strengths & weaknesses（优缺点）→ why this company（为什么选我们）。`,
    `听面试对话，完成填空与翻译。`,
    [
      dialogue('en-best-3-dlg', '对话：英文面试', '场景：你在一家公司面试', [
        { who: 'A', en: 'Tell me about ___1___.', zh: '介绍一下你自己。', blank: { accept: ['yourself'] } },
        { who: 'B', en: 'I am a hard-working developer with three years of experience.', zh: '我是一名勤奋的开发者，有三年经验。' },
        { who: 'A', en: 'Why do you want to join us?', zh: '为什么想加入我们？' },
        { who: 'B', en: 'Because your company ___2___ great products.', zh: '因为贵公司做的产品很棒。', blank: { accept: ['build', 'builds', 'make', 'makes'] } },
        { who: 'A', en: 'Impressive. We will contact you soon.', zh: '印象深刻，我们会尽快联系你。' },
      ]),
      translate('en-best-3-t1', '翻译：我有五年的工作经验。', 'I have five years of work experience.', '我有五年的工作经验。',
        [{ label: '主谓', text: 'I have' }, { label: '宾语', text: 'five years of work experience' }],
        [['five years'], ['experience']]),
    ],
    ['Tell me about yourself = 自我介绍万能开头', 'with three years of experience = 有三年经验（介词短语后置）', 'join us = 加入我们'],
  ),
  mk(
    'best', 4, 'en-best-4', '场景对话 · 旅行入住', 3, 30,
    ['听读酒店入住对话', '完成 2 处填空 + 2 道选择'],
    `## 场景对话：酒店入住

入住三问：预订（reservation）→ 房型（room type）→ 早餐（breakfast included?）。`,
    `听入住对话，完成填空与选择题。`,
    [
      dialogue('en-best-4-dlg', '对话：酒店前台入住', '场景：你到达酒店前台', [
        { who: 'B', en: 'Hi, I have a ___1___ under the name Li.', zh: '你好，我有一个以"李"的姓氏预订的房间。', blank: { accept: ['reservation', 'booking'] } },
        { who: 'A', en: 'Let me check… Yes, a double room for two nights.', zh: '我查一下…是的，双人间两晚。' },
        { who: 'B', en: 'Is breakfast ___2___?', zh: '含早餐吗？', blank: { accept: ['included'] } },
        { who: 'A', en: 'Yes, from seven to ten in the morning.', zh: '是的，早上七点到十点。' },
        { who: 'B', en: 'Perfect. What time is check-out?', zh: '太好了。退房时间是几点？' },
      ]),
      choice('en-best-4-c1', '选择：reservation 的意思是', 'What does "reservation" mean?', ['预订', '延迟', '折扣'], 0),
      choice('en-best-4-c2', '选择：check-out 的意思是', 'What does "check-out" mean?', ['入住登记', '退房', '打扫房间'], 1),
    ],
    ['a reservation under the name… = 以某名字预订的房间', 'Is breakfast included? = 含早餐吗（固定问法）', 'check-in 入住 / check-out 退房'],
  ),
];

/* ================= 模块六：综合实战 ================= */

export const EN_INTEGRATION: Level[] = [
  mk(
    'integration', 1, 'en-integration-1', '每日一句精讲', 2, 25,
    ['精学 2 句每日一句（词组拆解 + 默写）', '完成 1 句听写'],
    `## 每日一句：句子记忆法

背句子比背单词高效：句子自带**语境**。每句先看词组拆解，听 TTS，再默写。`,
    `学习两句每日一句并默写，完成 1 句听写。`,
    [
      daily('en-integration-1-da1', EN_DAILY[0].en, EN_DAILY[0].zh, EN_DAILY[0].phrases, '每日一句 I'),
      daily('en-integration-1-da2', EN_DAILY[3].en, EN_DAILY[3].zh, EN_DAILY[3].phrases, '每日一句 II'),
      dictation('en-integration-1-d1', 'Practice makes perfect.', '熟能生巧。'),
    ],
    ['词组拆解是默写的脚手架：先记块再连句', 'makes 用第三人称单数（主语 practice）', '默写大小写不敏感，放心作答'],
  ),
  mk(
    'integration', 2, 'en-integration-2', '新闻听读 I · 精选标题', 3, 30,
    ['听写 2 条新闻标题', '完成 2 道大意选择'],
    `## 新闻听读：真实语料的最佳来源

科技新闻标题句式紧凑、词汇高频复现，是进阶阅读的最佳入口。先听 🔊，再默写标题，最后做大意选择。`,
    `完成两条新闻标题听写与大意选择。`,
    [
      newsCurated('en-integration-2-n1', '新闻听读 · 开源 AI', EN_NEWS_POOL[0], [
        { q: '这条新闻的主题是？', options: ['开源 AI 模型发布', '公司倒闭', '游戏发布'], answer: 0 },
      ]),
      newsCurated('en-integration-2-n2', '新闻听读 · 清洁能源', EN_NEWS_POOL[1], [
        { q: '这家初创公司融资金额是？', options: ['500 万美元', '5000 万美元', '5 亿美元'], answer: 1 },
      ]),
    ],
    ['标题听写大小写与标点不影响判定', 'release = 发布；raise = 融资', '大意选择题先排除明显离谱的选项'],
  ),
  mk(
    'integration', 3, 'en-integration-3', '新闻听读 II · 实时资讯', 4, 40,
    ['抓取当前实时热榜标题', '听写一条真实新闻标题（判题端回源校验）'],
    `## 实时资讯：和真实世界一起学英语

本关会抓取 **Hacker News 当前的热榜标题**——你听写的将是此刻真实世界里正在发生的新闻。

流程：选一条标题 → 点 🔊 听 → 听写输入 → 提交评测（判题端会回源校验标题是否在当前热榜中，并检查词重叠率 ≥ 60%）。

> ⚠️ 热榜会随时间轮换，听写后请尽快提交。网络不可用时按自评通过。`,
    `抓取实时热榜，选一条标题听写，提交评测（判题端回源校验）。`,
    [
      newsCurated('en-integration-3-n1', '新闻听读 · 热身', EN_NEWS_POOL[2], [
        { q: '这条新闻讲的是什么变快了？', options: ['网页应用工具', '火箭', '地铁'], answer: 0 },
      ]),
      newsCurated('en-integration-3-n2', '新闻听读 · 学习研究', EN_NEWS_POOL[3], [
        { q: '研究表明什么能提升学习效果？', options: ['长时间突击', '短时练习', '不练习'], answer: 1 },
      ]),
      newsLive('en-integration-3-n3', '实时新闻 · 听写当下热榜头条'),
    ],
    ['实时新闻听写需词重叠率 ≥ 60%，抓住实词（名词/动词）', '热榜轮换后原标题可能失效，尽快提交', '离线时该项按自评通过，不会卡关'],
  ),
  mk(
    'integration', 4, 'en-integration-4', '毕业综合测验', 4, 50,
    ['综合运用全部技能通过毕业测验', '拼写/翻译/选择/听写四类混合'],
    `## 毕业测验：一门外语的起点

覆盖全课程技能：拼写、翻译、选择、听写。通过本关即完成英语课程——但语言学习的真正终点在课程之外：保持每日接触。

> 🎓 恭喜走完英语闯关全程。用案例库继续练习，用每日一句保持手感。`,
    `完成毕业综合测验：拼写 / 翻译 / 选择 / 听写混合。`,
    [
      spell({ word: 'opportunity', phonetic: '/ˌɑːpərˈtuːnəti/', zh: '机会', example: 'Every failure is an opportunity.', exampleZh: '每次失败都是一次机会。' }),
      spell({ word: 'experience', phonetic: '/ɪkˈspɪriəns/', zh: '经验；经历', example: 'Experience is the best teacher.', exampleZh: '经验是最好的老师。' }),
      spell({ word: 'responsibility', phonetic: '/rɪˌspɑːnsəˈbɪləti/', zh: '责任', example: 'Success comes with responsibility.', exampleZh: '成功伴随着责任。' }),
      translate('en-integration-4-t1', '翻译：坚持每天学一点英语。', 'Keep learning a little English every day.', '坚持每天学一点英语。',
        [{ label: '祈使句', text: 'Keep learning a little English' }, { label: '时间状语', text: 'every day' }],
        [['keep'], ['every day']]),
      translate('en-integration-4-t2', '翻译：进步最大的时刻是你犯错之后。', 'The biggest progress happens after you make mistakes.', '进步最大的时刻是你犯错之后。',
        [{ label: '主语', text: 'The biggest progress' }, { label: '谓语', text: 'happens' }, { label: '状语从句', text: 'after you make mistakes' }],
        [['progress'], ['mistakes']]),
      choice('en-integration-4-c1', '选择：choose the correct word', 'She ___ to improve her English every day.', ['practices', 'practice', 'practicing'], 0),
      dictation('en-integration-4-d1', 'Never stop learning.', '永远不要停止学习。'),
    ],
    ['responsibility：res-pon-si-bi-li-ty 六个音节分段记', 'happens 第三人称单数加 s', 'Keep + doing = 坚持做某事'],
  ),
];
