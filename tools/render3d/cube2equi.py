"""6 kadrów 90° (makieta) -> panorama equirectangular w konwencji modelu mieszkania:
u = 0.5 + atan2(dx, -dz)/2π (środek = -Z, prawo = +X), v = 0.5 - asin(dy)/π (góra obrazu = niebo)."""
import sys, numpy as np
from PIL import Image
src, out, W = sys.argv[1], sys.argv[2], int(sys.argv[3])
F = [np.asarray(Image.open(f'{src}/face{i}.jpg').convert('RGB'), dtype=np.float32) for i in range(6)]
S = F[0].shape[0]
# (kierunek, góra) jak w makieta.js; prawo = kierunek × góra
FD = [([1,0,0],[0,1,0]), ([-1,0,0],[0,1,0]), ([0,1,0],[0,0,-1]), ([0,-1,0],[0,0,1]), ([0,0,1],[0,1,0]), ([0,0,-1],[0,1,0])]
H = W // 2
u = (np.arange(W) + .5) / W; v = (np.arange(H) + .5) / H
th = (u - .5) * 2 * np.pi; ph = (.5 - v) * np.pi
TH, PH = np.meshgrid(th, ph)
d = np.stack([np.sin(TH) * np.cos(PH), np.sin(PH), -np.cos(TH) * np.cos(PH)], -1)
img = np.zeros((H, W, 3), np.float32); best = np.full((H, W), -1e9)
for i, (f, up) in enumerate(FD):
    f = np.array(f, float); up = np.array(up, float); r = np.cross(f, up)
    t = d @ f
    m = (t > 0) & (t > best)
    x = (d @ r) / np.maximum(t, 1e-6); y = (d @ up) / np.maximum(t, 1e-6)
    m &= (np.abs(x) <= 1.001) & (np.abs(y) <= 1.001)
    px = np.clip(((x + 1) / 2 * S).astype(int), 0, S - 1); py = np.clip(((1 - y) / 2 * S).astype(int), 0, S - 1)
    img[m] = F[i][py[m], px[m]]; best[m] = t[m]
Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(out, quality=88)
print('ok', out, W, H)
