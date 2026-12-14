"""Pull the bone-rotation tracks out of an animation GLB into compact JSON.
usage: extract_anim.py in.glb out.json [fps]"""
import json, struct, sys

def extract(src, fps=15):
    data = open(src, 'rb').read(); off = 12; chunks = []
    while off < len(data):
        ln, typ = struct.unpack('<II', data[off:off + 8]); chunks.append(data[off + 8:off + 8 + ln]); off += 8 + ln
    js = json.loads(chunks[0]); bin_ = chunks[1]
    def acc(i):
        a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        start = v.get('byteOffset', 0) + a.get('byteOffset', 0); stride = v.get('byteStride', 4 * n)
        return [struct.unpack_from('<%df' % n, bin_, start + k * stride) for k in range(a['count'])]
    an = max(js['animations'], key=lambda a: len(a['channels'])); tracks = {}; dur = 0
    for ch in an['channels']:
        if ch['target']['path'] != 'rotation': continue
        sm = an['samplers'][ch['sampler']]; t = [x[0] for x in acc(sm['input'])]; q = acc(sm['output'])
        name = js['nodes'][ch['target']['node']].get('name'); dur = max(dur, t[-1])
        tracks[name] = (t, q)
    n = max(2, int(round(dur * fps)) + 1); out = {}
    for name, (t, q) in tracks.items():
        vals = []; j = 0
        for k in range(n):
            x = dur * k / (n - 1)
            while j < len(t) - 2 and t[j + 1] < x: j += 1
            a, b = q[j], q[min(j + 1, len(q) - 1)]; span = t[min(j + 1, len(t) - 1)] - t[j]; u = 0 if span <= 0 else min(1, max(0, (x - t[j]) / span))
            if sum(p * r for p, r in zip(a, b)) < 0: b = tuple(-c for c in b)
            v = [p + (r - p) * u for p, r in zip(a, b)]; m = sum(c * c for c in v) ** .5 or 1
            vals += [round(c / m, 4) for c in v]
        out[name] = vals
    return {'dur': round(dur, 3), 'n': n, 'tracks': out}

if __name__ == '__main__':
    r = extract(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 15)
    json.dump(r, open(sys.argv[2], 'w'), separators=(',', ':')); print(sys.argv[2], r['dur'], 's', r['n'], 'frames', len(r['tracks']), 'bones')
