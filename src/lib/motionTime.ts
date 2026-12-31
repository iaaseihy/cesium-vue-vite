/** 仅在变速时更新锚点，避免把新速度追溯到整个运行时段。 */
export function motionTime(startMs: number, speed: number) {
  let elapsed = 0
  return (nowMs: number, nextSpeed = speed): number => {
    const seconds = elapsed + (nowMs - startMs) * 0.001 * speed
    if (nextSpeed !== speed) {
      elapsed = seconds
      startMs = nowMs
      speed = nextSpeed
    }
    return seconds
  }
}
