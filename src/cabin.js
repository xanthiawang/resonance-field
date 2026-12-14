/* 太空舱模式：接在 Orbit 01 展示页之后运行，复用它的合奏盘模型、乐谱与声音。
   人物、情境与六步旅程是课程概念设计里的假设。 */
(() => {
'use strict';
if (!state.ok || !window.CABIN) { const b = $('cabinTab'); if (b) b.disabled = true; return; }
$('cabinTab').onclick = () => changeMode('cabin');
const lerp = (a, b, t) => a + (b - a) * t, REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MODS = ['采样', 'AI 生成音乐', '辅助演奏教学', '自由演奏'];
const STEPS = [
  { key: '吸引关注', lead: '晚餐后，离观景活动还有 10 分钟。林澈经过客厅，听见合奏盘自己在响。',
    user: '停下来旁听，手指在扶手上跟拍。', prod: '合奏盘用舱内已有的采样自动生成音乐，环屏光点随节拍走。', serv: '酒店把合奏盘立在客厅中央，入住指南里有一页介绍。',
    mods: [0, 1], note: ['假设', '声音和光点足以让路过的旅客停下。'], tr: [1, 1, 1], cam: [4.2, 0.2, 0.25, 0.12] },
  { key: '接触产品', lead: '他靠近合奏盘，环屏亮起一圈引导。',
    user: '一只手扶住扶手，另一只手搭上盘缘。', prod: '光点沿环屏走到他手边，提示从哪一枚琴键开始。', serv: '服务人员在一旁，可以示范，也可以不打扰。',
    mods: [2], note: ['假设', '不看文字也能明白从哪里开始。'], tr: [1, 0, 0], cam: [3.5, 0.14, -0.1, 0.2] },
  { key: '采样', lead: '合奏盘采两种样，他的心跳，和窗外这一刻的宇宙。',
    user: '手掌贴住中央唱片约十秒，并点同意。', prod: '暖色光点从手腕流入，冷色光点从舷窗流入，AI 把两路数据生成一段只属于此刻的旋律。', serv: '心率只在本人同意后使用，默认不离开合奏盘。',
    mods: [0, 1], note: ['待验证', '采宇宙具体采什么数据还没有定，演示里用舷窗流入的光点代指。'], tr: [0, 1, 0], cam: [3.7, -0.18, 0.05, 0.22] },
  { key: '辅助演奏', lead: '琴键依次亮起，告诉他下一个音在哪。',
    user: '跟着亮点一枚一枚按琴键，弹错了旋律也不会停。', prod: '亮点按他的速度放慢或加快，环屏显示进度。', serv: '耳机独立监听，不打扰客厅里的其他住客。',
    mods: [1, 2], note: ['假设', '没学过乐器的人能跟上亮点。'], tr: [1, 0, 0], cam: [3.2, 0.1, -0.12, 0.16] },
  { key: '多人演奏', lead: '两位旅伴加入，三个人共用一张唱片，各奏一个声部。',
    user: '林澈弹琴键，周岚敲鼓垫，陈远滑触条。', prod: '三个声部共用一个节拍，各自的光色不同，能听出谁在弹哪一部分。', serv: '人多时服务人员可以帮忙引导站位，也可以自己加入演奏。',
    mods: [2, 3], note: ['假设', '随时停下不会打断别人的旋律。'], tr: [1, 1, 1], cam: [4.0, 0.04, -0.05, 0.22] },
  { key: '达到和谐', lead: '一曲结束，光慢下来，窗外是地球的弧线。',
    user: '把这段录音存下来，带着去观景。', prod: '作品按时间和参与者保存，可以导出成旅行纪念。', serv: '酒店把录音放进旅客的行程相册，经同意后也可以在大厅播放。',
    mods: [0], note: ['待验证', '这段体验对情绪的作用需要测试。'], tr: [1, 1, 0], cam: [4.5, -0.1, 0, 0.22] },
];

/* ---------- 场景 ---------- */
const S = 0.56, C = V(0, 0, -2.2), FLOOR = C.y - 1.32 * S, EYE = FLOOR + 1.5;
const cscene = new T.Scene(), ccam = new T.PerspectiveCamera(40, 1, 0.05, 80), herCam = camera;
cscene.add(new T.HemisphereLight(0xf4f7ff, 0x8a8f9c, 1.35));
const k1 = new T.DirectionalLight(0xffffff, 1.7); k1.position.set(-2, 3.2, 3); cscene.add(k1);
const k2 = new T.DirectionalLight(0xa9c8ff, 1.6); k2.position.set(3.5, 1.2, -2.5); cscene.add(k2);
cscene.environment = scene.environment;
const holder = new T.Group(); holder.position.copy(C); holder.scale.setScalar(S); cscene.add(holder);

const b64buf = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
const img = (src, done) => new T.TextureLoader().load(src, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; done(t); });
const sph = new T.SphereGeometry(18, 48, 32); sph.scale(-1, 1, 1);
const envMat = new T.MeshBasicMaterial({ color: 0xe9edf5 }); const envMesh = new T.Mesh(sph, envMat); envMesh.rotation.y = -Math.PI / 2; envMesh.position.y = EYE; cscene.add(envMesh);
img(CABIN.pano, t => { envMat.map = t; envMat.color.set(0xffffff); envMat.needsUpdate = true; });
/* 正前方的清晰舱内背景，边缘羽化 */
const feather = texture(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const h = g.createLinearGradient(0, 0, 256, 0); [[0, '#000'], [.1, '#fff'], [.9, '#fff'], [1, '#000']].forEach(([a, c]) => h.addColorStop(a, c)); g.fillStyle = h; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'multiply'; const v = g.createLinearGradient(0, 0, 0, 256); [[0, '#000'], [.07, '#fff'], [.93, '#fff'], [1, '#000']].forEach(([a, c]) => v.addColorStop(a, c)); g.fillStyle = v; g.fillRect(0, 0, 256, 256); });
feather.colorSpace = T.NoColorSpace;
const ARC = 1.8, PR = 16, plateGeo = new T.CylinderGeometry(PR, PR, PR * ARC / 1.5, 48, 1, true, Math.PI - ARC / 2, ARC); plateGeo.scale(-1, 1, 1);
const plateMat = new T.MeshBasicMaterial({ transparent: true, alphaMap: feather, depthWrite: false, opacity: 0 });
const plate = new T.Mesh(plateGeo, plateMat); plate.rotation.y = -0.06; plate.position.set(0, EYE + 0.6, C.z + 3.2); plate.renderOrder = -1; cscene.add(plate);
img(CABIN.front, t => { plateMat.map = t; plateMat.opacity = 1; plateMat.needsUpdate = true; });
const WIN = V(9, EYE + 0.9, -9);

const glow = texture(64, 64, c => gradient(32, 32, 32, [[0, '#ffffff'], [.3, '#ffffff88'], [1, '#ffffff00']], c));
const spr = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar(size); return s; };
const shadowT = texture(128, 128, c => gradient(64, 64, 64, [[0, 'rgba(22,28,44,.4)'], [.5, 'rgba(22,28,44,.15)'], [1, 'rgba(22,28,44,0)']], c));
const shadow = (sz) => { const m = new T.Mesh(new T.PlaneGeometry(sz, sz), new T.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = FLOOR + 0.01; cscene.add(m); return m; };
shadow(1.0).position.set(C.x, FLOOR + 0.01, C.z);
const guide = spr(0xffffff, 0.34); holder.add(guide);
const recGlow = spr(0xffb347, 1.1); recGlow.position.z = 0.14; holder.add(recGlow);

/* ---------- 人物 ---------- */
const loader = new T.GLTFLoader(); let loaded = 0;
function figure(key) {
  const g = new T.Group(); cscene.add(g); const f = { g, bones: {}, rest: {}, arm: [0, 0], aim: [V(), V()], ready: false, sh: shadow(1.4) };
  loader.parse(b64buf(CABIN[key]), '', gl => {
    const m = gl.scene; m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.envMapIntensity = 0.5; o.material.metalness = 0; o.material.roughness = 0.86; } } if (o.isBone) { f.bones[o.name] = o; f.rest[o.name] = o.quaternion.clone(); } });
    g.add(m); m.updateMatrixWorld(true);
    const hd = V(), ft = V(), hp = V(); f.bones.head_end.getWorldPosition(hd); f.bones.LeftToeBase.getWorldPosition(ft);
    m.scale.multiplyScalar(1.68 / Math.max(1e-4, hd.distanceTo(ft))); m.updateMatrixWorld(true);
    f.bones.Hips.getWorldPosition(hp); g.worldToLocal(hp); m.position.sub(hp); f.ready = true; loaded++;
  }, e => console.error('人物模型解析失败', key, e));
  return f;
}
const me = figure('linche'), fa = figure('zhoulan'), fb = figure('chenyuan');
const HIP = FLOOR + 0.98; // 站立时髋部高度
/* 每步 [x, 髋高偏移, z, 侧倾, 左臂, 右臂] */
const POSE = {
  me: [[1.55, 0.06, -2.9, 0, 0, 0], [-0.86, 0.04, -1.7, 0, 0, 1], [-0.74, 0.05, -1.66, 0, 0, 1], [-0.66, -0.06, -1.62, 0.06, 1, 1], [-0.9, -0.2, -1.74, 0.14, 1, 1], [-0.9, -0.18, -1.74, 0.1, 0.6, 0.8]],
  fa: [[2.3, 0.05, -5.6, 0, 0, 0], [2.3, 0.05, -5.6, 0, 0, 0], [2.3, 0.05, -5.6, 0, 0, 0], [1.9, 0.05, -4.0, 0, 0, 0], [0.98, 0.12, -1.78, -0.08, 0, 1], [0.98, 0.14, -1.78, -0.06, 0, 0.8]],
  fb: [[3.3, 0.08, -4.6, 0, 0, 0], [3.3, 0.08, -4.6, 0, 0, 0], [3.3, 0.08, -4.6, 0, 0, 0], [2.9, 0.08, -3.6, 0, 0, 0], [-0.62, 1.0, -2.02, -1.28, 0, 1], [-0.62, 1.02, -2.02, -1.24, 0, 0.8]],
};
const ROLE = { me: 0, fa: 2, fb: 1 }; // 各自负责的声部：琴键、鼓垫、触条
[['me', me], ['fa', fa], ['fb', fb]].forEach(([k, f]) => { const p = POSE[k][0]; f.g.position.set(p[0], HIP + p[1], p[2]); });

const ARM = { L: ['LeftArm', 'LeftForeArm', 'LeftHand'], R: ['RightArm', 'RightForeArm', 'RightHand'] };
const p0 = V(), p1 = V(), d0 = V(), d1 = V(), qa = new T.Quaternion(), qp = new T.Quaternion(), qi = new T.Quaternion(), fw = V(), sd = V(), dd = V(), el = V(), dn = V(), v3 = V();
function aimBone(f, name, child, dir) {
  const bn = f.bones[name], ch = f.bones[child]; if (!bn || !ch) return;
  bn.quaternion.copy(f.rest[name]); bn.updateWorldMatrix(true, true); bn.getWorldPosition(p0); ch.getWorldPosition(p1);
  d0.copy(p1).sub(p0).normalize(); qa.setFromUnitVectors(d0, dir); bn.parent.getWorldQuaternion(qp); qi.copy(qp).invert();
  bn.quaternion.copy(qi).multiply(qa).multiply(qp).multiply(f.rest[name]);
}
function basis(f) { f.g.getWorldQuaternion(qa); fw.set(0, 0, 1).applyQuaternion(qa); sd.set(1, 0, 0).applyQuaternion(qa); dn.set(0, -1, 0).applyQuaternion(qa); }
function aimArm(f, side, amt, target) {
  const [up, fore, hand] = ARM[side], bu = f.bones[up], bf = f.bones[fore]; if (!bu || !bf) return; const sg = side === 'L' ? 1 : -1;
  bf.quaternion.copy(f.rest[fore]); bu.quaternion.copy(f.rest[up]); bu.updateWorldMatrix(true, true); bu.getWorldPosition(p0);
  dd.copy(dn).addScaledVector(fw, 0.2).addScaledVector(sd, 0.14 * sg).normalize();
  const on = target && amt > 0.02;
  if (on) { el.copy(target).sub(p0).addScaledVector(dn, 0.2).addScaledVector(sd, 0.1 * sg).normalize(); d1.lerpVectors(dd, el, Math.min(1, amt)).normalize(); } else d1.copy(dd);
  aimBone(f, up, fore, d1);
  if (on) { bf.updateWorldMatrix(true, true); bf.getWorldPosition(p0); d1.copy(target).sub(p0).normalize(); aimBone(f, fore, hand, d1); }
}
function floatLegs(f, t, idx) {
  const w = REDUCED ? 0 : Math.sin(t * 0.7 + idx * 1.7) * 0.04;
  [['Left', 1, 0.2, 0.16], ['Right', -1, 0.05, 0.36]].forEach(([Sd, sg, a, b]) => {
    dd.copy(dn).addScaledVector(fw, a + w).addScaledVector(sd, 0.05 * sg).normalize(); aimBone(f, Sd + 'UpLeg', Sd + 'Leg', dd);
    dd.copy(dn).addScaledVector(fw, -(b + w)).normalize(); aimBone(f, Sd + 'Leg', Sd + 'Foot', dd);
  });
}

/* ---------- 采样光点 ---------- */
function stream(color, n, size) {
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new T.Points(geo, new T.PointsMaterial({ color, size, map: glow, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
  pts.frustumCulled = false; cscene.add(pts); return { pts, n, off: Array.from({ length: n }, (_, i) => [i / n, Math.sin(i * 12.9) * 0.5, Math.cos(i * 7.3) * 0.5]) };
}
const cosmic = stream(0x5c9dff, 200, 0.13), heart = stream(0xffa733, 60, 0.07);
function updStream(s, from, to, t, bend) {
  const a = s.pts.geometry.attributes.position.array;
  for (let i = 0; i < s.n; i++) { const o = s.off[i], k = (o[0] + t) % 1, e = k * k * (3 - 2 * k), w = Math.sin(k * Math.PI);
    a[i * 3] = lerp(from.x, to.x, e) + o[1] * w * bend; a[i * 3 + 1] = lerp(from.y, to.y, e) + o[2] * w * bend + w * bend * 0.3; a[i * 3 + 2] = lerp(from.z, to.z, e); }
  s.pts.geometry.attributes.position.needsUpdate = true;
}

/* ---------- 界面 ---------- */
let step = 0, stepT = 0, auto = false, showLbl = true, snap = 0;
const cs = { r: 3.9, th: 0.22, tx: 0.1, ty: -0.1 }, cg = { r: 3.9, tx: 0.1, ty: -0.1 };
const bar = $('cSteps');
STEPS.forEach((s, i) => { const b = document.createElement('button'); b.innerHTML = `<b>${i + 1}</b>${s.key}`; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { setAuto(false); go(i); }; bar.appendChild(b); });
function go(i) {
  step = (i + 6) % 6; stepT = 0; const s = STEPS[step];
  [...bar.children].forEach((b, k) => { b.setAttribute('aria-pressed', k === step); if (k === step && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  $('cTitle').textContent = s.key; $('cNum').textContent = '0' + (step + 1); $('cLead').textContent = s.lead;
  $('cUser').textContent = s.user; $('cProd').textContent = s.prod; $('cServ').textContent = s.serv;
  $('cNote').innerHTML = `<span class="cchip">${s.note[0]}</span>${s.note[1]}`;
  $('cMods').innerHTML = MODS.map((m, k) => `<span class="${s.mods.includes(k) ? 'on' : ''}">${m}</span>`).join('');
  $('cSeek').firstElementChild.style.transform = `scaleX(${(step + 1) / 6})`;
  s.tr.forEach((v, t) => state.tracks[t] = !!v);
  cg.r = s.cam[0]; cg.tx = s.cam[2]; cg.ty = s.cam[3]; Object.assign(goal, { yaw: -s.cam[1], pitch: 0, zoom: 1 }); state.spin = false;
}
function setAuto(v) { auto = v; $('cPlay').innerHTML = icon(v ? 'pause' : 'play'); $('cPlay').setAttribute('aria-label', v ? '暂停自动播放' : '自动播放六步'); $('cPlay').title = v ? '暂停自动播放' : '自动播放六步'; }
$('cPlay').onclick = () => { setAuto(!auto); if (auto) { stepT = 0; toast('每 9 秒切到下一步'); } };
$('cLbl').onclick = () => { showLbl = !showLbl; $('cLbl').setAttribute('aria-pressed', showLbl); $('cPoints').hidden = !showLbl; };
addEventListener('keydown', e => { if (state.mode !== 'cabin' || e.target.closest('dialog')) return; if (e.key === 'ArrowRight') { setAuto(false); go(step + 1); } if (e.key === 'ArrowLeft') { setAuto(false); go(step - 1); } });
document.querySelectorAll('[data-sheet]').forEach(b => b.onclick = () => $(b.dataset.sheet).showModal());
document.querySelectorAll('dialog.sheet').forEach(d => { d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.querySelector('.x').onclick = () => d.close(); });

const LBL = [
  { o: () => me.g, up: 0.82, t: '林澈 · 首次太空旅行', c: '#284ffd', on: () => true },
  { o: () => fa.g, up: 0.86, t: '周岚 · 旅伴', c: '#00a7fa', on: () => step >= 3 },
  { o: () => fb.g, up: -0.32, t: '陈远 · 旅伴', c: '#6552ff', on: () => step >= 3 },
  { o: () => holder, up: S * 1.04, t: 'Orbit 01 · 轨道合奏盘', c: '#12192b', on: () => step === 0 || step === 5 },
];
LBL.forEach(l => { const d = document.createElement('div'); d.className = 'cpt'; d.textContent = l.t; d.style.setProperty('--c', l.c); $('cPoints').appendChild(d); l.el = d; });

/* ---------- 进入与离开 ---------- */
let saved = null;
window.cabinEnter = () => {
  saved = { tm: renderer.toneMapping, ex: renderer.toneMappingExposure };
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  holder.add(body); body.rotation.set(0, 0, 0); body.position.set(0, 0, 0); camera = ccam; handSet.visible = false; shadows.forEach(o => o.visible = false);
  state.playing = true; snap = 2; go(0); syncUI();
};
window.cabinExit = () => {
  scene.add(body); camera = herCam; if (saved) { renderer.toneMapping = saved.tm; renderer.toneMappingExposure = saved.ex; }
  setAuto(false); state.tracks.fill(true);
};

/* ---------- 每帧 ---------- */
let tAll = 0;
window.cabinFrame = (time, dt) => {
  tAll += dt; stepT += dt; if (auto && stepT > 9) go(step + 1);
  const k = snap > 0 ? 1 : 1 - Math.pow(0.02, dt); if (snap > 0) snap--;
  const wide = W > 1060; ccam.aspect = W / H; if (wide) ccam.setViewOffset(W, H, -Math.round(W * 0.13), 0, W, H); else ccam.setViewOffset(W, H, 0, Math.round(H * 0.16), W, H);
  ccam.fov = wide ? 40 : 52; ccam.updateProjectionMatrix();
  goal.yaw = clamp(goal.yaw, -0.42, 0.42); goal.pitch = clamp(goal.pitch, -0.2, 0.3); goal.zoom = clamp(goal.zoom, 0.8, 1.7);
  cs.th = lerp(cs.th, -goal.yaw, k); cs.r = lerp(cs.r, cg.r / goal.zoom, k); cs.tx = lerp(cs.tx, cg.tx, k); cs.ty = lerp(cs.ty, cg.ty, k);
  const tx = C.x + cs.tx, ty = C.y + cs.ty + 0.12;
  ccam.position.set(tx + cs.r * Math.sin(cs.th), ty + 0.32 + goal.pitch * 1.6, C.z + cs.r * Math.cos(cs.th)); ccam.lookAt(tx, ty, C.z); ccam.updateMatrixWorld();
  plate.rotation.y = -0.06 + cs.th * 0.5; // 背景随视角轻微平移，保留一点纵深感

  body.updateMatrixWorld(true);
  [['me', me], ['fa', fa], ['fb', fb]].forEach(([n, f], idx) => {
    const p = POSE[n][step], bob = REDUCED ? 0 : Math.sin(tAll * 0.9 + idx * 2) * 0.03;
    f.g.position.x = lerp(f.g.position.x, p[0], k); f.g.position.y = lerp(f.g.position.y, HIP + p[1] + bob, k); f.g.position.z = lerp(f.g.position.z, p[2], k);
    f.g.rotation.order = 'YXZ'; f.g.rotation.y = lerp(f.g.rotation.y, Math.atan2(C.x - f.g.position.x, C.z + 0.3 - f.g.position.z), k);
    f.g.rotation.z = lerp(f.g.rotation.z, p[3], k); f.g.rotation.x = 0.05;
    f.sh.position.x = f.g.position.x; f.sh.position.z = f.g.position.z; f.sh.material.opacity = clamp(1.1 - (f.g.position.y - HIP) * 0.7, 0.25, 1);
    f.arm[0] = lerp(f.arm[0], p[4], k); f.arm[1] = lerp(f.arm[1], p[5], k);
    if (!f.ready) return;
    f.g.updateMatrixWorld(true); basis(f); floatLegs(f, tAll, idx);
    const list = data[ROLE[n]]; let hot = list[n === 'me' ? 3 : 2]; for (const it of list) if (it.amt > hot.amt + 0.05) hot = it;
    const rest = list[n === 'me' ? 1 : n === 'fa' ? 4 : 5], tap = flashes[ROLE[n]] * 0.05;
    let tR = v3.copy(hot.pos); tR.z = 0.2 - tap; if (n === 'me' && step === 1) tR.set(-0.93, -0.36, 0.1); if (n === 'me' && step === 2) tR.set(0.02, 0, 0.2);
    f.aim[1].lerp(body.localToWorld(tR), f.aim[1].lengthSq() ? 1 - Math.pow(0.001, dt) : 1); aimArm(f, 'R', f.arm[1], f.aim[1]);
    f.aim[0].lerp(body.localToWorld(v3.copy(rest.pos).setZ(0.22)), f.aim[0].lengthSq() ? 1 - Math.pow(0.001, dt) : 1); aimArm(f, 'L', f.arm[0], f.aim[0]);
  });

  /* 辅助演奏：提前亮起下一枚琴键 */
  let next = -1; if (step === 3) { const now = Math.floor(elapsed / beat); for (let j = 1; j <= 8; j++) { const kk = score[0][(now + j) % 64]; if (kk !== -1) { next = kk; break; } } }
  guide.material.opacity = next >= 0 ? 0.55 + Math.sin(tAll * 9) * 0.2 : 0; if (next >= 0) { const it = data[0][next]; guide.position.copy(it.pos).setZ(0.2); it.amt = Math.max(it.amt, 0.3); }
  recGlow.material.opacity = step === 2 ? 0.3 + Math.sin(tAll * 4) * 0.12 : recGlow.material.opacity * 0.9;
  const sOn = step === 2 ? 1 : 0; cosmic.pts.material.opacity = lerp(cosmic.pts.material.opacity, sOn * 0.9, k); heart.pts.material.opacity = lerp(heart.pts.material.opacity, sOn, k);
  if (cosmic.pts.material.opacity > 0.01) { updStream(cosmic, WIN, C, tAll * 0.13, 1.0); updStream(heart, me.bones.RightForeArm ? me.bones.RightForeArm.getWorldPosition(p1) : me.g.position, C, tAll * 0.5, 0.05); }

  renderer.render(cscene, ccam);
  if (showLbl) LBL.forEach(l => {
    if (!l.on()) { l.el.hidden = true; return; }
    l.o().getWorldPosition(v3); v3.y += l.up; v3.project(ccam);
    const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H;
    l.el.hidden = !(v3.z < 1 && x > W * 0.34 && x < W - 70 && y > 118 && y < H - 130); l.el.style.left = x + 'px'; l.el.style.top = y + 'px';
  });
};
setAuto(false);
window.cabinDebug = { go, ccam, me, fa, fb, POSE, holder, plate, cs, cg };
})();
