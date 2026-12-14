/* 共振场 · 云起号 02 舱客厅影院 交互演示
   依赖 lib/three.min.js。所有人物、数据与流程均为设计假设，用于课程演示。 */
'use strict';
const T = THREE, $ = id => document.getElementById(id);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- 六步旅程数据 ---------- */
const MODS = ['采样', 'AI 生成音乐', '辅助演奏教学', '自由演奏'];
const STEPS = [
  { key: '吸引关注', lead: '晚餐后，离观景活动还有 10 分钟。林澈经过客厅影院，听见装置在自己发声。',
    user: '停下来旁听，指尖在扶手上跟拍。',
    prod: '装置按舱内已有的采样自动生成音乐，环体光效随节拍起伏。',
    serv: '酒店把装置放在客厅影院中央的固定基座上，入住指南里有一页介绍。',
    mods: [0, 1], note: '假设 声音和光效足以让路过的旅客停下。',
    cam: { r: 7.4, th: 0.5, ph: 1.3, t: [0, -0.8, 0.2] } },
  { key: '接触产品', lead: '他靠近装置，圆屏亮起引导。',
    user: '一只手扶住基座扶手，另一只手搭上环体。',
    prod: '圆屏用图形提示拇指放在哪里，外缘亮弧指向下一步。',
    serv: '服务人员在一旁，可以示范，也可以不打扰。',
    mods: [2], note: '假设 不看文字也能明白从哪里开始。',
    cam: { r: 4.2, th: 0.75, ph: 1.3, t: [0.2, -0.95, 0.3] } },
  { key: '采样', lead: '装置采两种样，他的心跳，和窗外这一刻的宇宙。',
    user: '拇指按住传感器约十秒，并在圆屏上点同意。',
    prod: '暖色光点从手腕流入，冷色光点从舷窗流入，AI 把两路数据生成一段只属于此刻的旋律。',
    serv: '心率只在本人同意后使用，默认不离开装置。',
    mods: [0, 1], note: '待验证 采宇宙具体采什么数据还没有定，演示里用轨道位置和舱外环境读数代指。',
    cam: { r: 6.4, th: 0.28, ph: 1.22, t: [0, -0.5, -1.4] } },
  { key: '辅助演奏', lead: '琴弦依次亮起，告诉他下一个音在哪。',
    user: '跟着亮点一根一根拨弦，弹错了旋律也不会停。',
    prod: '亮点按他的速度放慢或加快，圆屏显示进度。',
    serv: '耳机独立监听，不打扰客厅里看电影的人。',
    mods: [1, 2], note: '假设 没学过乐器的人能跟上亮点。',
    cam: { r: 2.7, th: 0.42, ph: 1.28, t: [0, -0.62, 0.3] } },
  { key: '多人演奏', lead: '两位旅伴加入，可拆的声音节点交到他们手里。',
    user: '林澈弹旋律，周岚敲节奏节点，陈远控制和声节点。',
    prod: '三个声部共用一个节拍，各自的光色不同，能听出谁在弹哪一部分。',
    serv: '人多时服务人员可以帮忙分发节点，也可以自己加入演奏。',
    mods: [2, 3], note: '假设 随时停下不会打断别人的旋律。',
    cam: { r: 4.6, th: -0.35, ph: 1.2, t: [0, -0.75, 0.3] } },
  { key: '达到和谐', lead: '一曲结束，光慢下来，窗外是地球的弧线。',
    user: '把这段录音存下来，带着去观景。',
    prod: '作品按时间和参与者保存，可以导出成旅行纪念。',
    serv: '酒店把录音放进旅客的行程相册，经同意后也可以在大厅播放。',
    mods: [0], note: '待验证 这段体验对情绪的作用需要测试。',
    cam: { r: 9.4, th: 0.0, ph: 1.36, t: [0, -0.6, -1.2] } },
];

const CAMS = [{ r: 3.4, th: 0.22, ph: 1.46, t: [-0.6, -0.2, -2.0] }, { r: 2.5, th: 0.4, ph: 1.42, t: [-0.2, -0.15, -2.1] }, { r: 3.1, th: -0.18, ph: 1.44, t: [0, 0, -2.4] }, { r: 1.9, th: -0.32, ph: 1.38, t: [0, -0.15, -2.2] }, { r: 3.1, th: 0.12, ph: 1.42, t: [0, -0.15, -2.2] }, { r: 4.0, th: 0, ph: 1.46, t: [0, 0, -2.3] }];
STEPS.forEach((s, i) => s.cam = CAMS[i]);
/* ---------- 基础场景：Codex 全景图做环境，Meshy 模型做主体 ---------- */
const canvas = $('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new T.Scene(); scene.background = new T.Color(0x070b14);
const camera = new T.PerspectiveCamera(52, 1, 0.05, 80);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; if (w > 1100) camera.setViewOffset(w, h, 170, -20, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const R = 4.6, L = 9.2; // 相机活动范围
const CENTER = new T.Vector3(0, -0.15, -2.0); // 乐器所在位置，朝向舷窗一侧

scene.add(new T.HemisphereLight(0xfff1dc, 0x7d6f60, 0.6));
const sun = new T.DirectionalLight(0xffe9cf, 1.1); sun.position.set(2.2, 3, 3); scene.add(sun);
const rimL = new T.DirectionalLight(0x8ec2ff, 1.25); rimL.position.set(0, 0.6, -4); scene.add(rimL);

const ENV_YAW = -Math.PI / 2;
const envGeo = new T.SphereGeometry(14, 64, 40); envGeo.scale(-1, 1, 1);
const envMat = new T.MeshBasicMaterial({ color: 0xffffff });
const env = new T.Mesh(envGeo, envMat); env.rotation.y = ENV_YAW; scene.add(env);
new T.TextureLoader().load('assets/panorama.jpg', tex => {
  tex.encoding = T.sRGBEncoding; envMat.map = tex; envMat.needsUpdate = true;
  const pm = new T.PMREMGenerator(renderer); const eq = tex.clone(); eq.mapping = T.EquirectangularReflectionMapping; eq.needsUpdate = true;
  scene.environment = pm.fromEquirectangular(eq).texture; bump();
});
const WIN = new T.Vector3(0, 0.6, -13); // 舷窗方向，采宇宙的光点从这里来

/* ---------- 乐器：Meshy 图转 3D 模型 + 交互热区 ---------- */
const inst = new T.Group(); scene.add(inst); inst.position.copy(CENTER);
const instModel = new T.Group(); inst.add(instModel);
const loader = new T.GLTFLoader();
function fit(obj, size) { const b = new T.Box3().setFromObject(obj), s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()); const k = size / Math.max(s.x, s.y, s.z); obj.scale.setScalar(k); obj.position.set(-c.x * k, -c.y * k, -c.z * k); return s; }
let ringMats = [];
loader.load('models/instrument.glb', g => {
  const m = g.scene; fit(m, 0.82); const holder = new T.Group(); holder.add(m); holder.rotation.set(INST_ROT[0], INST_ROT[1], INST_ROT[2]); instModel.add(holder); bump();
  m.traverse(o => { if (o.isMesh) { o.material.envMapIntensity = 1.3; o.material.emissive = new T.Color(0x5fb4ff); o.material.emissiveIntensity = 0; ringMats.push(o.material); } });
});
const INST_ROT = [0, 0, 0];
const FREQ = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99, 440.0];
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
const GT = glowTex();
function spr(color, size) { const s = new T.Sprite(new T.SpriteMaterial({ map: GT, color, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending })); s.scale.setScalar(size); return s; }
const strings = [], pads = [], hits = [];
const HIT = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
for (let i = 0; i < 9; i++) {
  const x = -0.22 + i * 0.055, h = 0.42 - Math.abs(i - 4) * 0.02;
  const hit = new T.Mesh(new T.BoxGeometry(0.05, h, 0.1), HIT); hit.position.set(x, 0.02, 0); hit.userData = { type: 'string', i }; inst.add(hit); hits.push(hit);
  const line = spr(0x9be7ff, 0.1); line.scale.set(0.035, h, 1); line.position.copy(hit.position); line.position.z = 0.05; inst.add(line);
  const dot = spr(0xffffff, 0.11); dot.position.set(x, 0, 0.07); inst.add(dot);
  strings.push({ line, dot, glow: 0 });
}
const PADP = [[0.38, 0.12], [0.33, -0.1], [0.1, -0.27], [-0.14, -0.27], [-0.36, -0.14]];
PADP.forEach((p, i) => { const hit = new T.Mesh(new T.BoxGeometry(0.15, 0.13, 0.12), HIT); hit.position.set(p[0], p[1], 0.02); hit.userData = { type: 'pad', i }; inst.add(hit); hits.push(hit); const s = spr(0xffd27a, 0.3); s.position.set(p[0], p[1], 0.08); inst.add(s); pads.push({ s, glow: 0 }); });
const thumb = spr(0xffd27a, 0.16); thumb.position.set(-0.42, 0.02, 0.08); inst.add(thumb);
const halo = spr(0x5fb4ff, 2.2); halo.position.set(0, 0, -0.1); inst.add(halo);
const nodes = [0, 1].map(i => {
  const mat = new T.MeshStandardMaterial({ color: 0xe9edf3, metalness: 1, roughness: 0.22, emissive: i ? 0xb48cff : 0xffd27a, emissiveIntensity: 0.3 });
  const n = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.03, 40), mat); n.userData = { type: 'node', i }; scene.add(n); hits.push(n);
  const s = spr(i ? 0xb48cff : 0xffd27a, 0.45); n.add(s); return { mesh: n, mat, s, home: new T.Vector3(-0.12 + i * 0.2, -0.42, 0.02), glow: 0 };
});

/* ---------- 人物：Meshy 绑骨模型 ---------- */
let LOADED = 0; const bump = () => { LOADED++; const b = $('loadBar'); if (b) b.style.width = Math.min(100, LOADED / 5 * 100) + '%'; if (LOADED >= 5) { const l = $('load'); if (l) { l.style.opacity = 0; setTimeout(() => l.remove(), 900); } } };
const TRAVELER = fetch('models/traveler_rigged.glb').then(r => r.arrayBuffer());
function shadowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(30,22,12,.55)'); r.addColorStop(0.5, 'rgba(30,22,12,.22)'); r.addColorStop(1, 'rgba(30,22,12,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
const SHT = shadowTex(), FLOOR = -1.62;
function figure(key, markColor) {
  const g = new T.Group(); scene.add(g); const f = { g, bones: {}, rest: {}, arm: [0, 0], ready: false };
  TRAVELER.then(buf => loader.parse(buf.slice(0), 'models/', gl => {
    const m = gl.scene; m.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.9; } if (o.isBone) { f.bones[o.name] = o; f.rest[o.name] = o.quaternion.clone(); } });
    g.add(m); m.updateMatrixWorld(true);
    const hd = new T.Vector3(), ft = new T.Vector3(), hp = new T.Vector3(); f.bones.head_end.getWorldPosition(hd); f.bones.LeftToeBase.getWorldPosition(ft);
    const k = 1.68 / Math.max(0.0001, hd.distanceTo(ft)); m.scale.multiplyScalar(k); m.updateMatrixWorld(true);
    f.bones.Hips.getWorldPosition(hp); g.worldToLocal(hp); m.position.sub(hp); f.ready = true; bump();
  }));
  const sh = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: SHT, transparent: true, opacity: 0.5, depthWrite: false })); sh.rotation.x = -Math.PI / 2; scene.add(sh); f.sh = sh;
  const ring = new T.Mesh(new T.RingGeometry(0.34, 0.36, 48), new T.MeshBasicMaterial({ color: markColor, transparent: true, opacity: 0.75, depthWrite: false })); ring.rotation.x = -Math.PI / 2; scene.add(ring); f.ring = ring; f.g2 = g;
  return f;
}
const me = figure('me', 0x5fb4ff), fa = figure('fa', 0xffd27a), fb = figure('fb', 0xb48cff);
const C = CENTER;
const POSE = { // 每步 [x,y,z, 左臂抬起, 右臂抬起]
  me: [[-2.5, -0.5, -2.3, 0, 0], [-0.72, -0.42, -2.5, 0, 0.9], [-0.72, -0.42, -2.5, 0, 1], [0.0, -0.4, -2.62, 1, 1], [0.0, -0.4, -2.62, 1, 1], [0.0, -0.4, -2.62, 0.7, 0.7]],
  fa: [[-3.6, -0.55, -5.4, 0, 0], [-3.6, -0.55, -5.4, 0, 0], [-3.6, -0.55, -5.4, 0, 0], [-3.4, -0.5, -4.6, 0, 0], [-1.1, -0.4, -2.3, 0, 1], [-1.1, -0.4, -2.3, 0, 0.6]],
  fb: [[3.7, -0.55, -5.0, 0, 0], [3.7, -0.55, -5.0, 0, 0], [3.7, -0.55, -5.0, 0, 0], [3.4, -0.5, -4.2, 0, 0], [1.1, -0.4, -2.25, 1, 0], [1.1, -0.4, -2.25, 0.6, 0]],
};
const INST = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0.3], [0, 0, 0, 0, 0.3], [0, -0.1, -0.2, 0.18, 0], [0, -0.1, -0.2, 0.18, 0], [0, -0.1, -0.2, 0.12, 0]]; // 相对 CENTER 的 x,y,z, rotX, rotY
[['me', me], ['fa', fa], ['fb', fb]].forEach(([k, f]) => { const p = POSE[k][0]; f.g.position.set(p[0], p[1], p[2]); });
const ARM = { L: ['LeftArm', 'LeftForeArm'], R: ['RightArm', 'RightForeArm'] };
const p0 = new T.Vector3(), p1 = new T.Vector3(), d0 = new T.Vector3(), d1 = new T.Vector3(), qa = new T.Quaternion(), qp = new T.Quaternion(), qi = new T.Quaternion();
function aimBone(f, name, child, dir) { // 让骨骼指向世界方向 dir（已归一化）
  const bn = f.bones[name], ch = f.bones[child]; if (!bn || !ch) return;
  bn.quaternion.copy(f.rest[name]); bn.updateWorldMatrix(true, true); bn.getWorldPosition(p0); ch.getWorldPosition(p1);
  d0.copy(p1).sub(p0).normalize(); qa.setFromUnitVectors(d0, dir); bn.parent.getWorldQuaternion(qp); qi.copy(qp).invert();
  bn.quaternion.copy(qi).multiply(qa).multiply(qp).multiply(f.rest[name]);
}
const fw = new T.Vector3(), sd = new T.Vector3(), dd = new T.Vector3(), el = new T.Vector3();
function aimArm(f, side, amt, target) { // 上臂先指向略低的肘位，小臂再指向目标，手臂自然弯曲
  const [up, fore] = ARM[side], bu = f.bones[up], bf = f.bones[fore], hand = side === 'L' ? 'LeftHand' : 'RightHand'; if (!bu || !bf) return;
  const sg = side === 'L' ? 1 : -1;
  bu.quaternion.copy(f.rest[up]); bf.quaternion.copy(f.rest[fore]); bu.updateWorldMatrix(true, true); bu.getWorldPosition(p0); bf.getWorldPosition(p1);
  d0.copy(p1).sub(p0).normalize();
  dd.set(0, -1, 0).addScaledVector(fw, 0.22).addScaledVector(sd, 0.16 * sg).normalize(); // 放松下垂的方向
  el.copy(target).sub(p0); el.y -= 0.22; el.addScaledVector(sd, 0.12 * sg); el.normalize();
  d1.lerpVectors(dd, el, Math.min(1, amt)).normalize(); aimBone(f, up, fore, d1);
  if (amt > 0.02) { bf.updateWorldMatrix(true, true); bf.getWorldPosition(p0); d1.copy(target).sub(p0).normalize(); dd.copy(d1); aimBone(f, fore, hand, dd); }
}
function floatPose(f, t, idx) { // 失重中的放松姿势：膝盖微屈，身体略前倾
  fw.set(Math.sin(f.g.rotation.y), 0, Math.cos(f.g.rotation.y)); sd.set(fw.z, 0, -fw.x);
  const w = Math.sin(t * 0.7 + idx * 1.7) * 0.05;
  [['Left', 1, 0.34, 0.5], ['Right', -1, 0.12, 0.78]].forEach(([S, sg, a, b]) => {
    dd.set(0, -1, 0).addScaledVector(fw, a + w).addScaledVector(sd, 0.07 * sg).normalize(); aimBone(f, S + 'UpLeg', S + 'Leg', dd);
    dd.set(0, -1, 0).addScaledVector(fw, -(b + w)).normalize(); aimBone(f, S + 'Leg', S + 'Foot', dd);
  });
}
window.DBG = { me, fa, fb, inst };

/* ---------- 采样粒子 ---------- */
function stream(color, n, size) {
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new T.Points(geo, new T.PointsMaterial({ color, size, map: GT, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
  pts.frustumCulled = false; scene.add(pts); return { pts, n, off: Array.from({ length: n }, (_, i) => [i / n, Math.sin(i * 12.9) * 0.5, Math.cos(i * 7.3) * 0.5]) };
}
const cosmic = stream(0x8fd0ff, 220, 0.16), heart = stream(0xffc46a, 70, 0.09);
function updStream(s, from, to, t, bend) {
  const a = s.pts.geometry.attributes.position.array;
  for (let i = 0; i < s.n; i++) {
    const o = s.off[i], k = (o[0] + t) % 1, e = k * k * (3 - 2 * k), w = Math.sin(k * Math.PI);
    a[i * 3] = lerp(from.x, to.x, e) + o[1] * w * bend; a[i * 3 + 1] = lerp(from.y, to.y, e) + o[2] * w * bend + w * bend * 0.3; a[i * 3 + 2] = lerp(from.z, to.z, e);
  }
  s.pts.geometry.attributes.position.needsUpdate = true;
}

/* ---------- 声音 ---------- */
let AC = null, master = null;
function audioOn() { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination); } AC.resume(); }
function tone(f, dur, type, vol, slide) {
  if (!AC || AC.state !== 'running') return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function pluck(i, vol) { strings[i].glow = 1; tone(FREQ[i], 1.4, 'triangle', vol || 0.35); tone(FREQ[i] * 2, 0.5, 'sine', (vol || 0.35) * 0.25); }
function hitPad(i, vol) { pads[i].glow = 1; const v = vol || 0.5; if (i % 2 === 0) tone(120, 0.28, 'sine', v, 45); else tone(820 + i * 90, 0.07, 'square', v * 0.25); }
function hitNode(i) { nodes[i].glow = 1; if (i === 0) tone(110, 0.3, 'sine', 0.55, 42); else[0, 2, 4].forEach(k => tone(FREQ[k] / 2 * (k === 4 ? 1 : 1), 1.6, 'sine', 0.14)); }

/* ---------- 步骤切换与界面 ---------- */
let step = 0, stepT = 0, auto = false, orbit = false, showLbl = true;
const stepsEl = $('steps');
STEPS.forEach((s, i) => { const b = document.createElement('button'); b.className = 'st'; b.innerHTML = `<i>${i + 1}</i><b>STEP 0${i + 1}</b><span>${s.key}</span>`; b.onclick = () => { auto = false; $('bAuto').classList.remove('on'); go(i); }; stepsEl.appendChild(b); });
const camS = { r: 3.4, th: 0.22, ph: 1.46, t: new T.Vector3(-0.6, -0.2, -2.0) }, camG = { r: 3.4, th: 0.22, ph: 1.46, t: new T.Vector3(-0.6, -0.2, -2.0) };
function go(i) {
  step = (i + STEPS.length) % STEPS.length; stepT = 0; seqBeat = -1;
  const s = STEPS[step];
  [...stepsEl.children].forEach((b, k) => { b.classList.toggle('on', k === step); b.classList.toggle('done', k < step); });
  $('pNo').textContent = '0' + (step + 1); $('pProg').style.width = (step + 1) / 6 * 100 + '%'; $('pTitle').textContent = s.key; $('pLead').textContent = s.lead;
  $('pUser').textContent = s.user; $('pProd').textContent = s.prod; $('pServ').textContent = s.serv; { const sp = s.note.indexOf(' '); $('pNote').innerHTML = `<b>${s.note.slice(0, sp)}</b>${s.note.slice(sp + 1)}`; }
  $('pMods').innerHTML = MODS.map((m, k) => `<span class="mod ${s.mods.includes(k) ? 'on' : ''}">${m}</span>`).join('');
  camG.r = s.cam.r; camG.th = s.cam.th; camG.ph = s.cam.ph; camG.t.set(...s.cam.t);
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.opacity = 0, 1800); }
$('bSound').onclick = () => { const b = $('bSound'), t = b.querySelector('span'); if (AC && AC.state === 'running') { AC.suspend(); t.textContent = '开启声音'; b.classList.remove('on'); } else { audioOn(); t.textContent = '关闭声音'; b.classList.add('on'); } };
$('bAuto').onclick = () => { auto = !auto; $('bAuto').classList.toggle('on', auto); if (auto) go(0); };
$('bLabel').onclick = () => { showLbl = !showLbl; $('bLabel').querySelector('span').textContent = showLbl ? '隐藏标注' : '显示标注'; $('labels').style.display = showLbl ? '' : 'none'; };
$('bView').onclick = () => { orbit = !orbit; $('bView').classList.toggle('on', orbit); };
addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(step + 1); if (e.key === 'ArrowLeft') go(step - 1); });

/* 视角拖动与点击 */
let drag = null, moved = 0;
canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; moved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy); camG.th -= dx * 0.005; camG.ph = Math.min(1.5, Math.max(0.35, camG.ph - dy * 0.004)); drag = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => { if (moved < 6) pick(e); drag = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); camG.r = Math.min(4.4, Math.max(1.0, camG.r * (1 + e.deltaY * 0.001))); }, { passive: false });
const ray = new T.Raycaster(), ndc = new T.Vector2();
function pick(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(hits, false)[0]; if (!h) return;
  const u = h.object.userData; if (!AC || AC.state !== 'running') toast('点左上角开启声音可以听到');
  if (u.type === 'string') pluck(u.i); else if (u.type === 'pad') hitPad(u.i); else hitNode(u.i);
}

/* 标注 */
const LBL = [[me.g, '林澈 · 首次太空旅行', 0.92, '#1d4ed8'], [fa.g, '周岚 · 旅伴', 0.92, '#c98a2b'], [fb.g, '陈远 · 旅伴', 0.92, '#7c4ddb'], [inst, '共振场 · 环形主琴', 0.56, '#161c2c']];
LBL.forEach(l => { const d = document.createElement('div'); d.className = 'lbl'; d.style.setProperty('--c', l[3]); d.textContent = l[1]; $('labels').appendChild(d); l.el = d; });
const v3 = new T.Vector3(), v3b = new T.Vector3();

/* ---------- 节拍与演示序列 ---------- */
const BEAT = 60 / 92 / 2; let seqBeat = -1;
const MEL = [0, 2, 4, 5, 4, 2, 3, 1, 0, 2, 4, 7, 6, 4, 2, 0];
let guideI = 0;
function onBeat(b) {
  if (step === 0) { if (b % 2 === 0) pluck(MEL[(b / 2) % MEL.length], 0.14); if (b % 8 === 0) hitPad(0, 0.2); }
  if (step === 1) { if (b % 4 === 0) pluck(MEL[(b / 4) % MEL.length], 0.1); }
  if (step === 2) { if (b % 2 === 0) tone(300 + (b % 16) * 40, 0.12, 'sine', 0.12); }
  if (step === 3) { if (b % 4 === 0) guideI = MEL[(b / 4) % MEL.length]; if (b % 4 === 2) pluck(guideI, 0.38); }
  if (step === 4) { if (b % 2 === 0) pluck(MEL[(b / 2) % MEL.length], 0.32); if (b % 4 === 0) hitNode(0); if (b % 8 === 2) hitPad(1 + (b % 3), 0.3); if (b % 16 === 0) hitNode(1); }
  if (step === 5) { if (b % 8 === 0) { hitNode(1);[0, 4, 8].forEach(i => { strings[i].glow = 0.8; }); } if (b % 8 === 4) pluck(MEL[(b / 8 | 0) % 4 * 2], 0.16); }
}

/* ---------- 主循环 ---------- */
const clock = new T.Clock(); let tAll = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05); tAll += dt; stepT += dt;
  const b = Math.floor(stepT / BEAT); if (b !== seqBeat) { seqBeat = b; onBeat(b); }
  if (auto && stepT > 9) go(step + 1);
  const k = SNAP ? 1 : 1 - Math.pow(0.02, dt);
  const ip = INST[step];
  inst.position.x = lerp(inst.position.x, C.x + ip[0], k); inst.position.y = lerp(inst.position.y, C.y + ip[1] + Math.sin(tAll * 0.8) * 0.02, k); inst.position.z = lerp(inst.position.z, C.z + ip[2], k);
  inst.rotation.x = lerp(inst.rotation.x, ip[3], k); inst.rotation.y = lerp(inst.rotation.y, step === 0 ? Math.sin(tAll * 0.3) * 0.45 : ip[4], k);
  [['me', me], ['fa', fa], ['fb', fb]].forEach(([n, f], idx) => {
    const p = POSE[n][step]; f.g.position.x = lerp(f.g.position.x, p[0], k); f.g.position.y = lerp(f.g.position.y, p[1] + Math.sin(tAll * 0.9 + idx * 2) * 0.035, k); f.g.position.z = lerp(f.g.position.z, p[2], k);
    f.g.rotation.y = lerp(f.g.rotation.y, Math.atan2(inst.position.x - f.g.position.x, inst.position.z - f.g.position.z), k);
    f.g.rotation.z = Math.sin(tAll * 0.5 + idx) * 0.04; f.g.rotation.x = 0.07;
    f.sh.position.set(f.g.position.x, FLOOR, f.g.position.z); f.ring.position.set(f.g.position.x, FLOOR + 0.01, f.g.position.z); f.ring.visible = false;
    f.arm[0] = lerp(f.arm[0], p[3], k); f.arm[1] = lerp(f.arm[1], p[4], k);
    if (f.ready) {
      floatPose(f, tAll, idx);
      const bob = step >= 3 ? Math.sin(tAll / BEAT * Math.PI + idx) * 0.05 : 0;
      if (n === 'me') { aimArm(f, 'L', f.arm[0], inst.localToWorld(v3.set(0.34, 0.02 + bob, 0))); aimArm(f, 'R', f.arm[1], inst.localToWorld(v3.set(-0.34, -0.02 - bob, 0))); }
      else { const nd = nodes[n === 'fa' ? 0 : 1].mesh.position; aimArm(f, 'L', f.arm[0], v3.copy(nd).setY(nd.y + bob)); aimArm(f, 'R', f.arm[1], v3.copy(nd).setY(nd.y + bob)); }
    }
  });
  nodes.forEach((n, i) => {
    const tgt = v3.copy(n.home); inst.localToWorld(tgt);
    if (step >= 4) { const f = i ? fb : fa; tgt.copy(f.g.position).add(v3b.set(i ? -0.38 : 0.38, 0.22, 0.32)); }
    n.mesh.position.lerp(tgt, k); n.mesh.rotation.x = Math.PI / 2 + (step >= 4 ? -0.6 : inst.rotation.x); n.mesh.rotation.z = step >= 4 ? 0 : inst.rotation.y;
    n.mesh.scale.setScalar(lerp(n.mesh.scale.x, step >= 4 ? 1 : 0.001, k)); n.glow *= 0.9; n.mat.emissiveIntensity = 0.3 + n.glow * 2; n.s.material.opacity = n.glow * 0.9;
  });
  const pulse = Math.pow(1 - (stepT / (BEAT * 2)) % 1, 2);
  const em = step === 5 ? 0.1 + Math.sin(tAll * 1.2) * 0.05 : 0.02 + pulse * (step === 0 ? 0.3 : 0.12);
  ringMats.forEach(m => m.emissiveIntensity = em);
  halo.material.opacity = (step === 5 ? 0.22 : 0.08) + pulse * (step === 0 ? 0.3 : 0.12);
  strings.forEach((s, i) => {
    s.glow *= 0.93; const guide = step === 3 && i === guideI ? 0.55 + Math.sin(tAll * 10) * 0.25 : 0; const sweep = step === 1 ? Math.max(0, 1 - Math.abs(((tAll * 4) % 12) - i) / 1.5) * 0.5 : 0;
    s.line.material.opacity = Math.max(s.glow, guide * 0.7, sweep); s.dot.material.opacity = step === 3 && i === guideI ? 1 : 0; s.dot.position.y = Math.sin(tAll * 2 + i) * 0.1;
  });
  pads.forEach(p => { p.glow *= 0.88; p.s.material.opacity = p.glow; });
  thumb.material.opacity = step === 1 || step === 2 ? 0.6 + Math.sin(tAll * 5) * 0.35 : 0;
  const sOn = step === 2 ? 1 : 0; cosmic.pts.material.opacity = lerp(cosmic.pts.material.opacity, sOn, k); heart.pts.material.opacity = lerp(heart.pts.material.opacity, sOn, k);
  if (cosmic.pts.material.opacity > 0.01) { updStream(cosmic, WIN, inst.position, tAll * 0.14, 1.1); updStream(heart, v3.copy(me.g.position).add(v3b.set(0.3, 0.1, 0.25)), inst.position, tAll * 0.5, 0.1); }
  if (orbit) camG.th += dt * 0.12;
  camS.r = lerp(camS.r, camG.r, k); camS.th = lerp(camS.th, camG.th, k); camS.ph = lerp(camS.ph, camG.ph, k); camS.t.lerp(camG.t, k);
  v3.set(camS.t.x + camS.r * Math.sin(camS.ph) * Math.sin(camS.th), camS.t.y + camS.r * Math.cos(camS.ph), camS.t.z + camS.r * Math.sin(camS.ph) * Math.cos(camS.th));
  if (v3.length() > R) v3.setLength(R); v3.y = Math.max(-1.1, Math.min(1.6, v3.y));
  camera.position.copy(v3); camera.lookAt(camS.t);
  renderer.render(scene, camera);
  if (showLbl) LBL.forEach(l => { l[0].getWorldPosition(v3); v3.y += l[2]; v3.project(camera); const on = v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1; l.el.style.display = on ? '' : 'none'; l.el.style.left = (v3.x + 1) / 2 * innerWidth + 'px'; l.el.style.top = (1 - v3.y) / 2 * innerHeight + 'px'; });
  requestAnimationFrame(frame);
}
const q = new URLSearchParams(location.search); let SNAP = true; go(+(q.get('step') || 1) - 1); stepT = 2;
setTimeout(() => SNAP = false, 600);
window.DBG.camG = camG; window.DBG.go = go; window.DBG.canvas = canvas; frame();
