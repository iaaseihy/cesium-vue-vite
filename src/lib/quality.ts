export const presets = {
  low:    { pixelRatio: 0.75, msaa: 1, terrainError: 3,   scale: 0.2,  steps: 32,  near: 30, middle: 100, waves: 24 },
  medium: { pixelRatio: 1,    msaa: 1, terrainError: 2,   scale: 0.25, steps: 48,  near: 45, middle: 150, waves: 40 },
  high:   { pixelRatio: 2,    msaa: 4, terrainError: 1.6, scale: 0.5,  steps: 104, near: 60, middle: 210, waves: 56 },
} as const

export type Quality = keyof typeof presets

export function qualityOf(value: unknown): Quality {
  return value === 'high' || value === 'low' ? value : 'medium'
}

export function pixelRatio(quality: Quality, dpr: number): number {
  return Math.min(presets[quality].pixelRatio, dpr)
}
