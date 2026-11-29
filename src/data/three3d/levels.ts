import type { Level, TestCase } from '@/types';
import type { ThreeDItem } from './types';
import { choice, cloze, demo, match, text } from './content';

/** 关卡构建器：items → runtime(JSON) + tests（规格进 stdin，参考答案进 expected） */
function mk(
  module: 'basic' | 'paradigm' | 'advanced' | 'tips' | 'best' | 'integration',
  order: number,
  id: string,
  title: string,
  difficulty: 1 | 2 | 3 | 4,
  xp: number,
  goals: string[],
  brief: string,
  task: string,
  items: ThreeDItem[],
  hints: [string, string, string],
): Level {
  return {
    id,
    lang: '3d',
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

/* ================= 模块一：3D 世界入门 ================= */

export const TD_BASIC: Level[] = [
  mk('basic', 1, 'td-basic-1', '第一个 3D 场景 · 三要素', 1, 15,
    ['理解 Scene / Camera / Renderer 三要素', '看懂旋转动画的实现', '记住 Mesh = 几何体 + 材质'],
    `## 一切从一个转动的立方体开始

Three.js 的最小可运行场景只有三件套：

- **Scene** —— 场景容器，所有 3D 物体都放在里面
- **PerspectiveCamera** —— 透视相机（FOV 决定"眼睛睁多大"）
- **WebGLRenderer** —— 把场景绘制到画布上

右侧沙箱里紫色立方体每帧自转 —— 动画就是在渲染循环里**每帧递增 rotation**。先看演示，再回答问题。`,
    `观察沙箱演示，完成三要素相关的判断与配对。`,
    [
      demo('td-basic-1-d0', '演示 · 转动的立方体', 'basic-scene', {
        q: '沙箱中立方体为什么会持续转动？',
        options: ['渲染循环里每帧递增 cube.rotation', '相机在围绕立方体转动', '鼠标拖拽导致的'],
        answer: 0,
      }),
      choice('td-basic-1-c1', '选择：场景三要素', 'Three.js 最小可运行场景需要哪三样？', ['Scene + Camera + Renderer', 'HTML + CSS + JS', 'BoxGeometry + Color + Grid'], 0),
      choice('td-basic-1-c2', '选择：FOV 参数', 'new PerspectiveCamera(58, aspect, 0.1, 200) 中的 58 是什么？', ['视场角（FOV，度）', '缩放倍数', '光源亮度'], 0),
      match('td-basic-1-m1', '配对：核心对象', [
        ['Scene', '场景容器'], ['Camera', '观察视角'], ['Renderer', '绘制到屏幕'], ['Mesh', '几何体 + 材质'],
      ]),
      text('td-basic-1-t1', '简答：renderer.setSize 的作用', 'renderer.setSize(innerWidth, innerHeight) 的作用是什么？', '让 WebGL 画布的尺寸与浏览器窗口一致，避免拉伸变形。',
        [['size', '尺寸', 'setSize', '大小'], ['窗口', 'window', 'innerWidth', '视口']]),
    ],
    ['Mesh = Geometry（形状）+ Material（外观）', 'setAnimationLoop 是 three.js 推荐的渲染循环', 'FOV 越大视野越广，透视感越强'],
  ),
  mk('basic', 2, 'td-basic-2', '几何体与材质', 1, 15,
    ['认识四种常用几何体', '掌握 roughness / metalness 手感', '理解十六进制颜色'],
    `## 几何体是骨，材质是皮

**Geometry** 决定形状（球、环、锥、胶囊），**Material** 决定外观。MeshStandardMaterial 的两个关键参数：

- **roughness**（粗糙度）：0 = 镜面光滑，1 = 完全磨砂
- **metalness**（金属度）：0 = 塑料感，1 = 强金属反光

观察沙箱里四种几何体的材质差异。`,
    `观察几何体家族演示，完成配对与判断。`,
    [
      demo('td-basic-2-d0', '演示 · 几何体家族', 'geometry-showcase', {
        q: '把 metalness 调到 1、roughness 调到 0 会变成什么效果？',
        options: ['像镜子一样的强金属反光', '变成透明玻璃', '变成纯黑色'],
        answer: 0,
      }),
      choice('td-basic-2-c1', '选择：材质关键参数', 'MeshStandardMaterial 的两个关键外观参数是？', ['roughness 与 metalness', 'width 与 height', 'src 与 alt'], 0),
      match('td-basic-2-m1', '配对：几何体', [
        ['SphereGeometry', '球体'], ['TorusKnotGeometry', '环面扭结'], ['ConeGeometry', '圆锥'], ['CapsuleGeometry', '胶囊'],
      ]),
      text('td-basic-2-t1', '简答：0x00add8 是什么', '材质参数 color: 0x00add8 中的 0x00add8 表示什么？', '十六进制颜色码（青蓝色）。0x 前缀表示十六进制，每两位一组分别是红绿蓝。',
        [['颜色', 'color', 'hex', '十六进制']]),
    ],
    ['roughness 0 = 镜面，1 = 磨砂', 'metalness 0 = 塑料，1 = 金属', '0x 前缀 = 十六进制颜色'],
  ),
  mk('basic', 3, 'td-basic-3', '灯光与阴影', 2, 15,
    ['掌握开启阴影的最小组合', '理解环境光与平行光的分工', '理解阴影的真实感价值'],
    `## 没有阴影的 3D 少一半真实感

开启阴影需要三步缺一不可：

1. \`renderer.shadowMap.enabled = true\`
2. 灯光 \`light.castShadow = true\`
3. 物体 \`castShadow = true\`（投）、地面 \`receiveShadow = true\`（收）

沙箱里平行光（太阳）在绕圈移动 —— 注意观察**影子方向和长度的变化**。`,
    `观察灯光演示，完成光影相关的判断与配对。`,
    [
      demo('td-basic-3-d0', '演示 · 移动的太阳与影子', 'lights-shadow', {
        q: '太阳光绕圈移动时，场景中什么在同步变化？',
        options: ['球体投影的方向和长度', '球体的颜色', '相机的位置'],
        answer: 0,
      }),
      choice('td-basic-3-c1', '选择：开启阴影的组合', '开启真实阴影最少需要哪几步？', ['shadowMap.enabled + light.castShadow + mesh.castShadow', '只改渲染器尺寸', '只加一个环境光'], 0),
      choice('td-basic-3-c2', '选择：AmbientLight 的作用', 'AmbientLight（环境光）的作用是？', ['给全局均匀补光，避免死黑', '产生投影', '控制视场角'], 0),
      match('td-basic-3-m1', '配对：光影概念', [
        ['DirectionalLight', '平行光（像太阳）'], ['AmbientLight', '环境底光'], ['castShadow', '投射阴影'], ['receiveShadow', '接收阴影'],
      ]),
      text('td-basic-3-t1', '简答：阴影为什么重要', '为什么阴影能大幅提升 3D 场景的真实感？', '阴影提供了物体的空间关系和光源方向线索，让画面有层次和立体感。',
        [['空间', '立体', '光源', '层次', '真实', '立体感']]),
    ],
    ['阴影三步缺一不可', 'DirectionalLight 像 "无穷远的太阳"', 'shadow.mapSize 越大阴影越细腻'],
  ),
  mk('basic', 4, 'td-basic-4', '相机与构图 · 视角即叙事', 1, 15,
    ['理解 position 与 lookAt 决定构图', '掌握 FOV 对画面张力的影响', '学会用视角讲故事'],
    `## 同一个场景，三种叙事

相机是 3D 的"导演"：

- **position**（在哪看）：高机位俯瞰显宏大，低机位仰视显压迫
- **lookAt**（看哪里）：锁定焦点引导观众视线
- **FOV**（看得多广）：广角夸张纵深，窄角压缩空间

回到太阳系演示，想象相机换 5 个机位 —— 完全是五部不同的"预告片"。`,
    `完成相机与构图相关的判断与配对。`,
    [
      demo('td-basic-4-d0', '回顾 · 多机位素材库', 'orbit-planet', {
        q: '想让行星看起来"巨大而有压迫感"，相机应该？',
        options: ['低机位贴近行星仰视', '高机位远距离俯瞰', '拉高 FOV 到 120 度'],
        answer: 0,
      }),
      choice('td-basic-4-c1', '选择：lookAt 的作用', 'camera.lookAt(0, 2, 0) 的含义是？', ['把镜头对准点 (0, 2, 0)', '移动相机到该点', '把物体移到该点'], 0),
      choice('td-basic-4-c2', '选择：FOV 与张力', 'FOV 从 58 调到 110，画面会有什么变化？', ['视野变广，透视夸张，边缘拉伸', '画面变暗', '物体变少'], 0),
      match('td-basic-4-m1', '配对：构图语言', [
        ['position', '决定机位'], ['lookAt', '锁定焦点'], ['FOV', '视场角/张力'], ['aspect', '画幅比例'],
      ]),
      text('td-basic-4-t1', '简答：给你的场景选机位', '为"展示一座建筑"选择机位并说明理由。', '低角度 45 度仰拍 + 环绕：突出高度与气势；或高机位俯瞰展示全貌。',
        [['低', '仰', '俯瞰', '环绕', '45'], ['气势', '全貌', '高度', '构图']]),
    ],
    ['相机不移动 = 场景"死"的（哪怕物体在动）', 'aspect 要跟着窗口尺寸更新', '构图先于特效 —— 视角是最廉价的"特效"'],
  ),
  mk('basic', 5, 'td-basic-5', '材质进阶 · 透明与发光', 2, 15,
    ['掌握 transparent + opacity 透明材质', '掌握 emissive 自发光', '理解双面渲染与光晕点光源'],
    `## 材质实验室：三种"高级感"

- **透明**：\`transparent: true, opacity: 0.45\` —— 玻璃/水/全息感
- **自发光**：\`emissive: 0x7c5cf0\` —— 不受灯光影响直接发亮，霓虹感的关键
- **双面**：\`side: THREE.DoubleSide\` —— 让薄片正反两面都可见

沙箱里发光方块配一个 PointLight 照亮周围 —— 自发光物体通常还要"打光"才真实。`,
    `观察材质实验室，完成材质进阶题目。`,
    [
      demo('td-basic-5-d0', '演示 · 材质实验室', 'material-lab', {
        q: '紫色发光方块旁的紫色点光源起什么作用？',
        options: ['模拟自发光体照亮周围环境，增强真实感', '给方块上色', '产生阴影'],
        answer: 0,
      }),
      choice('td-basic-5-c1', '选择：透明材质组合', '做出玻璃质感需要哪些参数？', ['transparent: true + opacity < 1', 'wireframe: true', 'emissive 全开'], 0),
      choice('td-basic-5-c2', '选择：emissive 特性', 'emissive 自发光材质的特点是？', ['不受场景灯光影响，直接显示颜色', '必须配合阴影', '只能用于平面'], 0),
      match('td-basic-5-m1', '配对：材质特效', [
        ['transparent + opacity', '透明度'], ['emissive', '自发光'], ['DoubleSide', '双面渲染'], ['PointLight', '点光源光晕'],
      ]),
      text('td-basic-5-t1', '简答：霓虹感配方', '大屏"霓虹/赛博"风格的光效怎么搭？', '深色背景 + emissive 自发光物体 + 同色 PointLight 照亮周边 + AdditiveBlending 粒子点缀。',
        [['emissive', '自发光', '发光'], ['pointlight', '点光', '补光'], ['深色', '暗背景', 'additive']]),
    ],
    ['transparent 物体要注意渲染顺序（depthWrite）', 'emissive 不照亮别人 —— 要补 PointLight', 'DoubleSide 专治薄片翻转"消失"'],
  ),
];

/* ================= 模块二：交互与动画 ================= */

export const TD_INTERACTION: Level[] = [
  mk('paradigm', 1, 'td-interaction-1', '动画循环 · 顶点波浪', 2, 20,
    ['掌握 setAnimationLoop 动画循环', '理解顶点动画原理', '记住 needsUpdate 标记'],
    `## 每帧改写顶点 = 让几何体"活"起来

沙箱里的数据海洋：PlaneGeometry 被切成 64×64 网格，渲染循环里**逐帧用 sin/cos 重写每个顶点的 Z 坐标**，然后标记 needsUpdate 重新上传 GPU。

大屏里的"数据波浪"底座就是这个原理。`,
    `观察波浪面演示，完成动画循环相关的填空与判断。`,
    [
      demo('td-interaction-1-d0', '演示 · 数据海洋', 'wave-plane', {
        q: '波浪面的波动是如何实现的？',
        options: ['每帧重写顶点 Z 坐标并标记 needsUpdate', '不断修改相机 FOV', '更换不同的纹理贴图'],
        answer: 0,
      }),
      choice('td-interaction-1-c1', '选择：动画循环 API', 'three.js 官方推荐的动画循环 API 是？', ['renderer.setAnimationLoop', 'while(true) 死循环', 'setTimeout(fn, 1000)'], 0),
      cloze('td-interaction-1-cl1', '填空：顶点更新标记',
        '顶点坐标被修改后，必须把 geometry.attributes.position 标记为 __1__ = true，GPU 才会重新读取数据。',
        [{ answer: 'needsUpdate', zh: '需要更新的标记' }],
        [{ q: '不设置这个标记会怎样？', options: ['改动不生效，画面静止', '程序崩溃', '自动生效'], answer: 0 }]),
      text('td-interaction-1-t1', '简答：setAnimationLoop 的优势', '相比 setInterval，setAnimationLoop 的优势是什么？', '与屏幕刷新帧率同步，画面不撕裂；标签页隐藏时自动暂停，节省资源。',
        [['帧', '同步', '刷新率', 'rAF', '流畅'], ['暂停', '省电', '后台', '隐藏']]),
    ],
    ['position.needsUpdate = true 忘写 = 白改', 'setAnimationLoop 内部用 requestAnimationFrame', '顶点动画 = 最朴素的形变动画'],
  ),
  mk('paradigm', 2, 'td-interaction-2', '轨道控制器 · 拖拽星球', 2, 20,
    ['接入 OrbitControls 三行代码', '掌握 enableDamping 阻尼手感', '理解每帧 controls.update()'],
    `## 让用户"上手"你的 3D

交互式 3D 的第一步是**让用户控制视角**。OrbitControls 三行接入：

\`\`\`js
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
\`\`\`

左键拖拽旋转、滚轮缩放、右键平移。去沙箱里拖一拖太阳系。`,
    `在沙箱中拖拽旋转太阳系，完成控制器相关的题目。`,
    [
      demo('td-interaction-2-d0', '演示 · 可拖拽太阳系', 'orbit-planet', {
        q: '按住鼠标左键拖拽时发生了什么？',
        options: ['相机绕目标旋转（视角变化）', '行星公转加速', '太阳体积变大'],
        answer: 0,
      }),
      choice('td-interaction-2-c1', '选择：enableDamping', 'controls.enableDamping = true 的作用是？', ['让运动带阻尼惯性，更丝滑', '禁止滚轮缩放', '自动对焦目标'], 0),
      match('td-interaction-2-m1', '配对：交互手势', [
        ['OrbitControls', '轨道交互控制器'], ['enableDamping', '阻尼惯性'], ['滚轮', '缩放视角'], ['右键拖拽', '平移视角'],
      ]),
      text('td-interaction-2-t1', '简答：为什么必须每帧 update', '为什么阻尼开启后每帧必须调用 controls.update()？', '阻尼与惯性是逐帧衰减计算的，不调用 update 相机就不会平滑减速。',
        [['阻尼', 'damping', '惯性', '衰减'], ['逐帧', '每帧', 'update', '更新']]),
    ],
    ['importmap 把 three/addons/ 指向自托管目录', 'controls.update() 忘写 = 阻尼失效', 'OrbitControls 不随场景缩放，只动相机'],
  ),
  mk('paradigm', 3, 'td-interaction-3', '鼠标拾取 · Raycaster', 2, 20,
    ['理解 NDC 标准化设备坐标', '掌握 setFromCamera + intersectObjects', '知道大屏下钻的技术原理'],
    `## 从屏幕点进 3D 世界

点击 3D 物体 = 把屏幕坐标**反投影成一条射线**，看它击中了谁：

\`\`\`js
ndc.x = (e.clientX / innerWidth) * 2 - 1;
ndc.y = -(e.clientY / innerHeight) * 2 + 1;
ray.setFromCamera(ndc, camera);
const hit = ray.intersectObjects(blocks)[0];
\`\`\`

大屏的"点击柱体下钻明细"、3D 游戏的选中，全是这套射线求交。`,
    `在沙箱中点击方块触发高亮，完成拾取相关的题目。`,
    [
      demo('td-interaction-3-d0', '演示 · 点击高亮', 'raycaster-pick', {
        q: '点击方块后变色的背后发生了什么？',
        options: ['屏幕坐标反投影为射线，与物体求交命中', '方块检测鼠标的物理距离', 'CSS 的 :hover 样式生效'],
        answer: 0,
      }),
      choice('td-interaction-3-c1', '选择：setFromCamera 参数', 'ray.setFromCamera 需要哪两个参数？', ['NDC 坐标与相机', '像素坐标与颜色', '射线长度与角度'], 0),
      cloze('td-interaction-3-cl1', '填空：NDC',
        '屏幕坐标必须先转换为 __1__ 坐标（范围从 -1 到 +1），再交给 Raycaster 使用。',
        [{ answer: 'ndc', accept: ['ndc', '标准化设备坐标', 'normalized device coordinate'], zh: '标准化设备坐标' }],
        [{ q: '为什么需要 NDC 归一化？', options: ['让坐标与窗口尺寸无关', '提高精度', '节省内存'], answer: 0 }]),
      match('td-interaction-3-m1', '配对：拾取术语', [
        ['Raycaster', '射线投射器'], ['NDC', '标准化设备坐标'], ['intersectObjects', '射线求交检测'], ['pointerdown', '按下事件'],
      ]),
      text('td-interaction-3-t1', '简答：大屏下钻', '数据大屏的"点击柱体下钻明细"功能依赖什么技术？', '射线拾取（Raycaster）：把点击位置反投影为射线，命中柱体后弹出明细。',
        [['raycaster', '射线', '拾取', 'pick']]),
    ],
    ['NDC: 中心是原点，x/y 范围 [-1, 1]', 'y 轴要取负：屏幕 y 向下，3D y 向上', 'intersectObjects 返回按距离排序的命中数组'],
  ),
  mk('paradigm', 4, 'td-paradigm-4', 'Group 层级 · 3D 时钟', 2, 20,
    ['掌握 Group 嵌套与轴心技巧', '理解"偏移后入组"的旋转原理', '学会用真实时间驱动动画'],
    `## 绕轴旋转的秘诀：先偏移，再入组

直接旋转指针几何体会绕自己的中心转 —— 想绕表盘中心转，要**把几何体在 Group 内偏移半个指针长度，再旋转 Group**：

\`\`\`js
const m = new THREE.Mesh(box); m.position.y = len / 2; // 偏移
const g = new THREE.Group(); g.add(m);                 // 入组
g.rotation.z = ...;                                     // 绕轴转
\`\`\`

沙箱 3D 时钟读真实系统时间 —— 三根指针各自一个 Group。`,
    `观察 3D 时钟，完成 Group 层级相关的填空与配对。`,
    [
      demo('td-paradigm-4-d0', '演示 · 实时 3D 时钟', 'clock-3d', {
        q: '秒针为什么能绕表盘中心而不是自身中心旋转？',
        options: ['指针先偏移再装入 Group，旋转的是 Group', '秒针足够长', '用了特殊材质'],
        answer: 0,
      }),
      choice('td-paradigm-4-c1', '选择：Group 的本质', 'THREE.Group 是什么？', ['纯粹的对象容器，本身不可见', '一种发光材质', '相机类型'], 0),
      cloze('td-paradigm-4-cl1', '填空：层级动画',
        '多层 Group 嵌套时，子对象会继承父 Group 的 __1__ 和缩放 —— 手臂绕肩转、前臂绕肘转就是这么组织的。',
        [{ answer: 'rotation', accept: ['rotation', '旋转', '变换'], zh: '旋转' }],
        [{ q: '人形角色挥手的结构应该怎么组织？', options: ['肩 Group 含 臂 Group 含 手 Mesh', '所有零件平铺', '每帧手动算坐标'], answer: 0 }]),
      match('td-paradigm-4-m1', '配对：层级技巧', [
        ['Group', '不可见容器'], ['position.y 偏移', '设置旋转轴心'], ['嵌套 Group', '骨骼层级'], ['rotation.z 逐帧更新', '指针驱动'],
      ]),
      text('td-paradigm-4-t1', '简答：时钟动画数据', '三根指针的角度分别由什么计算得出？', '秒针用秒+毫秒、分针用分+秒、时针用 12 小时制时+分 —— 全部来自真实 Date 对象。',
        [['date', '时间', '秒', '分', '时'], ['角度', 'rotation', '比例', '换算']]),
    ],
    ['偏移半个长度再入组 = 绕轴心旋转', 'Group 嵌套 = 角色骨骼的通用解', '真实数据驱动动画比"假动画"有生命力'],
  ),
  mk('paradigm', 5, 'td-paradigm-5', '缓动函数 · 动画手感', 2, 20,
    ['理解线性与缓动的手感差异', '掌握 easeOutCubic 公式', '学会为不同场景选择缓动'],
    `## 让动画"有生命"的最后一公里

两个方块同时奔向目标：白方块**线性匀速**（机械感），紫方块 **easeOutCubic 先快后慢**（自然感）。

\`\`\`js
const e = 1 - Math.pow(1 - p, 3);   // easeOutCubic
\`\`\`

缓动就是**改变"时间→进度"的映射**，一行代码大幅提升手感。UI 动画常用 easeOut（出场急、收尾缓）；物理模拟用线性。`,
    `观察缓动对比演示，完成缓动相关的填空与判断。`,
    [
      demo('td-paradigm-5-d0', '演示 · 两种手感的赛跑', 'easing-cube', {
        q: '紫方块"先快后慢"的动画是怎么做到的？',
        options: ['对进度 p 套了 easeOutCubic 变换再插值位置', '紫方块速度更大', '紫方块路程更短'],
        answer: 0,
      }),
      choice('td-paradigm-5-c1', '选择：easeOutCubic 曲线', 'easeOutCubic 的曲线形状是？', ['开始陡（快）后来平（慢）', '全程匀速', '开始慢后来快'], 0),
      cloze('td-paradigm-5-cl1', '填空：缓动公式',
        'easeOutCubic：e = 1 - Math.pow(__1__, 3) —— p 越接近 1，e 越接近 __2__。',
        [{ answer: '1 - p', accept: ['1-p', '1 - p', '(1 - p)', '负p'], zh: '(1 - p)' }, { answer: '1', accept: ['1', '一'], zh: '1' }],
        [{ q: 'p = 0.5 时 e 大约是多少？', options: ['0.875', '0.5', '0.25'], answer: 0 }]),
      match('td-paradigm-5-m1', '配对：缓动选择', [
        ['easeOutCubic', '先快后慢（收尾缓）'], ['linear', '匀速机械'], ['easeIn', '先慢后快（蓄力感）'], ['插值', '逐帧逼近目标'],
      ]),
      text('td-paradigm-5-t1', '简答：缓动应用场景', '大屏数据刷新时，柱体高度动画应该用什么缓动？为什么？', '用 easeOut 系（先快后慢）：数据落地要迅速响应，收尾平缓不突兀。',
        [['easeout', '先快', 'out'], ['响应', '收尾', '自然', '不突兀']]),
    ],
    ['缓动 = 变换时间轴，不改距离', '柱体/KPI 动画首选 easeOut', '同一缓动用到底 —— 全站手感一致'],
  ),
];

/* ================= 模块三：大屏数据可视化 ================= */

export const TD_DASHBOARD: Level[] = [
  mk('advanced', 1, 'td-dashboard-1', '3D 柱状图 · 数据映射', 2, 25,
    ['掌握 value → 高度的映射', '掌握 HSL 颜色渐变', '学会 Sprite 文字标签'],
    `## 数据可视化最经典的 3D 映射

把 12 个月的销售额变成 3D 柱体，核心只有一行：

\`\`\`js
bar.scale.y = value / 10;   // 数值 → 高度
\`\`\`

再进阶一步：**高度越高的柱子颜色越暖**（HSL 色相渐变），一眼看出波峰。每根柱子下的月份标签是 Sprite + CanvasTexture 画出来的。`,
    `观察柱状图生长动画，完成数据映射相关题目。`,
    [
      demo('td-dashboard-1-d0', '演示 · 生长的销售额柱图', 'bar-chart-3d', {
        q: '为什么每根柱子的颜色深浅不同？',
        options: ['按数值映射 HSL 色相，越高越暖', '随机上色', '反射了环境颜色'],
        answer: 0,
      }),
      choice('td-dashboard-1-c1', '选择：核心映射', '数据变成柱体高度的核心代码是？', ['value → bar.scale.y', 'value → bar.rotation', 'value → camera.fov'], 0),
      choice('td-dashboard-1-c2', '选择：Sprite 标签', '月份文字标签为什么要用 Sprite？', ['始终面向屏幕，不随视角翻转', '能产生阴影', '能控制相机'], 0),
      match('td-dashboard-1-m1', '配对：可视化构件', [
        ['BoxGeometry', '柱体几何'], ['scale.y', '高度缩放'], ['CanvasTexture', '文字画布贴图'], ['Sprite', '屏幕面向标签'],
      ]),
      text('td-dashboard-1-t1', '简答：数据变柱图三步', '把一个销售额数组变成 3D 柱状图，需要哪几步？', '遍历数据创建柱体；数值映射为高度（scale.y）；按位置排布并按数值着色。',
        [['遍历', '循环', '创建', '生成'], ['高度', 'scale', '映射', '数值']]),
    ],
    ['HSL: setHSL(h, s, l)，h 是 0-1 的色相', 'Sprite 不受相机角度影响', '生长动画 = 每帧向目标 scale.y 插值'],
  ),
  mk('advanced', 2, 'td-dashboard-2', '大屏综合 · 数据驾驶舱', 3, 25,
    ['理解 DOM 与 WebGL 分层共存', '掌握平滑插值过渡动画', '掌握定时刷新机制'],
    `## 3D 场景 + DOM 面板 = 数据大屏

沙箱是一个完整的数据驾驶舱骨架：

- **WebGL 层**：3D 柱状图场景
- **DOM 层**：标题 + 三张 KPI 卡片（position: fixed 叠在画布上层）
- **数据层**：每 2 秒生成新数据 → 柱体**平滑插值**到新高度（不是瞬跳）

生产级大屏再加：数据源（API/WebSocket）、告警动效、多图表联动。`,
    `观察大屏刷新演示，完成大屏组成相关题目。`,
    [
      demo('td-dashboard-2-d0', '演示 · 销售数据驾驶舱', 'dashboard-3d', {
        q: 'KPI 面板与 3D 场景是怎么共存的？',
        options: ['DOM 元素叠在 WebGL 画布上层，各自渲染', '面板也是 3D 物体', '两个 canvas 用滤镜混合'],
        answer: 0,
      }),
      choice('td-dashboard-2-c1', '选择：刷新时的动画', '数据刷新后柱体的表现是？', ['从旧高度平滑插值到新高度', '瞬间跳变到新高度', '销毁重建全部柱体'], 0),
      choice('td-dashboard-2-c2', '选择：环比趋势配色', '环比 ↑ 绿色 / ↓ 红色 是怎么实现的？', ['比较最后两月差值后改 DOM 文字与颜色', '让 3D 柱体整体变色', '让相机抖动提示'], 0),
      text('td-dashboard-2-t1', '简答：大屏三要素', '举出一个数据大屏至少需要的三类组成要素。', '3D/图表可视化主体；KPI 指标面板；定时刷新（数据源接入）机制。',
        [['柱', '图表', '3d', '可视化'], ['面板', 'kpi', '指标', '卡片'], ['刷新', '定时', '实时', '数据源']]),
    ],
    ['DOM 叠加 = 大屏最高效的 UI 方案', '插值动画：cur += (target - cur) * 0.08', 'setInterval 刷新数据，渲染循环只管动画'],
  ),
  mk('advanced', 3, 'td-dashboard-3', '数据映射思维 · 归一化', 3, 25,
    ['掌握按最大值归一化', '理解值域变化的适配', '能判断什么数据适合 3D'],
    `## 值域变了，映射怎么办

柱状图的映射公式：

\`\`\`js
height = value / MAX * maxHeight;   // 归一化后再映射
\`\`\`

数据从 0-100 变成 0-1000？**只需要改 MAX（按最大值归一化）**，柱体永远不会撑爆屏幕。这是所有可视化映射的通用思维。`,
    `重看柱状图演示，完成归一化相关的填空与思考。`,
    [
      demo('td-dashboard-3-d0', '演示 · 回看柱状图', 'bar-chart-3d', {
        q: '若数据值域从 0-100 变为 0-1000，首先要调整什么？',
        options: ['高度映射的比例（归一化分母）', '柱体的数量', '相机 FOV'],
        answer: 0,
      }),
      choice('td-dashboard-3-c1', '选择：防溢出', '避免柱体高度撑爆屏幕的正确做法是？', ['按数据最大值归一化后再映射', '全部乘以 1000', '随机缩放'], 0),
      cloze('td-dashboard-3-cl1', '填空：映射公式',
        '通用映射公式：height = __1__ / max * maxHeight —— 先归一化，再乘以期望的最大高度。',
        [{ answer: 'value', accept: ['value', '数值', '数据', 'v'], zh: '当前数值' }],
        [{ q: 'max 用什么最合适？', options: ['当前数据里的最大值', '随机数', '固定 1'], answer: 0 }]),
      match('td-dashboard-3-m1', '配对：映射概念', [
        ['归一化', '按最大值缩放到 0-1'], ['HSL', '色相渐变着色'], ['needsUpdate', '顶点更新标记'], ['setAnimationLoop', '渲染循环'],
      ]),
      text('td-dashboard-3-t1', '简答：什么数据适合 3D', '举出两类比柱状图更适合用 3D 呈现的数据类型。', '地理/空间分布数据（地图、地球）；层级或网络关系数据；时序波动（数据波浪）。',
        [['地理', '地图', '地球', '分布', '空间'], ['网络', '关系', '层级', '时序', '波浪', '分布']]),
    ],
    ['归一化 = 所有可视化映射的第一步', '值域爆炸时先想"分母该是什么"', '不是所有数据都值得 3D —— 空间感强才用'],
  ),
  mk('advanced', 4, 'td-advanced-4', '3D 散点图 · 聚类分布', 3, 25,
    ['掌握多维数据的空间映射', '用颜色区分数据分组', '理解聚类在 3D 中的辨识优势'],
    `## 三维特征的三维呈现

数据点的三个维度（如 收入/年龄/活跃度）映射到 xyz 坐标，第四个维度（类别）映射到颜色 —— 沙箱三色聚类一眼可辨。

平面散点图会被"遮挡"骗到，3D 散点 + 缓慢旋转让分布立体可见。`,
    `观察聚类散点图，完成数据映射相关题目。`,
    [
      demo('td-advanced-4-d0', '演示 · 三色聚类散点', 'scatter-3d', {
        q: '三团颜色不同的点云在表达什么？',
        options: ['三类数据簇的空间分布', '三种材质效果', '三次渲染'],
        answer: 0,
      }),
      choice('td-advanced-4-c1', '选择：点的呈现方式', '几百个散点用哪种方式渲染最优？', ['Points 粒子（1 次 drawcall）', '每点一个 Mesh', 'DOM 列表'], 0),
      match('td-advanced-4-m1', '配对：散点要素', [
        ['xyz 映射', '三维特征定位'], ['颜色映射', '类别区分'], ['AxesHelper', '坐标轴参考'], ['缓慢旋转', '揭示立体分布'],
      ]),
      text('td-advanced-4-t1', '简答：聚类可辨性', '为什么 3D 散点比 2D 散点更能看出聚类？', '第三维度让"在 2D 上重叠"的数据点在深度上分离，配合旋转消除视角遮挡。',
        [['重叠', '遮挡', '深度', '分离'], ['旋转', '视角', '立体', '三维']]),
    ],
    ['第 4 维信息用颜色承载', '散点量大时 Points 替代 Mesh', 'AutoRotate 是 3D 散点的标配'],
  ),
  mk('advanced', 5, 'td-advanced-5', '3D 折线图 · 时序趋势', 3, 25,
    ['掌握 Line 对象与顶点数组', '学会多序列叠加与区分', '理解 3D 折线的纵深层叠优势'],
    `## 时序数据的立体叠加

\`THREE.Line\` + \`BufferGeometry().setFromPoints\` 把数据点串成折线；顶点再放发光小球强调关键值。

3D 折线的真正威力是**多条序列在深度上分层**（z 偏移）—— 2D 图里挤成一团的多条曲线，3D 里层层分明。`,
    `观察双序列 3D 折线，完成时序可视化题目。`,
    [
      demo('td-advanced-5-d0', '演示 · 双序列时序折线', 'line-graph-3d', {
        q: '两条折线如何避免在画面上"打架"？',
        options: ['在 z 轴深度上分层排布', '颜色相同', '隐藏一条'],
        answer: 0,
      }),
      choice('td-advanced-5-c1', '选择：Line 的构建', 'THREE.Line 用的几何体构建方法是？', ['setFromPoints(向量数组)', 'setColorAt', 'lookAt'], 0),
      match('td-advanced-5-m1', '配对：折线要素', [
        ['setFromPoints', '点数组生成几何'], ['LineBasicMaterial', '折线材质'], ['顶点小球', '关键值强调'], ['z 轴分层', '多序列区分'],
      ]),
      text('td-advanced-5-t1', '简答：折线升级方向', '想让 3D 折线更"大屏化"，可以加哪些元素？', '数值 Sprite 标签、截面填充、随数据动态更新顶点、发光材质与颜色渐变。',
        [['标签', 'sprite', '数值'], ['发光', '渐变', '材质', '填充'], ['更新', '动态', '实时']]),
    ],
    ['Line 只画线不做填充（要填充用 Shape/自定义面）', '顶点小球 = 关键数据点的视觉锚点', 'z 分层 + 颜色区分 = 多序列黄金组合'],
  ),
];

/* ================= 模块四：综合实战 ================= */

export const TD_CAPSTONE: Level[] = [
  mk('tips', 1, 'td-capstone-1', '粒子系统 · 星海', 3, 25,
    ['理解 Points 的超高性能', '掌握 Float32Array + BufferGeometry', '了解粒子系统的应用面'],
    `## 一万颗粒子，一次渲染调用

沙箱里 5000 颗星星其实只有 **1 个渲染对象**（Points）——坐标塞进 Float32Array，通过 BufferGeometry 的 setAttribute 交给 GPU，一次画完。

粒子系统适合表现"大量重复的小东西"：星空、烟花、雨雪、人群。`,
    `观察星海演示，完成粒子系统相关的填空与思考。`,
    [
      demo('td-capstone-1-d0', '演示 · 五千星海', 'particles-starfield', {
        q: '沙箱中 5000 颗星星实际是几个渲染对象？',
        options: ['1 个 Points 对象一次画完', '5000 个独立 Mesh', '100 个分组对象'],
        answer: 0,
      }),
      choice('td-capstone-1-c1', '选择：粒子颜色', '每颗粒子不同的颜色存储在哪？', ['geometry 的 color attribute（vertexColors: true）', '材质的单个 color 属性', '外部贴图文件'], 0),
      cloze('td-capstone-1-cl1', '填空：粒子数据容器',
        '粒子坐标存进 Float32Array，再通过 __1__ 的 setAttribute 绑定到几何体上。',
        [{ answer: 'buffergeometry', accept: ['buffergeometry', 'buffer geometry', '几何体'], zh: 'BufferGeometry 几何体' }],
        [{ q: '为什么用 Float32Array 而不是普通数组？', options: ['GPU 需要连续的二进制浮点数据', '写起来更短', '自动排序'], answer: 0 }]),
      text('td-capstone-1-t1', '简答：粒子系统的应用', '粒子系统适合表现哪些视觉效果？举两个例子。', '星空、烟花、雨雪、流光、人群等大量重复微小元素的动态效果。',
        [['星空', '烟花', '雨', '雪', '流光', '人群', '粒子']]),
    ],
    ['1 万粒子 ≈ 1 次 drawcall，性能极高', 'vertexColors: true 开启逐粒子上色', '球面均匀采样：acos(2u - 1)'],
  ),
  mk('tips', 2, 'td-capstone-2', '程序化地球', 3, 25,
    ['不依赖贴图构建地球', '掌握 BackSide 辉光技巧', '掌握球面随机采样'],
    `## 纯几何生成"数据地球"

三层叠加出效果：

1. **wireframe 线框球** —— 经纬网格感
2. **球面随机光点** —— 数据标记的抽象表达
3. **BackSide 放大半透明球壳** —— 大气辉光

沙箱地球不加载任何贴图，全部由几何与颜色生成 —— 轻量、离线可用，是大屏地球可视化最常见的做法。`,
    `观察地球演示，完成程序化生成相关题目。`,
    [
      demo('td-capstone-2-d0', '演示 · 线框地球', 'wireframe-earth', {
        q: '球面上的光点是如何分布的？',
        options: ['球面坐标随机采样（均匀覆盖）', '全部集中在北极', '按立方体网格排列'],
        answer: 0,
      }),
      choice('td-capstone-2-c1', '选择：大气辉光', '地球外圈的大气辉光是怎么做出来的？', ['放大球壳 + BackSide + 半透明', '加一个 PointLight', '把 wireframe 调粗'], 0),
      match('td-capstone-2-m1', '配对：地球构件', [
        ['wireframe', '线框模式'], ['BackSide', '渲染背面'], ['BufferAttribute', '顶点数据容器'], ['acos(2u-1)', '球面均匀采样'],
      ]),
      text('td-capstone-2-t1', '简答：无贴图的数据感', '不使用贴图时，如何让地球有"数据感"？', '加光点标记数据位置、画弧线表示连接、用经纬网格与颜色渐变表达信息。',
        [['光点', '标记', '弧线', '经纬', '网格', '连线']]),
    ],
    ['BackSide 只画背面 → 天然形成外圈辉光', '光点标记 = 可视化地球的信息层', '程序化生成 = 无外部资源依赖'],
  ),
  mk('tips', 4, 'td-tips-5', '隧道粒子流 · 大屏背景', 3, 25,
    ['掌握粒子循环重置技巧', '掌握 AdditiveBlending 发光叠加', '学会营造纵深与速度感'],
    `## 大屏背景的"科技感引擎"

沙箱粒子向镜头飞来，越界后**重置回远处** —— 无限穿越循环。三个要点：

1. **环形分布 + 速度随机**：中心穿行不散乱
2. **AdditiveBlending**：粒子重叠处叠加发光，星芒感
3. **depthWrite: false**：透明粒子不写深度，避免遮挡闪烁

它不承载信息，只负责"氛围" —— 但氛围就是大屏的第一印象。`,
    `观察隧道粒子流，完成背景营造相关题目。`,
    [
      demo('td-tips-5-d0', '演示 · 无限穿越隧道', 'tunnel-glow', {
        q: '粒子飞过镜头后"回到远处"使用了什么技巧？',
        options: ['越界检测后重置 z 坐标（循环利用粒子）', '销毁再新建粒子', '倒放动画'],
        answer: 0,
      }),
      choice('td-tips-5-c1', '选择：叠加发光', '粒子重叠产生星芒光感的关键参数是？', ['AdditiveBlending + depthWrite: false', 'wireframe: true', 'castShadow'], 0),
      cloze('td-tips-5-cl1', '填空：粒子循环',
        '粒子 z 坐标超过相机位置后，把 z 重置为 __1__（远处），实现 __2__ 循环。',
        [{ answer: '-60', accept: ['负值', '远端', '远处', '-60'], zh: '远端距离' }, { answer: '无限', accept: ['无限', '循环', '无缝'], zh: '无限' }],
        [{ q: '为什么要随机化粒子速度？', options: ['避免整齐划一的机械感', '增加 drawcall', '省内存'], answer: 0 }]),
      match('td-tips-5-m1', '配对：氛围营造', [
        ['环形分布', '隧道形态'], ['速度随机', '自然节奏'], ['AdditiveBlending', '叠加发光'], ['depthWrite false', '透明不互遮'],
      ]),
      text('td-tips-5-t1', '简答：背景的克制', '大屏背景粒子流的"度"在哪里？', '低透明度、低速度、不抢主体 —— 背景是氛围不是主角，喧宾夺主即失败。',
        [['透明', 'opacity', '低'], ['速度', '慢', '克制'], ['主体', '主角', '不抢']]),
    ],
    ['重置 z = 粒子循环的最简实现', 'AdditiveBlending 只适合深色背景', '背景动画永远比主体慢一档'],
  ),
  mk('tips', 5, 'td-tips-6', '相机巡航 · 自动漫游', 3, 25,
    ['掌握 position 沿路径插值', '掌握 lookAt 逐帧追踪', '学会巡航与用户交互的切换'],
    `## 无人值守时的自动漫游

沙箱相机沿弧线绕场景飞行，\`lookAt\` 始终锁定中心 —— 展厅/大屏待机时的自动巡航。

\`\`\`js
camera.position.set(Math.cos(t) * 12, h, Math.sin(t) * 12);
camera.lookAt(0, 2.4, 0);
\`\`\`

与 OrbitControls 融合：**用户一操作就切手动，静置 5 秒切回巡航** —— 展馆级体验。`,
    `观察相机巡航，完成漫游相关题目。`,
    [
      demo('td-tips-6-d0', '演示 · 自动巡航', 'camera-journey', {
        q: '相机飞行的同时画面焦点稳定在中心，靠的是？',
        options: ['每帧 lookAt(0, 2.4, 0) 追踪目标', '广角镜头', '物体跟随相机'],
        answer: 0,
      }),
      choice('td-tips-6-c1', '选择：巡航路径', 'demo 里相机的飞行路径是什么形状？', ['圆弧（cos/sin 参数方程）', '直线往返', '随机抖动'], 0),
      match('td-tips-6-m1', '配对：巡航要素', [
        ['cos/sin 路径', '弧线飞行'], ['lookAt 追踪', '焦点锁定'], ['高度正弦起伏', '俯仰变化'], ['静置超时', '切回自动巡航'],
      ]),
      text('td-tips-6-t1', '简答：巡航与交互切换', '自动巡航如何与用户交互共存？', '监听 OrbitControls 交互事件：用户操作时停巡航，静置数秒后缓动切回巡航（用插值过渡避免跳变）。',
        [['交互', '操作', '事件'], ['静置', '超时', '定时'], ['插值', '过渡', '缓动']]),
    ],
    ['lookAt 每帧调用才锁得住焦点', '巡航高度也用正弦起伏更自然', '手动/自动切换必须缓动过渡'],
  ),
  mk('tips', 3, 'td-capstone-3', '毕业 · 3D 可视化综合测验', 4, 35,
    ['贯通 3D 渲染、交互、可视化全链路', '能描述交互式 3D 的核心能力', '掌握性能关键点'],
    `## 毕业终章：3D 开发者的知识地图

没有新知识 —— 这一关把四个模块串成一张地图：

- **三要素与光影**（Scene/Camera/Renderer + 灯光阴影）
- **动画与交互**（渲染循环 + OrbitControls + Raycaster）
- **可视化**（数据映射 + 归一化 + 大屏骨架）
- **性能**（Points 粒子合并 drawcall + 按需刷新）

通过本关，你已经具备开发交互式 3D 展示与数据大屏的完整基础。`,
    `完成毕业综合测验，打通 3D 全链路知识地图。`,
    [
      choice('td-capstone-3-c1', '选择：three.js 的职责', '在 3D 渲染管线中，three.js 帮开发者做了什么？', ['把场景图转换为 WebGL 指令交给 GPU', '替代 GPU 完成渲染', '把代码编译成机器码'], 0),
      choice('td-capstone-3-c2', '选择：交互两大支柱', '交互式 3D 内容的两大交互技术支柱是？', ['OrbitControls 视角交互 + Raycaster 拾取交互', 'CSS 动画 + 表格排序', 'alert 弹窗 + confirm 确认'], 0),
      choice('td-capstone-3-c3', '选择：性能关键', '大屏 3D 场景的性能关键是？', ['合并渲染调用（如 Points 粒子）+ 按需刷新数据', '每帧重建整个场景', '无限调高 FOV'], 0),
      cloze('td-capstone-3-cl1', '填空：可视化数据流',
        '3D 可视化的数据流：__1__ → 映射（高度/颜色）→ 3D 对象 → __2__ 逐帧渲染。',
        [{ answer: 'data', accept: ['data', '数据', '原始数据'], zh: '原始数据' }, { answer: 'render loop', accept: ['渲染循环', 'render loop', '动画循环', '渲染'], zh: '渲染循环' }],
        [{ q: '数据刷新和渲染循环为什么要分离？', options: ['数据低频更新、渲染逐帧进行，职责不同', '都放在一个函数里更快', '分离能增加代码量'], answer: 0 }]),
      match('td-capstone-3-m1', '配对：全链路知识地图', [
        ['Scene', '场景'], ['OrbitControls', '视角交互'], ['Raycaster', '拾取交互'], ['Points', '高性能粒子'],
      ]),
      text('td-capstone-3-t1', '简答：交互式 3D 的理解', '用你自己的话说说，什么样的内容算"交互式 3D 内容"？', '用户可以旋转缩放视角、点击物体下钻信息、并且能实时响应数据变化的 3D 内容。',
        [['旋转', '缩放', '拖拽', '视角'], ['点击', '拾取', '下钻', '交互', '响应']]),
    ],
    ['三要素 → 动画 → 交互 → 可视化 → 性能，一条线', '数据低频更新 / 渲染逐帧执行，分离是纪律', '毕业不是终点 —— 用沙箱继续做自己的 demo'],
  ),
];

/* ================= 模块五：行业最佳实践 ================= */

export const TD_PRACTICE: Level[] = [
  mk('best', 1, 'td-best-1', '代码规范 · 工程化结构', 2, 25,
    ['掌握 three.js 工程化的目录与职责划分', '理解资源释放 dispose', '掌握 devicePixelRatio 上限'],
    `## 从"能跑"到"能维护"

真实项目的 3D 代码要像工程一样组织：

- **职责拆分**：场景搭建 / 交互逻辑 / 动画更新各归其位，别塞一个文件
- **资源释放**：切换场景时 \`geometry.dispose()\` / \`material.dispose()\`，否则 GPU 内存泄漏
- **像素比上限**：\`renderer.setPixelRatio(Math.min(devicePixelRatio, 2))\` —— 4K 屏全像素渲染会拖垮帧率`,
    `完成工程化实践相关判断与简答。`,
    [
      demo('td-best-1-d0', '回顾 · 重组后的规范场景', 'basic-scene', {
        q: 'demo 里 setPixelRatio(Math.min(devicePixelRatio, 2)) 为什么取 min？',
        options: ['高 DPR 屏全像素渲染开销过大，封顶 2 倍兼顾清晰与性能', '让画面模糊', '限制窗口尺寸'],
        answer: 0,
      }),
      choice('td-best-1-c1', '选择：GPU 内存泄漏的根源', '切换场景时忘记调用什么会导致 GPU 内存泄漏？', ['geometry.dispose() / material.dispose()', 'scene.background 清空', 'camera.lookAt'], 0),
      choice('td-best-1-c2', '选择：职责拆分', '为什么渲染循环里只放"更新与渲染"？', ['初始化逻辑放循环里会每帧重复执行', '循环里不能写变量', '框架强制要求'], 0),
      match('td-best-1-m1', '配对：工程化实践', [
        ['dispose()', '释放 GPU 资源'], ['setPixelRatio 上限', '兼顾清晰与性能'], ['职责拆分', '初始化与循环分离'], ['importmap', '管理依赖路径'],
      ]),
      text('td-best-1-t1', '简答：dispose 清单', '销毁一个 Mesh 时需要释放哪些资源？', 'geometry.dispose()、material.dispose()（贴图还需 texture.dispose()），并从 scene 中 remove。',
        [['geometry', '几何'], ['material', '材质', 'texture', '贴图'], ['remove', '移除', 'scene']]),
    ],
    ['dispose 三件套：geometry / material / texture', 'DPR 封顶 2 是移动端与桌面端的平衡点', '初始化一次，循环只做更新'],
  ),
  mk('best', 2, 'td-best-2', '错误处理 · 优雅降级', 2, 25,
    ['检测 WebGL 不可用并降级', '处理资源加载失败', '实现加载态 UI'],
    `## 不是所有环境都能跑 WebGL

真实世界要为最坏情况兜底：

- **WebGL 不可用**：\`renderer\` 创建可能抛异常 —— try/catch 后显示降级提示或静态图
- **资源加载失败**：纹理/模型 404 时 onLoad/onError 回调 —— 给默认材质而不是黑屏
- **加载态**：模型几 MB，加载期间必须有 Loading 指示，不能白屏`,
    `完成错误处理与降级策略的判断与填空。`,
    [
      choice('td-best-2-c1', '选择：WebGL 不可用兜底', 'WebGLRenderer 创建抛异常时，最佳做法是？', ['try/catch 捕获后展示降级提示或静态备图', '让页面白屏', '无限重试创建'], 0),
      choice('td-best-2-c2', '选择：纹理加载失败', '纹理 404 时最专业的处理是？', ['onError 回调里换默认材质并提示', '静默忽略', '阻塞页面等待'], 0),
      cloze('td-best-2-cl1', '填空：加载态',
        '加载外部资源期间应显示 __1__ 指示，加载完成后再切换到 3D 画面，避免白屏感。',
        [{ answer: 'loading', accept: ['loading', '加载', '进度'], zh: 'Loading 加载' }],
        [{ q: '为什么必须有加载态？', options: ['大资源加载耗时，无提示像卡死', '为了美观', '框架要求'], answer: 0 }]),
      match('td-best-2-m1', '配对：降级策略', [
        ['try/catch', '捕获创建异常'], ['texture onError', '纹理失败换默认'], ['Loading UI', '加载过程提示'], ['静态备图', '终极降级方案'],
      ]),
      text('td-best-2-t1', '简答：降级链设计', '为你的 3D 大屏设计一条降级链。', 'WebGL 可用 → 完整 3D；WebGL 不可用 → 2D 图表；页面崩溃 → 静态数据摘要图。',
        [['2d', '二维', '图表', '静态'], ['摘要', '备图', '提示', '降级']]),
    ],
    ['创建 renderer 包 try/catch 是第一道防线', 'onError 回调永远比静默失败专业', '降级链：3D → 2D → 静态'],
  ),
  mk('best', 3, 'td-best-3', '性能优化 · 实例化渲染', 3, 30,
    ['理解 drawcall 与帧率的关系', '掌握 InstancedMesh 用法', '建立"合并渲染"的性能思维'],
    `## 1000 个方块，1 次 drawcall

每调一次 \`renderer.render\`，场景里的每个 Mesh 都是一次 drawcall（CPU→GPU 的调用）——**drawcall 数量是 3D 帧率的第一杀手**。

\`InstancedMesh\` 用一个几何体 + 一个材质，把 N 个实例打包成 **1 次 drawcall**。沙箱里 1000 个方块在流畅转动 —— 传统写法 1000 个 Mesh 早卡成幻灯片了。`,
    `观察千方块实例化渲染，完成性能优化专题。`,
    [
      demo('td-best-3-d0', '演示 · 千方块实例化渲染', 'instancing', {
        q: '1000 个方块共用 1 次渲染调用的关键类是？',
        options: ['InstancedMesh', '1000 个 Mesh', 'PointsMaterial'],
        answer: 0,
      }),
      choice('td-best-3-c1', '选择：帧率第一杀手', '决定 3D 帧率的首要因素通常是？', ['drawcall 次数', '代码行数', '窗口大小'], 0),
      choice('td-best-3-c2', '选择：实例化适用场景', '哪类需求最适合 InstancedMesh？', ['大量重复几何体（森林/砖块/粒子方块）', '单个英雄模型', '背景颜色'], 0),
      match('td-best-3-m1', '配对：性能术语', [
        ['drawcall', 'CPU→GPU 绘制调用'], ['InstancedMesh', '实例化渲染'], ['DynamicDrawUsage', '动态更新标记'], ['setMatrixAt', '设置实例变换'],
      ]),
      text('td-best-3-t1', '简答：优化清单', '列出至少三个 3D 性能优化的手段。', '合并 drawcall（实例化/Points）；复用几何与材质；DPR 上限；阴影贴图降级；按需渲染。',
        [['drawcall', '实例化', 'instanced', '合并', 'points'], ['复用', '共享', 'dpr', '像素比'], ['阴影', '按需', '贴图', '降级']]),
    ],
    ['1 InstancedMesh = 1 drawcall 画 N 实例', '几何/材质复用比重建便宜得多', '先测帧率再优化 —— 用眼睛和数据说话'],
  ),
  mk('best', 4, 'td-best-4', '加载策略 · 资源管理', 3, 25,
    ['区分程序化生成与外部资源', '设计资源加载优先级', '掌握资源压缩与并发控制'],
    `## 程序化生成 vs 外部资源

地球不用贴图（程序化线框）、建筑不用模型（BoxGeometry 生成）—— **程序化生成零下载、永不 404**，是"够用就好"哲学的典范。

必须用外部资源（GLTF 模型、高清贴图）时：按优先级加载（先主体后细节）、压缩格式（Draco/KTX2）、并发限制。`,
    `完成资源管理相关的判断与简答。`,
    [
      demo('td-best-4-d0', '回顾 · 零资源的程序化地球', 'wireframe-earth', {
        q: '程序化地球为什么"加载零耗时"？',
        options: ['几何与颜色全部由代码生成，无需下载', '用了浏览器缓存', '文件很小'],
        answer: 0,
      }),
      choice('td-best-4-c1', '选择：加载优先级', '加载一个大场景资源，应该先加载什么？', ['视野中心的主体模型', '边缘装饰细节', '背景音乐'], 0),
      match('td-best-4-m1', '配对：资源策略', [
        ['程序化生成', '零下载零 404'], ['Draco 压缩', '模型体积减半'], ['优先级队列', '主体先于细节'], ['并发限制', '避免带宽争抢'],
      ]),
      text('td-best-4-t1', '简答：选择依据', '什么情况选程序化生成，什么情况必须用外部模型？', '几何规则、可参数化的（柱图/地球/建筑）用程序化；复杂有机形状（人物/雕塑）必须外部模型。',
        [['规则', '参数化', '简单', '程序化'], ['复杂', '有机', '人物', '模型', '外部']]),
    ],
    ['能程序化就不下载 —— 快且稳', '外部资源必须有 Loading 与 onError', '体积优化先于缓存优化'],
  ),
  mk('best', 5, 'td-best-5', '响应式与可访问性', 2, 25,
    ['掌握窗口 resize 自适应', '理解移动端触控与桌面差异', '了解 prefers-reduced-motion 无障碍'],
    `## 让每个人都能用

三个容易被忽略的细节：

- **resize 自适应**：窗口变化时更新 camera.aspect 与 renderer 尺寸（漏掉就拉伸变形）
- **移动端**：OrbitControls 天然支持触控；但单指旋转/双指缩放手势要实测
- **prefers-reduced-motion**：系统开启"减弱动态效果"的用户，应停用自动巡航等大幅动画`,
    `完成响应式与无障碍相关的判断与填空。`,
    [
      demo('td-best-5-d0', '回顾 · 自适应的场景', 'geometry-showcase', {
        q: '拖动改变窗口大小后画面不变形的关键代码是？',
        options: ['resize 事件里同步更新 camera.aspect 与 renderer.setSize', '固定 canvas 尺寸', '让用户自己刷新'],
        answer: 0,
      }),
      choice('td-best-5-c1', '选择：resize 两件事', '窗口变化时必须同步更新哪两项？', ['camera.aspect 与 renderer.setSize', 'FOV 与颜色', '灯光与阴影'], 0),
      cloze('td-best-5-cl1', '填空：无障碍媒体查询',
        '通过 prefers-reduced-motion 检测系统"减弱动态效果"设置，据此 __1__ 自动巡航等大幅动画。',
        [{ answer: '暂停', accept: ['暂停', '停用', '关闭', '减少', '停'], zh: '停用' }],
        [{ q: '为什么关注这个设置？', options: ['前庭功能障碍用户会被大幅动画诱发眩晕', '为了省电', '为了美观'], answer: 0 }]),
      match('td-best-5-m1', '配对：适配要点', [
        ['resize 事件', '窗口自适应'], ['触控手势', '移动端旋转缩放'], ['prefers-reduced-motion', '减弱动态偏好'], ['DPR 上限', '高清屏性能'],
      ]),
      text('td-best-5-t1', '简答：移动端 3D 体验', '移动端跑 3D 大屏要注意什么？', '触控手势测试、DPR 封顶、粒子与阴影降档、竖屏构图适配、避免过载发热。',
        [['触控', '手势', '触摸'], ['dpr', '像素比', '封顶'], ['降档', '粒子', '阴影', '性能']]),
    ],
    ['resize 两件套：aspect + setSize', '无障碍不是可选项 —— 一行媒体查询就是尊重', '移动端先测手势再上线'],
  ),
];

/* ================= 模块六：跨领域融会贯通 ================= */

export const TD_CROSS: Level[] = [
  mk('integration', 1, 'td-cross-1', '3D × 数据 · 实时驾驶舱深化', 3, 30,
    ['复盘大屏骨架的分层架构', '掌握数据到视觉的全链路', '理解实时刷新与动画分离'],
    `## 再看驾驶舱：这次从架构视角

沙箱驾驶舱是"3D × 数据"的完整闭环：

- **数据层**：随机生成 → **映射层**：value → 高度/颜色 → **渲染层**：插值动画 → **展示层**：DOM KPI

四个层各司其职、互不侵入 —— 这就是可维护大屏的架构。换数据源（API/WebSocket）只动数据层。`,
    `重看驾驶舱演示，从架构视角完成题目。`,
    [
      demo('td-cross-1-d0', '回顾 · 数据驾驶舱', 'dashboard-3d', {
        q: '换用 WebSocket 推送真实数据时，需要改的是哪一层？',
        options: ['数据层（映射层与渲染层不动）', '全部重写', '只改颜色'],
        answer: 0,
      }),
      choice('td-cross-1-c1', '选择：分层职责', '柱体高度插值动画属于哪一层？', ['渲染层（逐帧视觉更新）', '数据层', '映射层'], 0),
      choice('td-cross-1-c2', '选择：KPI 面板技术', 'KPI 卡片用什么技术叠在 3D 之上？', ['DOM 元素 + position fixed', 'WebGL 文字', 'canvas 2D'], 0),
      cloze('td-cross-1-cl1', '填空：四层架构',
        '大屏四层：数据层 → __1__ 层 → 渲染层 → __2__ 层。',
        [{ answer: '映射', accept: ['映射', 'mapping', '转换'], zh: '映射' }, { answer: '展示', accept: ['展示', 'dom', '面板', 'ui'], zh: '展示' }],
        [{ q: '分层的最大好处？', options: ['换数据源只改一层，互不侵入', '代码更多', '渲染更快'], answer: 0 }]),
      text('td-cross-1-t1', '简答：接真实数据', '把沙箱的随机数据换成公司真实 API，步骤是什么？', '数据层改为 fetch API → 解析字段映射到柱体目标高度 → 保持插值动画与 KPI 更新逻辑不变。',
        [['fetch', 'api', '请求', '接口'], ['映射', '字段', '柱体', '高度'], ['动画', '插值', '不变', '保留']]),
    ],
    ['分层 = 数据 / 映射 / 渲染 / 展示', '换数据源只动数据层', '动画插值让任何数据源都丝滑'],
  ),
  mk('integration', 2, 'td-cross-2', '3D × 教育 · 交互展示设计', 3, 30,
    ['综合运用 OrbitControls + Raycaster', '掌握"演示 + 探索"的展示设计', '理解交互反馈的即时性'],
    `## 让观众"上手"的 3D 展示

教育/展馆类 3D 的核心是**可探索**：

- **OrbitControls** 让观众自由观察
- **Raycaster** 让点击物体出说明（下钻）
- **即时反馈**：hover 高亮、点击弹跳——反馈越即时，沉浸感越强

沙箱的太阳系 + 点击变色方块组合起来，就是一个"行星科普展"。`,
    `综合两个演示，完成交互展示设计题。`,
    [
      demo('td-cross-2-d0', '回顾 · 可拖拽太阳系', 'orbit-planet', {
        q: '给行星加"点击显示科普卡片"，需要叠加什么技术？',
        options: ['Raycaster 射线拾取 + DOM 卡片层', '换更大的太阳', '加快公转速度'],
        answer: 0,
      }),
      choice('td-cross-2-c1', '选择：反馈即时性', 'hover 高亮为什么能提升沉浸感？', ['即时反馈建立"我在操作"的心理连接', '让画面更亮', '减少 drawcall'], 0),
      match('td-cross-2-m1', '配对：展示设计要素', [
        ['OrbitControls', '自由观察'], ['Raycaster', '点击拾取'], ['DOM 卡片层', '信息下钻'], ['hover 高亮', '即时反馈'],
      ]),
      cloze('td-cross-2-cl1', '填空：交互闭环',
        '交互闭环：用户输入 → __1__ 命中物体 → 更新 DOM 信息 → 用户获得 __2__。',
        [{ answer: 'raycaster', accept: ['raycaster', '射线', '拾取'], zh: '射线拾取' }, { answer: '反馈', accept: ['反馈', '回馈', '响应'], zh: '即时反馈' }],
        [{ q: '闭环断了会怎样？', options: ['点击无响应，用户以为坏了', '性能下降', '画面变暗'], answer: 0 }]),
      text('td-cross-2-t1', '简答：设计一个 3D 展示', '选一个主题（ planets / 产品 / 校园），说说你的交互展示设计。', '例：校园 3D 地图——拖拽旋转视角，点击教学楼弹出简介与人数，hover 高亮当前建筑。',
        [['点击', '拾取', '下钻', '弹出'], ['拖拽', '旋转', '视角', 'orbit'], ['高亮', 'hover', '反馈', '提示']]),
    ],
    ['演示 + 探索 = 教育类 3D 的黄金结构', '反馈延迟超过 100ms 就会"失联"', 'DOM 层负责信息，WebGL 层负责空间'],
  ),
  mk('integration', 3, 'td-cross-3', '毕业 · 把一切串起来', 4, 40,
    ['贯通 3D 开发全技能地图', '完成全题型毕业测验', '具备独立开发交互式 3D 展示的能力'],
    `## 终章：一门手艺的完成

从转动的立方体到实时驾驶舱，你已经走过：

**三要素** → **光影** → **动画** → **交互** → **可视化** → **性能** → **工程化** → **跨领域**

最后这一关没有新知识，只有把一切串起来的检验。通过它，去沙箱里做出属于你自己的 3D 作品吧。`,
    `完成毕业终章：全题型综合检验。`,
    [
      choice('td-cross-3-c1', '选择：场景搭建顺序', '新建一个交互式 3D 项目的合理顺序是？', ['三要素搭建 → 加灯光阴影 → 接交互 → 接数据 → 性能优化', '先加粒子再建场景', '先写交互后建场景'], 0),
      choice('td-cross-3-c2', '选择：技术选型', '做"全国销售数据 3D 地球分布"，核心组合是？', ['程序化地球 + 数据映射 + Raycaster 点击省份', '波浪面 + 1000 个 Mesh', '纯 DOM 列表'], 0),
      choice('td-cross-3-c3', '选择：上线前检查', '3D 大屏上线前最不需要检查的是？', ['是否需要禁用用户缩放页面', 'WebGL 降级方案', '低配设备帧率'], 0),
      cloze('td-cross-3-cl1', '填空：性能与工程',
        '性能三板斧：实例化合并 __1__、复用几何材质、__2__ 封顶 2。',
        [{ answer: 'drawcall', accept: ['drawcall', '绘制调用', 'draw call'], zh: 'drawcall' }, { answer: 'devicepixelratio', accept: ['devicepixelratio', 'dpr', '像素比'], zh: '设备像素比' }],
        [{ q: '上线后发现低配设备卡顿，第一刀砍什么？', options: ['DPR 与阴影贴图质量', '砍掉所有动画', '换更小的屏幕'], answer: 0 }]),
      match('td-cross-3-m1', '配对：全技能地图', [
        ['Scene/Camera/Renderer', '三要素'], ['InstancedMesh', '性能优化'], ['归一化映射', '数据可视化'], ['dispose + try/catch', '工程化'],
      ]),
      text('td-cross-3-t1', '简答：你的 3D 作品', '毕业后你想用 3D 做一个什么作品？描述它的场景与交互。', '开放答案——只要包含场景描述与至少一种交互（拖拽/点击/实时数据）即通过。',
        [['场景', '展示', '地图', '模型', '数据'], ['交互', '拖拽', '点击', '旋转', '实时']]),
    ],
    ['顺序：搭建 → 光影 → 交互 → 数据 → 优化', '选型看数据形态：空间分布才上 3D', '毕业 = 新起点，沙箱永远是你的练习场'],
  ),
  mk('integration', 4, 'td-cross-4', '综合案例 · 智慧城市大屏', 4, 35,
    ['拆解城市大屏的视觉层次', '掌握程序化建筑群生成', '理解雾效与灯光氛围'],
    `## 从零搭一座"数据城市"

沙箱的智慧城市三层叠加：

1. **程序化建筑群**：网格分布 + 随机高度 + 彩色屋顶灯（InstancedMesh 也能做）
2. **氛围**：场景雾（scene.fog 距离渐隐）+ 月光 + 地面网格
3. **数据层**：中央紫色光柱随"能耗指数"呼吸，DOM KPI 定时刷新

一座会"呼吸"的城市 —— 视觉冲击与数据表达兼得。`,
    `观察智慧城市演示，完成城市大屏相关题目。`,
    [
      demo('td-cross-4-d0', '演示 · 智慧城市天际线', 'city-dashboard', {
        q: '远处建筑"逐渐隐入黑暗"的效果靠什么实现？',
        options: ['scene.fog 场景雾的距离渐隐', '建筑材质是黑色', '相机曝光不足'],
        answer: 0,
      }),
      choice('td-cross-4-c1', '选择：建筑群生成', '程序化建筑群的高度变化来自？', ['随机数 + 网格坐标分布', '贴图差异', '用户输入'], 0),
      cloze('td-cross-4-cl1', '填空：氛围三件套',
        '城市氛围：scene.fog 距离雾 + __1__ 光源冷色 + 地面 __2__ 延伸透视。',
        [{ answer: '月光', accept: ['月光', '平行光', 'directional', '冷色'], zh: '冷色主光' }, { answer: '网格', accept: ['网格', 'grid', '格线'], zh: '网格' }],
        [{ q: '雾效除了氛围还有什么好处？', options: ['遮挡远处细节，减少渲染负担', '增加建筑数量', '提升分辨率'], answer: 0 }]),
      match('td-cross-4-m1', '配对：城市要素', [
        ['建筑群', '程序化生成'], ['屋顶彩灯', '数据点抽象'], ['中央光柱', '核心指标呼吸'], ['scene.fog', '距离渐隐氛围'],
      ]),
      text('td-cross-4-t1', '简答：城市大屏的信息层', '在这座城市上如何叠加"真实数据"？', '建筑高度映射区域产值、屋顶灯颜色映射设备状态、光柱强度映射实时负载，数据源驱动全部视觉。',
        [['高度', '映射', '产值', '数据'], ['灯', '颜色', '状态'], ['光柱', '负载', '实时', '指标']]),
    ],
    ['fog 既是氛围也是性能优化', '城市 = 大量重复 Box → InstancedMesh 再进阶', '所有视觉都能被数据驱动'],
  ),
  mk('integration', 5, 'td-cross-5', '综合案例 · 3D 仪表盘组件', 4, 35,
    ['掌握半环刻度与指针结构', '掌握数值→角度映射', '理解 3D 组件与 DOM 读数的联动'],
    `## 把仪表做成"组件"

沙箱仪表的三层结构：

- **表盘**：CylinderGeometry 圆盘 + TorusGeometry 半环
- **刻度**：10 个色块（绿→黄→红）沿半圆角度分布
- **指针**：Group 包裹的红色指针，角度 = π - (value/100) × π，**插值追随**

每 1.5 秒刷新数值，指针平滑摆动 —— 工业监控、服务器负载、电池电量全都能用。`,
    `观察 3D 仪表盘，完成组件化相关题目。`,
    [
      demo('td-cross-5-d0', '演示 · 实时负载仪表', 'gauge-3d', {
        q: '指针角度与负载值的映射公式是？',
        options: ['angle = π - (value / 100) × π', 'angle = value × π', 'angle = value / π'],
        answer: 0,
      }),
      choice('td-cross-5-c1', '选择：指针轴心', '指针能绕表盘中心摆动的关键结构是？', ['指针偏移后装入 Group，旋转 Group', '指针自身中心旋转', '移动表盘'], 0),
      match('td-cross-5-m1', '配对：仪表构件', [
        ['TorusGeometry 半环', '刻度弧'], ['色块刻度', '阈值分区（绿黄红）'], ['Group 指针', '平滑摆动'], ['插值追随', '数值过渡动画'],
      ]),
      cloze('td-cross-5-cl1', '填空：组件化思维',
        '仪表做成可复用组件需要：参数化 __1__（当前值/最大值/配色）+ 暴露 __2__ 方法供外部驱动。',
        [{ answer: 'props', accept: ['props', '属性', '参数', '配置'], zh: '参数' }, { answer: 'setvalue', accept: ['setvalue', 'set', '更新', '刷新'], zh: '更新' }],
        [{ q: '多个仪表实例会冲突吗？', options: ['不会 —— 参数隔离，各自独立渲染', '会互相覆盖', '只能有一个'], answer: 0 }]),
      text('td-cross-5-t1', '简答：组件的应用面', '3D 仪表组件还能用于哪些场景？', '服务器 CPU/内存负载、电池电量、水温油表、库存水位、门店达成率——一切 0-100 百分比指标。',
        [['cpu', '内存', '电池', '电量', '负载'], ['水位', '达成率', '油表', '指标', '百分比']]),
    ],
    ['角度映射 = π 区间均分给 0-100', '指针插值让跳变数据变丝滑', '可复用组件 = 参数 + 更新方法'],
  ),
  mk('integration', 6, 'td-cross-6', '终章 · 发布检查清单', 4, 40,
    ['掌握上线前的系统性检查', '完成全题型最终检验', '建立持续精进的路线图'],
    `## 最后一步：发布检查清单

作品做完 ≠ 可以发布。逐项打勾：

- [ ] WebGL 不可用降级方案生效
- [ ] 移动端触控与竖屏构图实测
- [ ] prefers-reduced-motion 尊重
- [ ] dispose 无泄漏（切换页面无累积）
- [ ] 低配设备帧率 ≥ 30
- [ ] 数据层可替换（mock → 真实 API 一行切换）
- [ ] 加载态与错误提示齐备

打完勾，你的 3D 作品就已经是"工业级"了。`,
    `完成最终检验，然后去创造。`,
    [
      choice('td-cross-6-c1', '选择：降级方案', 'WebGL 创建失败时，工业级做法是？', ['展示静态数据摘要图 + 提示', '直接白屏', 'alert 报错'], 0),
      choice('td-cross-6-c2', '选择：性能验收', '低配设备帧率验收标准通常是？', ['核心交互 ≥ 30 FPS', '≥ 5 FPS 就行', '必须 144 FPS'], 0),
      cloze('td-cross-6-cl1', '填空：数据可替换',
        '架构上把数据层做成 __1__，mock 数据与真实 API 只换实现不改渲染。',
        [{ answer: '接口', accept: ['接口', 'interface', '抽象', '层'], zh: '接口/抽象层' }],
        [{ q: '这样设计的好处？', options: ['开发用 mock、上线换 API，渲染零改动', '让代码更多', '降低性能'], answer: 0 }]),
      match('td-cross-6-m1', '配对：发布清单', [
        ['dispose 检查', '无 GPU 泄漏'], ['触控实测', '移动端可用'], ['mock 接口', '数据可替换'], ['reduced-motion', '无障碍尊重'],
      ]),
      text('td-cross-6-t1', '简答：持续精进路线', '毕业后的 3D 进阶方向有哪些？', 'GLTF 模型与动画混合、Shader 自定义材质、物理引擎、WebGPU、Three.js 与框架（React/Vue）集成。',
        [['gltf', '模型', '动画'], ['shader', '材质', '着色'], ['物理', 'webgpu', '框架', '集成']]),
    ],
    ['清单打勾 = 专业与业余的分水岭', 'mock 接口化让开发与上线无缝切换', '课程结束，沙箱与文档是你终身的老师'],
  ),
  mk('integration', 7, 'td-cross-7', '综合案例 · 汽车交互展台', 4, 40,
    ['拆解车机 3D 展示站的核心交互', '掌握 ExtrudeGeometry 拉出车体', '掌握车漆切换与视角插值动画'],
    `## 复刻现象级车机 3D 展示站

那个刷屏的汽车 3D 展示站，核心体验拆开只有四件事：

- **车体建模**：ExtrudeGeometry 画出侧面轮廓 → 挤出车宽 → MeshPhysicalMaterial 清漆车漆
- **车漆切换**：目标色存储，渲染循环里 \`color.lerp\` 平滑过渡
- **视角预设**：正前/侧身/车尾/俯瞰 —— 相机位置与目标点**缓动插值**
- **展台旋转**：OrbitControls.autoRotate —— 待机时自动营业

配色切换是"配置器"的灵魂：**先存目标，逐帧逼近** —— 和柱体生长动画同一哲学。`,
    `体验汽车展台交互，完成配置器开发相关题目。`,
    [
      demo('td-cross-7-d0', '演示 · 汽车交互展台', 'car-showcase', {
        q: '切换车漆时颜色是瞬间跳变还是平滑过渡？靠什么实现？',
        options: ['平滑过渡 —— 渲染循环里对材质颜色做 lerp 插值', '瞬间跳变 —— 直接赋值', '闪烁过渡 —— 每帧随机色'],
        answer: 0,
      }),
      choice('td-cross-7-c1', '选择：车体建模', 'demo 的流线车身用什么几何技术生成？', ['侧面轮廓 Shape + ExtrudeGeometry 挤出', '1000 个方块拼装', '外部 GLTF 模型'], 0),
      choice('td-cross-7-c2', '选择：车漆质感', 'MeshPhysicalMaterial 比 StandardMaterial 多出的车漆关键参数是？', ['clearcoat（清漆层）', 'wireframe', 'opacity'], 0),
      match('td-cross-7-m1', '配对：展台交互要素', [
        ['ExtrudeGeometry', '轮廓挤出车体'], ['clearcoat', '清漆车漆质感'], ['autoRotate', '展台自动旋转'], ['相机插值', '视角预设切换'],
      ]),
      cloze('td-cross-7-cl1', '填空：颜色过渡',
        '车漆切换：目标色存为 __1__，渲染循环里 material.color.lerp(target, 0.07) 逐帧逼近 —— 前端里与柱体 __2__ 动画同一哲学。',
        [{ answer: 'targetcolor', accept: ['targetcolor', '目标色', '目标颜色'], zh: '目标色' }, { answer: '生长', accept: ['生长', '插值', '缓动', '逼近'], zh: '生长/插值' }],
        [{ q: 'lerp 的 0.07 系数越大效果如何？', options: ['过渡越快但越接近跳变', '越慢越平滑', '没有影响'], answer: 0 }]),
      text('td-cross-7-t1', '简答：配置器扩展', '给这个展台再加"轮毂样式切换"和"环境灯光模式"，实现思路是什么？', '轮毂切换 = 预制多套轮毂模型显隐切换；灯光模式 = 预设多组光源颜色/强度/背景色，切换时插值过渡。',
        [['轮毂', '显隐', '切换', '预制'], ['灯光', '环境', '预设', '插值']]),
    ],
    ['Extrude 轮廓 + clearcoat = 零资源也有车漆质感', '颜色/相机过渡统一用"存目标逐帧逼近"', '配置器交互 = 参数化 + 插值动画的教科书'],
  ),
];
