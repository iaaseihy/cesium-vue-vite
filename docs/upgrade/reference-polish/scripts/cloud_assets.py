"""生成体积云用的两张贴图：全球云量图、三维噪声切片图。"""
import os

import numpy as np
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree

Image.MAX_IMAGE_PIXELS = None
OUT = '/workspace/project/cesium-vue-vite/public/textures/clouds/'
os.makedirs(OUT, exist_ok=True)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---- 云量图 ----
W, H = 4096, 2048
cloudy, clear = (np.asarray(Image.open('/tmp/assets/' + n).convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 255 for n in ('cloudy.jpg', 'clear.jpg'))
room = 1 - clear
weight = (room ** 2).sum(-1)
alpha = np.clip(((cloudy - clear) * room).sum(-1) / np.maximum(weight, 1e-3), 0, 1)
lat = 90 - (np.arange(H) + 0.5) / H * 180
trust = np.clip((weight - 0.12) / 0.3, 0, 1)
trust = np.asarray(Image.fromarray((trust * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(10)), np.float32) / 255
trust *= (1 - smooth(60, 68, np.abs(lat)))[:, None]
low, high = np.percentile(alpha[np.abs(lat) < 58], [10, 99])
alpha = np.clip((alpha - low) / (high - low), 0, 1)
# 两极取关于南北纬 58 度镜像的真实云纹，并错开经度；荒漠取同纬度的稀疏云。
mirrored = np.where(np.abs(lat) > 58, np.sign(lat) * (116 - np.abs(lat)), lat)
rows = np.clip(((90 - mirrored) / 180 * H).astype(int), 0, H - 1)
donor = np.roll(alpha[rows], 1500, axis=1)
donor *= np.where(np.abs(lat) > 55, 0.9, 0.35)[:, None]
cover = alpha * trust + donor * (1 - trust)
Image.fromarray((cover * 255).astype(np.uint8)).save(OUT + 'cover.webp', quality=84, method=6)
Image.fromarray((cover * 255).astype(np.uint8)).resize((1600, 800), Image.LANCZOS).save('/tmp/shots/cover.png')

# ---- 可平铺三维噪声 ----
N = 128
rng = np.random.default_rng(11)
axis = (np.arange(N) + 0.5) / N
grid = np.stack(np.meshgrid(axis, axis, axis, indexing='ij'), -1).reshape(-1, 3)  # z, y, x


def worley(freq):
    cell = np.stack(np.meshgrid(*[np.arange(freq)] * 3, indexing='ij'), -1).reshape(-1, 3)
    points = ((cell + rng.random(cell.shape)) / freq) % 1.0
    distance, _ = cKDTree(points, boxsize=1.0).query(grid, workers=-1)
    return (1 - np.clip(distance * freq, 0, 1)).reshape(N, N, N)


def perlin(freq):
    g = rng.normal(size=(freq, freq, freq, 3))
    g /= np.linalg.norm(g, axis=-1, keepdims=True)
    p = grid * freq
    i = np.floor(p).astype(int)
    f = p - i
    u = f * f * f * (f * (f * 6 - 15) + 10)
    total = np.zeros(len(p))
    for c in np.ndindex(2, 2, 2):
        c = np.array(c)
        k = (i + c) % freq
        total += (g[k[:, 0], k[:, 1], k[:, 2]] * (f - c)).sum(-1) * np.prod(np.where(c == 1, u, 1 - u), axis=-1)
    return total.reshape(N, N, N)


def stretch(a):
    lo, hi = np.percentile(a, [0.5, 99.5])
    return np.clip((a - lo) / (hi - lo), 0, 1)


fbm = stretch(sum(perlin(f) * 0.5 ** k for k, f in enumerate((4, 8, 16, 32))))
billow = worley(4) * 0.625 + worley(8) * 0.25 + worley(16) * 0.125
shape = stretch(fbm * (1 - (billow - 1)) * 0.5 + billow * 0.75)
detail = stretch(worley(8) * 0.5 + worley(16) * 0.3 + worley(32) * 0.2)
print('shape mean/std', shape.mean().round(3), shape.std().round(3), 'detail', detail.mean().round(3), detail.std().round(3))


def atlas(v):
    return (v.reshape(8, 16, N, N).transpose(0, 2, 1, 3).reshape(8 * N, 16 * N) * 255).astype(np.uint8)


sheet = Image.fromarray(np.concatenate([atlas(shape), atlas(detail)]))
sheet.save(OUT + 'noise.webp', quality=86, method=6)
for f in os.listdir(OUT):
    print(f, os.path.getsize(OUT + f) // 1024, 'KB', Image.open(OUT + f).size)
