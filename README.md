# 智码 CodeQuest 🗡️

游戏化编程闯关学习平台 —— 在浏览器里系统掌握 **Go / Rust / C++**、**算法**、**Linux**、**Agent 开发**、**定时任务**与**AI 协作开发**，全程无需本地配置任何开发环境。

![tech](https://img.shields.io/badge/React%2018-Vite%206-7c5cf0) ![judge](https://img.shields.io/badge/云端判题-Godbolt%20%7C%20Wandbox-00add8)

## 📸 产品预览

| 仪表盘（暗色） | 关卡页（暗色） |
| --- | --- |
| ![仪表盘暗色](docs/screenshots/dashboard-dark.png) | ![关卡页暗色](docs/screenshots/level-dark.png) |

| 关卡地图（亮色） | 关卡页（亮色） |
| --- | --- |
| ![关卡地图](docs/screenshots/level-map.png) | ![关卡页亮色](docs/screenshots/level-light.png) |

> 明暗主题一键切换，全站平滑过渡；关卡地图展示六大模块 × 阶梯解锁。

## ✨ 特性

- **十一门课程 362 关**：
  - **Go / Rust / C++ 各 42 关**（六大模块：基础语法 → 编程思想 → 进阶 → 技巧 → 最佳实践 → 综合实战）
  - **算法课 42 关**（复杂度、双指针、二分、排序、递归/分治/贪心、栈队列哈希链表树、BFS/DFS/拓扑、DP、Dijkstra 等，配 **15 个交互式算法可视化动画**——可播放/单步/调速），可切换 JS / Go / Rust / C++ 作答
  - **Linux 课 40 关**：文件与目录、文本处理与管道（含**日志分析实战**）、权限与进程、Shell 脚本、系统管理（含**资源排查实战**）、综合实战 —— 内置**虚拟文件系统模拟终端**，`grep / sort / find / chmod / ps / df / du / free / netstat / awk / sed` 等真实判题，关卡内即可打开**交互式终端演练**（逐命令敲、状态延续、一键回填编辑器），全程离线可用
  - **Agent 开发实战 34 关**：消息与 Token、Prompt 工程、工具调用与 Agent Loop、记忆与 RAG、多智能体与护栏、**Agent 团队搭建与治理**（角色技能矩阵 / 依赖并行 / 评审闸门 / 工具白名单 / 阻塞升级与死锁预防 / 全流程指挥毕业演练）—— 内置 **Mock LLM 运行时**与**确定性多 Agent 团队编排引擎**，配**团队指挥中心大屏**（`#/team`：全屏可视化、逐拍回放、策略实时可调，看护栏拦截越权、评审打回返工、PM 升级解阻塞的全过程）
  - **定时任务实战 30 关**：cron 表达式五段语法、服务器巡检四件套（磁盘/内存/证书/HTTP）、SSH 爆破与端口安全监控（新增**审计与合规**：每日安全审计、高危端口发现、暴力破解事件响应时间线、多指标联动分析）、阈值分级告警（新增**运维组合**：值班晨检、告警分级、巡检告警闭环、多故障处理时间线）、定时备份与清理 —— 内置**确定性服务器监控模拟器**，从零搭建自己的监控体系
  - **知识库工程 22 关**：PARA 五区架构、front-matter 笔记、双链网络、检索发现、迁移归类、MOC 与每周维护 —— 内置**确定性 PARA 知识库模拟器**，从零搭建真实可运行的知识库
  - **Git 实战 22 关**：init/add/commit 核心流、分支切换、合并与历史、diff/stash/.gitignore、团队协作规范、完整 feature 工作流 —— 内置**确定性仓库模拟器**（提交哈希可复现，全程离线）
  - **鸿蒙应用开发 24 关**：ArkTS 声明式 UI、@State/@Prop/@Link/@Provide/@StorageLink 状态管理、ForEach/LazyForEach 列表、router 页面栈与生命周期、AppStorage 全局状态、**高频踩坑实战**（数组 push 不刷新 / key 状态错位 / 嵌套对象失效 / 定时器泄漏）、**性能调优**（数据源契约 / @Builder 复用 / 状态下沉用 renderCounts 量化 / 骨架屏）与**综合实战「口袋记账」**（模型+表单+列表+统计+持久化全流程）—— 内置**确定性 ArkTS/ArkUI 模拟器**：解析真实 ArkTS 子集语法（struct/build()/属性链/尾随闭包），引用观察语义与 V1 渲染粒度模拟，逐节点渲染树比对 + **关卡内可视化预览模拟器**（鸿蒙真机外观手机框：挖孔前摄/实时时钟状态栏/侧键，点击/输入交互，renderCounts 与判题同语义，支持**独立悬浮窗模式**——一键脱离页面流、标题栏拖拽自由移动），全程离线可用
  - **AI 协作开发 22 关**：与 AI 结对从需求到落地的系统方法 —— 任务分诊、精确提问五要素、"不要做"边界、Phase 规约、有效反馈、工具选型与审核点设计；提交"给 AI 的文档"由**要素检查引擎**确定性判题
- **术语百科**：537 个核心开发术语覆盖十三大领域（**开发工具链** 38 / **全链路开发** 43 / **页面效果** 76 / **网络安全** 56 / **数据结构与算法** 50 / **编程英语** 52 / **开发工具链** 36 / 前端 41 / 后端 41 / 运维 32 / 嵌入式 28 / AI 28 / 网络工程 27 / Agent 开发 24）——编程英语领域给每个高频英文词的**全称展开、中文对照、易混词辨析与真实例句**，含 **49 种可交互实时演示**（页面效果 + 算法可视化）。全链路提供**需求→上线流程视图**；安全领域覆盖 OWASP 攻防与渗透红蓝对抗；每条术语含精讲、关联关系、代码示例与面试要点 + **术语测验三模式（经典/60 秒速答/错题复习，得 XP）**
- **真实编译执行**：Go 1.26 · Rust 1.99 · GCC 16.2 (`-std=c++20`) 云端运行（Godbolt 主引擎 + Wandbox 自动降级）；JavaScript / Linux 模拟器 / Mock LLM / 提示词要素检查全部**浏览器本地执行**，离线可用
- **自动判题系统**：逐测试点执行、期望/实际输出 diff、隐藏测试点、编译错误定位、Linux 虚拟终端、提示词要素体检
- **游戏化系统**：XP 与七大段位（青铜→宗师）、三星评价、章节解锁、每日挑战（×1.5 XP）、连续学习天数、36 个成就
- **明暗主题**：暗色 / 亮色一键切换，全局平滑过渡不闪烁，Monaco 编辑器主题联动，刷新恢复
- **零配置练习**：Monaco 编辑器（本地打包，不依赖 CDN）、自定义 stdin 的自由练习场；练习场另含 **Linux 终端演练模式**（家目录 / 日志分析 / 服务器排查三个场景，自由敲命令不受关卡限制）
- **数据自主**：进度存浏览器 localStorage，支持导出 / 导入 JSON 备份
- **可扩展架构**：新增语言 = 一个 `LanguageDef` 注册 + 章节内容文件，判题/游戏化/页面零改动

## 🚀 快速开始

```bash
npm install
npm run dev        # 打开终端显示的 http://localhost:5173
```

生产构建与本地预览：

```bash
npm run build
npm run preview
```

## ☁️ 在线访问

- **主站（推荐）**：https://zhiqu.cgbin.xyz/ —— Pages 项目绑定的自定义域名（证书/解析均已激活）
- **备用入口**：https://zhiqu-1h0.pages.dev/ —— Pages 默认域名（部分网络环境对其存在阻断，打不开时请用主站）
- 两个域名指向同一部署，每次部署自动同步生效

### Cloudflare 部署（直接上传，无需 Git）

```bash
npm run build
# 设置 CLOUDFLARE_API_TOKEN（需 Pages:Edit + D1:Edit 权限）后，从仓库根目录执行：
npx wrangler pages deploy --branch=main
```

> GitHub 仓库仅作源码备份，部署统一走 Cloudflare Pages（GitHub Pages 工作流已移除）。

### 在线人数后端（Pages Functions + D1）

页脚「🟢 N 人在线」由随站点同源部署的 Pages Function 提供（`functions/api/heartbeat.js`），
D1 数据库存储会话心跳（30s 心跳 / 95s 超时）。函数内有 `CREATE TABLE IF NOT EXISTS`
自愈逻辑，无需手动建表；部署命令与原有完全一致（`functions/` 目录自动随部署打包）。

**首次启用的一次性准备**（Cloudflare 仪表盘操作，无需改 token 权限）：

1. **创建 D1 数据库**：仪表盘 → Workers 和 Pages → D1 → 创建数据库
   `zhiqu-presence`（免费套餐即可，位置随意）
2. **绑定到 Pages 项目**：Pages 项目 `zhiqu` → 设置 → 绑定（函数绑定）→ 添加 D1 绑定：
   变量名 `DB` → 选择数据库 `zhiqu-presence`
3. **照常部署**（原命令原 token）：

```bash
npm run build
npx wrangler pages deploy dist --project-name=zhiqu --branch=main
```

验证（返回 `{"ok":true,"count":N,...}` 即成功）：

```bash
curl -X POST https://zhiqu.cgbin.xyz/api/heartbeat -H "Content-Type: application/json" -d '{"sid":"probe"}'
```

本地开发时 vite 已把 `/api` 代理到生产站点（`vite.config.ts`），部署完成后本地也能看到真实在线数；
无后端时前端按设计优雅隐藏计数，不影响任何功能。本地体验 Functions 可跑
`npx wrangler pages dev dist --d1 DB`（本地模拟 D1，无需凭据）。
备选的「独立 Worker + Durable Object」形态保留在 `cloudflare/presence-worker/`。

### 管理员控制台与兑换码（Pages Functions + D1）

兑换码的签发、核对、台账在 `#/admin`（超级管理员控制台）；学习者在「我的」页输入兑换码解锁课程。
后端是随站点同源部署的 Pages Functions（`functions/api/redeem.js`、`functions/api/admin/*`），
数据在同一个 D1 里（`redemption_codes` / `redemption_uses` / `rate_limit_hits`，表结构见 `cloudflare/d1/schema.sql`）。

**首次启用**（一次性）：

1. 设置管理密钥 —— 务必用足够长的随机值（如 `openssl rand -hex 24` 的输出），撞库防护只能兜底，不能替代密钥强度：
   `npx wrangler pages secret put ADMIN_KEY --project-name zhiqu`
2. 新环境在 D1 执行 `cloudflare/d1/schema.sql` 建表（`sessions` 与 `rate_limit_hits` 会由函数自愈建表，兑换码两张表不会）。

**安全模型**

- **登录前不暴露**：控制台未验证前只渲染一个密钥验证框；密钥经 `POST /api/admin/session` 服务端校验通过后，
  才加载并渲染管理界面（独立 chunk，未登录不下载）。全部管理接口一律服务端鉴权（`X-Admin-Key`），
  未配置 / 错误密钥统一 401，不泄露服务端状态。
- **本机保存**：密钥只保存在管理员本机浏览器的 localStorage；任一管理接口返回 401 立即回到未登录并清除密钥；
  控制台空闲 30 分钟自动上锁，「退出」清除密钥。个人页的「管理」入口只对本机保存了密钥的设备显示。
- **明码安全**：兑换码明码只在生成响应里出现一次，服务端只存 SHA-256 哈希；生成是单事务，不会产生"已入库但未返回"的孤儿码。
- **兑换**：全局次数控制在服务端（占位 + 记录单事务，同一设备并发重复提交只占一个名额）；同设备重复兑换幂等。
- **缓存**：`/api/` 一律绕过 Service Worker —— 缓存键只有 URL、不含请求头，缓存管理接口等于绕过鉴权；
  管理与兑换响应全部 `Cache-Control: no-store`，管理接口不下发 CORS 头。
- **限流**（实例内存 + D1 两层，跨 Worker 实例一致）：密钥错误 20 次 / 15 分钟 / IP 后拒绝（正确密钥也要等窗口过去）；
  兑换 120 次 / 10 分钟 / IP、10 次 / 10 分钟 / 设备。限流存储不可用时退回内存层，不影响正常使用。
  建议再在 Cloudflare 面板加一条 WAF 限流规则兜底（URI 路径前缀 `/api/admin`，按 IP 计数，周期与阻止时长以面板选项为准）。
- **管理员豁免**：密钥已验证的设备上全部关卡直接开放（仅对本机生效）。

**本地回归**（不碰线上数据）：

```bash
npm run build
P=$(mktemp -d)
npx wrangler pages dev dist --port 8788 --ip 127.0.0.1 --d1 DB --binding ADMIN_KEY=local-test-key --persist-to "$P"
node scripts/verify-admin-api.mjs --init-db "$P" --reset   # 建表并清空本地 D1
node scripts/verify-admin-api.mjs                           # A–F；重启 pages dev 后加参数 F2 验证限流状态跨实例一致
```


## 🔧 内容验证（维护者）

每关的参考答案都会被脚本真实提交到云端编译执行、逐用例比对：

```bash
node scripts/verify-levels.mjs go/basic        # 只验证某一章
node scripts/verify-levels.mjs --full          # 全部 362 关 + starter 防误过检查（云端/本地/模拟器/要素检查按课程分流）
node scripts/verify-terms.mjs                  # 术语数据完整性（关系引用/字段/唯一性）
node scripts/verify-admin-api.mjs http://127.0.0.1:8788 local-test-key   # 管理 / 兑换接口回归（先起 wrangler pages dev，见上节）
```

## 🏗️ 架构

```
src/
├── types/            # 全部领域类型
├── data/
│   ├── modules.ts    # 六大模块定义（所有课程共用骨架）
│   ├── ranks.ts      # 段位表
│   ├── achievements.ts
│   ├── terms/        # ⭐ 术语百科：十三领域数据（含编程英语）+ 注册表 + 全库搜索
│   ├── algo/         # ⭐ 算法课：6 章节文件（多语言 starter/solution + 可视化配置）
│   ├── linux/        # ⭐ Linux 课：8 章节文件（fs 虚拟文件系统场景）
│   ├── agentdev/     # ⭐ Agent 课：8 章节文件（Mock LLM + 团队编排引擎）
│   ├── collab/       # ⭐ AI 协作课：6 章节文件（tests = 要素检查规则）
│   ├── git/          # ⭐ Git 课：6 章节文件（仓库模拟器判题）
│   ├── kb/           # ⭐ 知识库课：6 章节文件（PARA 模拟器判题）
│   ├── cron/         # ⭐ 定时任务课：8 章节文件（服务器监控模拟器判题）
│   ├── harmony/      # ⭐ 鸿蒙开发课：6 章节文件（ArkTS/ArkUI 模拟器判题）
│   └── languages/
│       ├── registry.ts       # ⭐ 语言注册表 + 课程轨道（接入新语言的唯一入口之一）
│       └── go|rust|cpp/      # 每语言 6 个章节文件（关卡内容）
├── judge/            # provider 抽象 + Godbolt/Wandbox + JS 本地执行 + Linux 模拟器 + Mock LLM 注入 + 团队编排引擎 + 提示词要素检查 + 节流队列
├── game/             # XP / 星级 / 段位 / 术语测验出题引擎
├── store/progress.ts # zustand + localStorage 持久化
├── components/       # 编辑器 / AlgoVisualizer 算法动画 / Toast / Diff / 布局 …
└── pages/            # Dashboard / LearnPath / LevelPlay / Terms×4 / Playground / Achievements / Profile
```

### 接入新语言

1. `src/data/languages/registry.ts`：添加 `LanguageDef`（名称、主题色、Monaco id、Godbolt 编译器 id、模板）
2. 新建 `src/data/languages/<lang>/` 六个章节文件，导出 `Level[]`
3. `src/data/languages/index.ts`：把六个数组加入 `CHAPTER_FILES`

判题、游戏化、进度、页面全部自动生效。

## ⚠️ 已知限制

- 判题依赖公共编译服务（Compiler Explorer / Wandbox），离线不可用；高峰期可能排队
- 每日挑战的 ×1.5 XP 每天每关仅一次
- 进度存储于浏览器本地，清除站点数据会丢失（请先在「我的」页导出）
