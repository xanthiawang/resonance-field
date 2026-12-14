"""Re-encode the textures inside a GLB as smaller JPEGs so the model can be embedded in one HTML file.
usage: shrink_glb.py in.glb out.glb [max_px] [quality]"""
import io, json, struct, sys
from PIL import Image

def shrink(src, dst, max_px=1024, quality=82):
    data = open(src, 'rb').read()
    magic, ver, total = struct.unpack('<III', data[:12]); assert magic == 0x46546C67
    off = 12; chunks = []
    while off < total:
        ln, typ = struct.unpack('<II', data[off:off + 8]); chunks.append((typ, data[off + 8:off + 8 + ln])); off += 8 + ln
    js = json.loads(chunks[0][1]); bin_ = chunks[1][1]
    views = js['bufferViews']; img_view = {im['bufferView']: im for im in js.get('images', []) if 'bufferView' in im}
    out = bytearray(); new_views = []
    for i, v in enumerate(views):
        blob = bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        if i in img_view:
            im = Image.open(io.BytesIO(blob)); im.thumbnail((max_px, max_px))
            buf = io.BytesIO()
            if im.mode in ('RGBA', 'LA') and im.getextrema()[-1][0] < 250: im.save(buf, 'PNG', optimize=True); mime = 'image/png'
            else: im.convert('RGB').save(buf, 'JPEG', quality=quality); mime = 'image/jpeg'
            blob = buf.getvalue(); img_view[i]['mimeType'] = mime
        while len(out) % 4: out.append(0)
        nv = dict(v); nv['byteOffset'] = len(out); nv['byteLength'] = len(blob); new_views.append(nv); out += blob
    while len(out) % 4: out.append(0)
    js['bufferViews'] = new_views; js['buffers'][0]['byteLength'] = len(out)
    jb = json.dumps(js, separators=(',', ':')).encode();  jb += b' ' * (-len(jb) % 4)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(jb) + 8 + len(out)))
        f.write(struct.pack('<II', len(jb), 0x4E4F534A)); f.write(jb)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)

if __name__ == '__main__':
    a = sys.argv; shrink(a[1], a[2], int(a[3]) if len(a) > 3 else 1024, int(a[4]) if len(a) > 4 else 82)
