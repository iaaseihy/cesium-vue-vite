"""把烘焙出的 GLB 打包成森林用的资源：一份二进制网格、一张叶片图集、一张树皮、一张远景多角度图。"""
import io
import json
import os
import struct

import numpy as np
from PIL import Image, ImageFilter

SRC = '/tmp/trees/out/'
OUT = '/workspace/project/cesium-vue-vite/public/textures/forest/'
os.makedirs(OUT, exist_ok=True)
IDS = ['pine', 'oak', 'ash', 'bush']
TYPES = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}
SIZES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def bleed(image):
    """把颜色扩散到透明区域，缩小后边缘才不会发黑。"""
    a = np.asarray(image.convert('RGBA'), np.float32) / 255
    rgb, alpha = a[..., :3] * a[..., 3:], a[..., 3:]
    result, filled = a[..., :3].copy(), alpha[..., 0] > 0.5
    for radius in (2, 6, 18, 60):
        blur = [np.asarray(Image.fromarray((c * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius)), np.float32) for c in np.moveaxis(np.concatenate([rgb, alpha], -1), -1, 0)]
        weight = blur[3]
        usable = (~filled) & (weight > 2)
        for c in range(3):
            result[..., c][usable] = np.clip(blur[c][usable] / weight[usable], 0, 1)
        filled |= usable
    mean = (rgb.sum((0, 1)) / alpha.sum())
    result[~filled] = mean
    return Image.fromarray((np.concatenate([result, alpha], -1) * 255).round().astype(np.uint8), 'RGBA')


leaves = Image.new('RGBA', (1024, 1024))
blob, meta, bark_image = bytearray(), [], None
for index, name in enumerate(IDS):
    data = open(f'{SRC}{name}.glb', 'rb').read()
    length = struct.unpack_from('<I', data, 12)[0]
    gltf, body = json.loads(data[20:20 + length]), data[28 + length:]

    def read(i):
        a = gltf['accessors'][i]
        v = gltf['bufferViews'][a['bufferView']]
        assert 'byteStride' not in v or v['byteStride'] == SIZES[a['type']] * np.dtype(TYPES[a['componentType']]).itemsize
        raw = np.frombuffer(body, TYPES[a['componentType']], a['count'] * SIZES[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0))
        return raw.reshape(a['count'], SIZES[a['type']]) / (255 if a.get('normalized') else 1)

    vertices, indices, base = [], [], 0
    for mesh in gltf['meshes']:
        prim = mesh['primitives'][0]
        material = gltf['materials'][prim['material']]
        is_leaf = material.get('alphaMode') == 'MASK'
        info = material['pbrMetallicRoughness']['baseColorTexture']
        view = gltf['bufferViews'][gltf['images'][gltf['textures'][info['index']]['source']]['bufferView']]
        image = Image.open(io.BytesIO(body[view.get('byteOffset', 0):][:view['byteLength']]))
        at = prim['attributes']
        position, normal, uv, color = (read(at[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0'))
        if is_leaf:
            cell = np.array([index % 2, index // 2])
            leaves.paste(image.convert('RGBA').resize((512, 512)), tuple(int(c) * 512 for c in cell))
            uv = (np.clip(uv, 0.004, 0.996) + cell) / 2
        else:
            uv = uv * np.array(info.get('extensions', {}).get('KHR_texture_transform', {}).get('scale', [1, 1]))
            if name == 'oak':
                bark_image = image.convert('RGB')
        count = len(position)
        row = np.zeros(count, np.dtype([('p', '<f4', 3), ('n', 'i1', 4), ('uv', '<f4', 2), ('c', 'u1', 4)]))
        row['p'], row['uv'] = position, uv
        row['n'][:, :3] = np.clip(normal * 127, -127, 127).round()
        row['c'][:, :3] = np.clip(color[:, :3] * 255, 0, 255).round()
        row['c'][:, 3] = 255 if is_leaf else 0
        vertices.append(row)
        indices.append(read(prim['indices']).astype(np.int64).ravel() + base)
        base += count
    assert base < 65536
    v, i = np.concatenate(vertices), np.concatenate(indices).astype('<u2')
    p = v['p']
    top = float(p[:, 1].max())
    radius = max(top / 2, float(np.hypot(np.abs(p[:, 0]).max(), np.abs(p[:, 2]).max())))
    entry = {'id': name, 'height': round(top, 3), 'radius': round(radius, 3), 'vertexOffset': len(blob), 'vertexCount': len(v)}
    blob += v.tobytes()
    entry |= {'indexOffset': len(blob), 'indexCount': len(i)}
    blob += i.tobytes() + b'\0' * (-len(i.tobytes()) % 4)
    meta.append(entry)

open(OUT + 'trees.bin', 'wb').write(blob)
bleed(leaves).save(OUT + 'leaves.webp', quality=88, method=6, exact=True)
bark_image.save(OUT + 'bark.webp', quality=82, method=6)
bleed(Image.open(SRC + 'impostors.png')).save(OUT + 'impostors.webp', quality=86, method=6, exact=True)
open(OUT + 'LICENSE.txt', 'w').write('Tree geometry and textures generated with ez-tree (https://github.com/dgreenheck/ez-tree)\n\n' + open('/tmp/trees/node_modules/@dgreenheck/ez-tree/LICENSE').read())
print(json.dumps(meta, indent=1))
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(OUT + f) // 1024, 'KB')
