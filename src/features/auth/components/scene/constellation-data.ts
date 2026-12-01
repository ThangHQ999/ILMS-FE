/** Node and link positions for the decorative graph; the same every time, so nothing jumps between visits. */
export interface Constellation {
  nodes: Float32Array;
  /** A few larger nodes. */
  hubs: Float32Array;
  /** Pairs of end points, as line segments. */
  links: Float32Array;
}

const HUB_EVERY = 9;
const NEIGHBOURS = 2;

function pseudoRandom(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

export function buildConstellation(count: number): Constellation {
  const points = Array.from({ length: count }, (_, index) => [
    (pseudoRandom(index + 1) - 0.5) * 18,
    (pseudoRandom(index + 101) - 0.5) * 10,
    (pseudoRandom(index + 201) - 0.5) * 5 - 1,
  ]);

  const joined = new Set<string>();
  const links: number[] = [];
  points.forEach((point, index) => {
    points
      .map((other, otherIndex) => ({
        otherIndex,
        distance: Math.hypot(point[0] - other[0], point[1] - other[1], point[2] - other[2]),
      }))
      .filter((item) => item.otherIndex !== index)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, NEIGHBOURS)
      .forEach(({ otherIndex }) => {
        const key = index < otherIndex ? `${index}-${otherIndex}` : `${otherIndex}-${index}`;
        if (joined.has(key)) return;
        joined.add(key);
        links.push(...point, ...points[otherIndex]);
      });
  });

  const flat = (isHub: boolean) => new Float32Array(points.filter((_, index) => (index % HUB_EVERY === 0) === isHub).flat());
  return { nodes: flat(false), hubs: flat(true), links: new Float32Array(links) };
}
