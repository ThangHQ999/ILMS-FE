/** Where the owl's small feathers lie and which way they point. Pure, so it can be checked without drawing. */
export type Vec = [number, number, number];

export interface Feather {
  position: Vec;
  /** The way the feather grows, along the surface. */
  along: Vec;
  /** Away from the surface. */
  out: Vec;
  length: number;
  width: number;
  color: string;
}

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: Vec, b: Vec, scale = 1): Vec => [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale];

export function normalize(v: Vec): Vec {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

/** The same "random" number for the same seed, so the plumage is identical on every visit. */
export function noise(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 4.1) * 43758.5453;
  return value - Math.floor(value);
}

export function mixColor(from: string, to: string, t: number): string {
  const clamped = Math.min(1, Math.max(0, t));
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `#${[1, 3, 5]
    .map((at) => Math.round(channel(from, at) + (channel(to, at) - channel(from, at)) * clamped).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Feathers spread evenly over an ellipsoid, lying down it. `color` returns null to leave a spot bare. */
export function coverEllipsoid({ radii, count, length, width, color, seed = 0 }: {
  radii: Vec;
  count: number;
  length: number;
  width: number;
  color: (point: Vec, index: number) => string | null;
  seed?: number;
}): Feather[] {
  const feathers: Feather[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let index = 0; index < count; index++) {
    const y = 1 - ((index + 0.5) / count) * 2;
    const ring = Math.sqrt(1 - y * y);
    const angle = index * golden;
    const unit: Vec = [Math.cos(angle) * ring, y, Math.sin(angle) * ring];
    const point: Vec = [unit[0] * radii[0], unit[1] * radii[1], unit[2] * radii[2]];
    const tint = color(point, index);
    if (!tint) continue;
    const out = normalize([unit[0] / radii[0], unit[1] / radii[1], unit[2] / radii[2]]);
    const down: Vec = [0, -1, 0];
    // "Down" laid onto the surface; at the very top and bottom there is no down, so they point forward.
    let along = add(down, out, -dot(down, out));
    if (Math.hypot(...along) < 0.05) along = add([0, 0, 1], out, -out[2]);
    const size = 0.85 + noise(seed + index) * 0.35;
    feathers.push({
      position: add(point, out, 0.012),
      along: normalize(along),
      out,
      length: length * size,
      width: width * size,
      color: tint,
    });
  }
  return feathers;
}

/** Rings of feathers radiating from an eye, the face disc of an owl. */
export function faceRings({ eye, headRadii, rings, inner, outer }: {
  eye: [number, number];
  headRadii: Vec;
  rings: number;
  inner: string;
  outer: string;
}): Feather[] {
  const feathers: Feather[] = [];
  for (let ring = 0; ring < rings; ring++) {
    // Starts outside the eye, which the feathers must not cover.
    const radius = 0.37 + ring * 0.085;
    const count = Math.round(radius * 62);
    for (let index = 0; index < count; index++) {
      const angle = ((index + (ring % 2) / 2) / count) * Math.PI * 2;
      const x = eye[0] + Math.cos(angle) * radius;
      const y = eye[1] + Math.sin(angle) * radius;
      // The two discs meet in the middle without crossing over.
      if (x * eye[0] < -0.02) continue;
      const rest = 1 - (x / headRadii[0]) ** 2 - (y / headRadii[1]) ** 2;
      if (rest <= 0.05) continue;
      const z = headRadii[2] * Math.sqrt(rest);
      const out = normalize([x / headRadii[0] ** 2, y / headRadii[1] ** 2, z / headRadii[2] ** 2]);
      const radial: Vec = [Math.cos(angle), Math.sin(angle), 0];
      feathers.push({
        position: add([x, y, z], out, 0.045 - ring * 0.008),
        along: normalize(add(radial, out, -dot(radial, out))),
        out,
        length: 0.2 + noise(ring * 97 + index) * 0.07,
        width: 0.085,
        color: mixColor(inner, outer, ring / Math.max(1, rings - 1)),
      });
    }
  }
  return feathers;
}
