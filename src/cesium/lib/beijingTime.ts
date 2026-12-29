import { JulianDate } from 'cesium'

/** 夏至当天的北京时间（小时，可带小数）换算成场景时间。 */
export const beijingTime = (hour: number): JulianDate =>
  JulianDate.addHours(JulianDate.fromIso8601('2026-06-21T00:00:00Z'), hour - 8, new JulianDate())
