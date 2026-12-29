/** 读取贴图。WebGL 上传 ImageBitmap 时不会翻转，需要上下翻转的在解码时处理。 */
export async function loadBitmap(url: string, signal: AbortSignal, imageOrientation: ImageOrientation = 'from-image'): Promise<ImageBitmap> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`贴图加载失败（${response.status}），请刷新重试`)
  return createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation })
}
