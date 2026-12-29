"""找一张可公开使用、能访问的全球云图，以及 Mac 端也能用的开源字体信息。"""
import json
import os
import urllib.parse
import urllib.request

os.makedirs('/tmp/assets', exist_ok=True)
os.chdir('/tmp/assets')
UA = {'User-Agent': 'geo-lab-asset-check/1.0 (personal project)'}


def get(url, timeout=60):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout)


for query in ('blue marble clouds NASA 2048', 'cloud combined NASA earth map', 'global cloud map equirectangular'):
    params = urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': 6, 'gsrlimit': 10, 'gsrsearch': query,
        'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiextmetadatafilter': 'LicenseShortName|Credit'})
    try:
        pages = json.load(get('https://commons.wikimedia.org/w/api.php?' + params, 30)).get('query', {}).get('pages', {})
        for p in pages.values():
            i = p['imageinfo'][0]
            print(p['title'], i['width'], i['height'], i['extmetadata'].get('LicenseShortName', {}).get('value'), i['url'])
    except Exception as e:
        print('wiki', query, type(e).__name__, e)

for name, url in {
    'neo.jpg': 'https://neo.gsfc.nasa.gov/servlet/RenderData?si=1787328&cs=gs&format=JPEG&width=3600&height=1800',
    'gibs.jpg': 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0'
                '&LAYERS=VIIRS_SNPP_CorrectedReflectance_TrueColor&CRS=EPSG:4326&BBOX=-90,-180,90,180&WIDTH=2048&HEIGHT=1024'
                '&FORMAT=image/jpeg&TIME=2024-07-15',
    'three-planet.jpg': 'https://raw.githubusercontent.com/mrdoob/three.js/r188/examples/textures/planets/earth_clouds_1024.png',
    'three-2048.jpg': 'https://raw.githubusercontent.com/mrdoob/three.js/r188/examples/textures/planets/earth_clouds_2048.png',
}.items():
    try:
        data = get(url).read()
        open(name, 'wb').write(data)
        from PIL import Image
        im = Image.open(name)
        print(name, len(data), im.size, im.mode)
    except Exception as e:
        print(name, type(e).__name__, str(e)[:120])
