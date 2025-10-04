export const TERRAIN_SIZE = 600;
export const TERRAIN_SEGMENTS = 240;
export function smooth(a: number, b: number, v: number) {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function coastRadius(angle: number) {
  return (
    153 +
    19 * Math.sin(angle * 3 + 0.7) +
    12 * Math.sin(angle * 5 - 1.3) +
    6 * Math.cos(angle * 9) -
    29 *
      Math.exp(
        -Math.pow(
          Math.atan2(Math.sin(angle - 0.25), Math.cos(angle - 0.25)) / 0.32,
          2,
        ),
      )
  );
}
function naturalHeightAt(x: number, z: number) {
  const angle = Math.atan2(z, x),
    radius = Math.hypot(x, z),
    shore = coastRadius(angle) - radius;
  const ridge =
    14 + 21 * Math.exp(-((x + 57) ** 2 / 1700 + (z + 63) ** 2 / 1250));
  const noise =
    Math.sin(x * 0.053) * Math.cos(z * 0.047) * 1.6 +
    Math.sin(x * 0.13 + z * 0.071) * 0.65;
  let h =
    shore < 0
      ? Math.max(-80, shore * 0.28)
      : smooth(0, 64, shore) * (ridge + noise);
  // The north-west coast rises sharply out of the water; the southern bay stays sandy.
  if (shore > 0) {
    const cliffs =
      smooth(0.05, 0.75, -Math.sin(angle)) *
      smooth(-0.2, 0.7, -Math.cos(angle) + 0.35);
    h = Math.max(
      h,
      (17 + noise * 2) *
        cliffs *
        smooth(0, 5, shore) *
        (1 - smooth(26, 65, shore)),
    );
  }
  // A broad, sculpted central plateau; its edge blends into the natural terrain.
  const plateau = 1 - smooth(36, 66, Math.hypot(x, z * 1.05));
  h = h * (1 - plateau) + 13.82 * plateau;
  if (Math.abs(x) < 13.5 && z > 34.8 && z < 49.2) h = Math.min(h, 12.3);
  return h;
}

// Building pads are part of the terrain itself. Grass must never rise through
// the fixed-height villa floors at their uphill edges.
const pads = [
  { x: 0, z: 9, w: 44, d: 48, height: 13.82 },
  { x: -66, z: 16.5, w: 18, d: 20, height: naturalHeightAt(-66, 13) },
  { x: 66, z: -29.5, w: 18, d: 20, height: naturalHeightAt(66, -33) },
  { x: -108, z: 37, w: 16, d: 16, height: naturalHeightAt(-108, 37) },
  { x: -57, z: -63, w: 14, d: 14, height: naturalHeightAt(-57, -63) },
];
export function heightAt(x: number, z: number) {
  let h = naturalHeightAt(x, z);
  for (const pad of pads) {
    const distance =
      Math.max(
        Math.abs(x - pad.x) - pad.w / 2,
        Math.abs(z - pad.z) - pad.d / 2,
      ) -
      TERRAIN_SIZE / TERRAIN_SEGMENTS;
    const blend = 1 - smooth(0, 3, distance);
    if (blend > 0) h = h * (1 - blend) + pad.height * blend;
  }
  if (Math.abs(x) < 13.5 && z > 34.8 && z < 49.2) h = Math.min(h, 12.3);
  return h;
}

let terrainSamples: Float32Array | undefined;
/** Height of the rendered triangles, not the unsampled mathematical surface. */
export function terrainHeightAt(x: number, z: number) {
  if (Math.abs(x) > TERRAIN_SIZE / 2 || Math.abs(z) > TERRAIN_SIZE / 2)
    return heightAt(x, z);
  const width = TERRAIN_SEGMENTS + 1;
  const cell = TERRAIN_SIZE / TERRAIN_SEGMENTS;
  if (!terrainSamples) {
    terrainSamples = new Float32Array(width * width);
    for (let iz = 0; iz < width; iz++)
      for (let ix = 0; ix < width; ix++)
        terrainSamples[iz * width + ix] = heightAt(
          ix * cell - TERRAIN_SIZE / 2,
          iz * cell - TERRAIN_SIZE / 2,
        );
  }
  const gx = (x + TERRAIN_SIZE / 2) / cell;
  const gz = (z + TERRAIN_SIZE / 2) / cell;
  const ix = Math.min(TERRAIN_SEGMENTS - 1, Math.floor(gx));
  const iz = Math.min(TERRAIN_SEGMENTS - 1, Math.floor(gz));
  const tx = gx - ix,
    tz = gz - iz;
  const a = terrainSamples[iz * width + ix];
  const b = terrainSamples[(iz + 1) * width + ix];
  const c = terrainSamples[(iz + 1) * width + ix + 1];
  const d = terrainSamples[iz * width + ix + 1];
  // PlaneGeometry uses triangles (a,b,d) and (b,c,d).
  return tx + tz <= 1
    ? a + (d - a) * tx + (b - a) * tz
    : c + (b - c) * (1 - tx) + (d - c) * (1 - tz);
}
export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
