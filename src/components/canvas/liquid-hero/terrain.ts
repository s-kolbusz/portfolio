// Terrain heights behind the hero's contour lines: a 512×512 cut (AWS Terrain Tiles, Mapzen, z12,
// x2273–2274, y1401–1402); `start` is a cut with an even density of contour lines (x, y, w, h).
// Loaded with real progress, which the loader shows by filling the initials.
//
// The file is the same numbers as the original terrain.json (kept as the fallback), packed: gzip of
// little-endian int16 [w, h, x, y, w, h, first height, then each height minus the one before it].
// 137 KB instead of 320 KB over the wire and no 1.2 MB JSON to parse on the phone. It is gunzipped
// here, not by the server, so the size the loader counts is the size that travels.

export interface Terrain {
  w: number
  h: number
  start: [number, number, number, number]
  data: ArrayLike<number>
}

export const TERRAIN_URL = '/hero/terrain-1.bin'
const TERRAIN_JSON_URL = '/hero/terrain.json'

async function download(
  url: string,
  fallbackTotal: number,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal
): Promise<Blob> {
  const res = await fetch(url, { signal })
  if (!res.ok || !res.body) throw new Error(`terrain: HTTP ${res.status}`)
  const total = +(res.headers.get('content-length') ?? 0) || fallbackTotal
  const reader = res.body.getReader()
  const parts: Uint8Array[] = []
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    got += value.length
    onProgress(Math.min(got / total, 0.98))
  }
  return new Blob(parts as BlobPart[])
}

export function decodeTerrain(bytes: ArrayBuffer): Terrain {
  const v = new Int16Array(bytes)
  const data = new Float32Array(v.length - 6)
  let h = 0
  for (let i = 6; i < v.length; i++) {
    h += v[i]
    data[i - 6] = h
  }
  return { w: v[0], h: v[1], start: [v[2], v[3], v[4], v[5]], data }
}

export async function loadTerrain(
  onProgress: (fraction: number) => void,
  signal?: AbortSignal
): Promise<Terrain> {
  // browsers without DecompressionStream (Safari before 16.4) get the original JSON
  if (typeof DecompressionStream === 'undefined') {
    const blob = await download(TERRAIN_JSON_URL, 1.25e6, onProgress, signal)
    const terrain = JSON.parse(await blob.text()) as Terrain
    onProgress(1)
    return terrain
  }
  const blob = await download(TERRAIN_URL, 137_143, onProgress, signal)
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer())
  // a server that sent it with Content-Encoding: gzip has had the browser gunzip it already
  const gzipped = head[0] === 0x1f && head[1] === 0x8b
  const bytes = gzipped
    ? await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : await blob.arrayBuffer()
  const terrain = decodeTerrain(bytes)
  onProgress(1)
  return terrain
}
