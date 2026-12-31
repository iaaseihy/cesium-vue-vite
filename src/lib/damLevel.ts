export function damLevel(up: number, down: number, opening: number, seconds: number) {
  const transfer = Math.min(Math.max(up - down, 0) / 2, Math.max(0, seconds) * Math.min(1, Math.max(opening, 0)) * 0.6)
  return { up: up - transfer, down: down + transfer }
}
