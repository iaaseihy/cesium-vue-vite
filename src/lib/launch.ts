export const duration = 60

export function launchAt(seconds: number) {
  const ramp = (start: number, end: number) => Math.min(1, Math.max(0, (seconds - start) / (end - start)))
  const t = ramp(3, duration)
  const booster = ramp(34, 40), fairing = ramp(29, 34), ignition = ramp(0, 2)
  const stages: Record<string, number> = {
    'SRBFlames Size': ignition * (1 - ramp(14, 15)),
    'SRBs Separate': 10 * ramp(15, 17), 'SRBs Drop': -100 * ramp(17, 22), 'SRBs Size': 1 - ramp(22, 23),
    'BoosterFlames Size': ignition * (1 - ramp(33, 34)),
    'Fairing Open': 45 * ramp(26, 29), 'Fairing Separate': -10 * ramp(27, 30),
    'Fairing Drop': -150 * fairing, 'Fairing Size': 1 - ramp(33, 34),
    'Booster MoveZ': -150 * booster, 'Booster Size': 1 - ramp(39, 40),
    'InterstageAdapter MoveZ': -150 * ramp(39, 43), 'InterstageAdapter Size': 1 - ramp(42, 43),
    'UpperStageFlames Size': ramp(40, 42) * (1 - ramp(58, 60)),
  }
  const phase = seconds === 0 ? '待发射' : seconds < 3 ? '点火' : seconds < 15 ? '升空' : seconds < 23 ? '助推器分离'
    : seconds < 26 ? '一级推进' : seconds < 34 ? '整流罩打开' : seconds < 43 ? '级间分离' : seconds < 60 ? '二级推进' : '演示结束'
  return { height: 42000 * t ** 2, east: 30000 * t ** 3, tilt: Math.atan(90000 * t / 84000), stages, phase }
}
