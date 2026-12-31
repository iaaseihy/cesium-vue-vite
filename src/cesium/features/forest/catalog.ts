/** 由 scripts/trees/bake.mjs 生成，不要手改。顺序就是树种编号；height 树高，radius 远景贴图半径，crown 树冠半径，单位米。 */
export const CATALOG = [
  {
    id: 'spruce', bark: 'pine', height: 21, radius: 11.425, crown: 6.346,
    near: { vertexOffset: 0, vertexCount: 26111, indexOffset: 731108, indexCount: 59616 },
    middle: { vertexOffset: 850340, vertexCount: 9957, indexOffset: 1129136, indexCount: 15336 },
  },
  {
    id: 'pine', bark: 'pine', height: 26, radius: 14.176, crown: 8.571,
    near: { vertexOffset: 1159808, vertexCount: 22217, indexOffset: 1781884, indexCount: 58176 },
    middle: { vertexOffset: 1898236, vertexCount: 7317, indexOffset: 2103112, indexCount: 11376 },
  },
  {
    id: 'oak', bark: 'oak', height: 15, radius: 8.272, crown: 6.756,
    near: { vertexOffset: 2125864, vertexCount: 24060, indexOffset: 2799544, indexCount: 41418 },
    middle: { vertexOffset: 2882380, vertexCount: 5716, indexOffset: 3042428, indexCount: 9732 },
  },
  {
    id: 'ash', bark: 'oak', height: 18, radius: 10.158, crown: 8.211,
    near: { vertexOffset: 3061892, vertexCount: 28399, indexOffset: 3857064, indexCount: 60000 },
    middle: { vertexOffset: 3977064, vertexCount: 6219, indexOffset: 4151196, indexCount: 11904 },
  },
  {
    id: 'birch', bark: 'birch', height: 17, radius: 8.631, crown: 4.164,
    near: { vertexOffset: 4175004, vertexCount: 7600, indexOffset: 4387804, indexCount: 21600 },
    middle: { vertexOffset: 4431004, vertexCount: 2412, indexOffset: 4498540, indexCount: 6864 },
  },
  {
    id: 'bush', bark: 'oak', height: 2.6, radius: 1.99, crown: 1.754,
    near: { vertexOffset: 4512268, vertexCount: 16315, indexOffset: 4969088, indexCount: 41616 },
    middle: { vertexOffset: 5052320, vertexCount: 2811, indexOffset: 5131028, indexCount: 5040 },
  },
] as const
