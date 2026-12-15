# 把 Runway 生成的六段情景视频转码进 build/embed，并写清单供 build_orbit.py 校验
# 用法：python3 tools/prepare_step_videos.py <版本名> <源目录> [meta.json]
# 源目录里需要 s1.mp4 … s6.mp4。
# meta.json 形如 {"1": {"video_task": "...", "frame_task": "...", "model": "...", "credits": 206,
#                      "frame_prompt": "...", "video_prompt": "...", "refs": ["room", "disc", ...]}, ...}
# 版本名不含 standin 时，meta.json 必须给出六段的 video_task 和 frame_task。
# meta.json 某段写了 "trim": [起点秒, 时长秒] 时，只截取这一段（例如每步只留 2 秒的关键动作）。
# 六段全部转码并校验通过后才替换 build/embed 里的文件，中途失败不会留下半新半旧的一组。
import hashlib, json, os, re, shutil, subprocess, sys, tempfile

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EMBED = os.path.join(R, 'build', 'embed')
MANIFEST = os.path.join(EMBED, 'steps_manifest.json')


def probe(path):
    """用 ffmpeg 读出尺寸、时长、是否有音轨，并完整解码一遍确认文件没坏。"""
    info = subprocess.run(['ffmpeg', '-hide_banner', '-i', path], capture_output=True, text=True).stderr
    dur = re.search(r'Duration: (\d+):(\d+):([\d.]+)', info)
    size = re.search(r'Video: h264.*?, (\d+)x(\d+)', info)
    if not dur or not size:
        raise SystemExit(f'读不出视频信息：{path}')
    seconds = int(dur.group(1)) * 3600 + int(dur.group(2)) * 60 + float(dur.group(3))
    bad = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'null', '-'], capture_output=True, text=True).stderr.strip()
    if bad:
        raise SystemExit(f'解码出错：{path}\n{bad}')
    return {'w': int(size.group(1)), 'h': int(size.group(2)), 'sec': round(seconds, 3), 'audio': 'Audio:' in info}


def main():
    if len(sys.argv) < 3:
        raise SystemExit('用法：python3 tools/prepare_step_videos.py <版本名> <源目录> [meta.json]')
    version, src = sys.argv[1], sys.argv[2]
    meta = json.load(open(sys.argv[3], encoding='utf8')) if len(sys.argv) > 3 else {}
    if 'standin' not in version:
        missing = [k for k in range(1, 7) if not (meta.get(str(k), {}).get('video_task') and meta.get(str(k), {}).get('frame_task'))]
        if missing:
            raise SystemExit(f'正式版本必须在 meta.json 里写明每段的 video_task 和 frame_task，缺：第 {missing} 段')
    os.makedirs(EMBED, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='steps_', dir=EMBED)
    items = []
    try:
        for k in range(1, 7):
            s = os.path.join(src, f's{k}.mp4')
            if not os.path.exists(s):
                raise SystemExit(f'缺少源视频：{s}')
            out = os.path.join(tmp, f'step{k}.mp4')
            trim = meta.get(str(k), {}).get('trim')
            if trim is not None and not (isinstance(trim, list) and len(trim) == 2 and all(isinstance(v, (int, float)) and v == v and abs(v) != float('inf') for v in trim) and trim[0] >= 0 and trim[1] > 0):
                raise SystemExit(f'第 {k} 段的 trim 应为 [起点秒, 时长秒]，起点不小于 0，时长大于 0：{trim}')
            cut = ['-ss', str(trim[0]), '-t', str(trim[1])] if trim else []  # 放在 -i 之后，逐帧精确截取
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', s, *cut,
                            '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=24',
                            '-c:v', 'libx264', '-profile:v', 'high', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                            '-movflags', '+faststart', '-an', out], check=True)
            m = probe(out)
            size = os.path.getsize(out)
            lo, hi = (trim[1] - 0.15, trim[1] + 0.15) if trim else (3.5, 6.5)
            if (m['w'], m['h']) != (1280, 720) or m['audio'] or not lo <= m['sec'] <= hi or size < 30_000:
                raise SystemExit(f'第 {k} 段不合格：{m}，{size} 字节')
            computed = {'step': k, 'file': f'step{k}.mp4', 'bytes': size,
                        'sha256': hashlib.sha256(open(out, 'rb').read()).hexdigest(),
                        'source': os.path.relpath(s, R),
                        'source_sha256': hashlib.sha256(open(s, 'rb').read()).hexdigest(), 'trim': trim, **m}
            extra = {key: v for key, v in meta.get(str(k), {}).items() if key not in computed}  # meta 不能覆盖算出来的字段
            items.append({**extra, **computed})
            print(f'第 {k} 段 {m["w"]}×{m["h"]} {m["sec"]} 秒 {size // 1024} KB')
        with open(os.path.join(tmp, 'manifest.json'), 'w', encoding='utf8') as f:
            json.dump({'version': version, 'steps': items}, f, ensure_ascii=False, indent=1)
        # 六段都合格，才一起替换；旧文件先挪进备份，任何一步失败就全部换回去
        bak = os.path.join(tmp, 'old'); os.makedirs(bak)
        names = [it['file'] for it in items] + ['steps_manifest.json']
        moved = []  # 已经动过的目标文件
        try:
            for name in names:
                if os.path.exists(os.path.join(EMBED, name)):
                    os.replace(os.path.join(EMBED, name), os.path.join(bak, name))
                moved.append(name)  # 备份成功之后才记入，备份失败时不会误删旧文件
                os.replace(os.path.join(tmp, 'manifest.json' if name == 'steps_manifest.json' else name), os.path.join(EMBED, name))
        except Exception:
            for name in moved:
                target, old = os.path.join(EMBED, name), os.path.join(bak, name)
                if os.path.exists(old):
                    os.replace(old, target)  # 原来有：换回旧文件
                elif os.path.exists(target):
                    os.remove(target)  # 原来没有：删掉换进来的新文件
            raise
        print('清单已写入', os.path.relpath(MANIFEST, R), '版本', version)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
