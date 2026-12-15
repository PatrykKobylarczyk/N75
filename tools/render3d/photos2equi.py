"""Zdjęcia z drona (bez metadanych) -> panorama equirectangular w konwencji modelu mieszkania (środek = -Z, prawo = +X).
Każde zdjęcie: (plik, yaw w stopniach: 0 = -Z, +90 = +X; pitch; poziome pole widzenia). Luki: panorama z makiety 3D."""
import sys, json, numpy as np
from PIL import Image, ImageFilter
cfg = json.load(open(sys.argv[1])); base = Image.open(sys.argv[2]).convert('RGB'); out = sys.argv[3]; W = int(sys.argv[4]); H = W // 2
base = np.asarray(base.resize((W, H), Image.BICUBIC), np.float32)
# niebo: gradient w kolorze nieba ze zdjęć (bez dachów i słońca z makiety); makieta zostaje tylko poniżej horyzontu
_vv = (np.arange(H) + .5) / H; _ph = (.5 - _vv) * np.pi
_k = np.clip(np.sin(np.maximum(_ph, 0)) ** .6, 0, 1)[:, None, None]
_hor = np.array([205, 218, 232], np.float32); _zen = np.array([96, 150, 214], np.float32)
_sky = _hor * (1 - _k) + _zen * _k
_m = np.clip((_ph[:, None, None] + np.radians(1.5)) / np.radians(3), 0, 1)
base = base * (1 - _m) + np.broadcast_to(_sky, base.shape) * _m
u = (np.arange(W) + .5) / W; v = (np.arange(H) + .5) / H
TH, PH = np.meshgrid((u - .5) * 2 * np.pi, (.5 - v) * np.pi)
D = np.stack([np.sin(TH) * np.cos(PH), np.sin(PH), -np.cos(TH) * np.cos(PH)], -1)
acc = np.zeros((H, W, 3), np.float32); wsum = np.zeros((H, W), np.float32)
for c in cfg:
    im = Image.open(c['f']).convert('RGB'); iw, ih = im.size; A = np.asarray(im, np.float32)
    y, p, hf = np.radians(c['yaw']), np.radians(c['pitch']), np.radians(c.get('hfov', 72))
    f = np.array([np.sin(y) * np.cos(p), np.sin(p), -np.cos(y) * np.cos(p)])
    r = np.array([np.cos(y), 0, np.sin(y)]); up = np.cross(r, f)
    t = D @ f; ok = t > 0.05
    tx = np.tan(hf / 2); ty = tx * ih / iw
    x = (D @ r) / np.maximum(t, 1e-6) / tx; yy = (D @ up) / np.maximum(t, 1e-6) / ty
    m = ok & (np.abs(x) < 1) & (np.abs(yy) < 1)
    px = ((x + 1) / 2 * (iw - 1)).astype(int).clip(0, iw - 1); py = ((1 - yy) / 2 * (ih - 1)).astype(int).clip(0, ih - 1)
    wgt = np.where(m, np.clip(1 - np.abs(x), 0, 1) ** 4 * np.clip(1 - np.abs(yy), 0, 1) ** 1.5 * c.get('w', 1.0), 0).astype(np.float32)
    acc += A[py, px] * wgt[..., None]; wsum += wgt
cov = np.clip(wsum / (wsum.max() * 0.04 + 1e-6), 0, 1)   # pokrycie zdjęciami (miękkie krawędzie)
cov = np.asarray(Image.fromarray((cov * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(W / 400)), np.float32) / 255
img = acc / np.maximum(wsum, 1e-6)[..., None]
res = img * cov[..., None] + base * (1 - cov[..., None])
Image.fromarray(res.clip(0, 255).astype(np.uint8)).save(out, quality=90)
print('ok', out)
