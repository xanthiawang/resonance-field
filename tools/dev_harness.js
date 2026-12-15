// 本地调试用：在浏览器里逐帧推进太空舱 3D 画面、截图、量林澈的姿态。
// 用法（页面已打开 index.html）：eval(await (await fetch('/tools/dev_harness.js')).text()); await __setup();
window.__setup = async () => {
  const tab = [...document.querySelectorAll('button,a,[role=tab]')].find(b => b.textContent.trim().startsWith('太空舱'));
  tab.click(); await new Promise(r => setTimeout(r, 800));
  const cab = document.getElementById('cabin'); if (cab.classList.contains('vid')) document.getElementById('cView').click();
  await new Promise(r => setTimeout(r, 500));
  window.tone = () => {}; // 静音
  await new Promise(r => requestAnimationFrame(() => r()));
  window.requestAnimationFrame = () => 0; // 之后只由 __tick 推进，时钟只往前走
  await new Promise(r => setTimeout(r, 150)); // 等已经排进浏览器的那一帧真实 draw 跑完，否则它会带着更早的时间戳把时钟拨回去
  window.__T = lastRender * 1000 + 33;
};
window.__CY = cabinDebug.holder.position.y; // 盘心高度
window.__tick = (n, dt = 1000 / 30) => {
  const cs = cabinDebug.cs, cg = cabinDebug.cg; // 页面隐藏后补跑的那一帧真实 draw 会把时钟拨回去，镜头变成 NaN；这里把镜头拉回目标值
  if (!isFinite(cs.r + cs.th + cs.tx + cs.ty)) Object.assign(cs, { r: cg.r / goal.zoom, th: -goal.yaw, tx: cg.tx, ty: cg.ty });
  lastRender = __T / 1000; // 中间若有页面自己补跑的一帧，先把时钟对回来
  for (let i = 0; i < n; i++) { __T += dt; draw(__T); }
  lastRender = 0; // 调用之间如果浏览器补跑一帧真实 draw，dt 会算成 0，不会倒拨时钟
};
window.__cap = async (dir, name) => { const u = renderer.domElement.toDataURL('image/jpeg', 0.88); await fetch(`/save?dir=${dir}&name=${name}`, { method: 'POST', body: u }); };
window.__saved0 = score[0].slice();
window.__setKey = k => { for (let i = 0; i < 64; i++) score[0][i] = k; };
window.__restoreScore = () => { for (let i = 0; i < 64; i++) score[0][i] = __saved0[i]; };
window.__measure = k => { // 林澈弹 k 号键时：主手腕到键的距离减去手长、手臂伸直比例、空手到分界键、最低的脚、身体穿盘或穿支架的骨骼
  const D = cabinDebug, f = D.me, V3 = f.g.position.constructor, A = new V3(), B = new V3(), Cc = new V3(), K = new V3(), P = new V3();
  const arm = (s, key) => {
    f.bones[s + 'Arm'].getWorldPosition(A); f.bones[s + 'ForeArm'].getWorldPosition(B); f.bones[s + 'Hand'].getWorldPosition(Cc);
    K.copy(data[0][key].pos); K.z = 0.125; body.localToWorld(K); const L = A.distanceTo(B) + B.distanceTo(Cc);
    return { err: Cc.distanceTo(K) - 0.15, ext: A.distanceTo(Cc) / L };
  };
  const a = arm(k <= 3 ? 'Left' : 'Right', k), i = arm(k <= 3 ? 'Right' : 'Left', k <= 3 ? 3 : 4);
  f.bones[(k <= 3 ? 'Right' : 'Left') + 'Hand'].getWorldPosition(P); i.err = P.distanceTo(f.aim[k <= 3 ? 1 : 0]) - 0.15; // 空手到它自己的目标（盘缘）
  let low = 1e9; ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'].forEach(n => { f.bones[n].getWorldPosition(P); low = Math.min(low, P.y); });
  const colList = []; let pen = 0; // 盘体近似成半径 0.56 的圆盘，正面在 z=-2.13；骨骼点离盘面要留出身体厚度
  ['Hips', 'Spine01', 'Spine02', 'Head', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg', 'LeftHand', 'RightHand'].forEach(n => {
    if (!f.bones[n]) return; f.bones[n].getWorldPosition(P); const r = Math.hypot(P.x, P.y - __CY), fwd = n.endsWith('Hand') ? 0 : n.includes('ForeArm') ? 0.04 : 0.1;
    const d = Math.min(0.65 - r, -2.13 + fwd - P.z); if (d > 0) { colList.push(n); pen += d; }
    const e = Math.min(0.2 - Math.hypot(P.x, P.z + 2.2), __CY - 0.5 - P.y); if (e > 0) { colList.push(n + '@stand'); pen += e; }
  });
  let occ = 0; const occList = []; // 从正面看，躯干和腿不能挡住盘面：骨骼点要在盘的圆形轮廓以外
  (window.__OCC || [['Hips', 0.6], ['Spine01', 0.58], ['Spine02', 0.56], ['Head', 0.5], ['LeftArm', 0.52], ['RightArm', 0.52], ['LeftUpLeg', 0.6], ['RightUpLeg', 0.6], ['LeftLeg', 0.6], ['RightLeg', 0.6], ['LeftFoot', 0.6], ['RightFoot', 0.6]]).forEach(([n, rr]) => {
    if (!f.bones[n]) return; f.bones[n].getWorldPosition(P); const d = rr - Math.hypot(P.x, P.y - __CY); if (d > 0 && P.z > -2.2) { occ += d; occList.push(n); }
  });
  return { errA: a.err, extA: a.ext, errI: i.err, extI: i.ext, low, col: colList.length, pen, colList, occ, occList, hip: f.g.position.toArray() };
};
window.__evalPose = (k, c, n = 45) => { const f = cabinDebug.me; f.kp = c.slice(); cabinDebug.KEYPOSE[k] = c.slice(); __tick(n); return __measure(k); };

// 求每个键的身体姿态：随机搜索 + 局部收缩，每个候选稳定 30 帧后取 4 次测量里最差的一次
window.__R = [[-0.3, 0.4], [-0.4, 0.4], [-0.1, 0.4], [0.4, 1.4], [0, 0.3], [-0.15, 0.8], [-0.4, 0.6], [-0.25, 0.25]];
window.__base = (m, c) => { const FL = -0.74; return 10 * Math.max(0, Math.abs(m.errA) - 0.025) + 10 * Math.max(0, m.extA - 0.95) + 1.5 * Math.max(0, m.errI - 0.06) + Math.max(0, m.extI - 0.98) + 2 * Math.max(0, 0.35 - m.extI) + 60 * m.pen + 30 * (m.occ || 0) + (m.low < FL + 0.055 ? 1 : 0) + 0.4 * Math.hypot(c[0], c[1], c[2]) + 0.35 * c[4] + 0.12 * Math.abs(c[5]) + 0.15 * Math.abs(c[3] - 0.6) + 0.15 * Math.abs(c[6]) + 0.2 * Math.abs(c[7] || 0); };
window.__cost = __base; window.__best = window.__best || {};
window.__evalRobust = (k, c) => {
  const f = cabinDebug.me; f.kp = c.slice(); cabinDebug.KEYPOSE[k] = c.slice(); __tick(30); let g = null;
  for (let i = 0; i < 4; i++) { __tick(8); const m = __measure(k); if (!g) g = m; else { g.errA = Math.abs(m.errA) > Math.abs(g.errA) ? m.errA : g.errA; g.extA = Math.max(g.extA, m.extA); g.errI = Math.max(g.errI, m.errI); g.extI = Math.max(g.extI, m.extI); g.low = Math.min(g.low, m.low); g.pen = Math.max(g.pen, m.pen); g.occ = Math.max(g.occ, m.occ); g.occList = [...new Set(g.occList.concat(m.occList))]; g.col += m.col; g.colList = g.colList.concat(m.colList); } }
  return g;
};
window.__solve = (k, seeds = [], nRand = 100, nb = null) => {
  const R = __R, rnd = (a, b) => a + Math.random() * (b - a); __setKey(k); cabinDebug.go(3); __tick(20);
  const cost = (m, c) => __base(m, c) + (nb ? 0.3 * c.reduce((s, v, i) => s + Math.abs(v - nb[i]) * (i === 3 || i === 5 ? 0.3 : 1), 0) : 0);
  const pool = [];
  const tryC = c => { c = c.map((v, i) => Math.min(R[i][1], Math.max(R[i][0], v))); const m = __evalRobust(k, c); pool.push({ s: cost(m, c), c, m }); pool.sort((a, b) => a.s - b.s); if (pool.length > 5) pool.length = 5; };
  [[0, 0, 0, 0.6, 0.1, 0, 0, 0], ...seeds].forEach(tryC);
  for (let i = 0; i < nRand; i++) tryC(R.map(([a, b]) => rnd(a, b)));
  let sig = [0.1, 0.1, 0.08, 0.25, 0.15, 0.3, 0.2, 0.2];
  for (let r = 0; r < 4; r++) { const b = pool[0].c; for (let i = 0; i < 22; i++) tryC(b.map((v, j) => v + (Math.random() * 2 - 1) * sig[j])); sig = sig.map(v => v * 0.55); }
  const top = pool.slice(0, 3).map(p => { const m2 = __evalRobust(k, p.c), m3 = __evalRobust(k, p.c); const s = Math.max(p.s, cost(m2, p.c), cost(m3, p.c)); return { s, c: p.c, m: cost(m2, p.c) > cost(m3, p.c) ? m2 : m3 }; }).sort((a, b) => a.s - b.s);
  const best = top[0]; __best[k] = best; const m = best.m;
  return { k, s: +best.s.toFixed(3), c: best.c.map(v => +v.toFixed(3)), errA: +m.errA.toFixed(3), extA: +m.extA.toFixed(2), errI: +m.errI.toFixed(3), extI: +m.extI.toFixed(2), low: +m.low.toFixed(3), pen: +m.pen.toFixed(3), occ: +m.occ.toFixed(3), occL: m.occList, col: [...new Set(m.colList)] };
};

// 前倾程度随键往下逐渐加深，旋律上下走时身体跟着起伏，不会在相邻键之间突然直起或趴下
window.__DIVE = [0.03, 0.04, 0.06, 0.08, 0.12, 0.16, 0.2, 0.24, 0.27];
window.__solveD = (k, nb, nRand = 80) => {
  const keep = __R.map(r => r.slice()); __R[4] = [Math.max(0, __DIVE[k] - 0.06), __DIVE[k] + 0.06];
  const seeds = nb ? [nb.map((v, i) => i === 4 ? __DIVE[k] : v)] : [];
  const r = __solve(k, seeds, nRand, nb); __R = keep; r.ok = isFinite(cabinDebug.me.g.position.x); return r;
};

// 按真实旋律播放，每个音响起后的 3 帧里，取两只手离这个键最近的距离（减去手长）；按键号汇总最差值和中位数
window.__probeMelody = (frames = 1300) => {
  __restoreScore(); const D = cabinDebug, f = D.me, V3 = f.g.position.constructor, c = new V3(), t = new V3();
  D.go(3); f.kp = null; __tick(60);
  const open = [], done = []; let last = Math.floor(elapsed / beat), deep = -1; const C0 = cabinDebug.holder.position; // deep：手腕或肘伸到键面以里的最大深度，负数表示没穿
  for (let i = 0; i < frames; i++) {
    __tick(1); const nb = Math.floor(elapsed / beat);
    if (nb !== last) { const k = score[0][nb % 64]; if (k >= 0) open.push({ k, left: 4, best: 1e9 }); last = nb; }
    for (const o of open) {
      t.copy(data[0][o.k].pos); t.z = 0.125; body.localToWorld(t);
      for (const s of ['Left', 'Right']) { f.bones[s + 'Hand'].getWorldPosition(c); o.best = Math.min(o.best, Math.abs(c.distanceTo(t) - 0.15)); }
      o.left--;
    }
    while (open.length && open[0].left <= 0) done.push(open.shift());
    for (const s of ['Left', 'Right', 'LeftForeArm', 'RightForeArm']) { const b = f.bones[s.endsWith('Arm') ? s : s + 'Hand']; b.getWorldPosition(c); if (Math.hypot(c.x - C0.x, c.y - C0.y) < 0.6) deep = Math.max(deep, -2.13 - c.z); }
  }
  const by = {}; done.forEach(o => (by[o.k] = by[o.k] || []).push(o.best));
  const out = {}; for (const k in by) { const a = by[k].sort((x, y) => x - y); out[k] = { n: a.length, med: +a[a.length >> 1].toFixed(3), max: +a[a.length - 1].toFixed(3) }; }
  out.deep = +deep.toFixed(3); return out;
};

// 每一步连续跑 frames 帧，记录三个人的位置范围、最大俯仰角和 NaN 次数
window.__stab = (steps, frames = 600) => {
  const D = cabinDebug, figs = { me: D.me, fa: D.fa, fb: D.fb }, res = {};
  for (const st of steps) {
    D.go(st); __tick(30); const ext = {};
    for (const k in figs) ext[k] = { minY: 1e9, maxY: -1e9, minX: 1e9, maxX: -1e9, maxRot: 0, nan: 0 };
    for (let i = 0; i < frames; i++) {
      __tick(1);
      for (const k in figs) {
        const f = figs[k], p = f.g.position, e = ext[k]; if (!f.g.visible) continue;
        if (!isFinite(p.x + p.y + p.z + f.g.rotation.x)) e.nan++;
        e.minY = Math.min(e.minY, p.y); e.maxY = Math.max(e.maxY, p.y); e.minX = Math.min(e.minX, p.x); e.maxX = Math.max(e.maxX, p.x); e.maxRot = Math.max(e.maxRot, Math.abs(f.g.rotation.x));
      }
    }
    for (const k in ext) { if (ext[k].minY === 1e9) { ext[k] = 'hidden'; continue; } for (const q in ext[k]) ext[k][q] = +ext[k][q].toFixed(2); }
    res[st] = ext;
  }
  return res;
};

// 合奏步骤：三个人各自声部的音有没有手按到（偏差大于 6 cm 记一次没按到），以及不同人的手、陈远的手和头之间最近的距离
window.__probeAll = (st, frames = 600) => {
  __restoreScore(); const D = cabinDebug, V3 = D.me.g.position.constructor, P = {}, h = new V3(), t = new V3();
  const who = { me: 0, fb: 1, fa: 2 }; ['me', 'fa', 'fb'].forEach(n => P[n] = [new V3(), new V3()]);
  D.go(st); __tick(90);
  const m = { fbfa: 9, fbme: 9, fame: 9, fbLR: 9, fbHead: 9, deepFb: -1 }, miss = { me: 0, fa: 0, fb: 0 }, notes = { me: 0, fa: 0, fb: 0 }, open = [];
  let last = Math.floor(elapsed / beat);
  const dmin = (a, b) => Math.min(...P[a].flatMap(x => P[b].map(y => x.distanceTo(y))));
  for (let i = 0; i < frames; i++) {
    __tick(1);
    for (const n in P) { D[n].bones.LeftHand.getWorldPosition(P[n][0]); D[n].bones.RightHand.getWorldPosition(P[n][1]); }
    m.fbfa = Math.min(m.fbfa, dmin('fb', 'fa')); m.fbme = Math.min(m.fbme, dmin('fb', 'me')); m.fame = Math.min(m.fame, dmin('fa', 'me')); m.fbLR = Math.min(m.fbLR, P.fb[0].distanceTo(P.fb[1]));
    D.fb.bones.Head.getWorldPosition(h); m.fbHead = Math.min(m.fbHead, P.fb[0].distanceTo(h), P.fb[1].distanceTo(h));
    for (const x of P.fb) if (Math.hypot(x.x, x.y - __CY) < 0.6) m.deepFb = Math.max(m.deepFb, -2.13 - x.z);
    const nb = Math.floor(elapsed / beat);
    if (nb !== last) { for (const n in who) { const k = score[who[n]][nb % 64]; if (k >= 0 && state.tracks[who[n]] && D[n].g.visible) open.push({ n, k, left: 4, best: 9 }); } last = nb; }
    for (const o of open) { t.copy(data[who[o.n]][o.k].pos); t.z = 0.125; body.localToWorld(t); o.best = Math.min(o.best, ...P[o.n].map(x => Math.abs(x.distanceTo(t) - 0.15))); o.left--; }
    while (open.length && open[0].left <= 0) { const o = open.shift(); notes[o.n]++; if (o.best > 0.06) miss[o.n]++; }
  }
  for (const k in m) m[k] = +m[k].toFixed(3);
  return { ...m, miss, notes };
};

// 自动播放一整轮，记录手、小臂、大臂在相邻两帧之间转过的角度；超过 limit 度的记为一次突跳（只算前后两帧都可见的人）
window.__snaps = (seconds = 13, limit = 25, fps = 32) => {
  __restoreScore(); const D = cabinDebug, Q = D.me.g.quaternion.constructor, prev = {}, vis = {}, ev = [];
  D.go(5); __tick(64, 1000 / fps); D.go(0); D.setAuto(true);
  for (let i = 0; i < fps * seconds; i++) {
    __tick(1, 1000 / fps); const stp = +document.getElementById('cNum').textContent;
    for (const n of ['me', 'fa', 'fb']) for (const b of ['LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm', 'LeftArm', 'RightArm']) {
      const key = n + b, v = D[n].g.visible, q = new Q(); D[n].bones[b].getWorldQuaternion(q);
      if (prev[key] && v && vis[key]) { const a = prev[key].angleTo(q) * 180 / Math.PI; if (a > limit) ev.push([+(i / fps).toFixed(2), stp, key, +a.toFixed(0)]); }
      prev[key] = q; vis[key] = v;
    }
  }
  D.setAuto(false); return ev;
};
