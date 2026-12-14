# 情景视频验收辅助：总览、全分辨率抽帧、亮度变化、跳帧、循环接缝
# 用法：python3 tools/check_clip.py <视频.mp4> <输出目录>
import os, subprocess, sys

import numpy as np
from PIL import Image


def frames(path):
    """逐帧读出 RGB（按原分辨率），返回 (fps, 帧列表)。"""
    info = subprocess.run(['ffmpeg', '-hide_banner', '-i', path], capture_output=True, text=True).stderr
    import re
    w, h = map(int, re.search(r'Video: .*?, (\d+)x(\d+)', info).groups())
    fps = float(re.search(r'([\d.]+) fps', info).group(1))
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    n = len(raw) // (w * h * 3)
    return fps, np.frombuffer(raw[:n * w * h * 3], np.uint8).reshape(n, h, w, 3)


def main():
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    fps, fr = frames(src)
    n = len(fr)
    luma = (fr[..., 0] * 0.299 + fr[..., 1] * 0.587 + fr[..., 2] * 0.114).mean(axis=(1, 2))
    small = fr[:, ::8, ::8].astype(np.int16)
    jumps = np.abs(np.diff(small, axis=0)).mean(axis=(1, 2, 3)) if n > 1 else np.zeros(1)
    seam = float(np.abs(small[-1] - small[0]).mean())
    print(f'{n} 帧，{fps:g} fps，约 {n / fps:.2f} 秒，{fr.shape[2]}×{fr.shape[1]}')
    print('每秒平均亮度：', ' '.join(f'{luma[int(i * fps):int((i + 1) * fps)].mean():.0f}' for i in range(int(np.ceil(n / fps)))))
    print(f'亮度最低 {luma.min():.0f}（第 {luma.argmin()} 帧），最高 {luma.max():.0f}，首尾差 {luma[-1] - luma[0]:+.0f}')
    print(f'相邻帧最大差异 {jumps.max():.1f}（第 {jumps.argmax()}→{jumps.argmax() + 1} 帧），中位数 {np.median(jumps):.1f}')
    print(f'循环接缝（末帧→首帧）差异 {seam:.1f}')
    picks = [int(round(t * fps)) for t in (0, 1, 2, 3, 4)] + [n - 1]
    for i in picks:
        Image.fromarray(fr[min(i, n - 1)]).save(os.path.join(out, f'frame_{min(i, n - 1):03d}.png'))
    tiles = [Image.fromarray(fr[min(i, n - 1)]).resize((640, 360)) for i in picks]
    sheet = Image.new('RGB', (640 * 3, 360 * 2))
    for k, t in enumerate(tiles):
        sheet.paste(t, ((k % 3) * 640, (k // 3) * 360))
    sheet.save(os.path.join(out, 'sheet.jpg'), quality=88)
    seam_img = Image.new('RGB', (1280, 360))
    seam_img.paste(Image.fromarray(fr[-1]).resize((640, 360)), (0, 0))
    seam_img.paste(Image.fromarray(fr[0]).resize((640, 360)), (640, 0))
    seam_img.save(os.path.join(out, 'seam_last_then_first.jpg'), quality=88)
    print('已写出', out)


if __name__ == '__main__':
    main()
