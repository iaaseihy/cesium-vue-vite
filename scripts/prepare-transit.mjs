import { readFileSync, writeFileSync } from 'node:fs'
import { fromBaidu } from '../src/lib/coords.ts'

const tracks = JSON.parse(readFileSync('legacy/src/components/views/cesium/multiRoutesPlay/bus.json', 'utf8'))
const routes = tracks.map(rows => ({
  line: rows[0].bus_line_id,
  samples: rows.map(({ gps_time, lng, lat }) => {
    const [h, m, s] = gps_time.slice(11).split(':').map(Number)
    const [x, y] = fromBaidu(Number(lng), Number(lat))
    return [h * 3600 + m * 60 + s, +x.toFixed(6), +y.toFixed(6)]
  }).sort((a, b) => a[0] - b[0]),
}))
writeFileSync('public/data/transit.json', JSON.stringify(routes))
