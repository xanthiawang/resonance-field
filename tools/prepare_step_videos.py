# 把 Runway 生成的六段情景视频转码进 build/embed，并写清单供 build_orbit.py 校验
# 用法：python3 tools/prepare_step_videos.py <版本名> <源目录> [task_ids.json]
# 源目录里需要 s1.mp4 … s6.mp4；task_ids.json 是 {"1": "<Runway 任务 ID>", ...}
import hashlib, json, os, re, subprocess, sys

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
        raise SystemExit(__doc__ or '用法：python3 tools/prepare_step_videos.py <版本名> <源目录> [task_ids.json]')
    version, src = sys.argv[1], sys.argv[2]
    tasks = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
    os.makedirs(EMBED, exist_ok=True)
    items = []
    for k in range(1, 7):
        s = os.path.join(src, f's{k}.mp4')
        if not os.path.exists(s):
            raise SystemExit(f'缺少源视频：{s}')
        out = os.path.join(EMBED, f'step{k}.mp4')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', s, '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=24',
                        '-c:v', 'libx264', '-profile:v', 'high', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                        '-movflags', '+faststart', '-an', out], check=True)
        m = probe(out)
        if (m['w'], m['h']) != (1280, 720) or m['audio'] or not 3.5 <= m['sec'] <= 6.5 or os.path.getsize(out) < 50_000:
            raise SystemExit(f'第 {k} 段不合格：{m}，{os.path.getsize(out)} 字节')
        items.append({'step': k, 'file': f'step{k}.mp4', 'bytes': os.path.getsize(out),
                      'sha256': hashlib.sha256(open(out, 'rb').read()).hexdigest(),
                      'source': os.path.relpath(s, R), 'runway_task': tasks.get(str(k), ''), **m})
        print(f'第 {k} 段 {m["w"]}×{m["h"]} {m["sec"]} 秒 {os.path.getsize(out) // 1024} KB')
    json.dump({'version': version, 'steps': items}, open(MANIFEST, 'w'), ensure_ascii=False, indent=1)
    print('清单已写入', os.path.relpath(MANIFEST, R), '版本', version)


if __name__ == '__main__':
    main()
