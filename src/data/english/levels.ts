import type { EngItem } from './types';
import type { Difficulty, Level, ModuleId, TestCase } from '@/types';
import {
  daily, choice, cloze, dictation, dialogue, match, newsCurated, newsLive, readaloud, spell, translate, article,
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

/* ================= 模块一：生存英语 ================= */

export const EN_BASIC: Level[] = [
  mk('basic', 1, 'en-basic-1', '初次见面 · 打招呼与自我介绍', 1, 15,
    ['学会 5 种打招呼方式', '能自我介绍（名字、来自哪里）', '完成一段初次见面对话'],
    `## 场景：你在国际交流会上遇见新朋友

这是英语学习的起点——**打招呼和自我介绍**是最常用的生存英语。先用拼写掌握核心词汇，然后进入一段真实的初次见面对话。`,
    `先拼写核心词汇，再进入对话场景完成互动。`,
    [
      spell({ word: 'hello', phonetic: '/həˈloʊ/', zh: '你好', example: 'Hello! How are you?', exampleZh: '你好！你好吗？' }),
      spell({ word: 'name', phonetic: '/neɪm/', zh: '名字', example: 'My name is Li Ming.', exampleZh: '我的名字叫李明。' }),
      spell({ word: 'nice', phonetic: '/naɪs/', zh: '好的；愉快的', example: 'Nice to meet you.', exampleZh: '很高兴认识你。' }),
      spell({ word: 'thanks', phonetic: '/θæŋks/', zh: '谢谢', example: 'Thanks a lot!', exampleZh: '多谢！' }),
      match('en-basic-1-m1', '配对：打招呼用语', [
        ['Hi!', '你好！'], ['Good morning', '早上好'], ['Nice to meet you', '很高兴认识你'], ['See you', '再见'],
      ]),
      dialogue('en-basic-1-d1', '对话：初次见面', '场景：国际交流会上，你遇到了一个新朋友', [
        { who: 'A', en: 'Hi! I am Tom. What is your name?', zh: '你好！我叫 Tom。你叫什么名字？' },
        { who: 'B', en: '___1___ Li Ming. Nice to meet you!', zh: '我叫李明。很高兴认识你！', blank: { accept: ['my name is', "i'm", 'i am'] } },
        { who: 'A', en: 'Nice to meet you too! Where are you from?', zh: '我也是！你来自哪里？' },
        { who: 'B', en: '___2___ China. How about you?', zh: '我来自中国。你呢？', blank: { accept: ["i'm from", 'i am from', 'i come from'] } },
        { who: 'A', en: 'I am from London. Do you like it here?', zh: '我来自伦敦。你喜欢这里吗？' },
        { who: 'B', en: 'Yes, ___3___!', zh: '是的，非常喜欢！', blank: { accept: ['i love it', 'i do', 'yes'] } },
        { who: 'A', en: 'Great! See you around?', zh: '太好了！回头见？' },
        { who: 'B', en: '___4___! Bye!', zh: '好的！拜拜！', blank: { accept: ['sure', 'ok', 'yes'] } },
      ]),
      readaloud('en-basic-1-r1', '跟读：自我介绍', 'My name is Li Ming. I am from China.', '我叫李明，我来自中国。', ['My name is', 'Li Ming', 'I am from China']),
      dictation('en-basic-1-d2', 'Nice to meet you too.', '我也很高兴认识你。'),
      choice('en-basic-1-c1', '选择：第一次见面最合适的问候是？', 'Which is the BEST way to greet someone new?', ['Hey, what is up?', 'Nice to meet you.', 'See you later!'], 1),
      choice('en-basic-1-c2', '选择：回答 Where are you from?', 'How do you answer "Where are you from?"', ['I am from China.', 'I like China.', 'Thank you.'], 0),
      daily('en-basic-1-daily', EN_DAILY[0].en, EN_DAILY[0].zh, EN_DAILY[0].phrases),
    ],
    ['My name is… = 我叫…（也可用 I am…）', 'Where are you from? = 你来自哪里（初次见面高频问句）', 'Nice to meet you (too) 只在第一次见面时用'],
  ),
  mk('basic', 2, 'en-basic-2', '咖啡馆 · 点一杯咖啡的完整体验', 1, 15,
    ['学会咖啡馆核心词汇', '完成一段完整点咖啡对话（10 句）', '听写一句咖啡馆用语'],
    `## 场景：走进一家咖啡馆

从进门到拿到咖啡，一段完整的点咖啡体验。先学会关键词，再进入对话——你会发现每个词都在对话里"活"了起来。`,
    `先拼写关键词汇，然后进入咖啡馆对话，最后听写一句收尾。`,
    [
      spell({ word: 'coffee', phonetic: '/ˈkɔːfi/', zh: '咖啡', example: 'A cup of coffee, please.', exampleZh: '请给我一杯咖啡。' }),
      spell({ word: 'order', phonetic: '/ˈɔːrdər/', zh: '点餐；订购', example: 'Are you ready to order?', exampleZh: '准备好点了吗？' }),
      spell({ word: 'water', phonetic: '/ˈwɔːtər/', zh: '水', example: 'Just water, thanks.', exampleZh: '水就好，谢谢。' }),
      match('en-basic-2-m1', '配对：点咖啡用语', [
        ['a latte', '拿铁'], ['iced', '冰的'], ['medium', '中杯'], ['a little bit of milk', '一点点奶'],
      ]),
      dialogue('en-basic-2-d1', '对话：在咖啡馆点一杯拿铁', '场景：你走进一家咖啡馆，走到柜台前', [
        { who: 'A', en: 'Good morning! What can I get for you today?', zh: '早上好！今天想喝点什么？' },
        { who: 'B', en: 'Hi! ___1___ a latte, please.', zh: '你好！请给我一杯拿铁。', blank: { accept: ['can i get', 'could i have', 'i would like'] } },
        { who: 'A', en: 'Sure! What size?', zh: '好的！要多大杯？' },
        { who: 'B', en: '___2___, please.', zh: '中杯，谢谢。', blank: { accept: ['medium', 'middle size', 'grande'] } },
        { who: 'A', en: 'Would you like it hot or iced?', zh: '要热的还是冰的？' },
        { who: 'B', en: '___3___, please.', zh: '热的，谢谢。', blank: { accept: ['hot'] } },
        { who: 'A', en: 'Any milk or sugar?', zh: '要加奶或糖吗？' },
        { who: 'B', en: 'Just a ___4___ of milk, please.', zh: '加一点点奶就好。', blank: { accept: ['little', 'bit'] } },
        { who: 'A', en: 'That is 4 dollars 50 cents.', zh: '一共 4 美元 50 美分。' },
        { who: 'B', en: 'Here you go. ___5___!', zh: '给你。谢谢！', blank: { accept: ['thanks', 'thank you'] } },
        { who: 'A', en: 'Your latte will be ready in a minute!', zh: '您的拿铁马上就好！' },
      ]),
      readaloud('en-basic-2-r1', '跟读：礼貌点单', 'Could I have a medium latte, please?', '请给我一杯中杯拿铁。', ['Could I have', 'a medium latte', 'please']),
      choice('en-basic-2-c1', '选择：What can I get for you? 什么意思？', 'What does "What can I get for you?" mean?', ['你能给我什么？', '你想喝/买什么？', '你去哪里？'], 1),
      choice('en-basic-2-c2', '选择：店员问 Would you like it hot or iced?', 'Hot or iced?', ['加奶', '热的还是冰的', '大杯还是小杯'], 1),
      dictation('en-basic-2-dt1', 'A cup of coffee, please.', '请给我一杯咖啡。'),
    ],
    ['What can I get for you? = 点餐/点 drink 万能开场', 'Could I have… = 礼貌请求（比 Can I 更正式）', 'a little bit of = 一点点'],
  ),
  mk('basic', 3, 'en-basic-3', '问路 · 在陌生城市找到方向', 2, 20,
    ['学会 6 个问路关键词', '完成一段问路对话', '掌握交通方式表达'],
    `## 场景：在陌生城市找到火车站

在陌生的城市迷路了怎么办？学会问路三件套：**Excuse me**（引起注意）→ **How do I get to…?**（怎么去）→ **Thanks**（致谢）。`,
    `拼写关键词汇，然后完成问路对话。`,
    [
      spell({ word: 'street', phonetic: '/striːt/', zh: '街道', example: 'Go down this street.', exampleZh: '沿着这条街走。' }),
      spell({ word: 'left', phonetic: '/left/', zh: '左', example: 'Turn left at the bank.', exampleZh: '在银行那里左转。' }),
      spell({ word: 'right', phonetic: '/raɪt/', zh: '右', example: 'Then turn right.', exampleZh: '然后右转。' }),
      spell({ word: 'far', phonetic: '/fɑːr/', zh: '远的', example: 'Is it far from here?', exampleZh: '离这里远吗？' }),
      match('en-basic-3-m1', '配对：交通方式', [
        ['on foot', '步行'], ['by subway', '坐地铁'], ['by bus', '坐公交'], ['by taxi', '打车'],
      ]),
      dialogue('en-basic-3-d1', '对话：怎么去火车站？', '场景：你在陌生城市问路', [
        { who: 'B', en: 'Excuse me, how do I ___1___ to the train station?', zh: '打扰一下，怎么去火车站？', blank: { accept: ['get'] } },
        { who: 'A', en: 'Go ___2___ this street and turn left at the bank.', zh: '沿这条街走，在银行左转。', blank: { accept: ['down', 'along'] } },
        { who: 'B', en: 'Is it ___3___ from here?', zh: '离这里远吗？', blank: { accept: ['far'] } },
        { who: 'A', en: 'About ten minutes on foot. Or you can take the ___4___.', zh: '步行大约十分钟，也可以坐地铁。', blank: { accept: ['subway'] } },
        { who: 'B', en: 'Thanks so much! Have a nice day!', zh: '非常感谢！祝你好运！' },
        { who: 'A', en: 'You too!', zh: '你也是！' },
      ]),
      readaloud('en-basic-3-r1', '跟读：问路开场', 'Excuse me, how do I get to the train station?', '打扰一下，请问火车站怎么走？', ['Excuse me', 'how do I get to', 'the train station']),
      choice('en-basic-3-c1', '选择：Turn left at the bank. 什么意思？', 'What does "Turn left at the bank" mean?', ['在银行右转', '在银行左转', '银行在左边'], 1),
      dictation('en-basic-3-d2', 'Go straight and turn right.', '直走然后右转。'),
    ],
    ['How do I get to…? = 万能问路句', 'turn left/right = 左转/右转', 'on foot 不加 by（固定搭配）'],
  ),
  mk('basic', 4, 'en-basic-4', '日常作息 · 描述你的一天', 2, 20,
    ['掌握日常作息短语', '听写作息句子', '完成一段作息对话'],
    `## 场景：描述你的一天

从起床到睡觉——你的日常作息是英语口语最常用的对话素材。掌握这些短语块，你就能自然描述一天的生活。`,
    `完成短语配对、听写和作息对话。`,
    [
      spell({ word: 'usually', phonetic: '/ˈjuːʒuəli/', zh: '通常', example: 'I usually get up at seven.', exampleZh: '我通常七点起床。' }),
      match('en-basic-4-m1', '配对：日常作息短语', [
        ['get up', '起床'], ['have breakfast', '吃早餐'], ['go to work', '去上班'], ['go to bed', '上床睡觉'],
      ]),
      dictation('en-basic-4-dt1', 'I get up at seven every morning.', '我每天早上七点起床。'),
      dictation('en-basic-4-d2', 'She goes to bed at ten.', '她十点上床睡觉。'),
      dialogue('en-basic-4-d1', '对话：你的一天是怎么过的？', '场景：新同事问你日常作息', [
        { who: 'A', en: 'So, what time do you usually ___1___ up?', zh: '你通常几点起床？', blank: { accept: ['get'] } },
        { who: 'B', en: 'I get up at seven and have breakfast.', zh: '七点起床，然后吃早餐。' },
        { who: 'A', en: 'Do you go to work by subway?', zh: '你坐地铁上班吗？' },
        { who: 'B', en: 'No, I walk. It only takes ___2___ minutes.', zh: '不，我走路，只要十五分钟。', blank: { accept: ['fifteen', '15'] } },
        { who: 'A', en: 'Nice! What do you do after work?', zh: '不错！下班后做什么？' },
        { who: 'B', en: 'I usually ___3___ dinner and watch some English videos.', zh: '通常做晚饭，然后看英语视频。', blank: { accept: ['have', 'make', 'cook'] } },
        { who: 'A', en: 'Sounds like a good routine!', zh: '听起来作息很健康！' },
      ]),
      readaloud('en-basic-4-r1', '跟读：描述作息', 'I get up at seven and have breakfast.', '我七点起床，然后吃早餐。', ['I get up', 'at seven', 'and have breakfast']),
      choice('en-basic-4-c1', '选择：What time do you get up? 什么意思？', 'What does "What time do you get up?" mean?', ['你什么时候睡觉？', '你几点起床？', '你在哪里起床？'], 1),
      daily('en-basic-4-daily', EN_DAILY[2].en, EN_DAILY[2].zh, EN_DAILY[2].phrases),
    ],
    ['get up = 起床（不等于 wake up 醒来）', 'It takes + 时间 = 花多长时间', 'have dinner = 吃晚饭（三餐都用 have）'],
  ),
  mk('basic', 5, 'en-basic-5', '打电话与预约', 2, 20,
    ['学会电话常用表达', '完成一段电话预约对话', '掌握留言与回电表达'],
    `## 场景：打电话预约牙医

电话英语是纯听力的实战——看不到表情和手势，全靠耳朵和礼貌用语。**Hold on**（稍等）和 **leave a message**（留言）是接打电话的两大高频句。`,
    `先拼写关键词，再完成电话预约对话，最后听写巩固。`,
    [
      spell({ word: 'call', phonetic: '/kɔːl/', zh: '打电话；呼叫', example: 'I will call you later.', exampleZh: '我稍后打给你。' }),
      spell({ word: 'message', phonetic: '/ˈmesɪdʒ/', zh: '消息；留言', example: 'Leave a message after the beep.', exampleZh: '嘀声后请留言。' }),
      match('en-basic-5-m1', '配对：电话用语', [
        ['hold on', '稍等'], ['leave a message', '留言'], ['call back', '回电'], ['hang up', '挂断'],
      ]),
      dialogue('en-basic-5-d1', '对话：电话预约牙医', '场景：你打电话给牙医诊所预约', [
        { who: 'A', en: 'Good morning, Sunny Dental. How can I help you?', zh: '早上好，阳光牙科。有什么可以帮您？' },
        { who: 'B', en: 'Hi, I would like to ___1___ an appointment.', zh: '你好，我想预约一次就诊。', blank: { accept: ['book', 'make'] } },
        { who: 'A', en: 'Sure. How about Tuesday at three?', zh: '好的。周二三点怎么样？' },
        { who: 'B', en: '___2___ works for me.', zh: '那个时间我可以。', blank: { accept: ['that time', 'tuesday', 'sure'] } },
        { who: 'A', en: 'May I have your ___3___, please?', zh: '请问您的姓名？', blank: { accept: ['name'] } },
        { who: 'B', en: 'It is Li Ming.', zh: '李明。' },
        { who: 'A', en: 'OK, see you on Tuesday!', zh: '好的，周二见！' },
      ]),
      readaloud('en-basic-5-r1', '跟读：礼貌找人', 'Could I speak to Mr. Wang, please?', '请问能请王先生接电话吗？', ['Could I speak to', 'Mr. Wang', 'please']),
      dictation('en-basic-5-dt1', 'I will call you back in five minutes.', '我五分钟后给你回电。'),
      choice('en-basic-5-c1', '选择：Hold on, please. 什么意思？', 'What does "Hold on, please" mean on the phone?', ['请挂断', '请稍等', '请留言'], 1),
      choice('en-basic-5-c2', '选择：Would you like to leave a message? 怎么回应最好？', 'How do you BEST answer "Would you like to leave a message?"', ['Yes, please tell her I called.', 'I am fine, thanks.', 'See you later!'], 0),
    ],
    ['Hold on = 稍等（别挂）', 'book an appointment = 预约（book 也能当动词）', 'That time works for me = 那个时间我可以'],
  ),
  mk('basic', 6, 'en-basic-6', '打车出行', 2, 20,
    ['学会打车全流程英语', '完成一段打车去机场对话', '掌握车费与收据表达'],
    `## 场景：打车赶飞机

出租车里语速快、路线描述多——**Turn left/right**（左转/右转）、**fare**（车费）、**receipt**（收据）是三件套。`,
    `先拼写关键词，然后完成打车对话。`,
    [
      spell({ word: 'driver', phonetic: '/ˈdraɪvər/', zh: '司机', example: 'The driver knows the way.', exampleZh: '司机认识路。' }),
      spell({ word: 'change', phonetic: '/tʃeɪndʒ/', zh: '零钱；找零', example: 'Here is your change.', exampleZh: '这是您的找零。' }),
      match('en-basic-6-m1', '配对：打车用语', [
        ['get in', '上车'], ['fare', '车费'], ['receipt', '收据'], ['traffic', '交通'],
      ]),
      dialogue('en-basic-6-d1', '对话：打车去机场', '场景：你在路边打车赶飞机', [
        { who: 'B', en: 'Hi, could you take me to the ___1___?', zh: '你好，能带我去机场吗？', blank: { accept: ['airport'] } },
        { who: 'A', en: 'Sure! Get in, please.', zh: '当然！请上车。' },
        { who: 'B', en: 'Could you drive a bit ___2___? I am in a hurry.', zh: '能开快一点吗？我赶时间。', blank: { accept: ['faster', 'faster than that'] } },
        { who: 'A', en: 'No problem. It takes about twenty minutes.', zh: '没问题。大约二十分钟。' },
        { who: 'B', en: 'How much is the ___3___?', zh: '车费多少？', blank: { accept: ['fare'] } },
        { who: 'A', en: 'Thirty dollars.', zh: '三十美元。' },
        { who: 'B', en: 'Here you are. Could I have a ___4___?', zh: '给你。能给我一张收据吗？', blank: { accept: ['receipt'] } },
      ]),
      dictation('en-basic-6-dt1', 'Please turn left at the next street.', '请在下一条街左转。'),
      readaloud('en-basic-6-r1', '跟读：说明目的地', 'Could you take me to the airport, please?', '请带我去机场，好吗？', ['Could you take me', 'to the airport', 'please']),
      choice('en-basic-6-c1', '选择：fare 什么意思？', 'What does "fare" mean in a taxi?', ['车费', '公平', '遥远的'], 0),
      choice('en-basic-6-c2', '选择：Here is your change. 什么意思？', 'What does "Here is your change" mean?', ['这是找零', '这是车费', '请换一下'], 0),
    ],
    ['take me to… = 带我去…', 'in a hurry = 赶时间', 'Could I have a receipt? = 能给我收据吗'],
  ),
];

/* ================= 模块二：日常对话进阶 ================= */

export const EN_PARADIGM: Level[] = [
  mk('paradigm', 1, 'en-paradigm-1', '餐厅 · 从入座到买单', 2, 25,
    ['掌握餐厅全流程英语', '完成一段完整餐厅对话（14 句）', '学会礼貌表达 would like'],
    `## 场景：在餐厅吃完一整顿饭

从入座到点餐到买单——一段**完整的餐厅体验**对话。这次对话更长更自然，有追问、有反应、有礼貌用语。`,
    `先学关键表达，然后完成完整餐厅对话。`,
    [
      spell({ word: 'delicious', phonetic: '/dɪˈlɪʃəs/', zh: '美味的', example: 'The food was delicious!', exampleZh: '食物很美味！' }),
      spell({ word: 'menu', phonetic: '/ˈmenjuː/', zh: '菜单', example: 'Could I see the menu?', exampleZh: '能看下菜单吗？' }),
      choice('en-paradigm-1-c1', '选择：最礼貌的点餐表达', 'Which is the MOST polite way to order?', ['I want a steak.', 'Give me a steak.', 'I would like a steak, please.'], 2),
      match('en-paradigm-1-m1', '配对：餐厅用语', [
        ['the bill', '账单'], ['waiter', '服务员'], ['tomato soup', '番茄汤'], ['Enjoy!', '请慢用'],
      ]),
      dialogue('en-paradigm-1-d1', '对话：在餐厅从入座到买单', '场景：你和朋友走进一家餐厅', [
        { who: 'A', en: 'Good evening! Table for two?', zh: '晚上好！两位吗？' },
        { who: 'B', en: 'Yes, ___1___, thanks.', zh: '是的，两位，谢谢。', blank: { accept: ['please'] } },
        { who: 'A', en: 'Right this way. Here is your ___2___.', zh: '这边请。这是您的菜单。', blank: { accept: ['menu'] } },
        { who: 'B', en: 'Thanks. Could I ___3___ the soup of the day?', zh: '我能问问今日例汤是什么吗？', blank: { accept: ['ask about', 'hear about'] } },
        { who: 'A', en: 'It is tomato soup — very popular!', zh: '是番茄汤——非常受欢迎！' },
        { who: 'B', en: 'Sounds good! We will ___4___ two soups and a pizza.', zh: '听起来不错！我们要两份汤和一份披萨。', blank: { accept: ['have', 'order', 'take'] } },
        { who: 'A', en: 'Excellent choice. It will be ready in 15 minutes.', zh: '好选择。15 分钟后就好。' },
        { who: 'B', en: '___5___ time! Thank you.', zh: '不着急！谢谢。', blank: { accept: ['take your', 'no rush'] } },
        { who: 'A', en: 'Here are your dishes. Enjoy!', zh: '您的菜来了。请慢用！' },
        { who: 'B', en: 'Wow, this looks ___6___! Thank you.', zh: '哇，看起来太棒了！谢谢。', blank: { accept: ['delicious', 'amazing', 'great'] } },
        { who: 'A', en: 'Was everything ok?', zh: '一切还满意吗？' },
        { who: 'B', en: 'Yes, ___7___! Could we have the bill, please?', zh: '非常好！可以买单了吗？', blank: { accept: ['delicious', 'perfect', 'great'] } },
        { who: 'A', en: 'Of course. That is 25 dollars.', zh: '当然，一共 25 美元。' },
      ]),
      choice('en-paradigm-1-c2', '选择：Was everything ok? 服务员在问什么？', 'What is the waiter asking?', ['食物做好了没', '用餐是否满意', '要不要打包'], 1),
      dictation('en-paradigm-1-dt1', 'Could we have the bill, please?', '请给我们买单。'),
      readaloud('en-paradigm-1-r1', '跟读：礼貌买单', 'Could we have the bill, please?', '请问可以买单了吗？', ['Could we have', 'the bill', 'please']),
    ],
    ['Table for two = 两人桌', 'No rush = 不着急（别赶）', 'Could we have the bill? = 买单礼貌说法'],
  ),
  mk('paradigm', 2, 'en-paradigm-2', '购物 · 买到你想要的', 2, 25,
    ['学会购物核心词汇', '完成一段购物对话（10 句）', '掌握价格和尺寸表达'],
    `## 场景：在服装店买衣服

从进店到试穿到决定——一段完整的购物对话。学会问价格、选尺寸、做决定。`,
    `拼写关键词汇，然后完成购物对话。`,
    [
      spell({ word: 'size', phonetic: '/saɪz/', zh: '尺寸', example: 'What size do you need?', exampleZh: '你需要什么尺寸？' }),
      spell({ word: 'price', phonetic: '/praɪs/', zh: '价格', example: 'What is the price?', exampleZh: '价格是多少？' }),
      dialogue('en-paradigm-2-d1', '对话：在服装店买一件毛衣', '场景：你在一家服装店里', [
        { who: 'A', en: 'Hello! Can I help you find anything?', zh: '你好！需要帮忙找什么吗？' },
        { who: 'B', en: 'I am looking for a ___1___, size medium.', zh: '我在找一件毛衣，中号。', blank: { accept: ['sweater'] } },
        { who: 'A', en: 'Sure! We have this one in blue and gray.', zh: '有的！这件有蓝色和灰色。' },
        { who: 'B', en: 'Can I ___2___ it on?', zh: '能试穿吗？', blank: { accept: ['try'] } },
        { who: 'A', en: 'Of course! The fitting room is over there.', zh: '当然！试衣间在那边。' },
        { who: 'B', en: 'Thanks… Hmm, it ___3___ a bit small.', zh: '谢谢…嗯，有点小。', blank: { accept: ['fits', 'seems', 'looks'] } },
        { who: 'A', en: 'Would you like a large instead?', zh: '要不要换大号？' },
        { who: 'B', en: 'Yes, ___4___.', zh: '好的，麻烦了。', blank: { accept: ['please'] } },
        { who: 'A', en: 'Here you are. That is 35 dollars.', zh: '给您。35 美元。' },
        { who: 'B', en: 'I will take it! ___5___ you!', zh: '我要了！谢谢你！', blank: { accept: ['thank'] } },
      ]),
      dictation('en-paradigm-2-dt1', 'Can I try it on?', '我能试穿吗？'),
      readaloud('en-paradigm-2-r1', '跟读：说明来意', 'I am looking for a sweater, size medium.', '我在找一件毛衣，中号。', ['I am looking for', 'a sweater', 'size medium']),
      choice('en-paradigm-2-c1', '选择：Can I try it on? 什么意思？', 'What does "Can I try it on?" mean?', ['我能扔掉它吗？', '我能试穿吗？', '我能买下它吗？'], 1),
      choice('en-paradigm-2-c2', '选择：I will take it. 什么意思？', 'What does "I will take it" mean in a shop?', ['我会拿走它（决定买了）', '我会退掉它', '我再看看'], 0),
      match('en-paradigm-2-m1', '配对：购物用语', [
        ['try on', '试穿'], ['fitting room', '试衣间'], ['on sale', '打折'], ['a bit small', '有点小'],
      ]),
    ],
    ['try it on = 试穿（on 表示穿在身上）', 'a bit + 形容词 = 有点…（a bit small 有点小）', 'I will take it = 我要了（买下）'],
  ),
  mk('paradigm', 3, 'en-paradigm-3', '闲聊 · 天气与周末计划', 2, 25,
    ['学会闲聊的开场和回应', '谈论周末计划（be going to）', '完成一段闲聊对话'],
    `## 场景：茶水间的闲聊

闲聊（Small Talk）是英语社交的润滑剂——天气、周末计划、兴趣爱好。学会开场和回应，对话自然流动。`,
    `学习闲聊表达，然后完成一段茶水间闲聊对话。`,
    [
      spell({ word: 'weather', phonetic: '/ˈweðər/', zh: '天气', example: 'The weather was beautiful.', exampleZh: '天气特别好。' }),
      spell({ word: 'weekend', phonetic: '/ˈwiːkend/', zh: '周末', example: 'Did you have a good weekend?', exampleZh: '周末过得好吗？' }),
      choice('en-paradigm-3-c1', '闲聊开场：哪个问题最适合闲聊？', 'Which is the BEST small talk question?', ['How old are you?', 'Did you have a good weekend?', 'What is your salary?'], 1),
      dialogue('en-paradigm-3-d1', '对话：茶水间闲聊', '场景：周一早上，你在茶水间遇到同事', [
        { who: 'A', en: 'Morning! Did you have a good ___1___?', zh: '早！周末过得好吗？', blank: { accept: ['weekend'] } },
        { who: 'B', en: 'Yes, thanks! I went hiking. The ___2___ was beautiful.', zh: '挺好的！去徒步了，天气特别好。', blank: { accept: ['weather'] } },
        { who: 'A', en: 'Oh nice! I stayed home and watched movies.', zh: '不错！我在家看电影来着。' },
        { who: 'B', en: '___3___! What did you watch?', zh: '真的吗！看了什么？', blank: { accept: ['really', 'oh really', 'cool'] } },
        { who: 'A', en: 'A documentary about the ocean. It was ___4___!', zh: '一部关于海洋的纪录片，太震撼了！', blank: { accept: ['amazing', 'incredible', 'great'] } },
        { who: 'B', en: 'I should watch that. Any plans for next weekend?', zh: '我也该看看。下周末有计划吗？' },
        { who: 'A', en: 'I am going to ___5___ my parents.', zh: '打算去看我父母。', blank: { accept: ['visit', 'see'] } },
        { who: 'B', en: 'Sounds like fun! Have a good one.', zh: '不错！祝你愉快。' },
      ]),
      match('en-paradigm-3-m1', '配对：闲聊回应', [
        ['Oh really?', '哦真的吗？'], ['That sounds fun!', '听起来很有趣！'], ['I should watch that.', '我也该看看'], ['Have a good one.', '祝你愉快'],
      ]),
      dictation('en-paradigm-3-d2', 'Did you have a good weekend?', '你周末过得好吗？'),
      readaloud('en-paradigm-3-r1', '跟读：周末计划', 'I am going to visit my parents this weekend.', '这周末我打算去看我父母。', ['I am going to', 'visit my parents', 'this weekend']),
      choice('en-paradigm-3-c2', '选择：be going to 表示什么？', 'What does "I am going to visit" mean?', ['我正在参观', '我打算去参观', '我参观过了'], 1),
    ],
    ['Did you have a good weekend? = 周一闲聊万能开场', 'be going to = 打算做某事（将来计划）', '回应对方时加追问（Oh really? What…?）让对话流动'],
  ),
  mk('paradigm', 4, 'en-paradigm-4', '制定计划 · 邀请与安排', 3, 25,
    ['学会邀请和回应的表达', '完成一段安排计划的对话', '掌握时间表达'],
    `## 场景：约朋友周末出去玩

学会发出邀请（Would you like to…?）、接受（I would love to!）、婉拒（I am afraid I can't.）——社交必备三件套。`,
    `完成计划安排对话。`,
    [
      spell({ word: 'ticket', phonetic: '/ˈtɪkɪt/', zh: '门票', example: 'How much is a ticket?', exampleZh: '门票多少钱？' }),
      spell({ word: 'museum', phonetic: '/mjuːˈziːəm/', zh: '博物馆', example: 'Let us meet at the museum entrance.', exampleZh: '我们在博物馆入口碰面。' }),
      match('en-paradigm-4-m1', '配对：时间与邀约', [
        ['at 2 pm', '下午两点'], ['on Saturday', '在周六'], ['this weekend', '这周末'], ['How about…?', '…怎么样？'],
      ]),
      dialogue('en-paradigm-4-d1', '对话：约朋友去看展览', '场景：你约朋友周末去看艺术展', [
        { who: 'B', en: 'Hey, there is an art ___1___ this weekend. Would you like to go?', zh: '嘿，这周末有个艺术展，想去看吗？', blank: { accept: ['exhibition', 'exhibit', 'show'] } },
        { who: 'A', en: 'I would ___2___ to! What time?', zh: '我很想去！几点？', blank: { accept: ['love'] } },
        { who: 'B', en: 'How about Saturday at 2 pm?', zh: '周六下午两点怎么样？' },
        { who: 'A', en: 'Saturday at 2 works for me. Where ___3___ we meet?', zh: '周六两点可以。在哪碰面？', blank: { accept: ['shall', 'should', 'will'] } },
        { who: 'B', en: 'Let us meet at the museum entrance.', zh: '在博物馆入口碰面吧。' },
        { who: 'A', en: 'Perfect. How much is a ___4___?', zh: '太好了。门票多少钱？', blank: { accept: ['ticket'] } },
        { who: 'B', en: 'Only 15 dollars for students.', zh: '学生票才 15 美元。' },
        { who: 'A', en: 'Great, ___5___ you on Saturday!', zh: '好的，周六见！', blank: { accept: ['see'] } },
      ]),
      choice('en-paradigm-4-c1', '选择：I would love to! 表达什么？', 'What does "I would love to!" express?', ['婉拒', '热情接受', '犹豫'], 1),
      choice('en-paradigm-4-c2', '选择：How about Saturday at 2 pm? 在做什么？', 'What is "How about Saturday at 2 pm" doing?', ['邀请对方周六两点去', '询问周六天气', '取消周六计划'], 0),
      dictation('en-paradigm-4-d2', 'Saturday at two works for me.', '周六两点我可以。'),
      readaloud('en-paradigm-4-r1', '跟读：提出邀约', 'How about Saturday at two pm?', '周六下午两点怎么样？', ['How about', 'Saturday', 'at two pm']),
    ],
    ['I would love to! = 热情接受邀请', '… works for me = 我可以/我方便', 'How about…? = 提议（后面接名词或动名词）'],
  ),
  mk('paradigm', 5, 'en-paradigm-5', '看病就医 · 描述不舒服', 2, 25,
    ['学会向医生描述症状', '完成一段完整的看病对话', '掌握吃药医嘱表达'],
    `## 场景：在国外看医生

看病英语最怕说不清症状：**I have a fever**（我发烧）、**My head hurts**（头疼）——句型简单但救命。医嘱 **take medicine twice a day** 必须听懂。`,
    `先拼写症状词汇，然后完成看病对话。`,
    [
      spell({ word: 'fever', phonetic: '/ˈfiːvər/', zh: '发烧', example: 'I have a fever.', exampleZh: '我发烧了。' }),
      spell({ word: 'medicine', phonetic: '/ˈmedsn/', zh: '药', example: 'Take the medicine twice a day.', exampleZh: '一天吃两次药。' }),
      match('en-paradigm-5-m1', '配对：就医用语', [
        ['headache', '头疼'], ['a cold', '感冒'], ['take medicine', '吃药'], ['get better', '好起来'],
      ]),
      dialogue('en-paradigm-5-d1', '对话：在诊所看医生', '场景：你不舒服，去看医生', [
        { who: 'A', en: 'What seems to be the problem?', zh: '哪里不舒服？' },
        { who: 'B', en: 'I have a ___1___ and my head hurts.', zh: '我发烧，头也疼。', blank: { accept: ['fever', 'temperature'] } },
        { who: 'A', en: 'When did it start?', zh: '什么时候开始的？' },
        { who: 'B', en: 'Two days ago.', zh: '两天前。' },
        { who: 'A', en: 'You have a cold. Take this ___2___ twice a day.', zh: '你感冒了。这药一天吃两次。', blank: { accept: ['medicine'] } },
        { who: 'B', en: 'Thank you, doctor.', zh: '谢谢医生。' },
        { who: 'A', en: 'Drink more water and you will ___3___ soon.', zh: '多喝水，很快就会好起来。', blank: { accept: ['get better', 'be better', 'feel better'] } },
      ]),
      dictation('en-paradigm-5-dt1', 'Take the medicine twice a day.', '一天吃两次药。'),
      readaloud('en-paradigm-5-r1', '跟读：描述症状', 'I have a headache and a fever.', '我头疼还发烧。', ['I have', 'a headache', 'and a fever']),
      choice('en-paradigm-5-c1', '选择：I have a cold. 什么意思？', 'What does "I have a cold" mean?', ['我感冒了', '我很冷', '我着凉了'], 0),
      choice('en-paradigm-5-c2', '选择：Take this medicine twice a day. 什么意思？', 'What does "Take this medicine twice a day" mean?', ['一天吃两次药', '买两种药', '两周后复查'], 0),
    ],
    ['What seems to be the problem? = 医生开场万能句', 'I have a + 症状 = 描述不舒服（a cold/a fever/a headache）', 'twice a day = 一天两次（three times a day 一天三次）'],
  ),
  mk('paradigm', 6, 'en-paradigm-6', '邻里与社区 · 新邻居见面', 3, 25,
    ['学会与邻居寒暄', '完成一段邻里互动对话', '掌握社区生活词汇'],
    `## 场景：搬进新公寓遇见邻居

社区英语是"住得舒心"的关键：打招呼、问设施（**laundry room** 洗衣房）、帮忙转交包裹（**package**）——小事里全是礼貌。`,
    `完成拼写与对话，学会和邻居自然相处。`,
    [
      spell({ word: 'neighbor', phonetic: '/ˈneɪbər/', zh: '邻居', example: 'My neighbor is very kind.', exampleZh: '我的邻居非常友善。' }),
      match('en-paradigm-6-m1', '配对：社区词汇', [
        ['package', '包裹'], ['elevator', '电梯'], ['laundry room', '洗衣房'], ['moved in', '搬进来'],
      ]),
      dialogue('en-paradigm-6-d1', '对话：认识新邻居', '场景：你刚搬进新公寓，遇见隔壁邻居', [
        { who: 'B', en: 'Hi! I just ___1___ in next door. I am Li Ming.', zh: '你好！我刚搬到隔壁，我是李明。', blank: { accept: ['moved'] } },
        { who: 'A', en: 'Welcome to the building! I am Sara.', zh: '欢迎入住这栋楼！我是 Sara。' },
        { who: 'B', en: 'Thanks! Is there a ___2___ room in the building?', zh: '谢谢！楼里有洗衣房吗？', blank: { accept: ['laundry'] } },
        { who: 'A', en: 'Yes, on the first floor.', zh: '有，在一楼。' },
        { who: 'B', en: 'Great. By the way, I got a ___3___ for you by mistake.', zh: '太好了。对了，我错收到了一个你的包裹。', blank: { accept: ['package'] } },
        { who: 'A', en: 'Oh, thank you so much!', zh: '哦，太感谢了！' },
      ]),
      dictation('en-paradigm-6-dt1', 'Welcome to the neighborhood!', '欢迎来到这个社区！'),
      readaloud('en-paradigm-6-r1', '跟读：自我介绍', 'I just moved in next door.', '我刚搬到隔壁。', ['I just', 'moved in', 'next door']),
      choice('en-paradigm-6-c1', '选择：neighbor 什么意思？', 'What does "neighbor" mean?', ['邻居', '夜晚', '轻声的'], 0),
      choice('en-paradigm-6-c2', '选择：I got a package for you by mistake. 什么意思？', 'What does "I got a package for you by mistake" mean?', ['错收到了你的包裹', '给你买了个包裹', '包裹寄丢了'], 0),
      daily('en-paradigm-6-daily', EN_DAILY[13].en, EN_DAILY[13].zh, EN_DAILY[13].phrases),
    ],
    ['moved in = 搬进来（move in 名词化：move-in day 搬家日）', 'by the way = 顺便说一句', 'by mistake = 无意中/错拿'],
  ),
];

/* ================= 模块三：阅读与翻译精进 ================= */

export const EN_ADVANCED: Level[] = [
  mk('advanced', 1, 'en-advanced-1', '短文阅读 · A New Friend', 2, 25,
    ['读懂 80 词短文', '完成完形填空与理解选择', '阅读文章《Learning English Online》并作答理解题'],
    `## 阅读策略：先读题，再读文

先看题目带着问题读，再通读全文抓主旨——这是所有阅读考试的第一原则。完形填空先跳过生词空，把能填的填完再回头。`,
    `阅读短文《A New Friend》，完成完形填空和 3 道理解选择题。`,
    [
      spell({ word: 'progress', phonetic: '/ˈprɑːɡres/', zh: '进步', example: 'Small sessions make real progress.', exampleZh: '小块学习带来真正的进步。' }),
      spell({ word: 'mistake', phonetic: '/mɪˈsteɪk/', zh: '错误', example: 'Every mistake shows you where to improve.', exampleZh: '每个错误都告诉你该提升哪里。' }),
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
      article('en-advanced-1-art', '文章阅读：Learning English Online', 'Learning English Online', '在线学英语',
        [
          { en: 'Learning English online is easier than ever. You can watch short videos, listen to podcasts, and practice speaking with apps on your phone. You do not need to sit in a classroom to make real progress.', zh: '在线学英语比以往任何时候都容易。你可以看短视频、听播客，用手机上的应用练习口语。你不需要坐在教室里也能取得真正的进步。' },
          { en: 'The secret is small daily habits. Ten minutes of listening on the bus, five new words before bed, one short sentence spoken in the morning — these tiny sessions add up quickly.', zh: '秘诀在于每天的小习惯。公交车上听十分钟、睡前记五个生词、早晨说一句短句——这些小块时间累积得很快。' },
          { en: 'Most important of all, do not be afraid of mistakes. Every mistake shows you exactly where to improve. Keep going, and one day you will find yourself thinking in English.', zh: '最重要的是不要害怕犯错。每一个错误都精确地告诉你该提升哪里。坚持下去，总有一天你会发现自己在用英语思考。' },
        ],
        [
          { w: 'online', zh: '在线的/网上' }, { w: 'progress', zh: '进步' }, { w: 'habit', zh: '习惯' },
          { w: 'session', zh: '一段（学习）时间' }, { w: 'mistake', zh: '错误' },
        ],
        [
          { q: 'What do small daily habits do?', options: ['They add up quickly', 'They take too much time', 'They only work offline'], answer: 0 },
          { q: 'How should you treat mistakes?', options: ['Avoid speaking at all', 'Fear them forever', 'Use them to find where to improve'], answer: 2 },
        ]),
      dictation('en-advanced-1-d1', 'Making friends is easier when you are kind.', '友善待人，交朋友就更容易。'),
      readaloud('en-advanced-1-r1', '跟读：成长心态', 'Every mistake shows you where to improve.', '每一个错误都告诉你该提升哪里。', ['Every mistake', 'shows you', 'where to improve']),
      choice('en-advanced-1-c1', '主旨题：这段文字讲什么？', 'What is the passage mainly about?', ['Making a new friend', 'A school exam', 'A boring week'], 0),
    ],
    ['Last week 提示全文是过去叙述', 'be kind to others = 对他人友善', '先读三道题再读短文，效率翻倍'],
  ),
  mk('advanced', 2, 'en-advanced-2', '阅读理解 · 观点文', 3, 25,
    ['读懂观点型短文', '阅读文章《Why Small Habits Win》', '完成全部理解选择题'],
    `## 阅读理解：抓观点句

观点型文章的主旨通常在**首句**或**末句**。本篇讲"短时练习优于长时突击"——与平台的设计理念一致。`,
    `阅读短文《Practice a Little Every Day》，完成 4 道理解选择题。`,
    [
      article('en-advanced-2-art', '文章阅读：Why Small Habits Win', 'Why Small Habits Win', '为什么小习惯能赢',
        [
          { en: 'Many learners start with big plans: three hours on Sunday, a whole book in a week. Two weeks later, the plan is dead. The problem is not laziness — the plan itself was too heavy.', zh: '许多学习者从宏大的计划开始：周日学三小时，一周读完一整本书。两周后计划就死了。问题不在懒惰——而是计划本身太重。' },
          { en: 'Small habits work because they survive bad days. Reading one paragraph takes two minutes; even when you are tired, you can finish it. A habit that survives is worth more than a plan that looks perfect.', zh: '小习惯有效，因为它们能熬过糟糕的日子。读一段话只要两分钟；哪怕很累你也能完成。能坚持下去的习惯，比看起来完美的计划更有价值。' },
          { en: 'Start smaller than you think you need to. One sentence a day beats one page a month. When the small habit feels easy, grow it slowly — that is how fluency is really built.', zh: '起点要比你以为的更小。每天一句胜过每月一页。当小习惯变得轻松时再慢慢加量——流利英语正是这样练成的。' },
        ],
        [
          { w: 'laziness', zh: '懒惰' }, { w: 'survive', zh: '熬过/幸存' }, { w: 'fluency', zh: '流利' },
        ],
        [
          { q: 'Why do big plans often fail?', options: ['Learners are lazy', 'The plans themselves are too heavy', 'Books are boring'], answer: 1 },
          { q: 'What does the author say about small habits?', options: ['They die quickly', 'They survive bad days', 'They need three hours a day'], answer: 1 },
          { q: 'What is the main idea?', options: ['Start small and keep going', 'Study three hours every day', 'Reading books is useless'], answer: 0 },
        ]),
      spell({ word: 'habit', phonetic: '/ˈhæbɪt/', zh: '习惯', example: 'A small habit survives bad days.', exampleZh: '小习惯能熬过糟糕的日子。' }),
      spell({ word: 'fluency', phonetic: '/ˈfluːənsi/', zh: '流利', example: 'That is how fluency is really built.', exampleZh: '流利就是这样练成的。' }),
      choice('en-advanced-2-q1', '主旨题', 'What does the author think works best?', ['One long practice session', 'A little practice every day', 'Practicing only before exams'], 1,
        'Practice a little every day. Short sessions help your brain remember better than one long session.'),
      choice('en-advanced-2-q2', '细节题', 'What does the brain do during sleep?', ['It forgets words', 'It organizes what you learned', 'It stops working'], 1,
        'Your brain organizes new words during sleep.'),
      choice('en-advanced-2-q3', '推断题', 'What does "give up" mean here?', ['继续练习', '放弃', '睡觉'], 1,
        'Do not give up when progress feels slow.'),
      choice('en-advanced-2-q4', '态度题', 'What is the author attitude?', ['支持每日练习', '反对练习', '无所谓'], 0),
      dictation('en-advanced-2-d1', 'Practice a little every day.', '每天练习一点。'),
      readaloud('en-advanced-2-r1', '跟读：金句', 'One sentence a day beats one page a month.', '每天一句胜过每月一页。', ['One sentence a day', 'beats', 'one page a month']),
    ],
    ['q1 的答案就是首句', 'give up = 放弃（固定短语）', '态度题看作者的用词倾向：helps / better 都是积极词'],
  ),
  mk('advanced', 3, 'en-advanced-3', '长难句翻译 I', 3, 30,
    ['拆解 5 个长难句的句子成分', '掌握 the more…the more… 与比较结构'],
    `## 长难句拆解法：先切成分，再组句子

长难句不可怕，按**主谓宾定状**切块即可：
- 主语（谁）+ 谓语（做什么）+ 宾语（对象）
- 修饰成分（定语从句/介词短语）挂在被修饰词后面

每题给出成分拆解参考，按关键词覆盖判分。`,
    `阅读成分拆解参考，把中文句子翻译成英文。`,
    [
      spell({ word: 'patience', phonetic: '/ˈpeɪʃəns/', zh: '耐心', example: 'Learning takes time and patience.', exampleZh: '学习需要时间和耐心。' }),
      spell({ word: 'confident', phonetic: '/ˈkɑːnfɪdənt/', zh: '自信的', example: 'The more we practice, the more confident we become.', exampleZh: '练得越多越自信。' }),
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
      translate('en-advanced-3-t4', '翻译：我们练习得越多，就越有自信。', 'The more we practice, the more confident we become.', '我们练习得越多，就越有自信。',
        [{ label: 'the more…the more…', text: 'The more we practice' }, { label: '主句', text: 'the more confident we become' }],
        [['more'], ['practice'], ['confident']]),
      translate('en-advanced-3-t5', '翻译：读一本英文书比看一部电影更有帮助。', 'Reading an English book is more helpful than watching a movie.', '读一本英文书比看一部电影更有帮助。',
        [{ label: '动名词主语', text: 'Reading an English book' }, { label: '比较结构', text: 'is more helpful than watching a movie' }],
        [['reading'], ['book'], ['helpful', 'useful']]),
      choice('en-advanced-3-c1', '选择：动名词主语', 'Choose the correct subject: "___ a new language takes time."', ['Learning', 'Learn', 'Learned'], 0),
      readaloud('en-advanced-3-r1', '跟读：长难句 I', 'Learning a new language takes time and patience.', '学习一门新语言需要时间和耐心。', ['Learning a new language', 'takes time', 'and patience']),
    ],
    ['动名词（doing）可以当主语：Learning is fun', 'that I like 是定语从句，修饰 the book', '关键词命中即可，语序可自由调整'],
  ),
  mk('advanced', 4, 'en-advanced-4', '长难句翻译 II', 4, 30,
    ['拆解含从句与被动语态的长难句', '完成 5 句高难度翻译'],
    `## 进阶拆解：被动语态与复杂从句

- 被动语态：be + 过去分词（The app **was built** by students.）
- when/that 引导的从句挂在主句上，先找主句主干。`,
    `完成 3 句高难度翻译。`,
    [
      spell({ word: 'volunteer', phonetic: '/ˌvɑːlənˈtɪr/', zh: '志愿者', example: 'The website was developed by volunteers.', exampleZh: '这个网站由志愿者开发。' }),
      spell({ word: 'context', phonetic: '/ˈkɑːntekst/', zh: '上下文', example: 'Guess the meaning from the context.', exampleZh: '从上下文猜意思。' }),
      translate('en-advanced-4-t1', '翻译：这个应用是由一群学生开发的。', 'This app was built by a group of students.', '这个应用是由一群学生开发的。',
        [{ label: '被动语态', text: 'was built' }, { label: '施动者', text: 'by a group of students' }],
        [['built', 'developed'], ['students']]),
      translate('en-advanced-4-t2', '翻译：当你遇到不会的单词时，试着从上下文猜意思。', 'When you meet a word you do not know, try to guess its meaning from the context.', '当你遇到不会的单词时，试着从上下文猜意思。',
        [{ label: 'when 从句', text: 'When you meet a word you do not know' }, { label: '主句', text: 'try to guess its meaning from the context' }],
        [['when'], ['guess'], ['context']]),
      translate('en-advanced-4-t3', '翻译：老师鼓励我们的方式让我难忘。', 'The way the teacher encouraged us is unforgettable.', '老师鼓励我们的方式让我难忘。',
        [{ label: '主语+定语从句', text: 'The way the teacher encouraged us' }, { label: '系表', text: 'is unforgettable' }],
        [['teacher'], ['encouraged'], ['unforgettable']]),
      translate('en-advanced-4-t4', '翻译：这个由志愿者开发的网站每月帮助成千上万的学习者。', 'This website, which was developed by volunteers, helps thousands of learners every month.', '这个由志愿者开发的网站每月帮助成千上万的学习者。',
        [{ label: '主语+插入定语从句', text: 'This website, which was developed by volunteers' }, { label: '谓宾', text: 'helps thousands of learners every month' }],
        [['volunteers'], ['thousands'], ['helps', 'help']]),
      translate('en-advanced-4-t5', '翻译：只有当你开口说的时候，语言才真正属于你。', 'A language only truly belongs to you when you start speaking it.', '只有当你开口说的时候，语言才真正属于你。',
        [{ label: '主句', text: 'A language only truly belongs to you' }, { label: 'when 时间从句', text: 'when you start speaking it' }],
        [['only'], ['belongs'], ['speaking', 'speak']]),
      match('en-advanced-4-m1', '配对：语法术语', [
        ['was built', '被动语态'], ['that I like', '定语从句'], ['every day', '时间状语'], ['learning', '动名词'],
      ]),
      choice('en-advanced-4-c1', '选择：被动语态', 'The app ___ by a group of students.', ['was built', 'built', 'builds'], 0),
      readaloud('en-advanced-4-r1', '跟读：长难句 II', 'This website was developed by volunteers.', '这个网站由志愿者开发。', ['This website', 'was developed', 'by volunteers']),
    ],
    ['被动语态的标志是 be + 过去分词', 'guess … from the context = 从上下文猜', 'the way 后面省略了 that 的定语从句'],
  ),
  mk('advanced', 5, 'en-advanced-5', '实用阅读 · 通知与公告', 3, 30,
    ['读懂真实英文通知', '提取通知中的关键信息', '完成通知主题翻译'],
    `## 实用阅读：通知里的"信息点"

真实生活中的英文通知（图书馆开放时间、租借规则）信息密度高。读通知抓三样：**时间**、**限制**、**怎么办**（how to）。`,
    `阅读图书馆通知文章，完成理解题与实用翻译。`,
    [
      spell({ word: 'borrow', phonetic: '/ˈbɑːroʊ/', zh: '借入', example: 'Books can be borrowed for three weeks.', exampleZh: '书籍可借三周。' }),
      spell({ word: 'member', phonetic: '/ˈmembər/', zh: '会员', example: 'Members enjoy free drinks.', exampleZh: '会员享受免费饮品。' }),
      article('en-advanced-5-art', '文章阅读：Library Notice', 'Library Notice: New Weekend Hours', '图书馆通知：新的周末开放时间',
        [
          { en: 'Starting next month, the city library will open at nine on weekends — two hours earlier than before. The reading rooms will stay open until eight in the evening. Students are welcome to study here all day.', zh: '从下个月起，市图书馆周末将提前到九点开门——比原来早两小时。阅览室晚间开放至八点。欢迎学生全天在此自习。' },
          { en: 'To use a study room, please book online with your library card. Each student may book up to two hours a day, and group study rooms need three or more people. Books can be borrowed for up to three weeks.', zh: '使用自习室请用借书证在线预约。每人每天最多预约两小时，小组自习室需三人及以上。书籍最多可借三周。' },
          { en: 'A small coffee corner will open on the first floor next month. Drinks are free for members during the first week. Come and enjoy reading with a cup of coffee!', zh: '下个月一楼将开放小型咖啡角。开业首周会员饮品免费。欢迎来边喝咖啡边阅读！' },
        ],
        [
          { w: 'book', zh: '预约（动词）' }, { w: 'borrow', zh: '借入' }, { w: 'up to', zh: '最多至' }, { w: 'member', zh: '会员' },
        ],
        [
          { q: 'When will the library open on weekends?', options: ['At nine', 'At eight', 'At noon'], answer: 0 },
          { q: 'How long can each student book a study room per day?', options: ['Two hours', 'Three weeks', 'All weekend'], answer: 0 },
          { q: 'What is free for members in the first week?', options: ['Coffee drinks', 'Library cards', 'All books'], answer: 0 },
        ]),
      dictation('en-advanced-5-d1', 'The library opens at nine on weekends.', '图书馆周末九点开门。'),
      readaloud('en-advanced-5-r1', '跟读：借阅规则', 'Books can be borrowed for up to three weeks.', '书籍最多可借三周。', ['Books', 'can be borrowed', 'for up to three weeks']),
      choice('en-advanced-5-c1', '理解题：book 在通知里是什么意思？', 'In the notice, what does "book" mean in "book online"?', ['书', '预约', '书店'], 1),
      translate('en-advanced-5-t1', '翻译：自习室需要在线预约。', 'Study rooms need to be booked online.', '自习室需要在线预约。',
        [{ label: '主语', text: 'Study rooms' }, { label: '被动语态', text: 'need to be booked online' }],
        [['book', 'booked', 'reserve'], ['online']]),
      translate('en-advanced-5-t2', '翻译：每本书最多可以借三个星期。', 'Each book can be borrowed for up to three weeks.', '每本书最多可以借三个星期。',
        [{ label: '主语', text: 'Each book' }, { label: '被动+上限', text: 'can be borrowed for up to three weeks' }],
        [['borrow'], ['three weeks']]),
    ],
    ['book 除了"书"还常作动词"预约"（book a room）', 'up to + 数字 = 最多至（up to two hours）', '通知类文章先找时间与限制信息'],
  ),
  mk('advanced', 6, 'en-advanced-6', '翻译实战 · 生活应用句', 4, 30,
    ['翻译 5 句高频生活句型', '掌握 Would you like / Could you 应用', '积累口语化表达'],
    `## 翻译实战：把中文生活句说出英语味

日常沟通都是短句：问路、改会议、AA 制、让座。这些句型在课本里少见，却是真实世界最高频的表达。`,
    `完成 5 句生活应用翻译，读熟记牢。`,
    [
      spell({ word: 'seat', phonetic: '/siːt/', zh: '座位', example: 'Is this seat taken?', exampleZh: '这个座位有人吗？' }),
      spell({ word: 'bill', phonetic: '/bɪl/', zh: '账单', example: 'Let us split the bill.', exampleZh: '我们 AA 吧。' }),
      match('en-advanced-6-m1', '配对：生活高频表达', [
        ['split the bill', 'AA 分账'], ['near here', '这附近'], ['move the meeting', '改会议时间'], ['send a photo', '发照片'],
      ]),
      translate('en-advanced-6-t1', '翻译：请问这附近有地铁站吗？', 'Excuse me, is there a subway station near here?', '请问这附近有地铁站吗？',
        [{ label: '礼貌开场', text: 'Excuse me' }, { label: 'there be 句型', text: 'is there a subway station near here' }],
        [['subway', 'underground'], ['near'], ['station']]),
      translate('en-advanced-6-t2', '翻译：我想把会议改到明天下午。', 'I would like to move the meeting to tomorrow afternoon.', '我想把会议改到明天下午。',
        [{ label: '礼貌意愿', text: 'I would like to' }, { label: '动宾', text: 'move the meeting to tomorrow afternoon' }],
        [['move', 'change'], ['meeting'], ['tomorrow']]),
      translate('en-advanced-6-t3', '翻译：请把账单分成三份。', 'Please split the bill into three.', '请把账单分成三份。',
        [{ label: '祈使句', text: 'Please split the bill' }, { label: '成分', text: 'into three' }],
        [['split', 'divide', 'share'], ['bill']]),
      translate('en-advanced-6-t4', '翻译：这个座位有人吗？', 'Is this seat taken?', '这个座位有人吗？',
        [{ label: '主语', text: 'this seat' }, { label: '被动问句', text: 'Is … taken' }],
        [['seat'], ['taken']]),
      translate('en-advanced-6-t5', '翻译：你能把这张照片发给我吗？', 'Could you send this photo to me?', '你能把这张照片发给我吗？',
        [{ label: '礼貌请求', text: 'Could you' }, { label: '动宾', text: 'send this photo to me' }],
        [['send', 'share'], ['photo', 'picture']]),
      readaloud('en-advanced-6-r1', '跟读：问座位', 'Is this seat taken?', '这个座位有人吗？', ['Is this seat', 'taken']),
      choice('en-advanced-6-c1', '理解题：Is this seat taken? 用在哪？', 'When do you say "Is this seat taken?"', ['问座位是否有人', '问时间', '问价格'], 0),
    ],
    ['Would you like to… = 我想…（礼貌意愿）', 'Could you…? = 能不能帮我…（礼貌请求）', 'Is this seat taken? = 座位有人吗（taken 表示"被占用"）'],
  ),
];

/* ================= 模块四：听力特训营 ================= */

export const EN_TIPS: Level[] = [
  mk('tips', 1, 'en-tips-1', '数字与时间听力', 2, 25,
    ['听写 4 个含数字/时间的句子', '配对掌握时间表达', '训练对数字的即时反应'],
    `## 听力专项：数字与时间

数字是听力中最容易漏的信息：时刻、价格、年份。TTS 语速适中，反复听再写。`,
    `点 🔊 听句子，听写完整句子。`,
    [
      spell({ word: 'thirty', phonetic: '/ˈθɜːrti/', zh: '三十', example: 'The meeting starts at nine thirty.', exampleZh: '会议九点半开始。' }),
      spell({ word: 'quarter', phonetic: '/ˈkwɔːrtər/', zh: '一刻钟；四分之一', example: 'It is a quarter past three.', exampleZh: '现在三点一刻。' }),
      match('en-tips-1-m1', '配对：时间表达', [
        ['nine thirty', '9:30'], ['half past six', '6:30'], ['a quarter past three', '3:15'], ['at noon', '在中午'],
      ]),
      dictation('en-tips-1-d1', 'The meeting starts at nine thirty.', '会议九点半开始。'),
      dictation('en-tips-1-d2', 'The train leaves at half past six.', '火车六点半出发。'),
      dictation('en-tips-1-d3', 'Today is October the first.', '今天是十月一日。'),
      dictation('en-tips-1-d4', 'My birthday is on May the fourth.', '我的生日是五月四日。'),
      choice('en-tips-1-c1', '听力理解', '🔊 听录音选时间', ['3:15', '3:45', '9:30'], 0, 'It is a quarter past three.'),
    ],
    ['nine thirty = 9:30，half past six = 6:30', '日期用 on：on May the fourth', '先写数字再补句子骨架'],
  ),
  mk('tips', 2, 'en-tips-2', '问答反应听力', 2, 25,
    ['听写 4 个问答句对', '配对职业问答关键词', '训练听音抓关键信息'],
    `## 听力专项：问与答

对话由问句和答句组成——听懂问句才能给出正确回应。`,
    `点 🔊 听句子，听写完整句子。`,
    [
      dictation('en-tips-2-d1', 'What do you do for a living?', '你做什么工作？'),
      dictation('en-tips-2-d2', 'I am a software developer.', '我是软件开发者。'),
      dictation('en-tips-2-d3', 'How long have you been doing that?', '你做这行多久了？'),
      dictation('en-tips-2-d4', 'For about three years now.', '到现在大约三年了。'),
      match('en-tips-2-m1', '配对：职业问答', [
        ['for a living', '谋生'], ['software developer', '软件开发者'], ['How long', '多久'], ['For about', '大约'],
      ]),
      choice('en-tips-2-c1', '听力理解', '🔊 "What do you do for a living?" 在问什么？', ['你的爱好', '你的职业', '你的住址'], 1),
      readaloud('en-tips-2-r1', '跟读：职业自述', 'I am a software developer.', '我是软件开发者。', ['I am', 'a software developer']),
    ],
    ['for a living = 谋生（做职业）', 'have been doing = 现在完成进行时', 'for about three years = 大约三年'],
  ),
  mk('tips', 3, 'en-tips-3', '听力选择', 3, 25,
    ['完成 4 道听力选择题', '掌握听力关键词配对', '听写方位指令句'],
    `## 听力选择：听音抓关键词

每题会自动播放一句英文，从四个中文选项中选出正确的翻译。听不懂就再点 🔊 重听——听力是"磨耳朵"磨出来的。`,
    `听 TTS 播放的句子，选出正确的中文翻译。`,
    [
      spell({ word: 'straight', phonetic: '/streɪt/', zh: '直地', example: 'Go straight and turn right.', exampleZh: '直走然后右转。' }),
      match('en-tips-3-m1', '配对：听力关键词', [
        ['yesterday', '昨天'], ['tomorrow', '明天'], ['more slowly', '慢一点'], ['again', '再次'],
      ]),
      choice('en-tips-3-q1', '听力选择', '🔊 听录音选译文', ['她在读书', '她喜欢看书', '他们在做饭'], 1, 'She likes reading books.'),
      choice('en-tips-3-q2', '听力选择', '🔊 听录音选译文', ['他明天去北京', '他昨天去了北京', '他想去北京'], 1, 'He went to Beijing yesterday.'),
      choice('en-tips-3-q3', '听力选择', '🔊 听录音选译文', ['这个多少钱？', '现在几点了？', '你在哪里？'], 1, 'What time is it now?'),
      choice('en-tips-3-q4', '听力选择', '🔊 听录音选译文', ['请关门', '请把门打开', '请开窗'], 1, 'Please open the door.'),
      dictation('en-tips-3-d1', 'Go straight and turn right.', '直走然后右转。'),
    ],
    ['went 是 go 的过去式', 'What time is it now? 问时间', 'open the door = 把门打开'],
  ),
  mk('tips', 4, 'en-tips-4', '听力默写综合', 3, 25,
    ['听写 3 个长句', '跟读 1 个挑战句', '掌握听力求助表达'],
    `## 听力综合检验

模块四的收尾：长句听写 + 挑战跟读。听不懂的句子先拆块听。`,
    `完成全部听写与跟读。`,
    [
      dictation('en-tips-4-d1', 'I would like to order a cup of coffee.', '我想点一杯咖啡。'),
      dictation('en-tips-4-d2', 'The restaurant is near the train station.', '餐厅在火车站附近。'),
      dictation('en-tips-4-d3', 'Could you say that again more slowly?', '你能再说慢一点吗？'),
      readaloud('en-tips-4-r1', '跟读：Practice does not make perfect, but it makes progress.', 'Practice does not make perfect, but it makes progress.', '练习不会带来完美，但会带来进步。', ['Practice', 'does not make perfect', 'but it makes progress']),
      match('en-tips-4-m1', '配对：听力求助表达', [
        ['say that again', '再说一遍'], ['more slowly', '慢一点'], ['What time', '几点'], ['near the station', '在车站附近'],
      ]),
      choice('en-tips-4-c1', '听力理解', '🔊 "Could you say that again more slowly?" 用于什么场景？', ['没听清，请对方重复', '询问价格', '结束对话'], 0),
    ],
    ['order a cup of coffee = 点一杯咖啡', 'near = 在…附近', 'Could you say that again? 是听力求助万能句'],
  ),
  mk('tips', 5, 'en-tips-5', '场景听力 · 机场与车站', 3, 25,
    ['听懂机场/车站广播关键句', '掌握出行标识词汇', '完成 4 条出行听写'],
    `## 场景听力：广播与播报

机场车站广播语速快、含数字多：**gate 12**（登机口）、**platform 3**（站台）、**boards at**（登机开始）。抓住"数字 + 地点"就抓住了全部关键信息。`,
    `点 🔊 听播报句子，听写完整句子。`,
    [
      spell({ word: 'fasten', phonetic: '/ˈfæsn/', zh: '系紧', example: 'Fasten your seat belt, please.', exampleZh: '请系好安全带。' }),
      match('en-tips-5-m1', '配对：出行标识', [
        ['gate', '登机口'], ['platform', '站台'], ['boarding', '登机'], ['luggage', '行李'],
      ]),
      dictation('en-tips-5-d1', 'Flight CA883 boards at gate twelve.', 'CA883 航班在 12 号登机口登机。'),
      dictation('en-tips-5-d2', 'The train to London leaves from platform three.', '去伦敦的火车从 3 号站台出发。'),
      dictation('en-tips-5-d3', 'Please fasten your seat belt before takeoff.', '起飞前请系好安全带。'),
      dictation('en-tips-5-d4', 'Your luggage is over the weight limit.', '您的行李超过重量限制了。'),
      choice('en-tips-5-q1', '听力理解', '🔊 听录音选译文', ['行李超重了', '行李丢了', '行李到了'], 0, 'Your luggage is over the weight limit.'),
      choice('en-tips-5-q2', '理解题：Gate 12 在机场指什么？', 'What is "Gate 12" at an airport?', ['登机口', '大门', '出口'], 0),
    ],
    ['gate + 数字 = 登机口', 'platform + 数字 = 火车站台', 'boards at + 时间 = 开始登机'],
  ),
  mk('tips', 6, 'en-tips-6', '听写挑战 · 数字时代日常', 3, 25,
    ['听写 4 个数字生活句子', '掌握科技日常词汇', '跟读巩固'],
    `## 听力升级：线上生活的表达

线上会议、发链接、手机没电——数字时代的英语每天都在发生。**mute**（静音）、**link**（链接）是线上沟通基本词。`,
    `点 🔊 听句子，听写完整句子，最后跟读。`,
    [
      match('en-tips-6-m1', '配对：时代热词', [
        ['link', '链接'], ['mute', '静音'], ['battery', '电池'], ['download', '下载'],
      ]),
      dictation('en-tips-6-d1', 'I will send you the link after the meeting.', '会后我把链接发给你。'),
      dictation('en-tips-6-d2', 'My phone battery dies too quickly.', '我手机电池掉电太快了。'),
      dictation('en-tips-6-d3', 'Please mute your microphone during the call.', '通话期间请静音麦克风。'),
      dictation('en-tips-6-d4', 'The video call starts at eight tonight.', '视频会议今晚八点开始。'),
      choice('en-tips-6-q1', '听力理解', '🔊 听录音选译文', ['请开麦说话', '请静音麦克风', '请关掉视频'], 1, 'Please mute your microphone during the call.'),
      readaloud('en-tips-6-r1', '跟读：会后发链接', 'I will send you the link after the meeting.', '会后我把链接发给你。', ['I will send you', 'the link', 'after the meeting']),
    ],
    ['mute your microphone = 静音麦克风（unmute = 取消静音）', 'send you the link = 发链接给你', 'battery dies = 电池没电（口语说法）'],
  ),
];

/* ================= 模块五：职场与社交实战 ================= */

export const EN_BEST: Level[] = [
  mk('best', 1, 'en-best-1', '英文面试 · 从自我介绍到提问', 3, 30,
    ['掌握面试高频句型', '完成一段完整面试对话（10 句）', '翻译面试关键表达'],
    `## 场景：英文面试

面试英语有三个核心环节：自我介绍 → 回答行为问题 → 提问环节。本关走完整流程。`,
    `先学关键表达，然后完成完整面试对话与翻译。`,
    [
      spell({ word: 'interview', phonetic: '/ˈɪntərvjuː/', zh: '面试；访谈', example: 'I have an interview tomorrow.', exampleZh: '我明天有个面试。' }),
      spell({ word: 'experience', phonetic: '/ɪkˈspɪriəns/', zh: '经验；经历', example: 'I have three years of experience.', exampleZh: '我有三年经验。' }),
      dialogue('en-best-1-d1', '对话：英文面试全流程', '场景：你在一家科技公司面试', [
        { who: 'A', en: 'Good morning! Please have a seat.', zh: '早上好！请坐。' },
        { who: 'B', en: 'Thank you! I am ___1___ for this opportunity.', zh: '谢谢！很高兴有这个机会。', blank: { accept: ['grateful', 'excited', 'happy'] } },
        { who: 'A', en: 'So, tell me about ___2___.', zh: '介绍一下你自己。', blank: { accept: ['yourself'] } },
        { who: 'B', en: 'I am a developer with three years of ___3___.', zh: '我是一名有三年经验的开发者。', blank: { accept: ['experience'] } },
        { who: 'A', en: 'What are your strengths?', zh: '你的优势是什么？' },
        { who: 'B', en: 'I am a good team ___4___ and I learn fast.', zh: '我擅长团队合作，学东西很快。', blank: { accept: ['player'] } },
        { who: 'A', en: 'Why do you want to join us?', zh: '为什么想加入我们？' },
        { who: 'B', en: 'Because your company ___5___ great products.', zh: '因为贵公司做的产品很棒。', blank: { accept: ['builds', 'makes', 'creates'] } },
        { who: 'A', en: 'Do you have any questions for us?', zh: '你有什么想问我们的吗？' },
        { who: 'B', en: 'Yes, what does a ___6___ day look like here?', zh: '有——这里的日常工作是什么样的？', blank: { accept: ['typical', 'normal'] } },
      ]),
      dictation('en-best-1-d2', 'I am a good team player.', '我善于团队合作。'),
      readaloud('en-best-1-r1', '跟读：面试金句', 'I have five years of work experience.', '我有五年的工作经验。', ['I have', 'five years of', 'work experience']),
      translate('en-best-1-t1', '翻译：我有五年的工作经验。', 'I have five years of work experience.', '我有五年的工作经验。',
        [{ label: '主谓', text: 'I have' }, { label: '宾语', text: 'five years of work experience' }],
        [['five years'], ['experience']]),
      choice('en-best-1-c1', '选择：team player 什么意思？', 'What does "team player" mean?', ['队员', '善于团队合作的人', '球员'], 1),
    ],
    ['Tell me about yourself = 面试万能开头', 'team player = 善于合作的人（不是球员）', 'a typical day = 日常工作的一天'],
  ),
  mk('best', 2, 'en-best-2', '邮件与消息 · 正式与非正式', 3, 30,
    ['区分正式与非正式英语表达', '掌握邮件关键词与听写', '完成一封简短邮件的填空'],
    `## 书面英语：正式 vs 非正式

同一个意思，正式和非正式表达完全不同：
- 正式：I would appreciate… / Dear Sir…
- 非正式：Thanks! / Hey…`,
    `学习两种风格的表达，完成邮件填空。`,
    [
      spell({ word: 'regards', phonetic: '/rɪˈɡɑːrdz/', zh: '致意（Best regards 此致敬礼）', example: 'Best regards, Li Ming', exampleZh: '此致敬礼，李明' }),
      match('en-best-2-m1', '配对：正式 vs 非正式', [
        ['Dear Sir', '尊敬的先生（正式）'], ['Hey Tom', '嘿 Tom（非正式）'], ['I would appreciate', '不胜感激（正式）'], ['Thanks a lot', '多谢（非正式）'],
      ]),
      dialogue('en-best-2-d1', '填空：写一封简短工作邮件', '场景：给同事发一封关于项目进度的工作邮件', [
        { who: 'A', en: 'Dear Ms. Chen,', zh: '尊敬的陈女士，' },
        { who: 'B', en: 'I am writing to ___1___ about the project status.', zh: '写信是想同步项目进展。', blank: { accept: ['update you', 'follow up'] } },
        { who: 'B', en: 'The first phase is ___2___ on schedule.', zh: '第一阶段按计划进行。', blank: { accept: ['on track', 'proceeding', 'progressing'] } },
        { who: 'B', en: 'Please let me know if you have any ___3___.', zh: '如有问题请告知。', blank: { accept: ['questions', 'concerns'] } },
        { who: 'A', en: 'Best regards,', zh: '此致敬礼，' },
      ]),
      choice('en-best-2-c1', '选择：Best regards 用于什么场景？', 'When do you use "Best regards"?', ['正式邮件结尾', '朋友发消息', '口头告别'], 0),
      dictation('en-best-2-dt1', 'I am writing to update you on the project.', '写信是想同步项目进展。'),
      choice('en-best-2-c2', '语气判断', '🔊 "Could you please let me know?" 的语气是？', ['礼貌请求', '强硬命令', '抱怨'], 0, 'Could you please let me know if you have any questions?'),
    ],
    ['Dear + 姓 = 正式邮件开头', 'I am writing to… = 写信目的万能句', 'Best regards = 正式邮件结尾（此致敬礼）'],
  ),
  mk('best', 3, 'en-best-3', '旅行入住 · 酒店 check-in', 3, 30,
    ['完成酒店入住对话', '掌握 reservation/check-out/breakfast included 等关键表达'],
    `## 场景：酒店前台入住

入住三问：预订（reservation）→ 房型（room type）→ 早餐（breakfast included?）。`,
    `听入住对话，完成填空与选择题。`,
    [
      spell({ word: 'reservation', phonetic: '/ˌrezərˈveɪʃn/', zh: '预订', example: 'I have a reservation under the name Li.', exampleZh: '我有一个以"李"的姓氏预订的房间。' }),
      match('en-best-3-m1', '配对：酒店用语', [
        ['double room', '双人间'], ['two nights', '两晚'], ['front desk', '前台'], ['Enjoy your stay', '入住愉快'],
      ]),
      dialogue('en-best-3-dlg', '对话：酒店前台入住', '场景：你到达酒店前台', [
        { who: 'B', en: 'Hi, I have a ___1___ under the name Li.', zh: '你好，我有一个以"李"的姓氏预订的房间。', blank: { accept: ['reservation', 'booking'] } },
        { who: 'A', en: 'Let me check… Yes, a double room for two nights.', zh: '我查一下…是的，双人间两晚。' },
        { who: 'B', en: 'Is breakfast ___2___?', zh: '含早餐吗？', blank: { accept: ['included'] } },
        { who: 'A', en: 'Yes, from seven to ten in the morning.', zh: '是的，早上七点到十点。' },
        { who: 'B', en: 'Perfect. What time is ___3___?', zh: '太好了。退房时间是几点？', blank: { accept: ['check-out', 'checkout'] } },
        { who: 'A', en: 'At noon. Enjoy your stay!', zh: '中午。祝您入住愉快！' },
      ]),
      choice('en-best-3-c1', '选择：reservation 的意思是', 'What does "reservation" mean?', ['预订', '延迟', '折扣'], 0),
      choice('en-best-3-c2', '选择：check-out 的意思是', 'What does "check-out" mean?', ['入住登记', '退房', '打扫房间'], 1),
      dictation('en-best-3-d1', 'I have a reservation for two nights.', '我预订了两晚的房间。'),
      readaloud('en-best-3-r1', '跟读：入住开场', 'I have a reservation for two nights.', '我预订了两晚的房间。', ['I have a reservation', 'for two nights']),
    ],
    ['a reservation under the name… = 以某名字预订的房间', 'Is breakfast included? = 含早餐吗（固定问法）', 'check-in 入住 / check-out 退房'],
  ),
  mk('best', 4, 'en-best-4', '文化交流 · 聊你的国家', 3, 30,
    ['学会用英语介绍中国文化', '阅读文章《Spring Festival》并作答理解题', '完成填空与翻译'],
    `## 场景：向外国朋友介绍中国

文化交流是英语最有意义的用途之一。学会用简单英语介绍你的文化——食物、节日、习惯。`,
    `完成文化交流对话与翻译。`,
    [
      dialogue('en-best-4-dlg', '对话：向外国朋友介绍春节', '场景：外国朋友问你关于春节', [
        { who: 'A', en: 'What is the biggest ___1___ in China?', zh: '中国最大的节日是什么？', blank: { accept: ['festival', 'holiday'] } },
        { who: 'B', en: 'Spring Festival! We also ___2___ it Chinese New Year.', zh: '春节！我们也叫它中国新年。', blank: { accept: ['call'] } },
        { who: 'A', en: 'What do people do?', zh: '人们都做什么？' },
        { who: 'B', en: 'We have a big family dinner and ___3___ red envelopes.', zh: '全家聚餐，还会发红包。', blank: { accept: ['give', 'exchange'] } },
        { who: 'A', en: 'That sounds amazing! I would love to experience it.', zh: '太棒了！我很想体验一下。' },
      ]),
      translate('en-best-4-t1', '翻译：春节是中国最重要的节日。', 'Spring Festival is the most important festival in China.', '春节是中国最重要的节日。',
        [{ label: '主语', text: 'Spring Festival' }, { label: '系表', text: 'is the most important festival' }],
        [['spring festival'], ['important']]),
      article('en-best-4-art', '文章阅读：Spring Festival', 'Spring Festival: The Biggest Holiday in China', '春节：中国最大的节日',
        [
          { en: 'Spring Festival is the most important holiday in China. It falls in January or February, and families travel across the country to be together. Trains, buses and planes are all crowded with people going home.', zh: '春节是中国最重要的节日。它在一月或二月，家家户户跨越全国团聚。火车、汽车和飞机上都挤满了回家的人。' },
          { en: 'Before the festival, people clean their houses and put up red couplets on the doors. Red means good luck, so you can see red lanterns everywhere. Children receive red envelopes with money inside — their favorite part of the festival.', zh: '节前人们打扫房屋，在门上贴红对联。红色代表好运，所以到处都能看到红灯笼。孩子们会收到装着钱的红包——这是他们最喜欢春节的部分。' },
          { en: "On New Year's Eve, the whole family makes dumplings and watches the gala on TV. At midnight, fireworks light up the sky. People say Happy New Year to everyone they meet — even strangers on the street.", zh: '除夕夜全家一起包饺子、看电视上的春节联欢晚会。午夜时分烟花点亮夜空。人们对遇到的每个人说"新年好"——甚至是街上的陌生人。' },
        ],
        [
          { w: 'couplet', zh: '对联' }, { w: 'lantern', zh: '灯笼' }, { w: 'envelope', zh: '信封（red envelope 红包）' },
          { w: 'dumpling', zh: '饺子' }, { w: 'firework', zh: '烟花' },
        ],
        [
          { q: 'When is Spring Festival?', options: ['In January or February', 'In October', 'In every season'], answer: 0 },
          { q: 'Why is red everywhere during the festival?', options: ['Because it is cheap', 'Because red means good luck', 'Because children like the color'], answer: 1 },
        ]),
      dictation('en-best-4-d2', 'Spring Festival is the most important festival in China.', '春节是中国最重要的节日。'),
      match('en-best-4-m1', '配对：节日词汇', [
        ['red envelope', '红包'], ['dumpling', '饺子'], ['lantern', '灯笼'], ['couplet', '对联'],
      ]),
      choice('en-best-4-c1', '选择：red envelope 什么意思？', 'What does "red envelope" mean?', ['信封', '红包', '邮件'], 1),
    ],
    ['festival = 节日（Spring Festival = 春节）', 'red envelope = 红包', 'the most important + 名词 = 最重要的…'],
  ),
  mk('best', 5, 'en-best-5', '会议英语 · 线上周会', 3, 30,
    ['掌握会议开场与议程表达', '完成一段线上会议对话', '学会 screen sharing 表达'],
    `## 场景：参加一场线上周会

线上会议三件套：**start the meeting**（开会）、**agenda**（议程）、**share my screen**（共享屏幕）。听得懂 wrap up（收尾）才知道会议何时结束。`,
    `先学关键表达，然后完成线上会议对话。`,
    [
      spell({ word: 'agenda', phonetic: '/əˈdʒendə/', zh: '议程', example: 'The agenda has three items.', exampleZh: '议程有三项。' }),
      spell({ word: 'screen', phonetic: '/skriːn/', zh: '屏幕', example: 'Can everyone see my screen?', exampleZh: '大家能看到我的屏幕吗？' }),
      match('en-best-5-m1', '配对：会议用语', [
        ['share my screen', '共享屏幕'], ['take notes', '记笔记'], ['wrap up', '收尾'], ['item', '议题'],
      ]),
      dialogue('en-best-5-d1', '对话：线上周会', '场景：你参加团队的线上周会', [
        { who: 'A', en: 'Good morning, everyone. Let us ___1___ the meeting.', zh: '大家早上好，我们开始开会。', blank: { accept: ['start', 'begin'] } },
        { who: 'B', en: 'First, the ___2___ has three items today.', zh: '首先，今天的议程有三项。', blank: { accept: ['agenda'] } },
        { who: 'A', en: 'I will share my ___3___. Can everyone see it?', zh: '我来共享屏幕，大家能看到吗？', blank: { accept: ['screen'] } },
        { who: 'A', en: 'Yes, we can.', zh: '能看到。' },
        { who: 'A', en: 'Great. Let us talk about the first item.', zh: '很好，我们讨论第一项。' },
        { who: 'B', en: 'Could you ___4___ at the end? I have a question.', zh: '最后我有个问题，到时能让我发言吗？', blank: { accept: ['speak up', 'talk', 'speak'] } },
        { who: 'A', en: 'Of course.', zh: '当然可以。' },
      ]),
      dictation('en-best-5-dt1', 'Let us start the meeting now.', '我们现在开始开会。'),
      readaloud('en-best-5-r1', '跟读：请求共享', 'Could you share your screen, please?', '能共享一下你的屏幕吗？', ['Could you', 'share your screen', 'please']),
      choice('en-best-5-c1', '选择：agenda 什么意思？', 'What does "agenda" mean in a meeting?', ['议程', '代理人', '日期'], 0),
      choice('en-best-5-c2', '选择：Let us wrap up. 什么意思？', 'What does "Let us wrap up" mean?', ['我们开始吧', '我们收尾吧', '我们休息吧'], 1),
    ],
    ['start/begin the meeting = 开会', 'agenda item = 议程项', 'wrap up = 收尾/结束（比 end 更口语）'],
  ),
  mk('best', 6, 'en-best-6', '远程办公英语 · 时区与链接', 3, 30,
    ['掌握远程协作高频表达', '完成一段远程安排对话', '学会 time zone 表达'],
    `## 场景：和跨国同事确认远程安排

远程协作三问：**online or in the office**（线上还是到岗）？**time zone**（时差怎么算）？**link in the chat**（链接在哪）？`,
    `先拼写关键表达，然后完成远程协作对话。`,
    [
      spell({ word: 'remote', phonetic: '/rɪˈmoʊt/', zh: '远程的', example: 'Remote work is common now.', exampleZh: '远程办公现在很常见。' }),
      spell({ word: 'zone', phonetic: '/zoʊn/', zh: '区域', example: 'We are in different time zones.', exampleZh: '我们在不同时区。' }),
      match('en-best-6-m1', '配对：远程协作', [
        ['work from home', '在家办公'], ['time zone', '时区'], ['video call', '视频会议'], ['day off', '休假日'],
      ]),
      dialogue('en-best-6-d1', '对话：确认远程会议安排', '场景：你和跨国同事确认线上会议', [
        { who: 'B', en: 'Hi Tom, are we meeting ___1___ or in the office?', zh: 'Tom，我们是线上开还是到办公室？', blank: { accept: ['online'] } },
        { who: 'A', en: 'Online. The link is in the chat.', zh: '线上。链接在聊天里。' },
        { who: 'B', en: 'Got it. My ___2___ is different — what time is it for me?', zh: '明白了。我和你的时区不同——对我来说是几点？', blank: { accept: ['time zone'] } },
        { who: 'A', en: 'It is ten your time.', zh: '你那边是十点。' },
        { who: 'B', en: 'Perfect. And I will work from home on ___3___.', zh: '太好了。另外我周五在家办公。', blank: { accept: ['friday'] } },
        { who: 'A', en: 'Sure. Enjoy your ___4___ tomorrow then.', zh: '没问题，那祝你明天休息愉快。', blank: { accept: ['day off'] } },
      ]),
      dictation('en-best-6-dt1', 'I will work from home tomorrow.', '我明天在家办公。'),
      readaloud('en-best-6-r1', '跟读：确认会议时间', 'The video call starts at ten your time.', '视频会议你那边十点开始。', ['The video call', 'starts', 'at ten your time']),
      choice('en-best-6-c1', '选择：time zone 什么意思？', 'What does "time zone" mean?', ['时区', '时间线', '时段'], 0),
      choice('en-best-6-c2', '选择：The link is in the chat. 什么意思？', 'What does "The link is in the chat" mean?', ['链接在聊天里', '链接在邮箱里', '链接发错了'], 0),
    ],
    ['work from home = 在家办公（缩写 WFH）', 'in the chat = 在聊天里（线上会议高频）', 'day off = 休假日（take a day off 请一天假）'],
  ),
];

/* ================= 模块六：综合毕业挑战 ================= */

export const EN_INTEGRATION: Level[] = [
  mk('integration', 1, 'en-integration-1', '每日一句精讲', 2, 25,
    ['精学 2 句每日一句（词组拆解 + 默写）', '配对名言词组并跟读', '完成 1 句听写'],
    `## 每日一句：句子记忆法

背句子比背单词高效：句子自带**语境**。每句先看词组拆解，听 TTS，再默写。`,
    `学习两句每日一句并默写，完成 1 句听写。`,
    [
      spell({ word: 'perfect', phonetic: '/ˈpɜːrfɪkt/', zh: '完美的', example: 'Practice makes perfect.', exampleZh: '熟能生巧。' }),
      match('en-integration-1-m1', '配对：名言词组', [
        ['a single step', '一步'], ['well begun', '良好开端'], ['louder than', '比…更响亮'], ['little by little', '一点一点地'],
      ]),
      daily('en-integration-1-da1', EN_DAILY[0].en, EN_DAILY[0].zh, EN_DAILY[0].phrases, '每日一句 I'),
      daily('en-integration-1-da2', EN_DAILY[3].en, EN_DAILY[3].zh, EN_DAILY[3].phrases, '每日一句 II'),
      dictation('en-integration-1-d1', 'Practice makes perfect.', '熟能生巧。'),
      readaloud('en-integration-1-r1', '跟读：每日一句 I', 'Practice makes perfect.', '熟能生巧。', ['Practice', 'makes perfect']),
    ],
    ['词组拆解是默写的脚手架：先记块再连句', 'makes 用第三人称单数（主语 practice）', '默写大小写不敏感，放心作答'],
  ),
  mk('integration', 2, 'en-integration-2', '新闻听读 I · 精选标题', 3, 30,
    ['听写 3 条新闻标题', '阅读英文摘要速览', '完成 3 道大意选择'],
    `## 新闻听读：真实语料的最佳来源

科技新闻标题句式紧凑、词汇高频复现，是进阶阅读的最佳入口。先听 🔊，再默写标题，最后做大意选择。`,
    `完成两条新闻标题听写与大意选择。`,
    [
      spell({ word: 'release', phonetic: '/rɪˈliːs/', zh: '发布', example: 'The community releases a new model.', exampleZh: '社区发布了新模型。' }),
      newsCurated('en-integration-2-n1', '新闻听读 · 开源 AI', EN_NEWS_POOL[0], [
        { q: '这条新闻的主题是？', options: ['开源 AI 模型发布', '公司倒闭', '游戏发布'], answer: 0 },
      ]),
      newsCurated('en-integration-2-n2', '新闻听读 · 清洁能源', EN_NEWS_POOL[1], [
        { q: '这家初创公司融资金额是？', options: ['500 万美元', '5000 万美元', '5 亿美元'], answer: 1 },
      ]),
      newsCurated('en-integration-2-n3', '新闻速览 · 远程办公', EN_NEWS_POOL[4], [
        { q: '工程师现在每周可以在家办公几天？', options: ['每天', '三天', '完全不用上班'], answer: 1 },
      ]),
      dictation('en-integration-2-dt1', 'Solar power gets cheaper than coal.', '太阳能发电比煤电更便宜。'),
      readaloud('en-integration-2-r1', '跟读：新闻标题', 'Remote work becomes the new normal.', '远程办公成为新常态。', ['Remote work', 'becomes', 'the new normal']),
    ],
    ['标题听写大小写与标点不影响判定', 'release = 发布；raise = 融资', '大意选择题先排除明显离谱的选项'],
  ),
  mk('integration', 3, 'en-integration-3', '新闻听读 II · 实时资讯', 4, 40,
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
      newsCurated('en-integration-3-n3', '新闻速览 · 实时翻译应用', EN_NEWS_POOL[6], [
        { q: '这个新应用在什么时候翻译语言？', options: ['通话中实时翻译', '第二天翻译', '手动复制后翻译'], answer: 0 },
      ]),
      newsCurated('en-integration-3-n4', '新闻速览 · 游戏学外语', EN_NEWS_POOL[10], [
        { q: '什么样的玩家进步更快？', options: ['不说话的玩家', '用英语聊天的玩家', '只看攻略的玩家'], answer: 1 },
      ]),
      newsLive('en-integration-3-n5', '实时新闻 · 听写当下热榜头条'),
      match('en-integration-3-m1', '配对：新闻热词', [
        ['release', '发布'], ['startup', '初创公司'], ['in real time', '实时'], ['beginner', '初学者'],
      ]),
      readaloud('en-integration-3-r1', '跟读：今日头条', 'New app translates languages in real time.', '新应用可实时翻译语言。', ['New app', 'translates languages', 'in real time']),
    ],
    ['实时新闻听写需词重叠率 ≥ 60%，抓住实词（名词/动词）', '热榜轮换后原标题可能失效，尽快提交', '离线时该项按自评通过，不会卡关'],
  ),
  mk('integration', 4, 'en-integration-4', '毕业综合测验', 4, 50,
    ['综合运用全部技能通过毕业测验', '拼写/翻译/选择/听写四类混合'],
    `## 毕业测验：一门外语的起点

覆盖全课程技能：拼写、翻译、选择、听写。通过本关即完成英语课程——但语言学习的真正终点在课程之外：保持每日接触。

> 🎓 恭喜走完英语闯关全程。用案例库继续练习，用每日一句保持手感。`,
    `完成毕业综合测验：拼写 / 翻译 / 选择 / 听写混合。`,
    [
      spell({ word: 'opportunity', phonetic: '/ˌɑːpərˈtuːnəti/', zh: '机会', example: 'Every failure is an opportunity.', exampleZh: '每次失败都是一次机会。' }),
      spell({ word: 'experience', phonetic: '/ɪkˈspɪriəns/', zh: '经验；经历', example: 'Experience is the best teacher.', exampleZh: '经验是最好的老师。' }),
      spell({ word: 'responsibility', phonetic: '/rɪˌspɑːnsəˈbɪləti/', zh: '责任', example: 'Success comes with responsibility.', exampleZh: '成功伴随着责任。' }),
      match('en-integration-4-m1', '配对：毕业词汇', [
        ['opportunity', '机会'], ['experience', '经验'], ['responsibility', '责任'], ['patience', '耐心'],
      ]),
      translate('en-integration-4-t1', '翻译：坚持每天学一点英语。', 'Keep learning a little English every day.', '坚持每天学一点英语。',
        [{ label: '祈使句', text: 'Keep learning a little English' }, { label: '时间状语', text: 'every day' }],
        [['keep'], ['every day']]),
      translate('en-integration-4-t2', '翻译：进步最大的时刻是你犯错之后。', 'The biggest progress happens after you make mistakes.', '进步最大的时刻是你犯错之后。',
        [{ label: '主语', text: 'The biggest progress' }, { label: '谓语', text: 'happens' }, { label: '状语从句', text: 'after you make mistakes' }],
        [['progress'], ['mistakes']]),
      translate('en-integration-4-t3', '翻译：学习的秘诀不在于天赋，而在于每天的坚持。', 'The secret of learning is not talent but daily practice.', '学习的秘诀不在于天赋，而在于每天的坚持。',
        [{ label: '主语', text: 'The secret of learning' }, { label: 'not…but…', text: 'is not talent but daily practice' }],
        [['secret'], ['talent'], ['practice']]),
      translate('en-integration-4-t4', '翻译：每一次开口说英语，你都比昨天更进一步。', 'Every time you speak English, you move one step further than yesterday.', '每一次开口说英语，你都比昨天更进一步。',
        [{ label: 'every time 从句', text: 'Every time you speak English' }, { label: '主句', text: 'you move one step further than yesterday' }],
        [['every time', 'whenever'], ['speak'], ['step', 'further']]),
      choice('en-integration-4-c1', '选择：choose the correct word', 'She ___ to improve her English every day.', ['practices', 'practice', 'practicing'], 0),
      dictation('en-integration-4-d1', 'Never stop learning.', '永远不要停止学习。'),
      readaloud('en-integration-4-r1', '跟读：毕业寄语', 'Never stop learning.', '永远不要停止学习。', ['Never stop', 'learning']),
    ],
    ['responsibility：res-pon-si-bi-li-ty 六个音节分段记', 'happens 第三人称单数加 s', 'Keep + doing = 坚持做某事'],
  ),
  mk('integration', 5, 'en-integration-5', '旅行英语大综合 · 机场全流程', 4, 35,
    ['走通机场值机全流程对话', '掌握 passport/boarding/security 表达', '完成旅行主题翻译与听写'],
    `## 场景：从值机到登机的完整流程

把前面所有模块的技能串成一条真实旅行线：**passport**（护照）→ **check in**（值机）→ **boarding**（登机）→ **security check**（安检）。走通一遍，全世界都是你的。`,
    `先学全流程词汇，然后完成值机对话与综合测验。`,
    [
      spell({ word: 'passport', phonetic: '/ˈpɑːspɔːrt/', zh: '护照', example: 'May I see your passport?', exampleZh: '能看一下您的护照吗？' }),
      spell({ word: 'suitcase', phonetic: '/ˈsuːtkeɪs/', zh: '行李箱', example: 'I have one suitcase to check in.', exampleZh: '我有一件行李箱要托运。' }),
      match('en-integration-5-m1', '配对：机场全流程', [
        ['check in', '值机'], ['boarding pass', '登机牌'], ['security check', '安检'], ['departure', '出发'],
      ]),
      dialogue('en-integration-5-d1', '对话：机场值机柜台', '场景：你在机场值机柜台办理登机', [
        { who: 'A', en: 'Good morning! May I see your ___1___, please?', zh: '早上好！请出示您的护照。', blank: { accept: ['passport'] } },
        { who: 'B', en: 'Here you are.', zh: '给您。' },
        { who: 'A', en: 'Any bags to check in?', zh: '有行李要托运吗？' },
        { who: 'B', en: 'Just one ___2___.', zh: '只有一个行李箱。', blank: { accept: ['suitcase', 'bag'] } },
        { who: 'A', en: 'Seat 32A, gate fifteen. ___3___ starts at nine thirty.', zh: '32A 座，15 号登机口。九点半开始登机。', blank: { accept: ['boarding'] } },
        { who: 'B', en: 'Thanks! Where is security ___4___?', zh: '谢谢！请问安检在哪里？', blank: { accept: ['check'] } },
        { who: 'A', en: 'Right over there.', zh: '就在那边。' },
      ]),
      dictation('en-integration-5-dt1', 'Boarding starts at nine thirty at gate fifteen.', '九点半在 15 号登机口开始登机。'),
      readaloud('en-integration-5-r1', '跟读：出示证件', 'May I see your passport, please?', '请出示您的护照。', ['May I see', 'your passport', 'please']),
      choice('en-integration-5-c1', '选择：boarding pass 什么意思？', 'What does "boarding pass" mean?', ['登机牌', '登机口', '护照'], 0),
      translate('en-integration-5-t1', '翻译：请问安检在哪里？', 'Excuse me, where is the security check?', '请问安检在哪里？',
        [{ label: '礼貌开场', text: 'Excuse me' }, { label: '疑问句', text: 'where is the security check' }],
        [['security'], ['where']]),
      daily('en-integration-5-daily', EN_DAILY[23].en, EN_DAILY[23].zh, EN_DAILY[23].phrases),
    ],
    ['May I see…? = 我能看一下…（比 Can 更礼貌）', 'check in 值机/入住两用（airport check-in desk 机场值机柜台）', 'boards at + 时间 = 开始登机'],
  ),
  mk('integration', 6, 'en-integration-6', '毕业 · 真实世界英语', 4, 40,
    ['综合运用全部课程技能', '完成旅行主题阅读理解', '掌握 courage 与 journey 主题表达'],
    `## 毕业终章：用英语打开真实世界

这次测验没有单项训练——文章、听写、翻译、配对全部来自真实场景。通过本关，你已经具备了在真实世界用英语生存与连接的能力。

> 🎓 保持每天一点点，世界会越来越大。`,
    `完成毕业终章测验：拼写 / 配对 / 阅读 / 翻译 / 听写 / 跟读全题型。`,
    [
      spell({ word: 'journey', phonetic: '/ˈdʒɜːrni/', zh: '旅程', example: 'Learning is a lifelong journey.', exampleZh: '学习是一生的旅程。' }),
      spell({ word: 'courage', phonetic: '/ˈkɜːrɪdʒ/', zh: '勇气', example: 'Courage is asking questions out loud.', exampleZh: '勇气就是大声提问。' }),
      match('en-integration-6-m1', '配对：旅程词汇', [
        ['flight', '航班'], ['neighbor', '邻居'], ['agenda', '议程'], ['receipt', '收据'],
      ]),
      cloze('en-integration-6-cloze', '阅读理解：A Weekend Trip',
        'Last month, I took my first trip abroad. At the airport, I showed my ___1___ and ___2___ pass at the gate. On the plane, a flight attendant gave me a bottle of water. The trip taught me one thing: a little English opens many ___3___.',
        [
          { answer: 'passport', zh: '护照' },
          { answer: 'boarding', zh: '登机' },
          { answer: 'doors', zh: '门（比喻机会）' },
        ],
        [
          { q: 'What did the writer show at the gate?', options: ['Passport and boarding pass', 'A water bottle', 'A ticket office'], answer: 0 },
          { q: 'What did the trip teach the writer?', options: ['A little English opens many doors', 'Flying is scary', 'Airports are big'], answer: 0 },
        ]),
      translate('en-integration-6-t1', '翻译：一点点英语就能打开很多扇门。', 'A little English opens many doors.', '一点点英语就能打开很多扇门。',
        [{ label: '主语', text: 'A little English' }, { label: '谓宾', text: 'opens many doors' }],
        [['english'], ['doors', 'door']]),
      dictation('en-integration-6-dt1', 'A little English opens many doors.', '一点点英语就能打开很多扇门。'),
      readaloud('en-integration-6-r1', '跟读：课程起点', 'Every journey begins with a single step.', '千里之行，始于足下。', ['Every journey', 'begins with', 'a single step']),
      choice('en-integration-6-c1', '选择：courage 什么意思？', 'What does "courage" mean?', ['勇气', '课程', '旅程'], 0),
    ],
    ['opens many doors = 打开很多门（比喻带来机会）', 'flight attendant = 空乘', 'journey 旅程 ≠ courage 勇气（形近词别混淆）'],
  ),
];
