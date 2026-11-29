/**
 * 3D 沙箱演示库 —— 10 个完整可运行的 Three.js 场景。
 *
 * 运行环境：沙箱 iframe（blob URL，同源），通过 importmap 引入自托管
 * 的 /vendor/three.module.js?v=2 与 /vendor/addons/（国内直连可靠）。
 * 所有 demo 代码刻意避开模板字符串，便于以 TS 模板串收录。
 */

export interface ThreeDemo {
  id: string;
  name: string;
  desc: string;
  html: string;
}

/** 沙箱页面骨架：深色底 + 左上角说明 HUD + importmap */
const PAGE = (hud: string, moduleCode: string, importMap = true): string =>
  `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
html,body{margin:0;height:100%;background:#0b1020;overflow:hidden;font-family:system-ui,sans-serif}
canvas{display:block}
.hud{position:fixed;left:12px;top:10px;color:#93a4c8;font:12px/1.7 system-ui;background:rgba(13,20,38,.78);border:1px solid #2a3854;border-radius:8px;padding:6px 12px;pointer-events:none;max-width:86%}
.hud b{color:#c9d6f2}
.hud i{color:#8fe3c8;font-style:normal}
</style>
${importMap ? `<script type="importmap">{"imports":{"three":"/vendor/three.module.js?v=2","three/addons/":"/vendor/addons/"}}</script>` : ''}
</head>
<body>
<div class="hud">${hud}</div>
<script type="module">
${/^\s*import\s/m.test(moduleCode) ? '' : importMap ? "import * as THREE from 'three';\n" : "import * as THREE from '/vendor/three.module.js?v=2';\n"}${moduleCode}
</script>
</body>
</html>`;

/** 通用：渲染器 + 自适应窗口 */
const BOOT = `const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});`;

export const THREE3D_DEMOS: ThreeDemo[] = [
  {
    id: 'basic-scene',
    name: '第一个 3D 场景',
    desc: 'Scene / Camera / Renderer 三要素：紫色立方体自转 + 网格地面',
    html: PAGE(
      '<b>三要素</b>：Scene 场景 · PerspectiveCamera 透视相机 · WebGLRenderer 渲染器<br><i>cube.rotation 每帧自增 → 产生动画</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(3.4, 2.6, 4.6);
camera.lookAt(0, 0, 0);
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1.7, 1.7, 1.7),
  new THREE.MeshStandardMaterial({ color: 0x7c5cf0, roughness: 0.35, metalness: 0.25 })
);
scene.add(cube);
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(4, 6, 5);
scene.add(key);
const grid = new THREE.GridHelper(12, 24, 0x2a3854, 0x1b2740);
grid.position.y = -1.5;
scene.add(grid);
renderer.setAnimationLoop(() => {
  cube.rotation.x += 0.01;
  cube.rotation.y += 0.014;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'geometry-showcase',
    name: '几何体家族',
    desc: '球体 / 环面扭结 / 圆锥 / 胶囊：四种几何体与不同材质对比',
    html: PAGE(
      '<b>几何体 × 材质</b>：SphereGeometry · TorusKnotGeometry · ConeGeometry · CapsuleGeometry<br><i>roughness 越低越光滑，metalness 越高金属感越强</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(0, 2.2, 9);
camera.lookAt(0, 0.2, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const dir = new THREE.DirectionalLight(0xffffff, 1.8);
dir.position.set(5, 8, 6);
scene.add(dir);
const mats = [
  new THREE.MeshStandardMaterial({ color: 0x7c5cf0, roughness: 0.15, metalness: 0.6 }),
  new THREE.MeshStandardMaterial({ color: 0x00add8, roughness: 0.25, metalness: 0.3 }),
  new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5, metalness: 0.1 }),
  new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.3, metalness: 0.45 }),
];
const geos = [
  new THREE.SphereGeometry(0.85, 48, 32),
  new THREE.TorusKnotGeometry(0.6, 0.22, 128, 24),
  new THREE.ConeGeometry(0.8, 1.6, 48),
  new THREE.CapsuleGeometry(0.55, 0.8, 8, 24),
];
const group = new THREE.Group();
geos.forEach((g, i) => {
  const m = new THREE.Mesh(g, mats[i]);
  m.position.set((i - 1.5) * 2.3, 0.3, 0);
  group.add(m);
});
scene.add(group);
const grid = new THREE.GridHelper(14, 28, 0x2a3854, 0x1b2740);
grid.position.y = -0.9;
scene.add(grid);
renderer.setAnimationLoop(() => {
  group.children.forEach((m, i) => {
    m.rotation.y += 0.006 + i * 0.003;
    m.position.y = 0.3 + Math.sin(Date.now() * 0.001 + i) * 0.15;
  });
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'lights-shadow',
    name: '灯光与阴影',
    desc: '平行光投影 + 三色球体：shadowMap 打开后的真实感',
    html: PAGE(
      '<b>光影三件套</b>：renderer.shadowMap.enabled · light.castShadow · mesh.castShadow / receiveShadow<br><i>没有阴影的 3D 少一半真实感</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(5, 4.5, 7);
camera.lookAt(0, 0.4, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: 0x141d33, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const colors = [0x7c5cf0, 0x00add8, 0xf59e0b];
colors.forEach((c, i) => {
  const s = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 48, 32),
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 })
  );
  s.position.set((i - 1) * 2.4, 0.7, 0);
  s.castShadow = true;
  scene.add(s);
});
scene.add(new THREE.AmbientLight(0xffffff, 0.35));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(6, 9, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);
renderer.setAnimationLoop(() => {
  sun.position.x = Math.sin(Date.now() * 0.0004) * 7;
  sun.position.z = Math.cos(Date.now() * 0.0004) * 7;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'wave-plane',
    name: '顶点动画 · 波浪面',
    desc: '每帧改写顶点：sin/cos 波动网格，"数据海洋"的基础手法',
    html: PAGE(
      '<b>顶点动画</b>：geometry.attributes.position 每帧重写 → needsUpdate = true<br><i>大屏里的"数据波浪"就是这个原理</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(0, 5.2, 8);
camera.lookAt(0, -0.5, 0);
const seg = 64;
const geo = new THREE.PlaneGeometry(12, 12, seg, seg);
const mat = new THREE.MeshStandardMaterial({
  color: 0x00add8, wireframe: true, transparent: true, opacity: 0.55
});
const plane = new THREE.Mesh(geo, mat);
plane.rotation.x = -Math.PI / 2;
scene.add(plane);
scene.add(new THREE.AmbientLight(0xffffff, 0.8));
renderer.setAnimationLoop(() => {
  const t = Date.now() * 0.0012;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.sin(x * 0.6 + t) * Math.cos(y * 0.6 + t) * 0.55);
  }
  pos.needsUpdate = true;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'orbit-planet',
    name: '轨道交互 · 拖拽星球',
    desc: 'OrbitControls：鼠标拖拽旋转、滚轮缩放 —— 交互式 3D 的标配',
    html: PAGE(
      '<b>OrbitControls</b>：按住拖拽旋转视角，滚轮缩放，右键平移<br><i>controls.enableDamping 带来丝滑阻尼手感</i>',
      `import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
${BOOT}
scene.background = new THREE.Color(0x0b1020);
camera.position.set(0, 5, 13);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(2.2, 48, 32),
  new THREE.MeshBasicMaterial({ color: 0xf59e0b })
);
scene.add(sun);
const glow = new THREE.Mesh(
  new THREE.SphereGeometry(2.5, 48, 32),
  new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.18 })
);
scene.add(glow);
const planets = [];
[[0x7c5cf0, 4.6, 1.9, 0.5], [0x00add8, 7.4, 1.4, 0.8], [0x34d399, 10.2, 0.9, 0.32]].forEach((p) => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(p[2], 32, 24),
    new THREE.MeshStandardMaterial({ color: p[0], roughness: 0.4 })
  );
  m.userData = { r: p[1], speed: p[3] };
  scene.add(m);
  planets.push(m);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(p[1] - 0.02, p[1] + 0.02, 96),
    new THREE.MeshBasicMaterial({ color: 0x2a3854, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);
});
scene.add(new THREE.AmbientLight(0xffffff, 0.4));
const dir = new THREE.DirectionalLight(0xffffff, 2);
dir.position.set(5, 8, 5);
scene.add(dir);
renderer.setAnimationLoop(() => {
  const t = Date.now() * 0.001;
  planets.forEach((m) => {
    m.position.set(Math.cos(t * m.userData.speed) * m.userData.r, 0, Math.sin(t * m.userData.speed) * m.userData.r);
  });
  controls.update();
  renderer.render(scene, camera);
});`,
    ),
  },
  {
    id: 'raycaster-pick',
    name: '鼠标拾取 · Raycaster',
    desc: '点击方块高亮弹跳：Raycaster 从屏幕坐标反投 3D 物体',
    html: PAGE(
      '<b>Raycaster</b>：pointer NDC 坐标 → setFromCamera → intersectObjects<br><i>点击任意方块：变色 + 弹跳（大屏下钻交互的原理）</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(0, 5, 9);
camera.lookAt(0, 0.4, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const dir = new THREE.DirectionalLight(0xffffff, 1.6);
dir.position.set(4, 8, 6);
scene.add(dir);
const blocks = [];
for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 3; c++) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.4, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x1f2c4d, roughness: 0.4, metalness: 0.2 })
    );
    m.position.set((c - 1) * 2.1, 0.7, (r - 1) * 2.1);
    m.userData.base = 0x1f2c4d;
    m.userData.v = 0;
    scene.add(m);
    blocks.push(m);
  }
}
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
addEventListener('pointerdown', (e) => {
  ndc.x = (e.clientX / innerWidth) * 2 - 1;
  ndc.y = -(e.clientY / innerHeight) * 2 + 1;
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(blocks)[0];
  if (hit) {
    hit.object.material.color.setHex(0x7c5cf0);
    hit.object.userData.v = 0.22;
  }
});
renderer.setAnimationLoop(() => {
  blocks.forEach((m) => {
    m.userData.v += (0.7 - m.position.y) * 0.06;
    m.userData.v *= 0.82;
    m.position.y += m.userData.v;
    m.rotation.y += 0.004;
  });
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'bar-chart-3d',
    name: '3D 柱状图',
    desc: '12 个月销售额 → 柱体高度：数据可视化最经典的 3D 映射',
    html: PAGE(
      '<b>数据映射</b>：value → 柱体高度 & 颜色（HSL 渐变）<br><i>growth 动画：柱体从 0 平滑生长到目标高度</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(9, 8, 13);
camera.lookAt(0, 2.2, 0);
const data = [42, 58, 51, 66, 73, 61, 78, 84, 71, 92, 88, 97];
const months = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const dir = new THREE.DirectionalLight(0xffffff, 1.5);
dir.position.set(6, 10, 6);
scene.add(dir);
const grid = new THREE.GridHelper(20, 20, 0x2a3854, 0x1b2740);
scene.add(grid);
const bars = [];
data.forEach((v, i) => {
  const h = v / 10;
  const col = new THREE.Color().setHSL(0.55 - (h - 4) * 0.03, 0.75, 0.55);
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1, 1.1),
    new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.2 })
  );
  bar.position.set((i - 5.5) * 1.5, 0.5, 0);
  bar.scale.y = 0.001;
  bar.userData.target = h;
  scene.add(bar);
  bars.push(bar);
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.font = 'bold 34px system-ui';
  ctx.fillStyle = '#9fb4dd';
  ctx.textAlign = 'center';
  ctx.fillText(months[i], 64, 44);
  const tex = new THREE.CanvasTexture(cv);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  label.scale.set(1.4, 0.7, 1);
  label.position.set(bar.position.x, -0.75, 1.2);
  scene.add(label);
});
renderer.setAnimationLoop(() => {
  bars.forEach((b) => {
    b.scale.y += (b.userData.target - b.scale.y) * 0.05;
    b.position.y = b.scale.y / 2;
  });
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'dashboard-3d',
    name: '大屏综合 · 数据驾驶舱',
    desc: '3D 柱图 + DOM KPI 面板 + 实时数据刷新：数据大屏的完整骨架',
    html: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
html,body{margin:0;height:100%;background:#0b1020;overflow:hidden;font-family:system-ui,sans-serif}
canvas{display:block}
.kpi{position:fixed;top:12px;left:12px;display:flex;gap:10px;z-index:2}
.card{background:rgba(13,20,38,.85);border:1px solid #2a3854;border-radius:10px;padding:10px 16px;color:#8fe3c8}
.card .v{font-size:22px;font-weight:800;color:#e9f1ff}
.card .t{font-size:11px;color:#7a8db4}
.title{position:fixed;top:12px;left:50%;transform:translateX(-50%);color:#e9f1ff;font-size:16px;font-weight:800;letter-spacing:4px;z-index:2;background:rgba(13,20,38,.8);border:1px solid #2a3854;border-radius:8px;padding:6px 18px}
</style>
</head>
<body>
<div class="title">■ 销售数据驾驶舱 ■</div>
<div class="kpi">
  <div class="card"><div class="v" id="total">--</div><div class="t">年度总销售额（万）</div></div>
  <div class="card"><div class="v" id="peak">--</div><div class="t">单月峰值（万）</div></div>
  <div class="card"><div class="v" id="trend">--</div><div class="t">环比趋势</div></div>
</div>
<script type="importmap">{"imports":{"three":"/vendor/three.module.js?v=2"}}</script>
<script type="module">
import * as THREE from 'three';
${BOOT}
scene.background = new THREE.Color(0x0b1020);
camera.position.set(10, 9, 14);
camera.lookAt(0, 2.4, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const dir = new THREE.DirectionalLight(0xffffff, 1.5);
dir.position.set(6, 10, 6);
scene.add(dir);
const grid = new THREE.GridHelper(22, 22, 0x2a3854, 0x1b2740);
scene.add(grid);
const bars = [];
for (let i = 0; i < 12; i++) {
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x00add8, roughness: 0.35, metalness: 0.25 })
  );
  bar.position.set((i - 5.5) * 1.5, 0.5, 0);
  bar.scale.y = 0.001;
  scene.add(bar);
  bars.push(bar);
}
function refresh() {
  const data = Array.from({ length: 12 }, () => 30 + Math.round(Math.random() * 70));
  bars.forEach((b, i) => {
    b.userData.target = data[i] / 10;
    b.material.color.setHSL(0.53 - (data[i] / 100) * 0.2, 0.8, 0.55);
  });
  const total = data.reduce((a, b) => a + b, 0);
  document.getElementById('total').textContent = total;
  document.getElementById('peak').textContent = Math.max.apply(null, data);
  const diff = data[11] - data[10];
  const el = document.getElementById('trend');
  el.textContent = (diff >= 0 ? '↑ +' : '↓ ') + diff;
  el.style.color = diff >= 0 ? '#34d399' : '#fb7185';
}
refresh();
setInterval(refresh, 2000);
renderer.setAnimationLoop(() => {
  bars.forEach((b) => {
    b.scale.y += (b.userData.target - b.scale.y) * 0.08;
    b.position.y = b.scale.y / 2;
  });
  renderer.render(scene, camera);
});
</script>
</body>
</html>`,
  },
  {
    id: 'particles-starfield',
    name: '粒子系统 · 星海',
    desc: '5000 颗粒子的球壳分布 + 整体旋转：粒子可视化的起点',
    html: PAGE(
      '<b>Points 粒子</b>：BufferGeometry 塞入坐标 → PointsMaterial 渲染<br><i>性能极高：数万粒子也只是几百个 drawcall 之一</i>',
      BOOT + `
scene.background = new THREE.Color(0x05070f);
camera.position.set(0, 2, 10);
const N = 5000;
const pos = new Float32Array(N * 3);
const col = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const r = 6 + Math.random() * 7;
  const a = Math.random() * Math.PI * 2;
  const b = Math.acos(2 * Math.random() - 1);
  pos[i * 3] = r * Math.sin(b) * Math.cos(a);
  pos[i * 3 + 1] = r * Math.sin(b) * Math.sin(a) * 0.6;
  pos[i * 3 + 2] = r * Math.cos(b);
  const c = new THREE.Color().setHSL(0.55 + Math.random() * 0.25, 0.8, 0.6 + Math.random() * 0.25);
  col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
const stars = new THREE.Points(geo, new THREE.PointsMaterial({
  size: 0.07, vertexColors: true, transparent: true, opacity: 0.9
}));
scene.add(stars);
renderer.setAnimationLoop(() => {
  stars.rotation.y += 0.0012;
  stars.rotation.x = Math.sin(Date.now() * 0.0002) * 0.08;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'wireframe-earth',
    name: '程序化地球',
    desc: '线框球体 + 球面随机光点 + 大气辉光：不依赖贴图的可视化地球',
    html: PAGE(
      '<b>程序化地球</b>：wireframe 球体 + 球面随机采样光点 + 背面放大辉光层<br><i>无贴图依赖，纯几何生成 —— 可视化地球的轻量方案</i>',
      BOOT + `
scene.background = new THREE.Color(0x05070f);
camera.position.set(0, 2.2, 7.5);
const earth = new THREE.Mesh(
  new THREE.SphereGeometry(2.4, 36, 24),
  new THREE.MeshBasicMaterial({ color: 0x00add8, wireframe: true, transparent: true, opacity: 0.45 })
);
scene.add(earth);
const glow = new THREE.Mesh(
  new THREE.SphereGeometry(2.62, 48, 32),
  new THREE.MeshBasicMaterial({ color: 0x7c5cf0, transparent: true, opacity: 0.14, side: THREE.BackSide })
);
scene.add(glow);
const N = 900;
const pos = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const r = 2.42;
  const a = Math.random() * Math.PI * 2;
  const b = Math.acos(2 * Math.random() - 1);
  pos[i * 3] = r * Math.sin(b) * Math.cos(a);
  pos[i * 3 + 1] = r * Math.cos(b);
  pos[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const dots = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x8fe3c8, size: 0.055 }));
scene.add(dots);
renderer.setAnimationLoop(() => {
  earth.rotation.y += 0.0035;
  dots.rotation.y += 0.0035;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'instancing',
    name: '实例化渲染 · 千方块',
    desc: 'InstancedMesh 一次 drawcall 画 1000 个方块：性能优化的杀手锏',
    html: PAGE(
      '<b>InstancedMesh</b>：1 个几何体 × 1 个材质 × N 个实例 = 1 次 drawcall<br><i>对比 1000 个独立 Mesh（1000 drawcall）—— 帧率天壤之别</i>',
      `import * as THREE from '/vendor/three.module.js?v=2';
${BOOT}
scene.background = new THREE.Color(0x0b1020);
camera.position.set(14, 11, 16);
camera.lookAt(0, 1.5, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const dir = new THREE.DirectionalLight(0xffffff, 1.6);
dir.position.set(8, 12, 6);
scene.add(dir);
const COUNT = 1000;
const mesh = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.7, 0.7, 0.7),
  new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.3 }),
  COUNT
);
mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
const dummy = new THREE.Object3D();
const color = new THREE.Color();
for (let i = 0; i < COUNT; i++) {
  const gx = (i % 25) - 12;
  const gz = Math.floor(i / 25) - 12;
  dummy.position.set(gx * 0.95, Math.random() * 3, gz * 0.95);
  dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
  color.setHSL(0.5 + Math.random() * 0.2, 0.7, 0.55);
  mesh.setColorAt(i, color);
}
mesh.instanceMatrix.needsUpdate = true;
scene.add(mesh);
renderer.setAnimationLoop(() => {
  mesh.rotation.y += 0.0022;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'material-lab',
    name: '材质实验室',
    desc: '透明 / 自发光 / 双面渲染：三种特殊材质效果对比',
    html: PAGE(
      '<b>材质三特效</b>：transparent+opacity 透明 · emissive 自发光 · DoubleSide 双面<br><i>发光材质是大屏"霓虹感"的关键</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(0, 2.4, 8);
camera.lookAt(0, 0.6, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.4));
const dir = new THREE.DirectionalLight(0xffffff, 1.4);
dir.position.set(4, 8, 6);
scene.add(dir);
const glass = new THREE.Mesh(
  new THREE.SphereGeometry(0.9, 48, 32),
  new THREE.MeshStandardMaterial({ color: 0x00add8, transparent: true, opacity: 0.45, roughness: 0.1 })
);
glass.position.set(-2.6, 0.9, 0);
scene.add(glass);
const neon = new THREE.Mesh(
  new THREE.BoxGeometry(1.2, 1.2, 1.2),
  new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x7c5cf0, emissiveIntensity: 1.6 })
);
neon.position.set(0, 0.6, 0);
scene.add(neon);
const halo = new THREE.PointLight(0x7c5cf0, 3, 5);
halo.position.set(0, 1.4, 0);
scene.add(halo);
const cloth = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2, 8, 8),
  new THREE.MeshStandardMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, wireframe: true })
);
cloth.position.set(2.6, 1.2, 0);
scene.add(cloth);
const grid = new THREE.GridHelper(12, 24, 0x2a3854, 0x1b2740);
grid.position.y = -0.6;
scene.add(grid);
renderer.setAnimationLoop(() => {
  const t = Date.now() * 0.001;
  glass.rotation.y += 0.006;
  neon.rotation.y += 0.008;
  cloth.rotation.y = Math.sin(t) * 0.6;
  cloth.rotation.x = Math.cos(t) * 0.3;
  halo.intensity = 2.5 + Math.sin(t * 3) * 0.8;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'clock-3d',
    name: '3D 时钟 · Group 层级',
    desc: 'Group 嵌套组装：指针绕轴旋转，读真实系统时间',
    html: PAGE(
      '<b>Group 层级</b>：几何体偏移后装进 Group → 转动 Group 即绕轴旋转<br><i>时针/分针/秒针各自独立 Group，读真实时间驱动</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(0, 1.2, 7);
camera.lookAt(0, 1.4, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const dir = new THREE.DirectionalLight(0xffffff, 1.4);
dir.position.set(5, 8, 6);
scene.add(dir);
const dial = new THREE.Mesh(
  new THREE.CylinderGeometry(2.1, 2.1, 0.16, 64),
  new THREE.MeshStandardMaterial({ color: 0x18233d, roughness: 0.4 })
);
dial.rotation.x = Math.PI / 2;
dial.position.set(0, 1.4, 0);
scene.add(dial);
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(2.1, 0.08, 16, 64),
  new THREE.MeshStandardMaterial({ color: 0x7c5cf0, roughness: 0.3, metalness: 0.5 })
);
ring.position.copy(dial.position);
scene.add(ring);
function hand(len, w, color, z) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, len, 0.04),
    new THREE.MeshBasicMaterial({ color })
  );
  m.position.y = len / 2;
  g.add(m);
  g.position.set(0, 1.4, z);
  scene.add(g);
  return g;
}
const hourHand = hand(1.1, 0.12, 0xe9f1ff, 0.1);
const minuteHand = hand(1.7, 0.08, 0x00add8, 0.14);
const secondHand = hand(1.9, 0.04, 0xfb7185, 0.18);
const grid = new THREE.GridHelper(12, 24, 0x2a3854, 0x1b2740);
grid.position.y = -0.5;
scene.add(grid);
renderer.setAnimationLoop(() => {
  const now = new Date();
  const s = now.getSeconds() + now.getMilliseconds() / 1000;
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  secondHand.rotation.z = -(s / 60) * Math.PI * 2;
  minuteHand.rotation.z = -(m / 60) * Math.PI * 2;
  hourHand.rotation.z = -(h / 12) * Math.PI * 2;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'easing-cube',
    name: '缓动函数对比',
    desc: '线性插值 vs easeOutCubic：同一目标，两种手感',
    html: PAGE(
      '<b>缓动</b>：progress 线性 → easeOutCubic(p) = 1-(1-p)^3 变换后更自然<br><i>白方块线性匀速 · 紫方块缓动先快后慢</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(0, 3.4, 9);
camera.lookAt(0, 0.6, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const dir = new THREE.DirectionalLight(0xffffff, 1.4);
dir.position.set(4, 8, 6);
scene.add(dir);
const linear = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0xe9f1ff, roughness: 0.3 })
);
linear.position.set(-3.4, 0.5, 0);
scene.add(linear);
const eased = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0x7c5cf0, roughness: 0.3 })
);
eased.position.set(-3.4, 0.5, 2.2);
scene.add(eased);
const target = new THREE.Mesh(
  new THREE.CylinderGeometry(0.9, 0.9, 0.06, 32),
  new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.5 })
);
target.position.set(3.4, 0.03, 0);
scene.add(target);
const grid = new THREE.GridHelper(14, 28, 0x2a3854, 0x1b2740);
scene.add(grid);
let start = 0;
const DUR = 2200;
renderer.setAnimationLoop(() => {
  const now = Date.now();
  if (now - start > DUR + 900) start = now;
  const p = Math.min(1, Math.max(0, (now - start) / DUR));
  linear.position.x = -3.4 + p * 6.8;
  const e = 1 - Math.pow(1 - p, 3);
  eased.position.x = -3.4 + e * 6.8;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'scatter-3d',
    name: '3D 散点图 · 聚类',
    desc: '三组聚类数据 → 球面点云：三维空间里的数据分布',
    html: PAGE(
      '<b>3D 散点图</b>：每个数据点 = 一个球体，xyz 三维特征决定位置<br><i>聚类 = 围绕中心的随机偏移 —— 一眼看出数据分组</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(9, 7, 11);
camera.lookAt(0, 2.2, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const dir = new THREE.DirectionalLight(0xffffff, 1.3);
dir.position.set(6, 10, 6);
scene.add(dir);
const grid = new THREE.GridHelper(16, 16, 0x2a3854, 0x1b2740);
scene.add(grid);
const axes = new THREE.AxesHelper(5);
axes.position.y = 0.01;
scene.add(axes);
const clusters = [
  { color: 0x7c5cf0, cx: -3, cy: 3.4, cz: -2 },
  { color: 0x00add8, cx: 3, cy: 2.4, cz: 1.5 },
  { color: 0xf59e0b, cx: 0, cy: 4.6, cz: 3 },
];
const group = new THREE.Group();
clusters.forEach((c) => {
  for (let i = 0; i < 40; i++) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 12),
      new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.3 })
    );
    dot.position.set(
      c.cx + (Math.random() - 0.5) * 3.4,
      Math.max(0.14, c.cy + (Math.random() - 0.5) * 2.4),
      c.cz + (Math.random() - 0.5) * 3.4
    );
    group.add(dot);
  }
});
scene.add(group);
renderer.setAnimationLoop(() => {
  group.rotation.y += 0.003;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'line-graph-3d',
    name: '3D 折线图 · 时序数据',
    desc: '12 个月趋势立体折线：Line 连接 + 发光顶点标记',
    html: PAGE(
      '<b>3D 折线图</b>：时序数据点 → Line 连接 → 顶点发光球标记<br><i>比平面折线多一个维度：可叠加多条数据序列</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
camera.position.set(8, 7.5, 12);
camera.lookAt(0, 2.6, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const grid = new THREE.GridHelper(18, 18, 0x2a3854, 0x1b2740);
scene.add(grid);
function buildSeries(values, color, z, yBase) {
  const pts = [];
  values.forEach((v, i) => {
    pts.push(new THREE.Vector3((i - 5.5) * 1.5, yBase + v / 10, z));
  });
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 })
  );
  scene.add(line);
  pts.forEach((p) => {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 12),
      new THREE.MeshBasicMaterial({ color })
    );
    dot.position.copy(p);
    scene.add(dot);
  });
}
buildSeries([22, 35, 30, 48, 44, 60, 55, 72, 66, 81, 76, 92], 0x7c5cf0, -1.4, 0.8);
buildSeries([12, 20, 26, 22, 34, 40, 38, 50, 47, 58, 54, 66], 0x00add8, 1.4, 0.4);
renderer.setAnimationLoop(() => {
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'tunnel-glow',
    name: '隧道粒子流',
    desc: '环形粒子向镜头飞来：大屏最常用的科技感背景',
    html: PAGE(
      '<b>隧道粒子</b>：环形分布 + 相机向前 + 越界重置 = 无限穿越<br><i>叠加 additive blending 叠加发光，科技感倍增</i>',
      BOOT + `
scene.background = new THREE.Color(0x05070f);
camera.position.set(0, 0, 1);
const N = 1600;
const pos = new Float32Array(N * 3);
const col = new Float32Array(N * 3);
const speeds = new Float32Array(N);
function reset(i, init) {
  const a = Math.random() * Math.PI * 2;
  const r = 2.5 + Math.random() * 3.5;
  pos[i * 3] = Math.cos(a) * r;
  pos[i * 3 + 1] = Math.sin(a) * r;
  pos[i * 3 + 2] = init ? -60 + Math.random() * 60 : -60;
  speeds[i] = 0.25 + Math.random() * 0.55;
  const c = new THREE.Color().setHSL(0.5 + Math.random() * 0.2, 0.9, 0.6);
  col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
}
for (let i = 0; i < N; i++) reset(i, true);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
const tunnel = new THREE.Points(geo, new THREE.PointsMaterial({
  size: 0.09, vertexColors: true, transparent: true, opacity: 0.85,
  blending: THREE.AdditiveBlending, depthWrite: false
}));
scene.add(tunnel);
renderer.setAnimationLoop(() => {
  const pos2 = geo.attributes.position;
  for (let i = 0; i < N; i++) {
    pos2.setZ(i, pos2.getZ(i) + speeds[i]);
    if (pos2.getZ(i) > camera.position.z + 2) reset(i, false);
  }
  pos2.needsUpdate = true;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'camera-journey',
    name: '相机巡航 · 自动漫游',
    desc: '相机沿弧线路径插值 + lookAt 追踪目标：大屏自动巡航视角',
    html: PAGE(
      '<b>相机巡航</b>：position 沿弧线插值 + lookAt 锁定中心<br><i>大屏无人值守时的自动漫游演示，简单但效果出众</i>',
      BOOT + `
scene.background = new THREE.Color(0x0b1020);
const pillars = [];
for (let i = 0; i < 6; i++) {
  const p = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 3 + (i % 3) * 1.4, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x1f2c4d, roughness: 0.4, metalness: 0.25 })
  );
  const a = (i / 6) * Math.PI * 2;
  p.position.set(Math.cos(a) * 4.2, p.geometry.parameters.height / 2, Math.sin(a) * 4.2);
  p.castShadow = true;
  scene.add(p);
  pillars.push(p);
}
const core = new THREE.Mesh(
  new THREE.OctahedronGeometry(1.1),
  new THREE.MeshStandardMaterial({ color: 0x7c5cf0, emissive: 0x7c5cf0, emissiveIntensity: 0.7, roughness: 0.2 })
);
core.position.y = 2.6;
scene.add(core);
scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const dir = new THREE.DirectionalLight(0xffffff, 1.5);
dir.position.set(6, 10, 6);
scene.add(dir);
const grid = new THREE.GridHelper(16, 32, 0x2a3854, 0x1b2740);
scene.add(grid);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
dir.castShadow = true;
renderer.setAnimationLoop(() => {
  const t = Date.now() * 0.00022;
  camera.position.set(Math.cos(t) * 12, 6.5 + Math.sin(t * 2) * 1.6, Math.sin(t) * 12);
  camera.lookAt(0, 2.4, 0);
  core.rotation.y += 0.01;
  core.position.y = 2.6 + Math.sin(Date.now() * 0.0016) * 0.25;
  renderer.render(scene, camera);
});`,
      false,
    ),
  },
  {
    id: 'city-dashboard',
    name: '智慧城市天际线',
    desc: '程序化建筑群 + 呼吸灯光 + 数据光柱：城市大屏的完整视觉',
    html: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
html,body{margin:0;height:100%;background:#05070f;overflow:hidden;font-family:system-ui,sans-serif}
canvas{display:block}
.title{position:fixed;top:12px;left:50%;transform:translateX(-50%);color:#e9f1ff;font-size:15px;font-weight:800;letter-spacing:5px;z-index:2;background:rgba(13,20,38,.85);border:1px solid #2a3854;border-radius:8px;padding:6px 18px}
.kpi{position:fixed;top:12px;left:14px;display:flex;gap:10px;z-index:2}
.card{background:rgba(13,20,38,.85);border:1px solid #2a3854;border-radius:10px;padding:9px 14px;color:#8fe3c8}
.card .v{font-size:20px;font-weight:800;color:#e9f1ff}
.card .t{font-size:10px;color:#7a8db4}
</style>
<script type="importmap">{"imports":{"three":"/vendor/three.module.js?v=2"}}</script>
</head>
<body>
<div class="title">■ 智慧城市 · 数据天际线 ■</div>
<div class="kpi">
  <div class="card"><div class="v" id="pop">--</div><div class="t">在线设备（千）</div></div>
  <div class="card"><div class="v" id="energy">--</div><div class="t">能耗指数</div></div>
</div>
<script type="module">
import * as THREE from 'three';
${BOOT}
scene.background = new THREE.Color(0x05070f);
scene.fog = new THREE.Fog(0x05070f, 18, 46);
camera.position.set(15, 12, 17);
camera.lookAt(0, 2, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
scene.add(new THREE.AmbientLight(0xffffff, 0.4));
const moon = new THREE.DirectionalLight(0x9fc4ff, 1.1);
moon.position.set(-10, 16, -8);
scene.add(moon);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.MeshStandardMaterial({ color: 0x0a0f1c, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(60, 60, 0x1b2740, 0x131d33);
grid.position.y = 0.01;
scene.add(grid);
const city = new THREE.Group();
const neon = [0x7c5cf0, 0x00add8, 0x34d399, 0xf59e0b];
for (let gx = -5; gx <= 5; gx++) {
  for (let gz = -5; gz <= 5; gz++) {
    if (Math.abs(gx) < 0.8 && Math.abs(gz) < 0.8) continue;
    if (Math.random() < 0.28) continue;
    const h = 1 + Math.random() * 7;
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, h, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x111a2e, roughness: 0.6, metalness: 0.3 })
    );
    b.position.set(gx * 2.2 + (Math.random() - 0.5) * 0.5, h / 2, gz * 2.2 + (Math.random() - 0.5) * 0.5);
    b.castShadow = true;
    city.add(b);
    if (Math.random() < 0.4) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.12, 0.5),
        new THREE.MeshBasicMaterial({ color: neon[Math.floor(Math.random() * neon.length)] })
      );
      cap.position.set(b.position.x, h + 0.07, b.position.z);
      city.add(cap);
    }
  }
}
const beam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.32, 0.5, 11, 24, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x7c5cf0, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
);
beam.position.y = 5.5;
city.add(beam);
scene.add(city);
function refresh() {
  document.getElementById('pop').textContent = 120 + Math.round(Math.random() * 80);
  document.getElementById('energy').textContent = (5 + Math.random() * 4).toFixed(1);
  beam.material.opacity = 0.22 + Math.random() * 0.22;
}
refresh();
setInterval(refresh, 2400);
renderer.setAnimationLoop(() => {
  city.rotation.y += 0.0011;
  beam.rotation.y += 0.006;
  renderer.render(scene, camera);
});
</script>
</body>
</html>`,
  },
  {
    id: 'gauge-3d',
    name: '3D 仪表盘 · 指针联动',
    desc: 'Torus 半环仪表 + 指针扫动 + DOM 数值联动：工业监控经典组件',
    html: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
html,body{margin:0;height:100%;background:#0b1020;overflow:hidden;font-family:system-ui,sans-serif}
canvas{display:block}
.readout{position:fixed;left:50%;top:16px;transform:translateX(-50%);text-align:center;z-index:2;background:rgba(13,20,38,.85);border:1px solid #2a3854;border-radius:12px;padding:10px 26px}
.readout .v{font-size:30px;font-weight:900;color:#8fe3c8}
.readout .t{font-size:11px;color:#7a8db4}
.hint{position:fixed;left:12px;top:10px;color:#93a4c8;font:12px/1.7 system-ui;background:rgba(13,20,38,.78);border:1px solid #2a3854;border-radius:8px;padding:6px 12px}
</style>
<script type="importmap">{"imports":{"three":"/vendor/three.module.js?v=2"}}</script>
</head>
<body>
<div class="readout"><div class="v" id="val">--</div><div class="t">实时负载（%）</div></div>
<div class="hint"><b>3D 仪表</b>：Torus 半环刻度 + 指针 Group 旋转 · 数值每 1.5 秒刷新，指针平滑追随</div>
<script type="module">
import * as THREE from 'three';
${BOOT}
scene.background = new THREE.Color(0x0b1020);
camera.position.set(0, 3.6, 8);
camera.lookAt(0, 1.6, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const dir = new THREE.DirectionalLight(0xffffff, 1.4);
dir.position.set(5, 8, 6);
scene.add(dir);
const dial = new THREE.Mesh(
  new THREE.CylinderGeometry(2.6, 2.6, 0.18, 64),
  new THREE.MeshStandardMaterial({ color: 0x18233d, roughness: 0.4 })
);
dial.position.set(0, 1.6, -0.3);
scene.add(dial);
const arc = new THREE.Mesh(
  new THREE.TorusGeometry(2, 0.1, 16, 48, Math.PI),
  new THREE.MeshStandardMaterial({ color: 0x2a3854, roughness: 0.35 })
);
arc.position.set(0, 1.6, 0);
scene.add(arc);
const ticks = [];
for (let i = 0; i <= 10; i++) {
  const a = Math.PI - (i / 10) * Math.PI;
  const tk = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.24, 0.04),
    new THREE.MeshBasicMaterial({ color: i <= 6 ? 0x34d399 : i <= 8 ? 0xf59e0b : 0xfb7185 })
  );
  tk.position.set(Math.cos(a) * 2, 1.6 + Math.sin(a) * 2, 0.12);
  tk.rotation.z = a;
  scene.add(tk);
  ticks.push(tk);
}
const needle = new THREE.Group();
const nm = new THREE.Mesh(
  new THREE.BoxGeometry(0.07, 1.85, 0.05),
  new THREE.MeshBasicMaterial({ color: 0xfb7185 })
);
nm.position.y = 0.925;
needle.add(nm);
needle.position.set(0, 1.6, 0.2);
scene.add(needle);
let current = 40;
function refresh() {
  const v = Math.round(20 + Math.random() * 78);
  document.getElementById('val').textContent = v;
  current = v;
}
refresh();
setInterval(refresh, 1500);
renderer.setAnimationLoop(() => {
  const target = Math.PI - (current / 100) * Math.PI;
  needle.rotation.z += (target - needle.rotation.z) * 0.06;
  renderer.render(scene, camera);
});
</script>
</body>
</html>`,
  },
  {
    id: 'car-showcase',
    name: '汽车交互展台 · GT',
    desc: '致敬现象级车机 3D 站：程序化概念跑车 + 车漆切换 + 视角预设 + 展台旋转',
    html: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
html,body{margin:0;height:100%;background:#08090c;overflow:hidden;font-family:system-ui,'PingFang SC',sans-serif;color:#e8eaf0;user-select:none}
canvas{display:block}
.top{position:fixed;top:18px;left:50%;transform:translateX(-50%);text-align:center;z-index:3}
.top .name{font-size:26px;font-weight:900;letter-spacing:6px}
.top .sub{margin-top:4px;font-size:11px;letter-spacing:4px;color:#7a8db4}
.specs{position:fixed;top:86px;left:22px;z-index:3;display:flex;flex-direction:column;gap:8px}
.spec{background:rgba(14,18,26,.72);border:1px solid #232b3a;border-radius:10px;padding:8px 14px;min-width:150px;backdrop-filter:blur(6px)}
.spec .v{font-size:19px;font-weight:800;color:#f2f5fb}
.spec .t{font-size:10px;color:#7a8db4;margin-top:1px}
.panel{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:3;display:flex;flex-direction:column;align-items:center;gap:12px;background:rgba(14,18,26,.66);border:1px solid #232b3a;border-radius:16px;padding:14px 22px;backdrop-filter:blur(8px)}
.swatches{display:flex;gap:10px}
.sw{width:26px;height:26px;border-radius:50%;cursor:pointer;border:2px solid rgba(255,255,255,.25);transition:transform .15s,border-color .15s}
.sw:hover{transform:scale(1.15)}
.sw.active{border-color:#fff;transform:scale(1.18)}
.swname{font-size:12px;color:#9fb0cc;letter-spacing:2px;min-height:16px}
.views{display:flex;gap:8px}
.vb{background:#1a2130;border:1px solid #2a3854;color:#aeb9d0;border:none;border-radius:8px;padding:6px 13px;font-size:12px;cursor:pointer;transition:.15s}
.vb:hover,.vb.active{background:#2e3a52;color:#fff}
.spin{position:fixed;bottom:18px;right:22px;z-index:3}
.spin .vb{padding:8px 16px}
.brand{position:fixed;top:20px;right:24px;z-index:3;font-size:11px;color:#5a6a8a;letter-spacing:2px;text-align:right;line-height:1.8}
</style>
<script type="importmap">{"imports":{"three":"/vendor/three.module.js?v=2","three/addons/":"/vendor/addons/"}}</script>
</head>
<body>
<div class="top"><div class="name">星驰 GT</div><div class="sub">STARCRUISE GT · 概念电动轿跑 · 交互展台</div></div>
<div class="brand">PROCEDURAL SHOWCASE<br>灵感致敬现象级车机 3D 站点</div>
<div class="specs">
  <div class="spec"><div class="v">2.78 s</div><div class="t">0-100 km/h 加速</div></div>
  <div class="spec"><div class="v">830 km</div><div class="t">CLTC 续航</div></div>
  <div class="spec"><div class="v">265 km/h</div><div class="t">最高时速</div></div>
</div>
<div class="panel">
  <div class="swname" id="swname">海湾蓝</div>
  <div class="swatches" id="swatches"></div>
  <div class="views">
    <button class="vb" data-view="front">正前</button>
    <button class="vb" data-view="side">侧身</button>
    <button class="vb" data-view="rear">车尾</button>
    <button class="vb" data-view="top">俯瞰</button>
    <button class="vb" data-view="hero">主视觉</button>
  </div>
</div>
<div class="spin"><button class="vb" id="spinbtn">⏸ 暂停展台</button></div>
<script type="module">
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x08090c);
scene.fog = new THREE.Fog(0x08090c, 26, 55);
const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 200);
camera.position.set(7.5, 2.6, 8.5);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.9;
controls.minDistance = 4.5;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.target.set(0, 0.9, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(8, 12, 7);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
scene.add(key);
const rimCool = new THREE.DirectionalLight(0x5a8dd6, 1.1);
rimCool.position.set(-10, 6, -8);
scene.add(rimCool);
const rimWarm = new THREE.PointLight(0xffb07a, 40, 24);
rimWarm.position.set(6, 2.2, -7);
scene.add(rimWarm);
const stage = new THREE.Mesh(
  new THREE.CylinderGeometry(5.4, 5.6, 0.22, 64),
  new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.55, metalness: 0.4 })
);
stage.position.y = -0.11;
stage.receiveShadow = true;
scene.add(stage);
const halo = new THREE.Mesh(
  new THREE.TorusGeometry(5.45, 0.03, 12, 128),
  new THREE.MeshBasicMaterial({ color: 0x7c5cf0 })
);
halo.rotation.x = Math.PI / 2;
halo.position.y = 0.02;
scene.add(halo);
const bodyShape = new THREE.Shape();
bodyShape.moveTo(-2.7, 0.28);
bodyShape.lineTo(-2.85, 0.72);
bodyShape.lineTo(-1.55, 0.92);
bodyShape.lineTo(-0.55, 1.34);
bodyShape.lineTo(0.55, 1.38);
bodyShape.lineTo(1.45, 1.0);
bodyShape.lineTo(2.4, 0.78);
bodyShape.lineTo(2.85, 0.55);
bodyShape.lineTo(2.8, 0.26);
bodyShape.closePath();
const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
  depth: 1.72, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 5, steps: 1
});
bodyGeo.translate(0, 0, -0.86);
const paint = new THREE.MeshPhysicalMaterial({
  color: 0x3585ba, metalness: 0.55, roughness: 0.3,
  clearcoat: 1, clearcoatRoughness: 0.08
});
const body = new THREE.Mesh(bodyGeo, paint);
body.castShadow = true;
scene.add(body);
const cabinGeo = new THREE.SphereGeometry(0.85, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2);
const cabin = new THREE.Mesh(
  cabinGeo,
  new THREE.MeshPhysicalMaterial({ color: 0x0d1420, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.88 })
);
cabin.scale.set(2.05, 0.72, 1.45);
cabin.position.set(-0.15, 1.18, 0);
scene.add(cabin);
const wheels = [];
const tireMat = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.85 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xb8c0cc, metalness: 0.9, roughness: 0.25 });
[[-1.75, 0.96], [1.85, 0.96], [-1.75, -0.96], [1.85, -0.96]].forEach((p) => {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 28), tireMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.36, 20), rimMat);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  g.position.set(p[0], 0.46, p[1]);
  scene.add(g);
  wheels.push(g);
});
const headlamp = new THREE.Mesh(
  new THREE.BoxGeometry(0.06, 0.1, 0.62),
  new THREE.MeshBasicMaterial({ color: 0xdfeaff })
);
headlamp.position.set(2.88, 0.62, 0.55);
headlamp.rotation.x = 0.08;
scene.add(headlamp);
const headlamp2 = headlamp.clone();
headlamp2.position.z = -0.55;
headlamp2.rotation.x = -0.08;
scene.add(headlamp2);
const tailLamp = new THREE.Mesh(
  new THREE.BoxGeometry(0.05, 0.09, 1.62),
  new THREE.MeshBasicMaterial({ color: 0xff2a3c })
);
tailLamp.position.set(-2.92, 0.78, 0);
scene.add(tailLamp);
const tailGlow = new THREE.PointLight(0xff2a3c, 6, 4);
tailGlow.position.set(-3.1, 0.78, 0);
scene.add(tailGlow);
const colors = [
  { name: '海湾蓝', hex: 0x3585ba },
  { name: '雅灰', hex: 0x9a9ea6 },
  { name: '橄榄绿', hex: 0x4a5d4e },
  { name: '霞光紫', hex: 0x6c5ce0 },
  { name: '烈焰红', hex: 0xc0392b },
  { name: '珍珠白', hex: 0xe8e8e6 },
];
let targetColor = new THREE.Color(colors[0].hex);
const swBox = document.getElementById('swatches');
colors.forEach((c, i) => {
  const el = document.createElement('div');
  el.className = 'sw' + (i === 0 ? ' active' : '');
  el.style.background = '#' + c.hex.toString(16).padStart(6, '0');
  el.title = c.name;
  el.onclick = () => {
    targetColor = new THREE.Color(c.hex);
    document.getElementById('swname').textContent = c.name;
    swBox.querySelectorAll('.sw').forEach((x) => x.classList.remove('active'));
    el.classList.add('active');
  };
  swBox.appendChild(el);
});
const views = {
  hero: { p: [7.5, 2.6, 8.5], t: [0, 0.9, 0] },
  front: { p: [9.4, 1.7, 0.4], t: [0, 0.8, 0] },
  side: { p: [0.4, 2.0, 9.6], t: [0, 0.85, 0] },
  rear: { p: [-9.2, 2.2, 0.6], t: [0, 0.9, 0] },
  top: { p: [1.2, 12.5, 0.2], t: [0, 0.4, 0] },
};
let camTween = null;
document.querySelectorAll('.vb[data-view]').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.vb[data-view]').forEach((x) => x.classList.remove('active'));
    btn.classList.add('active');
    const v = views[btn.dataset.view];
    camTween = {
      fromP: camera.position.clone(),
      toP: new THREE.Vector3(...v.p),
      fromT: controls.target.clone(),
      toT: new THREE.Vector3(...v.t),
      t: 0,
    };
  };
});
const spinBtn = document.getElementById('spinbtn');
spinBtn.onclick = () => {
  controls.autoRotate = !controls.autoRotate;
  spinBtn.textContent = controls.autoRotate ? '⏸ 暂停展台' : '▶ 开启展台';
};
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
renderer.setAnimationLoop(() => {
  if (camTween) {
    camTween.t += 0.022;
    const e = 1 - Math.pow(1 - Math.min(1, camTween.t), 3);
    camera.position.lerpVectors(camTween.fromP, camTween.toP, e);
    controls.target.lerpVectors(camTween.fromT, camTween.toT, e);
    if (camTween.t >= 1) camTween = null;
  }
  paint.color.lerp(targetColor, 0.07);
  wheels.forEach((g) => { if (!controls.autoRotate) g.rotation.z += 0; });
  controls.update();
  renderer.render(scene, camera);
});
</script>
</body>
</html>`,
  },
];

export const THREE3D_DEMO_MAP: Record<string, ThreeDemo> = Object.fromEntries(
  THREE3D_DEMOS.map((d) => [d.id, d]),
);
