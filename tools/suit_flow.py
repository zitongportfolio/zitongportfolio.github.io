"""Flow between neighbouring photographs of the tailoring turntable.

For each in-between angle the page draws, once with each of the two neighbouring photographs alone (canvas._only),
the dress form and suit as that photograph projects them (capflow.py). The optical flow between the two pictures says
where each fold, seam and hem of one picture lies in the other; the page moves both pictures along it while dissolving
them, so the two meet pixel for pixel instead of showing a seam or a double edge.

usage: python3 tools/suit_flow.py <frames dir> <N per quarter> dist/media/tailoring-flow.png
(frames from tools/suit_capflow.py; opt.flow in startTurn: n = N, s = .5, tile = [60, 100])
"""
import sys, numpy as np, cv2
from PIL import Image
D, N, OUT = sys.argv[1], int(sys.argv[2]), sys.argv[3]
TW, TH = 60, 100
def load(p):
    a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32) / 255.
    al = a[..., 3]; rgb = a[..., :3] / np.maximum(al[..., None], 1e-4)
    lum = (rgb @ np.array([.3, .59, .11], np.float32)) * al + .08 * (1 - al)
    return lum, al
SC = 4   # flow measured at a quarter of the canvas size: only the broad registration is wanted
def small(x): return cv2.resize(x, (x.shape[1] // SC, x.shape[0] // SC), interpolation=cv2.INTER_AREA)
def hp(l, s):
    k = int(s * 3) * 2 + 1; return l - cv2.GaussianBlur(l, (k, k), s)
def flow(a, b):
    # seams, folds and outlines rather than the overall brightness, which differs from photograph to photograph
    return cv2.calcOpticalFlowFarneback(a, b, None, .5, 5, 31, 5, 7, 1.5, 0)
def prep(l, al): return np.clip(128 + (hp(l, 24 / SC) + .3 * (al - .5)) * 400, 0, 255).astype(np.uint8)
def sample(F, G):  # G sampled at x + F(x)
    h, w = F.shape[:2]; gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(G, gx + F[..., 0], gy + F[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def fill(F, m, s1, s2):
    k1 = int(s1 * 3) * 2 + 1; k2 = int(s2 * 3) * 2 + 1
    num = cv2.GaussianBlur(F * m[..., None], (k1, k1), s1); den = cv2.GaussianBlur(m, (k1, k1), s1)[..., None]
    out = np.where(den > 1e-3, num / np.maximum(den, 1e-6), 0)
    return cv2.GaussianBlur(out.astype(np.float32), (k2, k2), s2)
tiles, mags = {}, []
for q in range(4):
    for j in range(1, N + 1):
        la, aa = load(f'{D}/q{q}_j{j:02d}_A.png'); lb, ab = load(f'{D}/q{q}_j{j:02d}_B.png')
        la, aa, lb, ab = small(la), small(aa), small(lb), small(ab)
        pa, pb = prep(la, aa), prep(lb, ab)
        fab, fba = flow(pa, pb), flow(pb, pa)
        cab = np.linalg.norm(fab + sample(fab, fba), axis=2) < 1.5
        cba = np.linalg.norm(fba + sample(fba, fab), axis=2) < 1.5
        mab = (cab & (aa > .5) & (sample(fab, ab) > .5)).astype(np.float32)
        mba = (cba & (ab > .5) & (sample(fba, aa) > .5)).astype(np.float32)
        CL = 60   # no part moves further than this (canvas pixels)
        fab, fba = [np.clip(fill(f, m, 40 / SC, 16 / SC) * SC, -CL, CL) for f, m in ((fab, mab), (fba, mba))]
        mags.append(np.percentile(np.abs(np.concatenate([fab, fba])), 99.5))
        tiles[q, j] = [cv2.resize(f, (TW, TH), interpolation=cv2.INTER_AREA) for f in (fab, fba)]
S = .5
atlas = np.zeros((TH * 8, TW * N, 3), np.uint8)
for (q, j), (fab, fba) in tiles.items():
    for r, f in ((q * 2, fab), (q * 2 + 1, fba)):
        t = np.clip(np.round(128 + f / S), 0, 255).astype(np.uint8)
        atlas[r * TH:(r + 1) * TH, (j - 1) * TW:j * TW, :2] = t
        atlas[r * TH:(r + 1) * TH, (j - 1) * TW:j * TW, 2] = 128
Image.fromarray(atlas).save(OUT, optimize=True)
print('scale', round(S, 4), 'max', [round(float(m), 1) for m in mags[::5]])
