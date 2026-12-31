import type { FeatureContext } from '@/cesium/engine/FeatureContext'
import { drawPath } from './drawPath'

export const drawPolygon = (ctx: FeatureContext) => drawPath(ctx, 'area')
