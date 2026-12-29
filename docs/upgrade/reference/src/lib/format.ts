const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1, signDisplay: 'negative' })

export const formatNumber = (value: number) => number.format(value)
export const formatArea = (m2: number) => (m2 >= 1e6 ? `${number.format(m2 / 1e6)} km²` : `${number.format(m2)} m²`)
export const formatVolume = (m3: number) => (m3 >= 1e4 ? `${number.format(m3 / 1e4)} 万 m³` : `${number.format(m3)} m³`)
export const formatHeight = (m: number) => (Math.abs(m) >= 1e4 ? `${number.format(m / 1000)} km` : `${number.format(m)} m`)
