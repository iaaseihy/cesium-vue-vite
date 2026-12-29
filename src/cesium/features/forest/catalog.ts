/** 由 scripts/trees/bake.mjs 生成，不要手改。顺序就是树种编号；height 树高，radius 远景贴图半径，crown 树冠半径，单位米。 */
export const CATALOG = [
  {
    id: 'spruce', bark: 'pine', height: 21, radius: 11.425, crown: 6.346,
    near: { vertexOffset: 0, vertexCount: 26111, indexOffset: 731108, indexCount: 59616 },
    middle: { vertexOffset: 850340, vertexCount: 4053, indexOffset: 963824, indexCount: 6480 },
  },
  {
    id: 'pine', bark: 'pine', height: 26, radius: 14.176, crown: 8.571,
    near: { vertexOffset: 976784, vertexCount: 22217, indexOffset: 1598860, indexCount: 58176 },
    middle: { vertexOffset: 1715212, vertexCount: 2997, indexOffset: 1799128, indexCount: 4896 },
  },
  {
    id: 'oak', bark: 'oak', height: 15, radius: 8.272, crown: 6.756,
    near: { vertexOffset: 1808920, vertexCount: 24060, indexOffset: 2482600, indexCount: 41418 },
    middle: { vertexOffset: 2565436, vertexCount: 5716, indexOffset: 2725484, indexCount: 9732 },
  },
  {
    id: 'ash', bark: 'oak', height: 18, radius: 10.158, crown: 8.211,
    near: { vertexOffset: 2744948, vertexCount: 28399, indexOffset: 3540120, indexCount: 60000 },
    middle: { vertexOffset: 3660120, vertexCount: 6219, indexOffset: 3834252, indexCount: 11904 },
  },
  {
    id: 'birch', bark: 'birch', height: 17, radius: 8.631, crown: 4.164,
    near: { vertexOffset: 3858060, vertexCount: 7600, indexOffset: 4070860, indexCount: 21600 },
    middle: { vertexOffset: 4114060, vertexCount: 2412, indexOffset: 4181596, indexCount: 6864 },
  },
  {
    id: 'bush', bark: 'oak', height: 2.6, radius: 1.99, crown: 1.754,
    near: { vertexOffset: 4195324, vertexCount: 16315, indexOffset: 4652144, indexCount: 41616 },
    middle: { vertexOffset: 4735376, vertexCount: 2811, indexOffset: 4814084, indexCount: 5040 },
  },
] as const
