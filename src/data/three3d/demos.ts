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
];

export const THREE3D_DEMO_MAP: Record<string, ThreeDemo> = Object.fromEntries(
  THREE3D_DEMOS.map((d) => [d.id, d]),
);
