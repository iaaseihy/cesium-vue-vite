export function gridStep(span: number, density: number) {
  return [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 45, 60]
    .find(step => step * density >= span) ?? 60
}

export function angleLabel(degrees: number, latitude: boolean) {
  const v = Math.round(((degrees + 540) % 360 - 180) * 1000) / 1000
  const suffix = latitude ? (v < 0 ? 'S' : 'N') : (v < 0 ? 'W' : 'E')
  return `${Math.abs(v)}°${v === 0 || Math.abs(v) === 180 ? '' : suffix}`
}
