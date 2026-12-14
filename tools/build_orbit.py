"""把太空舱模式接进组内的 Orbit 01 离线展示页，输出单个可离线打开的 HTML。
usage: python3 tools/build_orbit.py [--shots]"""
import base64, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p, m='r': open(os.path.join(R, p), m, **({} if 'b' in m else {'encoding': 'utf8'})).read()
b64 = lambda p: base64.b64encode(rd(p, 'rb')).decode()
uri = lambda p, mime='image/jpeg': f'data:{mime};base64,' + b64(p)

html = rd('build/orbit/orbit.html')
def patch(a, b, count=1):
    global html
    assert html.count(a) >= 1, 'patch anchor missing: ' + a[:60]
    html = html.replace(a, b, count)

# 1. 她的脚本里的四处挂接点
patch("if(state.ok&&state.mode!=='wide'){\n  updateCamera(dt);", "if(state.ok&&state.mode==='cabin'){animateParts(time,dt);cabinFrame(time,dt)}else if(state.ok&&state.mode!=='wide'){\n  updateCamera(dt);")
patch("pressed('multi',!single);", "pressed('multi',!single&&state.mode!=='cabin');pressed('cabinTab',state.mode==='cabin');$('app').classList.toggle('cabin',state.mode==='cabin');")
patch("if(m===state.mode)return;", "if(m===state.mode)return;if(state.mode==='cabin')cabinExit();")
patch(" syncUI();resize()\n}\n$('brand').onclick", " syncUI();resize();if(m==='cabin')cabinEnter()\n}\n$('brand').onclick")
patch("$('multi').onclick=()=>{if(state.mode==='single')changeMode('wide')};", "$('multi').onclick=()=>{if(state.mode==='single'||state.mode==='cabin')changeMode('wide')};")

# 2. 页签、界面、样式
patch('<button id="multi" aria-pressed="false"><i data-i="team"></i>三人合奏</button>',
      '<button id="multi" aria-pressed="false"><i data-i="team"></i>三人合奏</button>\n <button id="cabinTab" aria-pressed="false"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="6"/><rect x="8" y="9.5" width="8" height="5" rx="2.5"/></svg></i>太空舱</button>')
stages = [
 ("吸引关注","路过客厅，听见合奏盘自己在响，停下来","产品 环屏光点与自动生成的音乐<br>环境 客厅中央的底座<br>信息 入住指南介绍页","这声音是哪来的？好像和窗外有关。","不知道这是什么，也不知道能不能碰","用采样自动生成的音乐和光点先开口","采样 · AI 生成","把合奏盘摆在动线上，设定自动播放时段",58),
 ("接触产品","漂到盘边，一只手搭上盘缘稳住身体","产品 环屏引导光点<br>互动 服务人员在旁可示范","我没学过乐器，会不会出丑？","怕当众试音，怕弄坏","不用文字的引导，第一步只需要把手放上去","辅助演奏教学","服务人员判断要不要上前示范",42),
 ("采样","先点同意，再把手掌贴住中央唱片十秒","产品 中央唱片、授权提示<br>环境 舷窗外此刻的景象<br>信息 数据用途说明","它在听我的心跳，也在看窗外。","担心心率数据被拿去别处","把他的心跳和此刻的宇宙变成只属于这次的旋律","采样 · AI 生成","心率默认不离开合奏盘，授权记录可查",66),
 ("辅助演奏","跟着亮点一枚一枚按琴键","产品 琴键亮点、环屏进度<br>互动 耳机独立监听","原来按亮的地方就行。","跟不上节奏，弹错音","亮点按他的速度放慢，弹错旋律不停","辅助演奏教学 · AI 生成","耳机与舱内音箱的切换规则",80),
 ("多人演奏","和两位旅伴各奏一部，他弹琴键","产品 琴键、触条、鼓垫三区<br>互动 旅伴、服务人员","我们居然合上了。","怕自己停下会打断别人","三个声部共用一个节拍，随时进出不影响别人","自由演奏 · 辅助演奏教学","人多时引导站位，服务人员可加入演奏",94),
 ("达到和谐","保存录音，带着去观景","产品 录音保存与导出<br>信息 行程相册<br>环境 舷窗外的地球","这段声音里有我的心跳。","录音之后去哪了，能不能带走","把作品变成能带走的旅行纪念","采样","录音进入行程相册，经同意后可在大厅播放",88),
]
shot = lambda i: uri(f'build/embed/j{i}.jpg') if os.path.exists(os.path.join(R, f'build/embed/j{i}.jpg')) else ''
row = lambda lbl, idx, cls='': f'<div class="rl">{lbl}</div>' + ''.join(f'<div class="c {cls}">{s[idx]}</div>' for s in stages)
pts = ' '.join(f'{(i + .5) / 6 * 600:.0f},{100 - s[8] * .84:.0f}' for i, s in enumerate(stages))
journey = ('<div class="jgrid"><div class="rl">阶段</div>' + ''.join(f'<div class="c th"><img alt="第 {i+1} 步的舱内画面" src="{shot(i+1)}"><div><b>0{i+1}</b>{s[0]}</div></div>' for i, s in enumerate(stages))
  + row('用户行为', 1) + row('触点', 2) + row('想法', 3)
  + f'<div class="rl">情绪曲线</div><div class="emo"><svg viewBox="0 0 600 100" preserveAspectRatio="none"><line x1="0" y1="55" x2="600" y2="55" stroke="#12192b26" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/><polyline points="{pts}" fill="none" stroke="#284ffd" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg></div>'
  + row('痛点', 4, 'pn') + row('机会点', 5, 'op') + row('MVP 模块', 6, 'md') + row('酒店后台服务', 7) + '</div>')
ui = rd('src/cabin.html').replace('@@AVATAR@@', uri('build/embed/avatar.jpg')).replace('@@JOURNEY@@', journey)
patch('<div id="msg" role="status"></div>', ui + '\n<div id="msg" role="status"></div>')
i = html.rfind('</style>'); html = html[:i] + '\n' + rd('src/cabin.css') + html[i:]
patch('<title>Orbit 01 · 轨道合奏盘 | Space Band</title>', '<title>Orbit 01 · 轨道合奏盘与太空舱 | Space Band</title>')

# 3. 资源与脚本
import json as _json
anim = {'linche': {'float': 'linche_float', 'listen': 'linche_listen'}, 'zhoulan': {'float': 'zhoulan_float', 'wave': 'zhoulan_wave'}, 'chenyuan': {'float': 'chenyuan_float'}}
anim_js = "anim:" + _json.dumps({k: {n: _json.loads(rd(f'build/embed/anim_{f}.json')) for n, f in v.items()} for k, v in anim.items()}, separators=(',', ':'))
import hashlib
vid_files = []
_mf = os.path.join(R, 'build/embed/steps_manifest.json')
if os.path.exists(_mf):  # 只嵌入清单里登记过、哈希对得上的六段视频
    _m = _json.load(open(_mf))
    _steps = sorted(_m['steps'], key=lambda it: it['step'])
    if [it['step'] for it in _steps] != [1, 2, 3, 4, 5, 6] or len({it['file'] for it in _steps}) != 6:
        raise SystemExit('情景视频清单必须恰好包含第 1–6 步，各对应一个不同的文件')
    _bad = [it['file'] for it in _steps if hashlib.sha256(rd('build/embed/' + it['file'], 'rb')).hexdigest() != it['sha256']]
    if _bad:
        raise SystemExit(f'情景视频与清单不符：{_bad}，请重新运行 tools/prepare_step_videos.py')
    if 'standin' in _m['version'] and os.environ.get('ALLOW_STANDIN') != '1':
        raise SystemExit(f'清单版本 {_m["version"]} 是替身视频；正式构建请换成 v2，测试时设 ALLOW_STANDIN=1')
    vid_files = ['build/embed/' + it['file'] for it in _steps]
    print('step videos version:', _m['version'])
vids_js = [f"vids:[{','.join(repr(b64(f)) for f in vid_files)}]"] if vid_files else []
assets = "window.CABIN={" + ",".join([anim_js, f"pano:'{uri('build/embed/pano.jpg')}'", f"front:'{uri('build/embed/front.jpg')}'"] + vids_js + [f"{n}:'{b64(f'build/embed/{n}.glb')}'" for n in ('linche', 'zhoulan', 'chenyuan')]) + "};"
print('step videos embedded:', len(vid_files))
i = html.rfind('</body>')
html = html[:i] + '<script>' + rd('lib/GLTFLoader.js') + '</script>\n<script>' + assets + '</script>\n<script>' + rd('src/cabin.js') + '</script>\n' + html[i:]
for out in ('Orbit-太空舱版.html', 'index.html'):
    open(os.path.join(R, out), 'w', encoding='utf8').write(html)
print('built', round(len(html) / 1e6, 1), 'MB')
