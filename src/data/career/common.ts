/**
 * 求职谈判课 · 共用说明与出处
 *
 * 课程内容分三类，写法各不相同：
 * - 统计数字：只引用已打开原文核对过的调查 / 报告，并写明样本、地域、时间；
 * - 法定规则：引用现行法律条文（文号与条号见各关「知识」）；
 * - 方法与话术：是建议，不是定律 —— 用"建议""一种可行的做法"表述。
 * 案例中的人名、公司、薪资、比例一律是教学假设。
 */

/** 每个关卡「任务」末尾统一附带的说明 */
export const CASE_NOTE =
  '> 📌 **数据说明**：本关案例中的人名、公司、薪资、比例均为教学假设，重在方法；引用的统计数字和法规条文都注明出处与时间。\n>\n> ✍️ **作答约定**：情景题选出最妥当的做法；计算题只填数字、不写单位，保留位数按题目要求。';

/** Stack Overflow 开发者调查（英文技术社区的自选样本，不是中国开发者的代表性样本） */
export const SRC_SO =
  'Stack Overflow《Developer Survey》：[2026 版](https://survey.stackoverflow.co/2026/)（30,903 份答卷、169 个国家和地区）及 [2026 版 · AI 章节](https://survey.stackoverflow.co/2026/ai)、[2025 版 · AI 章节](https://survey.stackoverflow.co/2025/ai)。';

/** 斯坦福数字经济实验室关于入门级岗位的研究（美国 ADP 工资单数据） */
export const SRC_STANFORD =
  '斯坦福数字经济实验室（Brynjolfsson、Chandar、Chen），2026 年 8 月 12 日更新：[Canaries in the Coal Mine?](https://digitaleconomy.stanford.edu/news/canariesaug26)。使用美国 ADP 工资单数据。';

/** SignalFire 人才报告（风投机构自有平台数据） */
export const SRC_SIGNALFIRE =
  'SignalFire《State of Talent Report 2026》，2026 年 6 月 22 日：[报告原文](https://www.signalfire.com/blog/signalfire-state-of-talent-report-2026)。数据来自其自有平台，"Tech Majors" 只含 12 家美国公司。';

/** 教育部公布的全国普通高校毕业生规模 */
export const SRC_MOE =
  '教育部：[2027 届预计 1299 万人](http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/moe_1485/202611/t20261119_1458891.html)（2026-11-19）；2026 届预计 1270 万人、同比增加 48 万人（2025-11-21 公布）。口径为"全国普通高校毕业生"，是毕业前的预计值。';

/** 国务院"人工智能+"行动意见 */
export const SRC_AI_PLUS =
  '国务院《关于深入实施"人工智能+"行动的意见》（国发〔2025〕11 号，2025 年 8 月 21 日）：[全文](https://www.mee.gov.cn/zcwj/gwywj/202508/t20250827_1126207.shtml)。';

/** 人社部新职业（新华网报道） */
export const SRC_NEW_JOBS =
  '人力资源和社会保障部 2024 年 7 月 31 日公布 19 个新职业、28 个新工种：[新华网报道](https://www.news.cn/politics/20240828/f155ab2d17384d878f7ffe834f5709da/c.html)（2024-08-28）。';

/** 普通本科高校实习管理的现行文件：2019 年的旧意见已被它明文废止，旧文里的"每天不超过 8 小时""报酬不低于 80%"等句子不能再当现行规定引用 */
export const SRC_INTERNSHIP =
  '教育部等六部门《关于加强普通本科高校大学生实习工作的意见》（教高〔2026〕1 号，2026 年 2 月 14 日）。文件末尾写明："本意见自发布之日起施行，《教育部关于加强和规范普通本科高校实习管理工作的意见》（教高函〔2019〕12 号）同时废止。"该件注明"依申请公开"，可核对的转载：[丽水学院教务处转载的文件 PDF](https://jwc.lsu.edu.cn/_upload/article/files/e7/17/6c5efd6c4040995984c305647424/8e0cb0dd-ee18-4219-8514-3c9b2db88f7e.pdf)。';

/** 在校生勤工助学的性质（劳动部 1995 年的意见，第 12 条） */
export const SRC_STUDENT_WORK =
  '劳动部《关于贯彻执行〈中华人民共和国劳动法〉若干问题的意见》（劳部发〔1995〕309 号）第 12 条："在校生利用业余时间勤工助学，不视为就业，未建立劳动关系，可以不签订劳动合同。"：[人力资源和社会保障部网站转载](https://www.mohrss.gov.cn/xxgk2020/fdzdgknr/zcfg/gfxwj/zh/202103/t20210330_412011.html)（该页有访问校验，需用浏览器打开）。这句话说的是"勤工助学"；以就业为目的的实习是否构成劳动关系，要看具体情况。';

/** 世界经济论坛《Future of Jobs Report》：只引用打开过的官方 PDF，页码以 PDF 为准 */
export const SRC_WEF =
  '世界经济论坛《Future of Jobs Report 2027》（Insight Report，2026 年 12 月，ISBN 978-2-940631-52-0）：[官方 PDF](https://reports.weforum.org/docs/WEF_Future_of_Jobs_Report_2027.pdf)。底稿是 2026 年 5–9 月进行的第六次 Future of Jobs Survey：1,568 份有效回答，来自大型企业的资深高管，覆盖 28 个行业、55 个经济体（含中国），合计代表 2,400 多万名员工；小企业和非正规部门不在范围内（方法说明见第 107–108 页）。全部数字都是雇主的"预期"，不是已经发生的事实。';
