'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { coverEllipsoid, faceRings, mixColor, noise, type Feather, type Vec } from './owl-feathers';
import type { OwlMood } from './owl-mood';
import {
  breathWave,
  createBlinkState,
  createSaccadeState,
  createSpring,
  stepBlink,
  stepSaccade,
  stepSpring,
} from './owl-physics';
import { useSlowFrames } from './useSlowFrames';

/**
 * The 3D mascot built procedurally in code: a stylized blue owlet with articulated 2-joint wings,
 * sculpted 3D eyelids + clearcoat corneas, curved 2-part beak, spring-driven head/tassel physics,
 * layered instanced plumage, graduation cap, headphones, and password-strength halo.
 */
export interface OwlSceneProps {
  mood: OwlMood;
  strength: number | null;
  isLite: boolean;
  /** The browser took the drawing context away, or drawing is too slow. */
  onLost: () => void;
}

const C = {
  top: '#25cfee',
  mid: '#0a97e0',
  deep: '#0b44cf',
  brow: '#0f3fc4',
  lid: '#154eb8',
  pale: '#e9f2ff',
  paleShade: '#bcd2f7',
  iris: '#2a93d8',
  pupil: '#071a3d',
  white: '#ffffff',
  glow: '#4ff0ff',
  frame: '#0fa9d6',
  metal: '#4a62a8',
  metalLight: '#b4cbf0',
  beak: '#66728f',
  beakDark: '#4d5873',
  mouth: '#e8606b',
  cap: '#1296c4',
  tassel: '#bff4ff',
  foot: '#737b8c',
  claw: '#3d4558',
  ringOff: '#3f5f9c',
  lit: '#f59e0b',
  full: '#10b981',
};

type Triple = [number, number, number];

/** A sphere coloured from top to bottom so plumage has natural gradient shading. */
function useGradientSphere(radius: number, segments: number, stops: [number, string][]) {
  const geometry = useMemo(() => {
    const sphere = new THREE.SphereGeometry(radius, segments, segments);
    const position = sphere.getAttribute('position');
    const colors = new Float32Array(position.count * 3);
    const color = new THREE.Color();
    for (let index = 0; index < position.count; index++) {
      const height = (position.getY(index) / radius + 1) / 2;
      const upper = stops.findIndex(([at]) => at >= height);
      const [fromAt, from] = stops[Math.max(0, upper - 1)];
      const [toAt, to] = stops[upper < 0 ? stops.length - 1 : upper];
      color
        .set(from)
        .lerp(new THREE.Color(to), toAt === fromAt ? 0 : (height - fromAt) / (toAt - fromAt));
      color.toArray(colors, index * 3);
    }
    sphere.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return sphere;
  }, [radius, segments, stops]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

const BODY_STOPS: [number, string][] = [
  [0, C.deep],
  [0.35, C.deep],
  [0.65, C.mid],
  [1, C.top],
];
const HEAD_STOPS: [number, string][] = [
  [0, C.mid],
  [0.5, C.mid],
  [1, C.top],
];

function Soft({ color, rough = 0.62 }: { color: string; rough?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} />;
}

function Ball({
  radius,
  position,
  scale,
  rotation,
  color,
  segments = 24,
  rough,
}: {
  radius: number;
  position?: Triple;
  scale?: Triple;
  rotation?: Triple;
  color: string;
  segments?: number;
  rough?: number;
}) {
  return (
    <mesh position={position} scale={scale} rotation={rotation}>
      <sphereGeometry args={[radius, segments, segments]} />
      <Soft color={color} rough={rough} />
    </mesh>
  );
}

/**
 * One feather: a pointed, slightly cupped blade growing along +y with its face towards +z.
 */
function featherGeometry(root: string, tip: string): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(1, 1, 4, 8);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const from = new THREE.Color(root);
  const to = new THREE.Color(tip);
  const color = new THREE.Color();
  for (let index = 0; index < position.count; index++) {
    const across = position.getX(index) * 2;
    const t = position.getY(index) + 0.5;
    const width =
      t < 0.62
        ? 0.55 + 0.45 * Math.sin((t / 0.62) * (Math.PI / 2))
        : Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.38) ** 2));
    position.setXYZ(
      index,
      (across * width) / 2,
      t,
      0.09 * (1 - across * across) * width + 0.1 * t * t
    );
    color.copy(from).lerp(to, Math.min(1, t * 1.15));
    if (across === 0) color.multiplyScalar(1.05);
    color.toArray(colors, index * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function useFeatherGeometry(root: string, tip: string) {
  const geometry = useMemo(() => featherGeometry(root, tip), [root, tip]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

function Plume() {
  return (
    <meshPhysicalMaterial
      vertexColors
      roughness={0.72}
      sheen={0.28}
      sheenRoughness={0.48}
      sheenColor="#2fb4ff"
      side={THREE.DoubleSide}
    />
  );
}

/** Many small feathers in one draw call. */
function Plumage({ feathers, lift = 0.16 }: { feathers: Feather[]; lift?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useFeatherGeometry('#dbe4f4', '#ffffff');

  useLayoutEffect(() => {
    const target = mesh.current;
    if (!target) return;
    const matrix = new THREE.Matrix4();
    const x = new THREE.Vector3();
    const y = new THREE.Vector3();
    const z = new THREE.Vector3();
    const size = new THREE.Vector3();
    const color = new THREE.Color();
    feathers.forEach((feather, index) => {
      y.fromArray(feather.along).addScaledVector(z.fromArray(feather.out), lift).normalize();
      x.crossVectors(y, z.fromArray(feather.out)).normalize();
      z.crossVectors(x, y);
      matrix.makeBasis(x, y, z).scale(size.set(feather.width, feather.length, feather.width));
      const [px, py, pz] = feather.position.map(
        (value, axis) => value - feather.along[axis] * feather.length * 0.35
      ) as Vec;
      matrix.setPosition(px, py, pz);
      target.setMatrixAt(index, matrix);
      target.setColorAt(index, color.set(feather.color));
    });
    target.instanceMatrix.needsUpdate = true;
    if (target.instanceColor) target.instanceColor.needsUpdate = true;
  }, [feathers, lift]);

  return (
    <instancedMesh
      key={feathers.length}
      ref={mesh}
      args={[geometry, undefined, feathers.length]}
      frustumCulled={false}
    >
      <Plume />
    </instancedMesh>
  );
}

const BODY_RADII: Vec = [1.13, 1.21, 1.05];
const HEAD_RADII: Vec = [1.22, 1.08, 1.07];

const speckle = (color: string, index: number) =>
  mixColor(color, '#9beaff', noise(index) * 0.12);

function bodyColor([x, y, z]: Vec, index: number): string {
  const chest = (x / 0.78) ** 2 + ((y - 0.08) / 0.98) ** 2;
  if (z > 0.35 && chest < 1) {
    return chest > 0.72
      ? mixColor(C.pale, C.top, (chest - 0.72) * 2.6)
      : mixColor(C.pale, C.paleShade, noise(index));
  }
  return speckle(
    y > 0.35
      ? mixColor(C.mid, C.top, (y - 0.35) / 0.7)
      : mixColor(C.deep, C.mid, (y + 0.75) / 1.1),
    index
  );
}

function headColor([x, y, z]: Vec, index: number): string | null {
  if (z > 0.55 && Math.abs(x) < 0.98 && y > -0.52 && y < 0.5) return null;
  if (z > 0.5 && y >= 0.5 && Math.abs(x) < 0.34 - (y - 0.5) * 0.1) {
    return speckle(C.mid, index);
  }
  return speckle(mixColor(C.mid, C.top, (y + 0.5) / 1.2), index);
}

const UPPER_COVERTS = [
  { angle: 0.42, length: 0.54 },
  { angle: 0.2, length: 0.62 },
  { angle: -0.02, length: 0.64 },
  { angle: -0.24, length: 0.58 },
  { angle: -0.46, length: 0.48 },
];

const FOREWING_FEATHERS = [
  { angle: 0.44, length: 0.88, zOffset: 0.02 },
  { angle: 0.25, length: 1.06, zOffset: 0.015 },
  { angle: 0.06, length: 1.18, zOffset: 0.01 },
  { angle: -0.13, length: 1.22, zOffset: 0.005 },
  { angle: -0.32, length: 1.1, zOffset: 0 },
  { angle: -0.51, length: 0.92, zOffset: -0.005 },
];

/**
 * Two-joint articulated wing: shoulder pad + coverts, and a pivoting forewing fan
 * that cups around the face when covering the eyes and whips smoothly on cheer flaps.
 */
function ArticulatedWing({
  forewingRef,
}: {
  forewingRef: React.RefObject<THREE.Group | null>;
}) {
  const flight = useFeatherGeometry(C.mid, C.deep);
  const middle = useFeatherGeometry(C.top, C.mid);
  const covert = useFeatherGeometry('#8ceeff', C.top);

  return (
    <>
      <Ball radius={0.17} position={[0.1, 0, 0.02]} scale={[1.45, 0.9, 0.36]} color={C.mid} />
      {UPPER_COVERTS.map((feather, index) => (
        <mesh
          key={`cov-${index}`}
          geometry={covert}
          position={[0.04, 0, 0.12 - index * 0.008]}
          rotation={[0, 0, feather.angle - Math.PI / 2]}
          scale={[0.25, feather.length, 0.25]}
        >
          <Plume />
        </mesh>
      ))}
      <group ref={forewingRef} position={[0.32, -0.02, 0.02]}>
        {FOREWING_FEATHERS.map((feather, index) => (
          <mesh
            key={`pri-${index}`}
            geometry={flight}
            position={[0, 0, feather.zOffset]}
            rotation={[0.06, 0.08, feather.angle - Math.PI / 2]}
            scale={[0.29, feather.length, 0.29]}
          >
            <Plume />
          </mesh>
        ))}
        {FOREWING_FEATHERS.slice(0, 5).map((feather, index) => (
          <mesh
            key={`mid-${index}`}
            geometry={middle}
            position={[0.02, 0, 0.06 + feather.zOffset]}
            rotation={[0.04, 0.06, feather.angle * 0.92 - Math.PI / 2]}
            scale={[0.26, feather.length * 0.66, 0.26]}
          >
            <Plume />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** Rich iris painted onto a radial canvas texture with deep pupil + limbal ring. */
function useIrisTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d')!;
    const iris = context.createRadialGradient(128, 128, 18, 128, 128, 128);
    iris.addColorStop(0, '#030d24');
    iris.addColorStop(0.42, '#051c47');
    iris.addColorStop(0.56, '#0d4b96');
    iris.addColorStop(0.75, '#1e88d8');
    iris.addColorStop(0.89, '#6ae0ff');
    iris.addColorStop(0.96, '#0d3b7d');
    iris.addColorStop(1, '#071d45');
    context.fillStyle = iris;
    context.beginPath();
    context.arc(128, 128, 128, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = 'rgba(200, 246, 255, 0.34)';
    context.lineWidth = 2;
    for (let ray = 0; ray < 64; ray++) {
      const angle = (ray / 64) * Math.PI * 2;
      const start = 58 + noise(ray + 13) * 10;
      const end = 104 + noise(ray) * 16;
      context.beginPath();
      context.moveTo(128 + Math.cos(angle) * start, 128 + Math.sin(angle) * start);
      context.lineTo(128 + Math.cos(angle) * end, 128 + Math.sin(angle) * end);
      context.stroke();
    }
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    return result;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Soft radial ground contact shadow so hops stay grounded in 3D space. */
function ContactShadow({ shadowRef }: { shadowRef: React.RefObject<THREE.Mesh | null> }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(6, 20, 62, 0.36)');
    grad.addColorStop(0.55, 'rgba(10, 32, 92, 0.16)');
    grad.addColorStop(1, 'rgba(10, 32, 92, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh ref={shadowRef} position={[0, -2.07, 0.15]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.65, 1.05, 1]}>
      <planeGeometry args={[1.6, 1.6]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

/** Soft reflections from a room of light panels, generated locally. */
function Surroundings() {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, scene } = get();
    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.3;
    return () => {
      scene.environment = null;
      target.dispose();
      generator.dispose();
      room.dispose();
    };
  }, [get]);
  return null;
}

function roundedRect(width: number, height: number, radius: number): THREE.Shape {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

/**
 * 3D sculpted owl eye with rotating eyeball, pupil dilation, wet clearcoat cornea,
 * and separate upper/lower pivoting eyelid shells.
 */
function OwlEye({
  sideX,
  irisTexture,
  eyeballRef,
  pupilDiscRef,
  upperLidRef,
  lowerLidRef,
}: {
  sideX: number;
  irisTexture: THREE.Texture;
  eyeballRef: React.RefObject<THREE.Group | null>;
  pupilDiscRef: React.RefObject<THREE.Mesh | null>;
  upperLidRef: React.RefObject<THREE.Group | null>;
  lowerLidRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group position={[sideX, 0, 1.04]}>
      {/* Dark lid rim shadow behind the eyeball */}
      <Ball radius={0.338} position={[0, 0.015, -0.03]} scale={[1, 1.05, 0.42]} color="#1a3a7c" segments={32} />

      {/* Rotating eyeball + cornea */}
      <group ref={eyeballRef}>
        <mesh scale={[1, 1.05, 0.56]}>
          <sphereGeometry args={[0.305, 36, 36]} />
          <meshPhysicalMaterial color={C.white} roughness={0.16} clearcoat={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.168]} scale={[1, 1.04, 1]}>
          <circleGeometry args={[0.218, 48]} />
          <meshBasicMaterial map={irisTexture} toneMapped={false} />
        </mesh>
        <mesh ref={pupilDiscRef} position={[0, 0, 0.172]}>
          <circleGeometry args={[0.098, 32]} />
          <meshBasicMaterial color="#030d24" toneMapped={false} />
        </mesh>
        {/* Dual specular catchlights */}
        <mesh position={[0.068, 0.082, 0.178]}>
          <circleGeometry args={[0.056, 24]} />
          <meshBasicMaterial color={C.white} toneMapped={false} />
        </mesh>
        <mesh position={[-0.062, -0.066, 0.178]}>
          <circleGeometry args={[0.024, 16]} />
          <meshBasicMaterial color={C.white} toneMapped={false} transparent opacity={0.86} />
        </mesh>
        {/* Glossy clearcoat cornea dome */}
        <mesh scale={[1, 1.05, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
          <sphereGeometry args={[0.308, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
          <meshPhysicalMaterial
            color="#d8f6ff"
            transparent
            opacity={0.14}
            roughness={0.02}
            clearcoat={1}
            clearcoatRoughness={0.03}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Upper eyelid shell: pivots down around eye center */}
      <group ref={upperLidRef} rotation={[-Math.PI * 0.48, 0, 0]}>
        <mesh scale={[1.03, 1.07, 0.6]}>
          <sphereGeometry args={[0.318, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          <meshPhysicalMaterial
            color={C.lid}
            roughness={0.68}
            sheen={0.25}
            sheenColor="#48c4ff"
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Lower eyelid shell: pivots up for blinks & happy crescent eyes */}
      <group ref={lowerLidRef} rotation={[Math.PI * 0.48, 0, 0]}>
        <mesh scale={[1.03, 1.07, 0.6]}>
          <sphereGeometry args={[0.316, 32, 16, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52]} />
          <meshPhysicalMaterial
            color={C.paleShade}
            roughness={0.74}
            sheen={0.2}
            sheenColor="#ffffff"
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

/** The glowing visor: a rounded frame with two clear lenses. */
function Visor() {
  const { frame, lens } = useMemo(() => {
    const outline = roundedRect(0.82, 0.66, 0.29);
    outline.holes.push(roundedRect(0.68, 0.52, 0.23));
    return {
      frame: new THREE.ExtrudeGeometry(outline, {
        depth: 0.07,
        bevelEnabled: true,
        bevelSize: 0.015,
        bevelThickness: 0.015,
        curveSegments: 16,
      }),
      lens: new THREE.ShapeGeometry(roundedRect(0.7, 0.54, 0.24), 16),
    };
  }, []);
  useEffect(
    () => () => {
      frame.dispose();
      lens.dispose();
    },
    [frame, lens]
  );

  return (
    <group position={[0, 0.08, 1.25]}>
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 0.44, 0, -0.04]}
          rotation={[0, side * 0.2, 0]}
        >
          <mesh geometry={frame}>
            <meshPhysicalMaterial
              color={C.frame}
              emissive={C.glow}
              emissiveIntensity={0.16}
              roughness={0.12}
              metalness={0.2}
              clearcoat={1}
            />
          </mesh>
          <mesh geometry={lens} position={[0, 0, 0.04]}>
            <meshPhysicalMaterial
              color={C.glow}
              transparent
              opacity={0.13}
              roughness={0.02}
              clearcoat={1}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.24, 0.05]}>
        <boxGeometry args={[0.2, 0.08, 0.07]} />
        <meshStandardMaterial color={C.metal} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** Sculpted curved upper beak + pivoting lower mandible for expressive reactions. */
function OwlBeak({ lowerBeakRef }: { lowerBeakRef: React.RefObject<THREE.Group | null> }) {
  const upperGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, -0.04),
      new THREE.Vector3(0, 0.02, 0.14),
      new THREE.Vector3(0, -0.11, 0.21),
      new THREE.Vector3(0, -0.23, 0.16),
    ]);
    const tube = new THREE.TubeGeometry(curve, 24, 0.135, 16, false);
    const pos = tube.getAttribute('position');
    const center = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let ring = 0; ring <= 24; ring++) {
      const t = ring / 24;
      curve.getPointAt(t, center);
      const radiusScale = Math.max(0.06, Math.pow(1 - t * 0.94, 0.72));
      for (let seg = 0; seg <= 16; seg++) {
        const idx = ring * 17 + seg;
        p.fromBufferAttribute(pos, idx).sub(center);
        p.x *= radiusScale * 1.08;
        p.y *= radiusScale * 0.9;
        p.z *= radiusScale * 0.95;
        p.add(center);
        pos.setXYZ(idx, p.x, p.y, p.z);
      }
    }
    tube.computeVertexNormals();
    return tube;
  }, []);

  useEffect(() => () => upperGeometry.dispose(), [upperGeometry]);

  return (
    <group position={[0, -0.22, 1.16]}>
      <mesh geometry={upperGeometry}>
        <meshPhysicalMaterial color={C.beak} roughness={0.22} clearcoat={0.78} />
      </mesh>
      <group ref={lowerBeakRef} position={[0, -0.14, 0.02]}>
        <mesh position={[0, -0.04, 0.07]} rotation={[Math.PI * 0.42, 0, 0]} scale={[0.92, 0.85, 0.65]}>
          <coneGeometry args={[0.105, 0.18, 24]} />
          <meshPhysicalMaterial color={C.beakDark} roughness={0.28} clearcoat={0.6} />
        </mesh>
        <Ball radius={0.065} position={[0, -0.025, 0.065]} scale={[0.95, 0.55, 0.7]} color={C.mouth} segments={16} />
      </group>
    </group>
  );
}

/** The sweeping blue brows that end in ear tufts. */
function Brow() {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.1, 0.52, 1.08),
      new THREE.Vector3(0.4, 0.69, 1.04),
      new THREE.Vector3(0.74, 0.65, 0.86),
      new THREE.Vector3(0.98, 0.86, 0.46),
      new THREE.Vector3(1.06, 1.22, 0.14),
    ]);
    const tube = new THREE.TubeGeometry(curve, 32, 0.15, 12, false);
    const position = tube.getAttribute('position');
    const point = new THREE.Vector3();
    for (let ring = 0; ring <= 32; ring++) {
      const t = ring / 32;
      const centre = curve.getPointAt(t);
      const width = Math.max(0.08, Math.sin(Math.PI * (0.12 + t * 0.86)));
      for (let side = 0; side <= 12; side++) {
        const index = ring * 13 + side;
        point.fromBufferAttribute(position, index).sub(centre).multiplyScalar(width).add(centre);
        position.setXYZ(index, point.x, point.y, point.z);
      }
    }
    tube.computeVertexNormals();
    return tube;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry}>
      <Soft color={C.brow} rough={0.5} />
    </mesh>
  );
}

interface WingPose {
  /** Left wing; the right one mirrors X/Z. Angle 0 points out to the side. */
  position: Triple;
  shoulderZ: number;
  shoulderY: number;
  elbowZ: number;
  elbowY: number;
  size: number;
}

const WING_REST: WingPose = {
  position: [0.82, -0.5, 0.05],
  shoulderZ: -0.44,
  shoulderY: -0.08,
  elbowZ: -0.18,
  elbowY: -0.12,
  size: 1,
};
// Curved forward and folded gently over the eyes without clipping the visor.
const WING_COVER: WingPose = {
  position: [0.82, -0.26, 1.34],
  shoulderZ: 1.96,
  shoulderY: -0.12,
  elbowZ: 0.22,
  elbowY: -0.18,
  size: 1.12,
};
const WING_PEEK: WingPose = {
  position: [0.94, -0.48, 1.22],
  shoulderZ: 1.5,
  shoulderY: -0.08,
  elbowZ: -0.1,
  elbowY: -0.12,
  size: 1.02,
};
const WING_UP: WingPose = {
  position: [0.88, -0.18, 0.12],
  shoulderZ: 0.76,
  shoulderY: 0.06,
  elbowZ: 0.28,
  elbowY: 0.12,
  size: 1.02,
};

/** The square top of the cap, with soft corners and edges. */
function CapBoard() {
  const geometry = useMemo(() => {
    const board = new THREE.ExtrudeGeometry(roundedRect(0.86, 0.86, 0.16), {
      depth: 0.04,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 4,
      curveSegments: 12,
    });
    board.translate(0, 0, -0.02);
    return board;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <group position={[0, 0.17, 0]} rotation={[0, Math.PI / 4, 0]}>
      <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color={C.cap} emissive={C.cap} emissiveIntensity={0.35} roughness={0.25} />
      </mesh>
    </group>
  );
}

const SLOW_FPS = 20;

function Owl({ mood, strength, isLite, onLost }: OwlSceneProps) {
  useSlowFrames(SLOW_FPS, onLost);

  const root = useRef<THREE.Group>(null);
  const bodyGroup = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const browLeftRef = useRef<THREE.Group>(null);
  const browRightRef = useRef<THREE.Group>(null);
  const lowerBeakRef = useRef<THREE.Group>(null);
  const eyeLeftRef = useRef<THREE.Group>(null);
  const eyeRightRef = useRef<THREE.Group>(null);
  const pupilLeftRef = useRef<THREE.Mesh>(null);
  const pupilRightRef = useRef<THREE.Mesh>(null);
  const upperLidLeftRef = useRef<THREE.Group>(null);
  const upperLidRightRef = useRef<THREE.Group>(null);
  const lowerLidLeftRef = useRef<THREE.Group>(null);
  const lowerLidRightRef = useRef<THREE.Group>(null);
  const wingNegative = useRef<THREE.Group>(null);
  const wingPositive = useRef<THREE.Group>(null);
  const forewingNegative = useRef<THREE.Group>(null);
  const forewingPositive = useRef<THREE.Group>(null);
  const tassel = useRef<THREE.Group>(null);
  const sparks = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  const pointer = useRef({ x: 0, y: 0 });
  const since = useRef({ mood, at: 0 });
  const blinkState = useRef(createBlinkState(0));
  const saccadeState = useRef(createSaccadeState(0));

  // Pre-allocated spring rig for smooth inertia and follow-through without GC churn.
  const springs = useRef({
    headYaw: createSpring(0),
    headPitch: createSpring(0),
    headRoll: createSpring(0),
    eyeX: createSpring(0),
    eyeY: createSpring(0),
    pupilScale: createSpring(1),
    bodyY: createSpring(0),
    bodyYaw: createSpring(0),
    bodySquash: createSpring(1),
    browLY: createSpring(0),
    browRY: createSpring(0),
    browLRot: createSpring(0),
    browRRot: createSpring(0),
    jawOpen: createSpring(0),
    tailTilt: createSpring(0),
    tasselZ: createSpring(0),
    tasselX: createSpring(0),
    wingL: {
      x: createSpring(-WING_REST.position[0]),
      y: createSpring(WING_REST.position[1]),
      z: createSpring(WING_REST.position[2]),
      rotZ: createSpring(-WING_REST.shoulderZ),
      rotY: createSpring(-WING_REST.shoulderY),
      elbowZ: createSpring(WING_REST.elbowZ),
      elbowY: createSpring(WING_REST.elbowY),
      size: createSpring(WING_REST.size),
    },
    wingR: {
      x: createSpring(WING_REST.position[0]),
      y: createSpring(WING_REST.position[1]),
      z: createSpring(WING_REST.position[2]),
      rotZ: createSpring(WING_REST.shoulderZ),
      rotY: createSpring(WING_REST.shoulderY),
      elbowZ: createSpring(WING_REST.elbowZ),
      elbowY: createSpring(WING_REST.elbowY),
      size: createSpring(WING_REST.size),
    },
  });

  const body = useGradientSphere(1.1, isLite ? 32 : 56, BODY_STOPS);
  const skull = useGradientSphere(1.1, isLite ? 32 : 56, HEAD_STOPS);
  const iris = useIrisTexture();
  const tailGeo = useFeatherGeometry(C.mid, C.deep);

  const plumage = useMemo(() => {
    const share = isLite ? 0.45 : 1;
    const broad = isLite ? 1.4 : 1;
    return {
      body: coverEllipsoid({
        radii: BODY_RADII,
        count: Math.round(620 * share),
        length: 0.34 * broad,
        width: 0.17 * broad,
        color: bodyColor,
      }),
      head: coverEllipsoid({
        radii: HEAD_RADII,
        count: Math.round(720 * share),
        length: 0.25 * broad,
        width: 0.12 * broad,
        color: headColor,
        seed: 900,
      }),
      face: [-0.42, 0.42].flatMap((x) =>
        faceRings({
          eye: [x, 0.08],
          headRadii: HEAD_RADII,
          rings: 4,
          inner: C.pale,
          outer: '#a8e4fb',
        })
      ),
    };
  }, [isLite]);

  useEffect(() => {
    const follow = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    if (since.current.mood !== mood) since.current = { mood, at: time };
    const elapsed = time - since.current.at;
    const dt = Math.min(delta, 0.05);
    const s = springs.current;

    const covering = mood === 'cover' || mood === 'peek';
    const cheering = mood === 'cheer';
    const hopping = mood === 'hop';
    const shaking = mood === 'shake';

    // 1. Organic breathing
    const breath = breathWave(time);
    const chestScale = 1 + breath * 0.022;

    // 2. Wing pose + articulated forewing follow-through (with subtle left/right asymmetry)
    const flapL = covering ? 0 : cheering ? Math.sin(time * 16) * 0.44 : Math.sin(time * 1.65) * 0.055;
    const flapR = covering ? 0 : cheering ? Math.sin(time * 16 - 0.24) * 0.44 : Math.sin(time * 1.65 - 0.18) * 0.055;
    const elbowLagL = covering ? 0 : cheering ? Math.sin(time * 16 - 0.72) * 0.48 : Math.sin(time * 1.65 - 0.55) * 0.07;
    const elbowLagR = covering ? 0 : cheering ? Math.sin(time * 16 - 0.96) * 0.48 : Math.sin(time * 1.65 - 0.75) * 0.07;

    const restPose = cheering ? WING_UP : WING_REST;
    const leftPose = covering ? WING_COVER : restPose;
    const rightPose = mood === 'peek' ? WING_PEEK : mood === 'cover' ? WING_COVER : restPose;

    const driveWing = (
      group: THREE.Group | null,
      forewing: THREE.Group | null,
      ws: typeof s.wingL,
      pose: WingPose,
      side: -1 | 1,
      flap: number,
      elbowLag: number,
      stiffnessMul: number
    ) => {
      if (!group) return;
      const wx = stepSpring(ws.x, pose.position[0] * side, 125 * stiffnessMul, 16, dt);
      const wy = stepSpring(ws.y, pose.position[1] + breath * 0.025, 125 * stiffnessMul, 16, dt);
      // Bring Z forward quickly so covering wings sweep cleanly in front of the visor.
      const wz = stepSpring(ws.z, pose.position[2], (covering ? 230 : 140) * stiffnessMul, 20, dt);
      const rotZ = stepSpring(ws.rotZ, (pose.shoulderZ + flap) * side, 130 * stiffnessMul, 15, dt);
      const rotY = stepSpring(ws.rotY, pose.shoulderY * side, 140 * stiffnessMul, 16, dt);
      const size = stepSpring(ws.size, pose.size, 130 * stiffnessMul, 17, dt);

      group.position.set(wx, wy, wz);
      group.rotation.set(0, rotY, rotZ);
      group.scale.set(size * side, size, size);

      if (forewing) {
        forewing.rotation.z = stepSpring(ws.elbowZ, pose.elbowZ + elbowLag, 150 * stiffnessMul, 14, dt);
        forewing.rotation.y = stepSpring(ws.elbowY, pose.elbowY, 155 * stiffnessMul, 17, dt);
      }
    };

    driveWing(wingNegative.current, forewingNegative.current, s.wingL, leftPose, -1, flapL, elbowLagL, 1.0);
    driveWing(wingPositive.current, forewingPositive.current, s.wingR, rightPose, 1, flapR, elbowLagR, 0.92);

    // 3. Gaze target + micro-saccades
    const saccade = stepSaccade(saccadeState.current, time, mood === 'idle');
    const look =
      mood === 'watch'
        ? { x: 0.72, y: 0.3 }
        : covering
          ? { x: 0, y: 0.08 }
          : { x: pointer.current.x + saccade.x, y: pointer.current.y + saccade.y };

    // 4. Head kinematics (yaw + pitch + curious owl roll tilt)
    const shakeWave = shaking ? Math.sin(elapsed * 22) * Math.exp(-elapsed * 1.4) * 0.38 : 0;
    const targetYaw = look.x * 0.34 + shakeWave;
    const targetPitch = look.y * 0.16 + (cheering ? -0.09 : covering ? 0.06 : 0) + breath * 0.025;
    const targetRoll =
      mood === 'peek'
        ? -0.13
        : shaking
          ? Math.sin(elapsed * 14) * 0.08
          : look.x * -0.1;

    const headYaw = stepSpring(s.headYaw, targetYaw, shaking ? 360 : 190, shaking ? 18 : 19, dt);
    const headPitch = stepSpring(s.headPitch, targetPitch, 180, 19, dt);
    const headRoll = stepSpring(s.headRoll, targetRoll, 150, 16, dt);

    if (head.current) {
      head.current.rotation.set(headPitch, headYaw, headRoll);
      head.current.position.y = 0.66 + breath * 0.028;
    }

    // 5. Rotating 3D eyeballs, pupil dilation & genuine 3D eyelid blink/expressions
    const gx = stepSpring(s.eyeX, THREE.MathUtils.clamp(look.x, -1, 1), 280, 24, dt);
    const gy = stepSpring(s.eyeY, THREE.MathUtils.clamp(look.y, -1, 1), 280, 24, dt);
    const pupilTarget = mood === 'watch' || cheering || hopping ? 1.15 : mood === 'shake' ? 0.85 : 1.0;
    const pScale = stepSpring(s.pupilScale, pupilTarget, 160, 18, dt);

    [eyeLeftRef.current, eyeRightRef.current].forEach((eyeball) => {
      if (!eyeball) return;
      eyeball.rotation.y = gx * 0.34;
      eyeball.rotation.x = gy * 0.25;
    });
    [pupilLeftRef.current, pupilRightRef.current].forEach((pupil) => {
      if (pupil) pupil.scale.setScalar(pScale);
    });

    const lids = stepBlink(blinkState.current, time, dt, mood);
    const upperAngle = THREE.MathUtils.lerp(-Math.PI * 0.5, Math.PI * 0.46, lids.upper);
    const lowerAngle = THREE.MathUtils.lerp(Math.PI * 0.5, -Math.PI * 0.12, lids.lower);
    [upperLidLeftRef.current, upperLidRightRef.current].forEach((lid) => {
      if (lid) lid.rotation.x = upperAngle;
    });
    [lowerLidLeftRef.current, lowerLidRightRef.current].forEach((lid) => {
      if (lid) lid.rotation.x = lowerAngle;
    });

    // 6. Expressive brows & pivoting beak
    const browTargetL = cheering || hopping ? 0.065 : shaking ? -0.055 : mood === 'watch' ? 0.038 : 0;
    const browTargetR = mood === 'peek' ? 0.075 : browTargetL;
    const browRotTargetL = shaking ? 0.16 : mood === 'peek' ? -0.04 : 0;
    const browRotTargetR = shaking ? -0.16 : mood === 'peek' ? 0.12 : 0;

    if (browLeftRef.current) {
      browLeftRef.current.position.y = stepSpring(s.browLY, browTargetL, 190, 18, dt);
      browLeftRef.current.rotation.z = stepSpring(s.browLRot, browRotTargetL, 190, 18, dt);
    }
    if (browRightRef.current) {
      browRightRef.current.position.y = stepSpring(s.browRY, browTargetR, 190, 18, dt);
      browRightRef.current.rotation.z = stepSpring(s.browRRot, browRotTargetR, 190, 18, dt);
    }

    const jawTarget = cheering ? 0.26 + Math.abs(Math.sin(time * 10)) * 0.12 : hopping ? 0.22 : 0;
    if (lowerBeakRef.current) {
      lowerBeakRef.current.rotation.x = stepSpring(s.jawOpen, jawTarget, 220, 17, dt);
    }

    // 7. Root bounce + squash-and-stretch + grounded contact shadow + tail counterbalance
    const hopSin = hopping ? Math.sin(elapsed * 9.5) : 0;
    const cheerSin = cheering ? Math.sin(elapsed * 7.5) : 0;
    const bounceTarget = hopping
      ? Math.abs(hopSin) * 0.42
      : cheering
        ? Math.abs(cheerSin) * 0.3
        : (breath - 0.5) * 0.045;
    const squashTarget = hopping
      ? 1 + (Math.abs(hopSin) - 0.5) * 0.14
      : cheering
        ? 1 + (Math.abs(cheerSin) - 0.5) * 0.1
        : 1;

    const bodyY = stepSpring(s.bodyY, bounceTarget, 210, 17, dt);
    const bodyYaw = stepSpring(s.bodyYaw, covering ? 0 : look.x * 0.14, 150, 17, dt);
    const stretchY = stepSpring(s.bodySquash, squashTarget, 240, 18, dt);
    const stretchXZ = 1 / Math.sqrt(Math.max(0.75, stretchY));

    if (root.current) {
      root.current.position.y = bodyY;
      root.current.rotation.y = bodyYaw;
      root.current.scale.set(stretchXZ, stretchY, stretchXZ);
    }
    if (bodyGroup.current) {
      bodyGroup.current.scale.set(chestScale, 1, chestScale);
    }
    if (tailRef.current) {
      const tailTarget = (cheering || hopping ? -0.18 : 0) + (breath - 0.5) * 0.08 - s.bodyY.velocity * 0.08;
      tailRef.current.rotation.x = stepSpring(s.tailTilt, tailTarget, 140, 14, dt);
    }
    if (shadowRef.current) {
      const heightFactor = Math.max(0.55, 1 - Math.max(0, bodyY) * 0.85);
      shadowRef.current.scale.set(1.65 * heightFactor, 1.05 * heightFactor, 1);
      const mat = shadowRef.current.material;
      if (mat instanceof THREE.MeshBasicMaterial) {
        mat.opacity = heightFactor;
      }
    }

    // 8. Physics-driven graduation cap tassel reacting to head angular velocity
    if (tassel.current) {
      const tasselTargetZ = THREE.MathUtils.clamp(-s.headYaw.velocity * 0.18 - headRoll * 0.9, -0.55, 0.55);
      const tasselTargetX = THREE.MathUtils.clamp(s.bodyY.velocity * 0.12 - headPitch * 0.6, -0.35, 0.35);
      tassel.current.rotation.z = stepSpring(s.tasselZ, tasselTargetZ, 95, 7.5, dt);
      tassel.current.rotation.x = stepSpring(s.tasselX, tasselTargetX, 95, 7.5, dt);
    }

    // 9. Celebratory sparks during cheer
    if (sparks.current) {
      sparks.current.visible = cheering;
      sparks.current.scale.setScalar(0.45 + Math.min(1.8, elapsed * 1.55));
      sparks.current.rotation.z = time * 1.15;
    }
  });

  return (
    <>
      <ContactShadow shadowRef={shadowRef} />

      <group ref={root}>
        {/* Body & chest */}
        <group ref={bodyGroup} position={[0, -0.76, 0]}>
          <mesh geometry={body} scale={[1, 1.07, 0.93]}>
            <meshPhysicalMaterial vertexColors roughness={0.8} sheen={0.22} sheenColor="#2fb4ff" />
          </mesh>
          <Ball
            radius={0.8}
            position={[0, 0.02, 0.36]}
            scale={[0.96, 1.08, 0.82]}
            color={C.pale}
            segments={32}
            rough={0.85}
          />
          <Plumage feathers={plumage.body} lift={isLite ? 0.07 : 0.14} />
        </group>

        {/* Fanned tail */}
        <group ref={tailRef} position={[0, -1.66, -0.56]} rotation={[0.45, 0, 0]}>
          {[-0.4, -0.2, 0, 0.2, 0.4].map((angle, idx) => (
            <mesh
              key={idx}
              geometry={tailGeo}
              position={[Math.sin(angle) * 0.22, -0.08, -Math.abs(idx - 2) * 0.015]}
              rotation={[Math.PI * 0.85, 0, angle]}
              scale={[0.26, 0.65 - Math.abs(idx - 2) * 0.06, 0.26]}
            >
              <Plume />
            </mesh>
          ))}
        </group>

        {/* Feet with 3 articulated toes & tiny curved claws */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.4, -1.96, 0.48]}>
            {[-0.22, 0, 0.22].map((toeAngle, idx) => (
              <group key={idx} position={[idx === 1 ? 0 : Math.sin(toeAngle) * 0.18, 0, 0]} rotation={[0, -toeAngle, 0]}>
                <Ball radius={0.082} position={[0, 0, 0.06]} scale={[0.8, 0.72, 1.55]} color={C.foot} segments={12} rough={0.42} />
                <mesh position={[0, -0.025, 0.19]} rotation={[Math.PI * 0.65, 0, 0]}>
                  <coneGeometry args={[0.032, 0.09, 10]} />
                  <Soft color={C.claw} rough={0.3} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Head rig */}
        <group ref={head} position={[0, 0.66, 0]}>
          <mesh geometry={skull} scale={[1.09, 0.96, 0.95]}>
            <meshPhysicalMaterial vertexColors roughness={0.8} sheen={0.22} sheenColor="#2fb4ff" />
          </mesh>
          <Plumage feathers={plumage.head} lift={isLite ? 0.07 : 0.14} />

          {/* Facial discs and chin */}
          {[-0.42, 0.42].map((x) => (
            <Ball
              key={x}
              radius={0.5}
              position={[x, 0.06, isLite ? 0.73 : 0.62]}
              scale={[1, 1.02, 0.7]}
              color={C.pale}
              segments={32}
              rough={0.85}
            />
          ))}
          {!isLite && <Plumage feathers={plumage.face} lift={0.1} />}
          <Ball
            radius={0.42}
            position={[0, -0.4, 0.68]}
            scale={[1.5, 0.55, 0.68]}
            color={C.pale}
            segments={32}
            rough={0.85}
          />

          {/* 3D Sculpted Eyes */}
          <group position={[0, 0.08, 0]}>
            <OwlEye
              sideX={-0.42}
              irisTexture={iris}
              eyeballRef={eyeLeftRef}
              pupilDiscRef={pupilLeftRef}
              upperLidRef={upperLidLeftRef}
              lowerLidRef={lowerLidLeftRef}
            />
            <OwlEye
              sideX={0.42}
              irisTexture={iris}
              eyeballRef={eyeRightRef}
              pupilDiscRef={pupilRightRef}
              upperLidRef={upperLidRightRef}
              lowerLidRef={lowerLidRightRef}
            />
          </group>

          <Visor />
          <OwlBeak lowerBeakRef={lowerBeakRef} />

          {/* Expressive Brows */}
          <group ref={browRightRef}>
            <Brow />
          </group>
          <group ref={browLeftRef} scale={[-1, 1, 1]}>
            <Brow />
          </group>

          {/* Headphones */}
          <mesh position={[0, 0.02, -0.12]}>
            <torusGeometry args={[1.4, 0.085, 16, 72, Math.PI]} />
            <meshPhysicalMaterial color={C.metal} metalness={0.75} roughness={0.24} clearcoat={1} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 1.36, -0.02, 0.12]} rotation={[0, 0, Math.PI / 2]}>
              <mesh>
                <cylinderGeometry args={[0.38, 0.38, 0.26, 32]} />
                <meshPhysicalMaterial color={C.metal} metalness={0.75} roughness={0.24} clearcoat={1} />
              </mesh>
              <mesh position={[0, -side * 0.15, 0]}>
                <cylinderGeometry args={[0.27, 0.3, 0.07, 32]} />
                <meshStandardMaterial color={C.metalLight} metalness={0.6} roughness={0.3} />
              </mesh>
              <mesh position={[0, -side * 0.19, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.18, 0.028, 10, 32]} />
                <meshStandardMaterial color={C.glow} emissive={C.glow} emissiveIntensity={0.95} />
              </mesh>
            </group>
          ))}

          {/* Graduation cap with physics-driven tassel */}
          <group position={[0, 1.27, 0.2]} rotation={[0.52, 0, 0]} scale={1.22}>
            <mesh>
              <cylinderGeometry args={[0.36, 0.42, 0.24, 32]} />
              <meshStandardMaterial color={C.cap} emissive={C.cap} emissiveIntensity={0.25} roughness={0.3} />
            </mesh>
            <CapBoard />
            <Ball radius={0.06} position={[0, 0.23, 0]} color={C.tassel} segments={12} />
            <group ref={tassel} position={[0.44, 0.18, 0.18]}>
              <mesh position={[0, -0.17, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.34, 8]} />
                <Soft color={C.tassel} />
              </mesh>
              <mesh position={[0, -0.4, 0]}>
                <coneGeometry args={[0.07, 0.17, 12]} />
                <Soft color={C.tassel} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Articulated Wings */}
        <group
          ref={wingNegative}
          position={[-WING_REST.position[0], WING_REST.position[1], WING_REST.position[2]]}
          scale={[-1, 1, 1]}
          rotation={[0, -WING_REST.shoulderY, -WING_REST.shoulderZ]}
        >
          <ArticulatedWing forewingRef={forewingNegative} />
        </group>
        <group
          ref={wingPositive}
          position={[WING_REST.position[0], WING_REST.position[1], WING_REST.position[2]]}
          scale={[1, 1, 1]}
          rotation={[0, WING_REST.shoulderY, WING_REST.shoulderZ]}
        >
          <ArticulatedWing forewingRef={forewingPositive} />
        </group>

        {/* Cheer sparks */}
        <group ref={sparks} visible={false}>
          {Array.from({ length: 10 }, (_, index) => {
            const angle = (index / 10) * Math.PI * 2;
            return (
              <Ball
                key={index}
                radius={0.06}
                position={[Math.cos(angle), Math.sin(angle), 1]}
                color={index % 2 ? C.lit : C.glow}
                segments={8}
              />
            );
          })}
        </group>
      </group>

      {/* Password strength halo */}
      {strength !== null && (
        <group position={[0, -0.15, -1.2]}>
          {[0, 1, 2, 3].map((level) => (
            <mesh
              key={level}
              rotation={[0, 0, Math.PI / 2 - ((level + 1) * Math.PI) / 2 + 0.06]}
            >
              <torusGeometry
                args={[2.12, level < strength ? 0.065 : 0.025, 8, 40, Math.PI / 2 - 0.12]}
              />
              <meshBasicMaterial
                color={level < strength ? (strength === 4 ? C.full : C.lit) : C.ringOff}
              />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
}

export function OwlScene({ mood, strength, isLite, onLost }: OwlSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.08, 9], fov: 31 }}
      dpr={isLite ? [1, 1.5] : [1.5, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.domElement.addEventListener('webglcontextlost', onLost, { once: true });
      }}
    >
      <Surroundings />
      <hemisphereLight args={['#e4f4ff', '#162f7a', 0.78]} />
      <directionalLight position={[3.2, 4.5, 6]} intensity={1.22} color="#fff8ee" />
      <directionalLight position={[-4.8, 2.4, -2.5]} intensity={1.45} color="#67e8ff" />
      <directionalLight position={[0, -1.5, 4.5]} intensity={0.32} color="#bfe9ff" />
      <Owl mood={mood} strength={strength} isLite={isLite} onLost={onLost} />
    </Canvas>
  );
}
