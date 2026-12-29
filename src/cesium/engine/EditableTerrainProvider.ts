import {
  AttributeCompression, BoundingSphere, Cartesian2, Cartesian3, Ellipsoid, EllipsoidalOccluder, Math as CesiumMath,
  OrientedBoundingBox, QuantizedMeshTerrainData, Rectangle,
  type Request, type TerrainData, type TerrainProvider,
} from 'cesium'

export interface TerrainEdit {
  /** 编辑影响范围（弧度）。 */
  rectangle: Rectangle
  /** 输入弧度坐标与原始高程，返回编辑后高程；范围外原样返回。 */
  apply(longitude: number, latitude: number, height: number): number
}

const GRID = 65
const MAX = 32767

/**
 * 包装任意地形源并按区域改写高程。未命中编辑区的瓦片原样透传，
 * 命中的瓦片重采样成规则网格并重新生成法线，因此光照、水面、贴地要素均保持可用。
 */
export class EditableTerrainProvider {
  constructor(readonly base: TerrainProvider, readonly edits: readonly TerrainEdit[]) {}

  get tilingScheme() { return this.base.tilingScheme }
  get errorEvent() { return this.base.errorEvent }
  get credit() { return this.base.credit }
  get hasWaterMask() { return this.base.hasWaterMask }
  get hasVertexNormals() { return this.base.hasVertexNormals }
  get availability() { return this.base.availability }
  getLevelMaximumGeometricError(level: number) { return this.base.getLevelMaximumGeometricError(level) }
  getTileDataAvailable(x: number, y: number, level: number) { return this.base.getTileDataAvailable(x, y, level) }
  loadTileDataAvailability(x: number, y: number, level: number) { return this.base.loadTileDataAvailability(x, y, level) }

  requestTileGeometry(x: number, y: number, level: number, request?: Request): Promise<TerrainData> | undefined {
    const pending = this.base.requestTileGeometry(x, y, level, request)
    const rectangle = this.tilingScheme.tileXYToRectangle(x, y, level)
    const edits = this.edits.filter((edit) => Rectangle.intersection(edit.rectangle, rectangle) !== undefined)
    if (!pending || edits.length === 0) return pending
    return pending.then((data) => this.rebuild(data, rectangle, edits, x, y, level))
  }

  private rebuild(data: TerrainData, rectangle: Rectangle, edits: TerrainEdit[], x: number, y: number, level: number): TerrainData {
    const count = GRID * GRID
    const heights = new Float64Array(count)
    const positions: Cartesian3[] = new Array(count)
    let minimumHeight = Infinity
    let maximumHeight = -Infinity
    for (let row = 0; row < GRID; row++) {
      const latitude = CesiumMath.lerp(rectangle.south, rectangle.north, row / (GRID - 1))
      for (let column = 0; column < GRID; column++) {
        const longitude = CesiumMath.lerp(rectangle.west, rectangle.east, column / (GRID - 1))
        let height = data.interpolateHeight(rectangle, longitude, latitude) ?? 0
        for (const edit of edits) height = edit.apply(longitude, latitude, height)
        const index = row * GRID + column
        heights[index] = height
        positions[index] = Cartesian3.fromRadians(longitude, latitude, height)
        minimumHeight = Math.min(minimumHeight, height)
        maximumHeight = Math.max(maximumHeight, height)
      }
    }

    const range = Math.max(maximumHeight - minimumHeight, 0.01)
    const vertices = new Uint16Array(count * 3)
    const normals = new Uint8Array(count * 2)
    const encoded = new Cartesian2()
    const eastward = new Cartesian3()
    const northward = new Cartesian3()
    const normal = new Cartesian3()
    const clampIndex = (value: number) => Math.min(GRID - 1, Math.max(0, value))
    for (let row = 0; row < GRID; row++) for (let column = 0; column < GRID; column++) {
      const index = row * GRID + column
      vertices[index] = Math.round((column / (GRID - 1)) * MAX)
      vertices[count + index] = Math.round((row / (GRID - 1)) * MAX)
      vertices[count * 2 + index] = Math.round(((heights[index] - minimumHeight) / range) * MAX)
      Cartesian3.subtract(positions[row * GRID + clampIndex(column + 1)], positions[row * GRID + clampIndex(column - 1)], eastward)
      Cartesian3.subtract(positions[clampIndex(row + 1) * GRID + column], positions[clampIndex(row - 1) * GRID + column], northward)
      Cartesian3.normalize(Cartesian3.cross(eastward, northward, normal), normal)
      AttributeCompression.octEncode(normal, encoded)
      normals[index * 2] = encoded.x
      normals[index * 2 + 1] = encoded.y
    }

    const indices = new Uint16Array((GRID - 1) * (GRID - 1) * 6)
    let cursor = 0
    for (let row = 0; row < GRID - 1; row++) for (let column = 0; column < GRID - 1; column++) {
      const sw = row * GRID + column
      indices.set([sw, sw + 1, sw + GRID, sw + GRID, sw + 1, sw + GRID + 1], cursor)
      cursor += 6
    }
    const edge = (pick: (i: number) => number) => Array.from({ length: GRID }, (_, i) => pick(i))
    const boundingSphere = BoundingSphere.fromPoints(positions)
    const occluder = new EllipsoidalOccluder(Ellipsoid.WGS84, Cartesian3.ZERO)
    const skirt = this.getLevelMaximumGeometricError(level) * 5
    let childTileMask = 0
    const children: [number, number, number][] = [[0, 1, 1], [1, 1, 2], [0, 0, 4], [1, 0, 8]]
    for (const [dx, dy, bit] of children) if (data.isChildAvailable(x, y, x * 2 + dx, y * 2 + dy)) childTileMask |= bit

    return new QuantizedMeshTerrainData({
      quantizedVertices: vertices, indices, encodedNormals: this.hasVertexNormals ? normals : undefined,
      minimumHeight, maximumHeight: minimumHeight + range, boundingSphere,
      orientedBoundingBox: OrientedBoundingBox.fromRectangle(rectangle, minimumHeight, minimumHeight + range),
      horizonOcclusionPoint: occluder.computeHorizonCullingPointPossiblyUnderEllipsoid(boundingSphere.center, positions, minimumHeight)
        ?? boundingSphere.center,
      southIndices: edge((i) => i), northIndices: edge((i) => (GRID - 1) * GRID + i),
      westIndices: edge((i) => i * GRID), eastIndices: edge((i) => i * GRID + GRID - 1),
      southSkirtHeight: skirt, northSkirtHeight: skirt, westSkirtHeight: skirt, eastSkirtHeight: skirt,
      childTileMask, waterMask: data.waterMask as Uint8Array | undefined,
    })
  }
}
