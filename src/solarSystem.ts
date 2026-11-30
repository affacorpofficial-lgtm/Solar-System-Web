import * as THREE from 'three';

export interface PlanetDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  radius: number;
  distance: number;
  period: number;
  eccentricity: number;
  inclination: number;
  node: number;
  meanAnomaly: number;
  color: string;
  accent: string;
  kind: string;
  className: string;
  radiusLabel: string;
  periodLabel: string;
  tilt: number;
}

export const PLANETS: PlanetDefinition[] = [
  { id: 'mercury', name: 'Mercury', subtitle: 'THE SWIFT PLANET', description: 'A small, ancient world marked by immense craters and dramatic temperature swings.', radius: .23, distance: 5.1, period: 88, eccentricity: .206, inclination: 7, node: 48, meanAnomaly: 1.1, color: '#a99b8e', accent: '#e2cdb7', kind: 'rocky', className: 'Terrestrial', radiusLabel: '2,440 km', periodLabel: '88 days', tilt: .03 },
  { id: 'venus', name: 'Venus', subtitle: 'THE VEILED WORLD', description: 'A brilliant, cloud-covered planet with a dense atmosphere and a surface hot enough to melt lead.', radius: .36, distance: 7.2, period: 225, eccentricity: .007, inclination: 3.4, node: 76, meanAnomaly: 2.4, color: '#d8a66f', accent: '#ffe1a8', kind: 'cloud', className: 'Terrestrial', radiusLabel: '6,052 km', periodLabel: '225 days', tilt: .02 },
  { id: 'earth', name: 'Earth', subtitle: 'THE BLUE MARBLE', description: 'Our pale blue dot, a world of oceans, continents, and life. The only world we know to call home.', radius: .39, distance: 9.6, period: 365.25, eccentricity: .017, inclination: 0, node: -11, meanAnomaly: 4.2, color: '#397fb0', accent: '#9fe6ff', kind: 'earth', className: 'Terrestrial', radiusLabel: '6,371 km', periodLabel: '365.25 days', tilt: .41 },
  { id: 'mars', name: 'Mars', subtitle: 'THE RED PLANET', description: 'A cold desert world of towering volcanoes, ancient river valleys, and dusty horizons.', radius: .29, distance: 12.1, period: 687, eccentricity: .093, inclination: 1.85, node: 49, meanAnomaly: 5.1, color: '#b75d42', accent: '#ffad7e', kind: 'mars', className: 'Terrestrial', radiusLabel: '3,390 km', periodLabel: '687 days', tilt: .44 },
  { id: 'jupiter', name: 'Jupiter', subtitle: 'KING OF THE PLANETS', description: 'A colossal gas giant whose swirling cloud bands shelter the legendary Great Red Spot.', radius: 1.28, distance: 17.2, period: 4333, eccentricity: .049, inclination: 1.3, node: 100, meanAnomaly: .6, color: '#c49a76', accent: '#f2d0a7', kind: 'jupiter', className: 'Gas giant', radiusLabel: '69,911 km', periodLabel: '11.86 years', tilt: .05 },
  { id: 'saturn', name: 'Saturn', subtitle: 'THE RINGED GIANT', description: 'A magnificent gas giant surrounded by an immense system of icy rings and countless small moons.', radius: 1.02, distance: 22.7, period: 10759, eccentricity: .057, inclination: 2.49, node: 113, meanAnomaly: 2.1, color: '#c9ae7b', accent: '#f5dfaa', kind: 'saturn', className: 'Gas giant', radiusLabel: '58,232 km', periodLabel: '29.45 years', tilt: .47 },
  { id: 'uranus', name: 'Uranus', subtitle: 'THE SIDEWAYS WORLD', description: 'An ice giant with a blue-green atmosphere and an extraordinary axial tilt.', radius: .68, distance: 28.7, period: 30687, eccentricity: .046, inclination: .77, node: 74, meanAnomaly: 3.2, color: '#8acbd0', accent: '#c4ffff', kind: 'uranus', className: 'Ice giant', radiusLabel: '25,362 km', periodLabel: '84 years', tilt: 1.71 },
  { id: 'neptune', name: 'Neptune', subtitle: 'THE DISTANT FRONTIER', description: 'A deep blue world swept by supersonic winds at the remote edge of the planetary realm.', radius: .66, distance: 34.8, period: 60190, eccentricity: .009, inclination: 1.77, node: 132, meanAnomaly: 5.8, color: '#416bd0', accent: '#8daeff', kind: 'neptune', className: 'Ice giant', radiusLabel: '24,622 km', periodLabel: '164.8 years', tilt: .49 },
];

function solveKepler(meanAnomaly: number, eccentricity: number): number {
  let eccentricAnomaly = meanAnomaly;
  for (let i = 0; i < 6; i++) {
    eccentricAnomaly -= (eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly) /
      (1 - eccentricity * Math.cos(eccentricAnomaly));
  }
  return eccentricAnomaly;
}

export function orbitalPosition(definition: PlanetDefinition, time: number): THREE.Vector3 {
  const mean = definition.meanAnomaly + time * (Math.PI * 2 / definition.period) * 28;
  const eccentric = solveKepler(mean, definition.eccentricity);
  const x = definition.distance * (Math.cos(eccentric) - definition.eccentricity);
  const z = definition.distance * Math.sqrt(1 - definition.eccentricity ** 2) * Math.sin(eccentric);
  const node = THREE.MathUtils.degToRad(definition.node);
  const inclination = THREE.MathUtils.degToRad(definition.inclination);
  const argument = THREE.MathUtils.degToRad(definition.meanAnomaly * 18);
  const point = new THREE.Vector3(x, 0, z);
  point.applyAxisAngle(new THREE.Vector3(0, 1, 0), argument);
  point.applyAxisAngle(new THREE.Vector3(1, 0, 0), inclination);
  point.applyAxisAngle(new THREE.Vector3(0, 1, 0), node);
  return point;
}

function makeSurfaceTexture(kind: string, base: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 256);
  const bands = kind === 'jupiter' || kind === 'saturn' || kind === 'uranus' || kind === 'neptune' || kind === 'venus';
  if (bands) {
    const count = kind === 'jupiter' ? 18 : 11;
    for (let i = 0; i < count; i++) {
      const y = (i / count) * 256;
      ctx.fillStyle = i % 2 ? accent : base;
      ctx.globalAlpha = kind === 'jupiter' ? .28 : .2;
      ctx.fillRect(0, y, 512, 256 / count * (i % 3 === 0 ? .72 : .42));
    }
    if (kind === 'jupiter') {
      ctx.globalAlpha = .8;
      ctx.fillStyle = '#a94f3d';
      ctx.beginPath();
      ctx.ellipse(350, 154, 39, 17, -.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 75; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = Math.random() * (kind === 'earth' ? 17 : 10) + 2;
      ctx.globalAlpha = .12 + Math.random() * .25;
      ctx.fillStyle = kind === 'earth' && i % 3 === 0 ? '#8bbd7d' : accent;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.6, r, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createPlanetMesh(definition: PlanetDefinition): THREE.Group {
  const group = new THREE.Group();
  group.name = definition.id;
  const texture = makeSurfaceTexture(definition.kind, definition.color, definition.accent);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: definition.kind === 'cloud' ? .92 : .82,
    metalness: 0,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(definition.radius, 48, 32), material);
  sphere.rotation.z = definition.tilt;
  sphere.userData.planetId = definition.id;
  group.add(sphere);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(definition.radius * 1.055, 40, 28),
    new THREE.MeshBasicMaterial({ color: definition.accent, transparent: true, opacity: .075, side: THREE.BackSide, depthWrite: false }),
  );
  group.add(atmosphere);

  if (definition.id === 'saturn') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(definition.radius * 1.35, definition.radius * 2.15, 96),
      new THREE.MeshBasicMaterial({ color: '#c9b58f', side: THREE.DoubleSide, transparent: true, opacity: .72, depthWrite: false }),
    );
    ring.rotation.x = Math.PI / 2.35;
    group.add(ring);
  }
  group.userData.definition = definition;
  return group;
}

export function createOrbit(definition: PlanetDefinition): THREE.Line {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 240; i++) points.push(orbitalPosition(definition, i / 240 * definition.period / 28));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#7185a7', transparent: true, opacity: .2 }));
  return line;
}
