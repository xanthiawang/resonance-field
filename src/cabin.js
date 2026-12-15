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
    mods: [0, 1], note: ['假设', '声音和光点足以让路过的旅客停下。'], tr: [1, 1, 1], cam: [4.2, 0.12, -0.25, 0.12] },
  { key: '接触产品', lead: '他靠近合奏盘，环屏亮起一圈引导。',
    user: '漂到盘边，一只手搭上盘缘稳住身体。', prod: '光点沿环屏走到他手边，提示从哪一枚琴键开始。', serv: '服务人员在一旁，可以示范，也可以不打扰。',
    mods: [2], note: ['假设', '不看文字也能明白从哪里开始。'], tr: [1, 0, 0], cam: [3.5, 0.14, -0.1, 0.2] },
  { key: '采样', lead: '合奏盘采两种样，他的心跳，和窗外这一刻的宇宙。',
    user: '先点同意，再把手掌贴住中央唱片约十秒。', prod: '暖色光点从手腕流入，冷色光点从舷窗流入，AI 把两路数据生成一段只属于此刻的旋律。', serv: '心率只在本人同意后使用，默认不离开合奏盘。',
    mods: [0, 1], note: ['待验证', '采宇宙具体采什么数据还没有定，演示里用舷窗流入的光点代指。'], tr: [0, 1, 0], cam: [3.7, -0.18, 0.05, 0.22] },
  { key: '辅助演奏', lead: '琴键依次亮起，告诉他下一个音在哪。',
    user: '跟着亮点一枚一枚按琴键，弹错了旋律也不会停。', prod: '亮点按他的速度放慢或加快，环屏显示进度。', serv: '耳机独立监听，不打扰客厅里的其他住客。',
    mods: [1, 2], note: ['假设', '没学过乐器的人能跟上亮点。'], tr: [1, 0, 0], cam: [3.2, 0.1, -0.12, 0.16] },
  { key: '多人演奏', lead: '两位旅伴加入，三个人共用一张唱片，各奏一个声部。',
    user: '林澈弹琴键，周岚敲鼓垫，陈远滑触条。', prod: '三个声部共用一个节拍，各自的光色不同，能听出谁在弹哪一部分。', serv: '人多时服务人员可以帮忙引导站位，也可以自己加入演奏。',
    mods: [2, 3], note: ['假设', '随时停下不会打断别人的旋律。'], tr: [1, 1, 1], cam: [4.9, 0.02, 0.05, 0.52] },
  { key: '达到和谐', lead: '一曲结束，光慢下来，窗外是地球的弧线。',
    user: '把这段录音存下来，带着去观景。', prod: '作品按时间和参与者保存，可以导出成旅行纪念。', serv: '酒店把录音放进旅客的行程相册，经同意后也可以在大厅播放。',
    mods: [0], note: ['待验证', '这段体验对情绪的作用需要测试。'], tr: [0, 0, 0], cam: [5.2, -0.06, 0.05, 0.52] }, // 曲终：三个声部都停
];

/* ---------- 场景 ---------- */
const LIFT = 0.45; // 舱里的合奏盘装在加长的立柱上，比原模型高 0.45 m，最低的键人漂着也够得着，和步骤视频里的高度一致
const S = 0.56, C = V(0, LIFT, -2.2), FLOOR = C.y - LIFT - 1.32 * S, EYE = FLOOR + 1.5;
const cscene = new T.Scene(), ccam = new T.PerspectiveCamera(40, 1, 0.05, 80), herCam = camera;
cscene.add(new T.HemisphereLight(0xf4f7ff, 0x8a8f9c, 0.95));
const k1 = new T.DirectionalLight(0xfff4e6, 1.5); k1.position.set(-2, 3.2, 3); cscene.add(k1);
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
const guide = spr(0x9db8ff, 0.2); holder.add(guide);
const recGlow = spr(0xffb347, 1.1); recGlow.position.z = 0.14; holder.add(recGlow);

/* ---------- 人物 ---------- */
const loader = new T.GLTFLoader(); let loaded = 0;
function figure(key) {
  const g = new T.Group(); cscene.add(g); const f = { g, bones: {}, rest: {}, arm: [0, 0], aim: [V(), V()], ready: false, sh: shadow(1.4) };
  loader.parse(b64buf(CABIN[key]), '', gl => {
    const m = gl.scene; m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.envMapIntensity = 0.45; o.material.metalness = 0; o.material.roughness = 1; if (o.material.map) o.material.map.anisotropy = 8; } } if (o.isBone) { f.bones[o.name] = o; f.rest[o.name] = o.quaternion.clone(); } });
    g.add(m); m.updateMatrixWorld(true);
    const hd = V(), ft = V(), hp = V(); f.bones.head_end.getWorldPosition(hd); f.bones.LeftToeBase.getWorldPosition(ft);
    m.scale.multiplyScalar(1.68 / Math.max(1e-4, hd.distanceTo(ft))); m.updateMatrixWorld(true);
    f.bones.Hips.getWorldPosition(hp); g.worldToLocal(hp); m.position.sub(hp); m.updateMatrixWorld(true);
    f.palm = {}; [['L', 'LeftForeArm', 'LeftHand', 1], ['R', 'RightForeArm', 'RightHand', -1]].forEach(([sd2, fo, ha, sg]) => { // 记录静止姿势下掌心的朝向
      const a = V(), b = V(); f.bones[fo].getWorldPosition(a); f.bones[ha].getWorldPosition(b); const ax = b.sub(a).normalize();
      const n = V(-sg, 0, 0); n.addScaledVector(ax, -n.dot(ax)).normalize(); const q = new T.Quaternion(); f.bones[ha].getWorldQuaternion(q); f.palm[sd2] = n.applyQuaternion(q.invert());
    });
    /* Meshy 动作库的片段：只取骨骼旋转，髋部位置由程序控制 */
    f.mixer = new T.AnimationMixer(m); f.act = {}; f.w = {};
    Object.entries((CABIN.anim || {})[key] || {}).forEach(([nm, a]) => {
      const times = Array.from({ length: a.n }, (_, i) => a.dur * i / (a.n - 1)), tr = [];
      Object.entries(a.tracks).forEach(([bone, vals]) => { if (f.bones[bone]) tr.push(new T.QuaternionKeyframeTrack(bone + '.quaternion', times, vals)); });
      const act = f.mixer.clipAction(new T.AnimationClip(nm, a.dur, tr)); act.play(); act.setEffectiveWeight(0); act.time = Math.random() * a.dur; f.act[nm] = act; f.w[nm] = 0;
    });
    f.ready = true; loaded++;
  }, e => console.error('人物模型解析失败', key, e));
  return f;
}
const me = figure('linche'), fa = figure('zhoulan'), fb = figure('chenyuan');
const HIP = FLOOR + 0.98; // 站立时髋部高度
/* 每步 [x, 髋高偏移, z, 侧倾, 左臂, 右臂] */
const POSE = {
  me: [[-1.75, 0.03, -2.5, 0, 0, 0, null, 0, 0.03], [-0.84, 0.02, -1.93, 0, 1, 1, null, 0, 0.1], [-0.72, 0.0, -1.88, 0, 1, 1, null, 0, 0.1], [-0.8, -0.4, -1.86, 0, 1, 1, null, 0.9, 0.1], [-0.8, -0.4, -1.86, 0, 1, 1, null, 0.9, 0.1], [-0.82, -0.22, -1.8, 0, 1, 1, 1.0, 0.5, 0.05]],
  fa: [null, null, null, [1.75, 0.04, -2.35, 0, 0, 0, -0.9, 0, 0.02], [0.86, 0.03 + LIFT, -1.93, 0, 0, 1, null, 0.03, 0.14], [0.88, 0.04 + LIFT, -1.93, 0, 1, 1, null, 0.03, 0.1]],
  fb: [null, null, null, null, [0.3, 1.13 + LIFT, -1.9, -2.62, 1, 1, Math.PI, 0, 0], [0.3, 1.15 + LIFT, -1.9, -2.58, 1, 1, Math.PI, 0, 0]], // 两位旅伴随盘一起抬高
};
const ENTRY = { me: POSE.me[0], fa: [1.9, 0.03, -2.3, 0, 0, 0, -1.2, 0, 0.03], fb: [0.9, 1.75 + LIFT, -2.3, -2.62, 0, 0, Math.PI, 0, 0] }; // 入场前的位置与朝向
const IDEAL = { me: V(0.3, -0.16, -0.2), fa: V(-0.3, -0.16, -0.2), fb: V(-0.04, -0.4, -0.16) }; // 肩到腕的舒适伸展
const SKIN = { me: 0xe3b392, fa: 0xecc0a0, fb: 0x8a593a }, WHO = ['me', 'fb', 'fa'];
const handFx = hands.map((h, t) => ({ skin: new T.MeshStandardMaterial({ color: SKIN[WHO[t]], roughness: 0.72, metalness: 0, side: T.DoubleSide, envMapIntensity: 0.45 }), ch: h.arm.children.map(o => ({ o, mat: o.material })) }));
function dressHands(on) {
  handFx.forEach(fx => fx.ch.forEach(({ o, mat }, i) => { const hex = mat.color ? mat.color.getHex() : -1, skin = hex === 0xe2e6ef || hex === 0xbfc6d7; o.material = on && skin ? fx.skin : mat; if (i <= 2 || i >= fx.ch.length - 3) o.visible = !on; }));
  hands.forEach(h => h.soft.visible = !on);
}
fb.flipArm = { R: true }; // 陈远倒着漂，右臂伸向盘时和静止姿态几乎反向
const ROLE = { me: 0, fa: 2, fb: 1 }; // 各自负责的声部：琴键、鼓垫、触条
[['me', me], ['fa', fa], ['fb', fb]].forEach(([k, f]) => { const p = ENTRY[k]; f.g.position.set(p[0], HIP + p[1], p[2]); });

const ARM = { L: ['LeftArm', 'LeftForeArm', 'LeftHand'], R: ['RightArm', 'RightForeArm', 'RightHand'] };
const p0 = V(), p1 = V(), d0 = V(), d1 = V(), qa = new T.Quaternion(), qp = new T.Quaternion(), qi = new T.Quaternion(), fw = V(), sd = V(), dd = V(), el = V(), dn = V(), v3 = V();
const qm = new T.Quaternion();
function aimBone(f, name, child, dir, flip) {
  const bn = f.bones[name], ch = f.bones[child]; if (!bn || !ch) return;
  bn.quaternion.copy(f.rest[name]); bn.updateWorldMatrix(true, true); bn.getWorldPosition(p0); ch.getWorldPosition(p1);
  d0.copy(p1).sub(p0).normalize();
  if (flip) { qm.setFromAxisAngle(fw, Math.PI); d0.applyQuaternion(qm); qa.setFromUnitVectors(d0, dir).multiply(qm); } // 从「手臂举过头顶」的姿态起转：倒着漂的人伸向头那边时不必转近 180°，旋转轴不会乱跳
  else qa.setFromUnitVectors(d0, dir);
  bn.parent.getWorldQuaternion(qp); qi.copy(qp).invert();
  bn.quaternion.copy(qi).multiply(qa).multiply(qp).multiply(f.rest[name]);
}
function basis(f) { f.g.getWorldQuaternion(qa); fw.set(0, 0, 1).applyQuaternion(qa); sd.set(1, 0, 0).applyQuaternion(qa); dn.set(0, -1, 0).applyQuaternion(qa); }
const gl = V(), ep = V(), nn = V(), pl = V();
const QC = [0, 1, 2].map(() => new T.Quaternion()), QT = new T.Quaternion();
function reachArm(f, side, amt, target, palmW = 1) { // 两段骨骼求解：肩、肘、腕三点确定后，指尖落在目标上
  const [up, fore, hand] = ARM[side], bu = f.bones[up], bf = f.bones[fore], bh = f.bones[hand]; if (!bu || !bf || !bh) return; const sg = side === 'L' ? 1 : -1;
  const clip = f.act && f.act.float; // 有动作片段时：先按满权重解算，最后按 amt 从片段姿态过渡过去；放手时手臂不会直直伸出去
  if (clip && (!target || amt < 0.01)) return;
  const bs = [bu, bf, bh]; if (clip) bs.forEach((b, i) => QC[i].copy(b.quaternion));
  const w = clip ? 1 : amt;
  bu.quaternion.copy(f.rest[up]); bf.quaternion.copy(f.rest[fore]); bh.quaternion.copy(f.rest[hand]); bu.updateWorldMatrix(true, true);
  bu.getWorldPosition(p0); bf.getWorldPosition(p1); bh.getWorldPosition(gl); const l1 = p0.distanceTo(p1), l2 = p1.distanceTo(gl), HAND = 0.15;
  dd.copy(dn).addScaledVector(fw, 0.1 + (f.swing || 0) * (side === 'R' ? 1 : 0.7)).addScaledVector(sd, 0.06 * sg).normalize();
  if (!target || w < 0.03) { aimBone(f, up, fore, dd); dd.addScaledVector(fw, 0.18).normalize(); aimBone(f, fore, hand, dd); return; } // 放松下垂，小臂略向前
  gl.copy(p0).addScaledVector(dd, (l1 + l2) * 0.97);
  if (target && w > 0.02) { nn.copy(target).sub(p0).normalize(); ep.copy(target).addScaledVector(nn, -HAND); gl.lerp(ep, Math.min(1, w)); }
  nn.copy(gl).sub(p0); const d = clamp(nn.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.004); nn.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  pl.copy(dn).multiplyScalar(0.9).addScaledVector(sd, 0.5 * sg).addScaledVector(fw, 0.05); pl.addScaledVector(nn, -pl.dot(nn)); // 肘部朝下、略朝外
  // 肘部方向每帧只朝算出来的方向转一部分；手臂几乎顺着参考方向伸时算出来的方向不可靠，就几乎不转，沿用上一帧，肘部不会突然翻到另一边
  if (!f.pole) f.pole = { L: V(), R: V() }; const pv = f.pole[side], pq = clamp((pl.length() - 0.05) / 0.25, 0, 1); pl.normalize();
  if (pv.lengthSq() > 0.5) { pv.addScaledVector(nn, -pv.dot(nn)); if (pv.lengthSq() > 1e-4) { pv.normalize(); pl.lerp(pv, 1 - pq * (1 - Math.pow(0.0005, f.dt ?? 0.033))).normalize(); } }
  pv.copy(pl);
  ep.copy(p0).addScaledVector(nn, a).addScaledVector(pl, h);
  d1.copy(ep).sub(p0).normalize(); aimBone(f, up, fore, d1, f.flipArm && f.flipArm[side]);
  bf.updateWorldMatrix(true, true); bf.getWorldPosition(p0);
  d1.copy(target && w > 0.5 ? target : gl).sub(p0).normalize(); aimBone(f, fore, hand, d1);
  if (target && w > 0.5 && f.palm && palmW > 0.01) { // 绕小臂转动手腕，让掌心朝向盘面
    bh.updateWorldMatrix(true, false); bh.getWorldQuaternion(qa); nn.copy(f.palm[side]).applyQuaternion(qa); nn.addScaledVector(d1, -nn.dot(d1)).normalize();
    pl.set(0, 0, -1).addScaledVector(d1, d1.z).normalize(); // 盘面朝 +z，掌心朝 -z
    let ang = clamp(Math.atan2(ep.crossVectors(nn, pl).dot(d1), nn.dot(pl)), -2.2, 2.2); if (!f.pa) f.pa = {};
    if (f.pa[side] != null) { const st = 10 * (f.dt ?? 0.033); ang = f.pa[side] + clamp(ang - f.pa[side], -st, st); } f.pa[side] = ang; // 手腕转角每秒最多转 10 弧度，需要的角度跨过正负 180° 时手腕平滑转过去，不会一帧翻面
    ang = ang * Math.min(1, (w - 0.5) * 2) * palmW;
    qp.setFromAxisAngle(d1, ang); qa.premultiply(qp); bh.parent.getWorldQuaternion(qi); bh.quaternion.copy(qi.invert().multiply(qa));
  }
  if (clip && amt < 1) bs.forEach((b, i) => { QT.copy(b.quaternion); b.quaternion.slerpQuaternions(QC[i], QT, Math.max(0, amt)); });
}
function floatLegs(f, t, idx, c, tr) { // c 下蹲程度，tr 移动时腿向后拖的程度
  const w = REDUCED ? 0 : Math.sin(t * 0.7 + idx * 1.7) * 0.03 + Math.sin(t * 0.29 + idx) * 0.02;
  [['Left', 1, 0.04, 0.1], ['Right', -1, -0.04, 0.22]].forEach(([Sd, sg, a, b]) => {
    dd.copy(dn).addScaledVector(fw, a + w * sg + c * 0.9 - tr * 0.5).addScaledVector(sd, 0.04 * sg).normalize(); aimBone(f, Sd + 'UpLeg', Sd + 'Leg', dd);
    dd.copy(dn).addScaledVector(fw, -(b + w + c * 1.0 + tr * 0.8)).normalize(); aimBone(f, Sd + 'Leg', Sd + 'Foot', dd);
    dd.copy(fw).addScaledVector(dn, 0.85 + tr).addScaledVector(sd, 0.12 * sg).normalize(); aimBone(f, Sd + 'Foot', Sd + 'ToeBase', dd);
  });
}
const depth = o => { let n = 0; while (o.parent) { o = o.parent; n++; } return n; };
function spine(f, lean, side) { // 脊柱分两段弯：前倾与左右摆
  if (!f.chain) f.chain = ['Spine', 'Spine01', 'Spine02'].filter(k => f.bones[k]).sort((a, b) => depth(f.bones[a]) - depth(f.bones[b])).concat('neck');
  const c = f.chain; if (c.length < 4) return;
  dd.copy(dn).negate().addScaledVector(fw, lean * 0.5).addScaledVector(sd, side * 0.5).normalize(); aimBone(f, c[1], c[2], dd);
  dd.copy(dn).negate().addScaledVector(fw, lean).addScaledVector(sd, side).normalize(); aimBone(f, c[2], c[3], dd);
}
const QS = [0, 1, 2, 3, 4].map(() => new T.Quaternion());
function upright(f, lean, side, wt = 1) { // 躯干挺直、略前倾，盖过漂浮片段的弯腰；wt 从 0 到 1 时逐渐过渡，不突然挺直
  if (!f.chain) spine(f, 0, 0); const c = f.chain; if (c.length < 4) return;
  const bs = [c[0], c[1], c[2], c[3], 'Head'].map(n => f.bones[n]); bs.forEach((b, i) => b && QS[i].copy(b.quaternion));
  [[c[0], c[1], 0.35], [c[1], c[2], 0.7], [c[2], c[3], 1]].forEach(([a, b, w]) => { dd.copy(dn).negate().addScaledVector(fw, lean * w).addScaledVector(sd, side * w).normalize(); aimBone(f, a, b, dd); });
  if (f.bones.Head) { dd.copy(dn).negate().addScaledVector(fw, lean * 1.3).normalize(); aimBone(f, c[3], 'Head', dd); }
  if (wt < 1) bs.forEach((b, i) => b && b.quaternion.slerpQuaternions(QS[i], b.quaternion.clone(), wt));
}
function headLook(f, target, amt) { // 头转向注视点，角度有上限
  const bn = f.bones.Head; if (!bn) return; bn.quaternion.copy(f.rest.Head); bn.updateWorldMatrix(true, false); bn.getWorldPosition(p0);
  d1.copy(target).sub(p0).normalize(); if (d1.dot(fw) < 0.25) d1.lerp(fw, 0.6).normalize(); d1.lerp(fw, 1 - amt).normalize();
  qa.setFromUnitVectors(fw, d1); bn.parent.getWorldQuaternion(qp); qi.copy(qp).invert(); bn.quaternion.copy(qi).multiply(qa).multiply(qp).multiply(f.rest.Head);
}
const tw1 = V(), tw2 = V(), tw3 = V(), lk = V();
/* 林澈弹每个旋律键时身体相对站位的平移 dx dy dz、收腿程度、整体前倾、腿向后飘的程度、转身角度、侧倾角度；用脚本在真实骨骼上测出来，保证够得着、不穿盘、不穿地 */
const KEYPOSE = [ // 0 号键（左上）到 8 号键（正下方）之间线性过渡：越往下，身体越低、越前倾、越转向盘底，旋律上下走时动作连贯
  [0.026, 0.252, 0.334, 0.804, 0.079, 0.087, 0.079, -0.25],
  [0.023, 0.216, 0.353, 0.785, 0.114, 0.168, 0.143, -0.237],
  [0.019, 0.181, 0.323, 0.766, 0.149, 0.249, 0.208, -0.223],
  [0.016, 0.145, 0.262, 0.748, 0.184, 0.329, 0.272, -0.21],
  [0.012, 0.11, 0.202, 0.729, 0.219, 0.41, 0.336, -0.197],
  [0.009, 0.074, 0.162, 0.71, 0.254, 0.491, 0.401, -0.183],
  [0.005, 0.039, 0.131, 0.692, 0.289, 0.572, 0.465, -0.17],
  [0.002, 0.003, 0.111, 0.673, 0.324, 0.652, 0.53, -0.157],
  [-0.001, -0.032, 0.041, 0.654, 0.358, 0.733, 0.594, -0.143]];
const ZONE = 3; // 左手弹 0–3 号键，右手弹 4–8 号键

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
const STEP_SEC = 2; // 自动播放时每一步停留的秒数
const cs = { r: 3.9, th: 0.22, tx: 0.1, ty: -0.1 }, cg = { r: 3.9, tx: 0.1, ty: -0.1 };
const bar = $('cSteps');
/* Runway 生成的六段情景视频；关掉后回到可旋转的 3D 舱内 */
const VSRC = CABIN.vids || [], VURL = []; // 用到哪一段才解码哪一段
const vurl = k => VURL[k] || (VURL[k] = URL.createObjectURL(new Blob([b64buf(VSRC[k])], { type: 'video/mp4' })));
const vid = $('cVid'), vTap = $('cVidTap'); let vidOn = VSRC.length === 6;
if (!vidOn) $('cView').hidden = true;
function playVid() { vTap.hidden = true; const src = vid.src, p = vid.play(); if (p) p.catch(() => { if (vidOn && state.mode === 'cabin' && vid.src === src) vTap.hidden = false; }); }
function showVid() {
  $('cabin').classList.toggle('vid', vidOn); vid.hidden = !vidOn; $('cLbl').hidden = vidOn; $('cPoints').hidden = vidOn || !showLbl;
  $('cView').setAttribute('aria-pressed', vidOn);
  vCap.hidden = true;
  if (!vidOn) { vid.pause(); vTap.hidden = true; return; }
  if (vid.dataset.s !== String(step)) { vid.src = vurl(step); vid.dataset.s = step; }
  vid.loop = false; vid.currentTime = 0; playVid(); // 每段 2 秒只放一遍，停在最后一帧；再点这一步会重放
}
vid.onended = () => { if (auto && vidOn) go(step + 1); };
/* 第 6 步：视频放到 1 秒（他看着手环）时补一行保存提示，视频里只有进度条、没有对勾 */
const vCap = $('cVidCap');
vid.ontimeupdate = () => { vCap.hidden = !(vidOn && step === 5 && vid.currentTime > 1); };
vid.onerror = () => { if (!vidOn) return; vidOn = false; showVid(); toast('情景视频无法播放，已切换到 3D 舱内'); };
vTap.onclick = playVid;
$('cView').onclick = () => { vidOn = !vidOn; stepT = 0; showVid(); };
let scoreWas = false, vidWas = false;
addEventListener('visibilitychange', () => { // 捕获阶段，先于原页面暂停伴奏的处理
  if (state.mode !== 'cabin') return;
  if (document.hidden) { scoreWas = state.playing; vidWas = vidOn && !vid.paused && !vid.ended; if (vidOn) vid.pause(); }
  else { if (scoreWas && !state.playing) playToggle(); if (vidOn && vidWas) playVid(); } // 只恢复原来在放的视频，已停在末帧的不重播
}, true);
STEPS.forEach((s, i) => { const b = document.createElement('button'); b.innerHTML = `<b>${i + 1}</b>${s.key}`; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { setAuto(false); go(i); }; bar.appendChild(b); });
function go(i) {
  step = (i + 6) % 6; stepT = 0; const s = STEPS[step];
  [...bar.children].forEach((b, k) => { b.setAttribute('aria-pressed', k === step); if (k === step) bar.scrollLeft = b.offsetLeft - bar.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2; });
  $('cTitle').textContent = s.key; $('cNum').textContent = '0' + (step + 1); $('cLead').textContent = s.lead;
  $('cUser').textContent = s.user; $('cProd').textContent = s.prod; $('cServ').textContent = s.serv;
  $('cNote').innerHTML = `<span class="cchip">${s.note[0]}</span>${s.note[1]}`;
  $('cMods').innerHTML = MODS.map((m, k) => `<span class="${s.mods.includes(k) ? 'on' : ''}">${m}</span>`).join('');
  $('cSeek').firstElementChild.style.transform = `scaleX(${(step + 1) / 6})`;
  s.tr.forEach((v, t) => state.tracks[t] = !!v);
  cg.r = s.cam[0]; cg.tx = s.cam[2]; cg.ty = s.cam[3]; Object.assign(goal, { yaw: -s.cam[1], pitch: 0, zoom: 1 }); state.spin = false;
  showVid();
}
function setAuto(v) { auto = v; $('cPlay').innerHTML = icon(v ? 'pause' : 'play'); $('cPlay').setAttribute('aria-label', v ? '暂停自动播放' : '自动播放六步'); $('cPlay').title = v ? '暂停自动播放' : '自动播放六步'; }
$('cPlay').onclick = () => { setAuto(!auto); if (auto) { stepT = 0; toast(vidOn ? '每段视频播完切到下一步' : '每 ' + STEP_SEC + ' 秒切到下一步'); if (vidOn) { vid.currentTime = 0; playVid(); }; } };
$('cLbl').onclick = () => { showLbl = !showLbl; $('cLbl').setAttribute('aria-pressed', showLbl); $('cPoints').hidden = !showLbl; };
addEventListener('keydown', e => { if (state.mode !== 'cabin' || e.target.closest('dialog')) return; if (e.key === 'ArrowRight') { setAuto(false); go(step + 1); } if (e.key === 'ArrowLeft') { setAuto(false); go(step - 1); } });
document.querySelectorAll('[data-sheet]').forEach(b => b.onclick = () => $(b.dataset.sheet).showModal());
document.querySelectorAll('dialog.sheet').forEach(d => { d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.querySelector('.x').onclick = () => d.close(); });

const LBL = [ // 锚在头部骨骼上，off 是世界坐标里的偏移
  { f: me, off: [-0.02, 0.3], offDive: [-0.28, 0.22], from: 3, t: '林澈 · 首次太空旅行', c: '#284ffd', on: () => true }, // 演奏时标签移到头的左边，不压在盘上
  { f: fa, off: [0.12, 0.3], t: '周岚 · 旅伴', c: '#00a7fa', on: () => step >= 3 },
  { f: fb, off: [-0.5, 0.3], offDive: [-0.62, 0.36], t: '陈远 · 旅伴', c: '#6552ff', on: () => step >= 4 },
  { o: holder, off: [0, S * 1.04], t: 'Orbit 01 · 轨道合奏盘', c: '#12192b', on: () => step === 0 || step === 5 && false },
];
LBL.forEach(l => { const d = document.createElement('div'); d.className = 'cpt'; d.textContent = l.t; d.style.setProperty('--c', l.c); $('cPoints').appendChild(d); l.el = d; });

/* ---------- 进入与离开 ---------- */
let saved = null, stand = null;
function standLift(on) { // 盘抬高后：立柱往下拉长，底座和螺丝留在地上；离开太空舱时还原，组员页面里的模型不变
  if (!stand) {
    stand = []; body.updateMatrixWorld(true); const inv = body.matrixWorld.clone().invert(), bb = new T.Box3();
    body.traverse(o => {
      if (!o.isMesh) return; o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      const kind = bb.max.y < -1.25 ? 'base' : bb.max.y < -0.95 && bb.min.y < -1.25 && bb.max.x - bb.min.x < 0.1 ? 'post' : null;
      if (kind) { const ws = V(); o.parent.getWorldScale(ws); const bs = V(); body.getWorldScale(bs); stand.push({ o, kind, y: o.position.y, sy: o.scale.y, k: bs.y / ws.y, h: bb.max.y - bb.min.y }); }
    });
  }
  const L = LIFT / S;
  stand.forEach(s => {
    if (!on) { s.o.position.y = s.y; s.o.scale.y = s.sy; return; }
    if (s.kind === 'base') s.o.position.y = s.y - L * s.k;
    else { s.o.scale.y = s.sy * (s.h + L) / s.h; s.o.position.y = s.y - L * s.k / 2; }
  });
}
window.cabinEnter = () => {
  saved = { tm: renderer.toneMapping, ex: renderer.toneMappingExposure };
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  dressHands(true); holder.add(body); body.rotation.set(0, 0, 0); body.position.set(0, 0, 0); standLift(true); camera = ccam; handSet.visible = false; shadows.forEach(o => o.visible = false);
  state.playing = true; snap = 2; go(0); syncUI();
};
window.cabinExit = () => {
  dressHands(false); [me, fa, fb].forEach(f => ['LeftHand', 'RightHand'].forEach(b => f.bones[b] && f.bones[b].scale.setScalar(1)));
  standLift(false); scene.add(body); camera = herCam; if (saved) { renderer.toneMapping = saved.tm; renderer.toneMappingExposure = saved.ex; }
  setAuto(false); vid.pause(); vTap.hidden = true; state.tracks.fill(true);
};

/* ---------- 每帧 ---------- */
let tAll = 0;
const NW0 = [0, 1], NARROW = [[-0.75, 1.25], [-0.2, 1], [0, 1], [-0.2, 1], [0, 1], [0, 1]]; // 竖屏时镜头左移（第 1 步再拉远一些），站在左边的林澈不出画
window.cabinFrame = (time, dt) => {
  tAll += dt; stepT += dt;
  if (vidOn && (vid.paused || !vTap.hidden)) stepT = Math.min(stepT, 0.5); // 等用户点按时不计时
  if (auto && (vidOn ? stepT > (vid.duration || 5) + 2.5 : stepT > STEP_SEC)) go(step + 1); // 视频卡住时也照样往下走
  if (vidOn) { snap = 2; return; } // 视频模式下 3D 被磨砂层盖住，不再计算和绘制
  const k = snap > 0 ? 1 : 1 - Math.pow(0.02, dt); if (snap > 0) snap--;
  const wide = W > 1060; ccam.aspect = W / H; if (wide) ccam.setViewOffset(W, H, -Math.round(W * 0.13), 0, W, H); else ccam.setViewOffset(W, H, 0, Math.round(H * 0.16), W, H);
  ccam.fov = wide ? 40 : 52; ccam.updateProjectionMatrix();
  goal.yaw = clamp(goal.yaw, -0.42, 0.42); goal.pitch = clamp(goal.pitch, -0.2, 0.3); goal.zoom = clamp(goal.zoom, 0.8, 1.7);
  cs.th = lerp(cs.th, -goal.yaw, k); const nw = wide || H <= W ? NW0 : NARROW[step]; cs.r = lerp(cs.r, cg.r * nw[1] / goal.zoom, k); cs.tx = lerp(cs.tx, cg.tx + nw[0], k); cs.ty = lerp(cs.ty, cg.ty, k);
  const tx = C.x + cs.tx, ty = C.y - LIFT * 0.5 + cs.ty + 0.12;
  ccam.position.set(tx + cs.r * Math.sin(cs.th), ty + 0.32 + goal.pitch * 1.6, C.z + cs.r * Math.cos(cs.th)); ccam.lookAt(tx, ty, C.z); ccam.updateMatrixWorld();
  plate.rotation.y = -0.06 + cs.th * 0.5; // 背景随视角轻微平移，保留一点纵深感

  body.updateMatrixWorld(true);
  let next = -1; if (step === 3) { const now = Math.floor(elapsed / beat); for (let j = 1; j <= 8; j++) { const kk = score[0][(now + j) % 64]; if (kk !== -1) { next = kk; break; } } }
  handSet.visible = false; // 组员的手不再用，人物都用自己的手
  const d = Math.min(dt, 0.05), drift = REDUCED ? 0 : 1, groove = Math.sin(elapsed / (beat * 8) * Math.PI * 2);
  [['me', me], ['fa', fa], ['fb', fb]].forEach(([n, f], idx) => {
    const p = POSE[n][step]; f.g.visible = !!p; f.sh.visible = !!p;
    if (!f.vel) { f.vel = V(); f.pos = f.g.position.clone(); f.look = V(); f.tgt = [null, null]; }
    if (!p || k === 1) { f.pa = null; f.pole = null; } // 隐藏或重新入舱后，手腕转角和肘部方向重新算起
    if (!p) { f.follow = null; hands[ROLE[n]].root.visible = false; const q = ENTRY[n]; f.pos.set(q[0], HIP + q[1], q[2]); f.vel.set(0, 0, 0); f.g.position.copy(f.pos); f.g.rotation.order = 'YXZ'; f.g.rotation.set(q[8], q[6], q[3]); f.arm[0] = f.arm[1] = -1; f.aim[0].set(0, 0, 0); f.aim[1].set(0, 0, 0); f.look.set(0, 0, 0); f.tgt = [null, null]; return; }
    const inv = Math.abs(p[3]) > 1, me1 = n === 'me';
    const solo = me1 && step >= 3 && !!state.tracks[0]; // 林澈弹旋律：直身、收腿、整体前探，不弯腰
    const upr = solo || (me1 && (step === 1 || step === 2 || step === 5)); // 扶盘缘、按唱片、曲终看手环时也保持躯干挺直
    /* 位置：弹簧驱动，有加减速和轻微回弹 */
    const K = solo ? 40 : me1 ? 26 : 15, Cd = solo ? 11 : me1 ? 8.5 : 6.2; v3.set(p[0], HIP + p[1], p[2]);
    if (solo && f.kp) { v3.x += f.kp[0]; v3.y += f.kp[1]; v3.z += f.kp[2]; v3.y = Math.max(v3.y, FLOOR + 0.3); v3.z = Math.max(v3.z, C.z + 0.2); }
    if (f.follow) { // 身体跟着演奏的手漂过去，手臂始终够得着
      v3.lerp(f.follow, 0.9); if (me1) v3.x = Math.min(v3.x, C.x - (solo ? 0.45 : 0.6)); if (n === 'fa') v3.x = Math.max(v3.x, C.x + 0.55);
      v3.y = Math.max(v3.y, FLOOR + (solo ? 0.42 : 0.5)); if (!inv) v3.z = Math.max(v3.z, C.z + (solo ? 0.2 : 0.22));
    }
    if (k === 1) { f.pos.copy(v3); f.vel.set(0, 0, 0); } else { f.vel.addScaledVector(v3.sub(f.pos), K * d).multiplyScalar(Math.max(0, 1 - Cd * d)); f.pos.addScaledVector(f.vel, d); }
    f.g.position.copy(f.pos); f.g.position.y += (Math.sin(tAll * 0.9 + idx * 2) * 0.022 + Math.sin(tAll * 0.37 + idx) * 0.018) * drift; f.g.position.x += Math.sin(tAll * 0.43 + idx * 1.3) * 0.012 * drift;
    basis(f); const vf = f.vel.dot(fw), vs = f.vel.dot(sd);
    const pulse = flashes[ROLE[n]] || 0, playing = step >= 3 && p[5] > 0.5;
    /* 朝向：随速度前倾侧倾，失重中缓慢漂转，击键时身体轻点 */
    f.g.rotation.order = 'YXZ'; const yaw = (p[6] == null ? (solo ? Math.atan2(C.x - p[0], C.z + 0.12 - p[2]) + (f.kp ? f.kp[6] : 0) : Math.atan2(C.x - f.pos.x, C.z + 0.12 - f.pos.z)) : p[6]) + Math.sin(tAll * 0.31 + idx) * 0.04 * drift;
    const kr = solo && k < 1 ? 1 - Math.pow(0.003, d) : k; // 弹奏时转身、前倾跟得更紧
    f.g.rotation.y = lerp(f.g.rotation.y, yaw, kr);
    f.g.rotation.z = lerp(f.g.rotation.z, p[3] + (solo && f.kp ? f.kp[7] : 0) + Math.sin(tAll * 0.45 + idx * 2) * 0.035 * drift - (inv ? 0 : clamp(vs * 0.3, -0.25, 0.25)), kr);
    const pitch = upr ? (solo ? 0.1 : p[8]) + (solo && f.kp ? f.kp[4] : 0) + clamp(vf * 0.15, -0.1, 0.12) + (playing ? pulse * 0.03 : 0)
      : p[8] - (f.w && f.w.float ? f.w.float * (inv ? 0.25 : 0.5) : 0) + (inv ? 0 : clamp(vf * 0.3, -0.2, 0.26)) + (playing ? pulse * 0.03 : 0);
    f.g.rotation.x = lerp(f.g.rotation.x, pitch, kr);
    f.sh.position.x = f.g.position.x; f.sh.position.z = f.g.position.z; f.sh.material.opacity = clamp(1.1 - (f.g.position.y - HIP) * 0.9, 0.2, 1);
    if (f.arm[0] < 0) { f.arm[0] = p[4]; f.arm[1] = p[5]; } // 刚出场的人直接用这一步的手臂姿态，不从漂浮动作慢慢混过来（倒着漂的人混合时手臂会翻转）
    f.arm[0] = lerp(f.arm[0], p[4], k); f.arm[1] = lerp(f.arm[1], p[5], k); f.crouch = lerp(f.crouch || 0, p[7], k);
    if (!f.ready) return;
    const clip = f.act && f.act.float ? (me1 && step === 0 && f.act.listen ? 'listen' : n === 'fa' && step === 3 && f.act.wave ? 'wave' : 'float') : null;
    if (clip) { for (const nm in f.act) { f.w[nm] = k === 1 ? +(nm === clip) : lerp(f.w[nm], +(nm === clip), 1 - Math.pow(0.03, d)); f.act[nm].setEffectiveWeight(f.w[nm]); } f.mixer.update(REDUCED ? 0 : d); }
    f.g.updateMatrixWorld(true); basis(f);
    f.swing = (Math.sin(tAll * 1.1 + idx) * 0.05 - clamp(vf * 0.35, -0.3, 0.3)) * drift + (me1 && step === 0 ? flashes[0] * 0.12 : 0);
    floatLegs(f, tAll, idx, (solo ? (f.kp ? f.kp[3] : 0.9) + Math.sin(tAll * 0.5) * 0.05 : clip ? 0.05 : f.crouch) + (playing ? pulse * 0.03 : 0), inv ? Math.sin(tAll * 0.6) * 0.08 : solo && f.kp ? f.kp[5] + clamp(vf * 0.2, -0.15, 0.3) : clamp(vf * 0.45, -0.15, 0.4));
    if (solo) { // 收腿后脚不能穿地：量一下最低的脚，必要时整个人往上浮
      f.g.updateMatrixWorld(true); let low = 1e9; ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'].forEach(b => { if (f.bones[b]) { f.bones[b].getWorldPosition(v3); low = Math.min(low, v3.y); } });
      const lift = FLOOR + 0.05 - low; if (lift > 0) { f.g.position.y += lift; f.pos.y += lift; f.g.updateMatrixWorld(true); }
    }
    f.uw = lerp(f.uw || 0, upr ? 1 : 0, k === 1 ? 1 : 1 - Math.pow(0.002, d));
    if (!clip) spine(f, (playing ? 0.02 + pulse * 0.06 : 0.0) + Math.sin(tAll * 1.6 + idx) * 0.012 * drift, groove * (playing || step === 0 ? 0.04 : 0.012) * drift);
    else if (f.uw > 0.01) upright(f, 0.1 + pulse * 0.05 + Math.sin(tAll * 1.6 + idx) * 0.01 * drift, groove * 0.03 * drift, f.uw);
    /* 双手：每人用自己的手弹自己的声部，手和手臂不分开。正在按的手按住约三分之一拍再走，下一个音若归另一只手，它提前过去等着 */
    const play = !!state.tracks[ROLE[n]] && (me1 ? step >= 3 : step >= 4);
    const list = data[ROLE[n]], lim = me1 ? (play ? 9 : 5) : list.length;
    if (!f.tgt[0]) { f.tgt = [list[me1 ? 0 : n === 'fa' ? 3 : 1], list[me1 ? 2 : n === 'fa' ? 1 : 3]]; f.want = null; }
    let want = null, cur = null, wantJ = 0;
    const now = Math.floor(elapsed / beat), frac = elapsed / beat - now, half = frac > 0.35;
    if (play) {
      const part = score[ROLE[n]], k0 = part[now % 64]; if (k0 >= 0 && k0 < lim) cur = list[k0];
      for (let j = 1; j <= 8; j++) { const kk = part[(now + j) % 64]; if (kk >= 0 && kk < lim) { want = list[kk]; wantJ = j; break; } }
    } else for (let j = 0; j < lim; j++) if (list[j].amt > 0.6 && (!want || list[j].amt > want.amt)) want = list[j];
    if (me1 && step === 3 && next >= 0 && next < lim) want = list[next];
    const near = it => { body.localToWorld(tw1.copy(it.pos)); const dL = f.arm[0] > 0.5 ? f.aim[0].distanceTo(tw1) : 1e9, dR = f.arm[1] > 0.5 ? f.aim[1].distanceTo(tw1) : 1e9; return dL < dR ? 0 : 1; };
    const zone = solo ? ZONE : n === 'fb' && play ? 2 : -1; // 按键号分左右手：林澈 0–3 号键归左手；陈远倒着漂，0–2 号触条（画面右侧）归左手
    const can = j => (j ? p[5] : p[4]) > 0.5; // 这一步里这只手臂有没有启用；没启用的手不接音
    const pick = it => { const h = zone >= 0 ? (list.indexOf(it) <= zone ? 0 : 1) : near(it); return can(h) ? h : 1 - h; };
    const has = (it, j) => f.tgt[j] === it && can(j);
    if (zone >= 0 && !f.zi) { f.tgt = [list[0], list[zone + 1]]; f.zi = true; } // 刚开始演奏：两只手各回自己那一侧，不沿用之前步骤里的目标
    const hold = cur ? (has(cur, 0) ? 0 : has(cur, 1) ? 1 : -1) : -1;
    if (hold >= 0) f.ah = hold; else if (cur) { f.ah = pick(cur); f.tgt[f.ah] = cur; }
    if (want && !has(want, 0) && !has(want, 1)) {
      const h = pick(want);
      if (!(cur && f.tgt[h] === cur && !half)) { f.tgt[h] = want; if (!cur) f.ah = h; }
    }
    if (!cur && want) { const hw = has(want, 0) ? 0 : has(want, 1) ? 1 : -1; if (hw >= 0) f.ah = hw; } // 休止的拍子里，主手是准备下一个音的那只
    if (f.ah == null) f.ah = 1;
    f.want = want;
    hands[ROLE[n]].root.visible = false; f.bones.RightHand.scale.setScalar(1); f.bones.LeftHand.scale.setScalar(1);
    if (!play) { f.follow = null; f.kp = null; f.lastK = null; f.rest2 = null; f.zi = false; }
    if (solo) { // 林澈：身体先停在刚弹的键的姿态，下一个音前三拍开始转向下一个键的姿态，只看键号，不随自身姿态反馈
      const ia = cur ? list.indexOf(cur) : -1, ib = want ? list.indexOf(want) : -1; if (ia >= 0) f.lastK = ia;
      const ka = ia >= 0 ? ia : f.lastK != null ? f.lastK : ib >= 0 ? ib : 0, kb = ib >= 0 ? ib : ka;
      const w = kb === ka ? 0 : clamp((3 - (wantJ - frac)) / 2, 0, 1), A = KEYPOSE[ka], B = KEYPOSE[kb];
      if (!f.kp) f.kp = [0, 0, 0, f.crouch || 0.9, 0, 0, 0, 0];
      for (let i = 0; i < 8; i++) f.kp[i] = lerp(f.kp[i], A[i] + (B[i] - A[i]) * w, k === 1 ? 1 : 1 - Math.pow(0.0005, d));
    }
    f.dt = d; const sp = 1 - Math.pow(solo ? 0.00005 : 0.0004, d), act = f.ah != null && f.arm[f.ah] > 0.5 ? f.ah : 1;
    [[1, 'R'], [0, 'L']].forEach(([j, side]) => {
      const it = f.tgt[j]; tw1.copy(it.pos); tw1.z = 0.125 + (1 - Math.min(1, it.amt * 1.4)) * 0.045;
      if (me1 && step === 1) tw1.set(j ? -0.86 : -0.95, j ? 0.3 : -0.05, 0.125); // 第 2 步：两只手都搭在盘缘上
      // 第 6 步曲终：周岚两只手扶在盘的右侧边缘，陈远两只手搭在盘顶两侧
      if (n === 'fa' && step === 5) { const th = j ? -0.15 : -0.5; tw1.set(Math.cos(th) * 0.93, Math.sin(th) * 0.93, 0.125); }
      if (n === 'fb' && step === 5) { const th = j ? 1.95 : 1.2; tw1.set(Math.cos(th) * 0.93, Math.sin(th) * 0.93, 0.125); }
      // 第 6 步林澈：转身朝向镜头和舷窗，左手腕抬到胸前看手环，右手食指去点手环
      if (me1 && step === 5) {
        f.bones.LeftArm.getWorldPosition(tw1); tw1.addScaledVector(fw, 0.3).addScaledVector(dn, 0.08).addScaledVector(sd, -0.13);
        if (j) tw1.addScaledVector(sd, -0.07).addScaledVector(fw, 0.02).addScaledVector(dn, -0.03);
        body.worldToLocal(tw1);
      }
      if (me1 && step === 2) { if (j) tw1.set(-0.27, 0.03, 0.14 + Math.sin(tAll * 3) * 0.004); else tw1.set(-0.88, -0.35, 0.125); } // 第 3 步：右掌贴唱片，左手扶盘缘
      if (zone >= 0 && !solo && it !== cur && it !== want) { // 陈远空着的手向身体外侧张开漂着，不挤在脸前，也不伸到周岚的鼓垫上
        f.bones[side === 'R' ? 'RightArm' : 'LeftArm'].getWorldPosition(tw1); if (j === 0) { tw1.x += 0.08; tw1.y += 0.02; tw1.z += 0.24; } else { tw1.x -= 0.18; tw1.y -= 0.12; tw1.z += 0.2; } body.worldToLocal(tw1); // 靠周岚那一侧的手收近、抬高，不碰到她的头 // 用场景方向：向身体外侧、略低、朝镜头（他倒着漂，用身体自己的坐标轴会把手带到盘后面）
      }
      const idle = solo && it !== cur && it !== want; if (!f.rest2) f.rest2 = [0, 0]; f.rest2[j] = lerp(f.rest2[j], idle ? 1 : 0, k === 1 ? 1 : 1 - Math.pow(idle ? 0.05 : 0.0002, d)); // 空着的手慢慢放松，轮到它时很快抬起来
      body.localToWorld(tw1);
      if (solo && f.rest2[j] > 0.001) { // 林澈空着的手：失重时手臂自然微曲、浮在胸前，不是直直垂下
        f.bones[side === 'R' ? 'RightArm' : 'LeftArm'].getWorldPosition(tw3); tw3.addScaledVector(fw, 0.3).addScaledVector(dn, 0.24).addScaledVector(sd, j === 0 ? 0.06 : -0.06);
        tw1.lerp(tw3, f.rest2[j]);
      }
      const a = f.aim[j]; if (!a.lengthSq() || k === 1) a.copy(tw1);
      const dist = a.distanceTo(tw1); a.lerp(tw1, sp); if (!f.lift) f.lift = [0, 0]; f.lift[j] = lerp(f.lift[j], Math.min(0.1, dist * (solo ? 0.4 : 0.6)), k === 1 ? 1 : 1 - Math.pow(0.001, d)); tw2.copy(a); tw2.z += f.lift[j]; // 换键时手抬离盘面的高度逐渐变化
      const loose = (zone >= 0 && !solo && it !== cur && it !== want) || (solo && f.rest2[j] > 0.5); // 空着的手不转手腕去对盘面
      if (!f.pw) f.pw = [1, 1]; f.pw[j] = lerp(f.pw[j], loose ? 0 : 1, k === 1 ? 1 : 1 - Math.pow(0.003, d)); // 掌心朝盘面的转动逐渐加上或去掉，手腕不突然翻
      reachArm(f, side, f.arm[j], tw2, f.pw[j]);
      if (play && !me1 && j === act && f.arm[j] > 0.5 && (it === cur || it === want)) { // 两位旅伴：身体跟着正在弹的那只手漂过去，保证够得着；空着的手不带动身体
        f.bones[side === 'R' ? 'RightArm' : 'LeftArm'].getWorldPosition(v3);
        v3.sub(f.g.position); if (!f.follow) f.follow = V(); f.follow.copy(tw1).sub(v3).sub(IDEAL[n]);
      }
    });
    /* 视线：看自己要按的位置，合奏时偶尔看同伴，最后看向舷窗 */
    lk.copy(f.arm[1] > 0.5 ? f.aim[f.ah != null && f.arm[f.ah] > 0.5 ? f.ah : 1] : C);
    if (me1 && step === 4 && Math.sin(tAll * 0.8) > 0.45 && fa.ready) fa.bones.Head.getWorldPosition(lk);
    if (n === 'fa' && Math.sin(tAll * 0.7 + 2) > 0.5 && me.ready) me.bones.Head.getWorldPosition(lk);
    if (me1 && step === 5) { if (stepT < 1) f.bones.LeftHand.getWorldPosition(lk); else lk.copy(WIN); } // 先看手环，再转头看舷窗
    if (!me1 && step === 5 && stepT > 1.1) lk.copy(WIN); // 两位旅伴也跟着看向舷窗
    if (!f.look.lengthSq() || k === 1) f.look.copy(lk); else f.look.lerp(lk, 1 - Math.pow(0.02, d));
    lk.copy(f.look).addScaledVector(dn, playing ? pulse * 0.12 : (me1 && step === 0 ? flashes[0] * 0.1 : 0));
    if (upr && f.bones.Head) { f.bones.Head.getWorldPosition(v3); const hz = Math.hypot(lk.x - v3.x, lk.z - v3.z); lk.y = Math.max(lk.y, v3.y - hz * 0.47); } // 低头不超过约 25°
    if (!clip || f.arm[1] > 0.5 || (me1 && step === 5)) headLook(f, lk, 0.4);
  });

  /* 辅助演奏：提前亮起下一枚琴键 */
  guide.material.opacity = next >= 0 ? 0.4 + Math.sin(tAll * 9) * 0.15 : 0; if (next >= 0) { const it = data[0][next]; guide.position.copy(it.pos).setZ(0.2); it.amt = Math.max(it.amt, 0.3); }
  recGlow.material.opacity = step === 2 ? 0.3 + Math.sin(tAll * 4) * 0.12 : recGlow.material.opacity * 0.9;
  const sOn = step === 2 ? 1 : 0; cosmic.pts.material.opacity = lerp(cosmic.pts.material.opacity, sOn * 0.9, k); heart.pts.material.opacity = lerp(heart.pts.material.opacity, sOn, k);
  if (cosmic.pts.material.opacity > 0.01) { updStream(cosmic, WIN, C, tAll * 0.13, 0.6); updStream(heart, me.bones.RightForeArm ? me.bones.RightForeArm.getWorldPosition(p1) : me.g.position, C, tAll * 0.5, 0.05); }

  renderer.render(cscene, ccam);
  if (showLbl) LBL.forEach(l => {
    if (!l.on()) { l.el.hidden = true; return; }
    if (l.f) { if (!l.f.ready || !l.f.g.visible) { l.el.hidden = true; return; } l.f.bones.Head.getWorldPosition(v3); } else l.o.getWorldPosition(v3);
    const of = l.offDive && step >= (l.from || 4) ? l.offDive : l.off; v3.x += of[0]; v3.y += of[1]; v3.project(ccam);
    const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H;
    l.el.hidden = !(v3.z < 1 && x > W * 0.34 && x < W - 70 && y > 118 && y < H - 130); l.el.style.left = x + 'px'; l.el.style.top = y + 'px';
  });
};
setAuto(false);
window.cabinDebug = { setAuto, go, ccam, me, fa, fb, POSE, holder, plate, cs, cg, KEYPOSE };
})();
