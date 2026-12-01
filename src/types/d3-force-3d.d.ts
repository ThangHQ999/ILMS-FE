// d3-force-3d ships no types; only the parts the knowledge graph layout uses are declared.
declare module 'd3-force-3d' {
  export interface SimNode {
    x?: number;
    y?: number;
    z?: number;
  }

  export interface Force {
    strength(value: number): Force;
    distance(value: number): Force;
    radius(value: number): Force;
  }

  export interface Simulation {
    force(name: string, force: Force): Simulation;
    randomSource(source: () => number): Simulation;
    stop(): Simulation;
    tick(iterations?: number): Simulation;
  }

  export function forceSimulation(nodes: SimNode[], dimensions: number): Simulation;
  export function forceLink(links: { source: number; target: number }[]): Force;
  export function forceManyBody(): Force;
  export function forceCollide(): Force;
  export function forceX(x?: number): Force;
  export function forceY(y?: number): Force;
  export function forceZ(z?: number): Force;
}
