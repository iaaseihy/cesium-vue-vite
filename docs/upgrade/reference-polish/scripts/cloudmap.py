"""由 NASA Blue Marble 的有云、无云两张全球图反解云量。两张都是公有领域。"""
import os
import urllib.request

import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
os.makedirs('/tmp/assets', exist_ok=True)
os.chdir('/tmp/assets')
BASE = 'https://upload.wikimedia.org/wikipedia/commons/'
UA = {'User-Agent': 'geo-lab-asset-check/1.0 (personal project)'}
for name, path in {'cloudy.jpg': '6/6b/Land_ocean_ice_cloud_hires.jpg', 'clear.jpg': 'd/d6/Nasa_land_ocean_ice_8192.jpg'}.items():
    if not os.path.exists(name):
        data = urllib.request.urlopen(urllib.request.Request(BASE + path, headers=UA), timeout=180).read()
        open(name, 'wb').write(data)
    print(name, os.path.getsize(name), Image.open(name).size)

size = (4096, 2048)
cloudy, clear = (np.asarray(Image.open(n).convert('RGB').resize(size, Image.LANCZOS), np.float32) / 255 for n in ('cloudy.jpg', 'clear.jpg'))
print('median offset', np.median(cloudy - clear, axis=(0, 1)))

# cloudy = clear * (1 - a) + a，对三个通道做最小二乘。
room = 1 - clear
weight = (room ** 2).sum(-1)
alpha = ((cloudy - clear) * room).sum(-1) / np.maximum(weight, 1e-3)
# 雪地本来就是白的，反解不可靠，改用周围的平均云量补上。
trust = np.clip((weight - 0.12) / 0.3, 0, 1)
alpha = np.clip(alpha, 0, 1)


def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


fill = blur(alpha * trust, 40) / np.maximum(blur(trust, 40), 0.02)
alpha = alpha * trust + np.clip(fill, 0, 1) * (1 - trust)
low, high = np.percentile(alpha, [8, 99])
alpha = np.clip((alpha - low) / (high - low), 0, 1)
print('coverage percentiles', np.percentile(alpha, [10, 25, 50, 75, 90]).round(3), 'untrusted', float((trust < 0.5).mean()).__round__(3))

out = Image.fromarray((alpha * 255).astype(np.uint8))
out.save('cloud-cover.webp', quality=82, method=6)
print('webp', os.path.getsize('cloud-cover.webp'))
out.resize((1600, 800), Image.LANCZOS).save('/tmp/shots/cover.png')
# 东亚局部，看细节是否够用。
out.crop((3000, 400, 3800, 850)).save('/tmp/shots/cover-east-asia.png')
