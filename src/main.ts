import * as THREE from 'three';
import { gsap } from 'gsap';
import { PLANETS, createOrbit, createPlanetMesh, orbitalPosition, type PlanetDefinition } from './solarSystem';
import './style.css';

const canvas = document.querySelector<HTMLCanvasElement>('#space')!;
const app = document.querySelector<HTMLElement>('#app')!;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#050914');
scene.fog = new THREE.FogExp2('#050914', 0.0018);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, .1, 220);
camera.position.set(0, 22, 43);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

scene.add(new THREE.AmbientLight('#8b9dbd', .5));
const sunLight = new THREE.PointLight('#ffe0a3', 1800, 150, 1.25);
scene.add(sunLight);

const sun = new THREE.Group();
const sunCore = new THREE.Mesh(
  new THREE.SphereGeometry(1.8, 48, 32),
  new THREE.MeshBasicMaterial({ color: '#ffc66e' }),
);
sun.add(sunCore);
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: '#ffb45d', transparent: true, opacity: .72, blending: THREE.AdditiveBlending, depthWrite: false }));
sunGlow.scale.set(12, 12, 1);
sun.add(sunGlow);
scene.add(sun);

function makeGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,230,180,1)');
  gradient.addColorStop(.18, 'rgba(255,178,90,.42)');
  gradient.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const starCount = 1900;
const starPositions = new Float32Array(starCount * 3);
const starSizes = new Float32Array(starCount);
for (let i = 0; i < starCount; i++) {
  const radius = 42 + Math.random() * 110;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = radius * Math.cos(phi);
  starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  starSizes[i] = Math.random() * 1.2 + .25;
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
starGeometry.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: '#d8e5ff', size: .13, transparent: true, opacity: .8, sizeAttenuation: true }));
scene.add(stars);

const planetObjects = new Map<string, THREE.Group>();
const planetLabels = new Map<string, HTMLElement>();
const clickable: THREE.Object3D[] = [];
for (const definition of PLANETS) {
  const orbit = createOrbit(definition);
  scene.add(orbit);
  const planet = createPlanetMesh(definition);
  planet.position.copy(orbitalPosition(definition, 0));
  scene.add(planet);
  planetObjects.set(definition.id, planet);
  clickable.push(planet);
  const label = document.createElement('button');
  label.className = 'planet-label';
  label.textContent = definition.name;
  label.setAttribute('aria-label', `Focus ${definition.name}`);
  label.addEventListener('click', () => focusPlanet(definition));
  app.appendChild(label);
  planetLabels.set(definition.id, label);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let selected: PlanetDefinition | null = null;
let introDone = false;
let isDragging = false;
let previousPointer = { x: 0, y: 0 };
let yaw = 0;
let pitch = .42;
let targetYaw = 0;
let targetPitch = .42;
let zoom = 1;
let targetZoom = 1;
let focusTarget: THREE.Vector3 | null = null;
let lastTime = 0;

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const rail = $('#planet-rail');
for (const [index, definition] of PLANETS.entries()) {
  const button = document.createElement('button');
  button.className = 'rail-item';
  button.innerHTML = `<span class="rail-index">0${index + 1}</span><span class="rail-dot" style="--planet-color:${definition.color}"></span><span class="rail-name">${definition.name}</span>`;
  button.addEventListener('click', () => focusPlanet(definition));
  rail.appendChild(button);
}

function updatePanel(definition: PlanetDefinition): void {
  $('#planet-index').textContent = `PLANET 0${PLANETS.indexOf(definition) + 1} / 08`;
  $('#planet-name').textContent = definition.name;
  $('#planet-kicker').textContent = definition.subtitle;
  $('#planet-description').textContent = definition.description;
  $('#planet-radius').textContent = definition.radiusLabel;
  $('#planet-period').textContent = definition.periodLabel;
  $('#planet-class').textContent = definition.className;
  $('#planet-panel').classList.remove('hidden');
  $('#hero-copy').classList.add('is-away');
  $('#system-ui').classList.add('is-focused');
  $('#view-label').textContent = 'PLANET FOCUS';
  [...rail.children].forEach((node, index) => node.classList.toggle('active', PLANETS[index].id === definition.id));
}

function focusPlanet(definition: PlanetDefinition): void {
  selected = definition;
  updatePanel(definition);
  const object = planetObjects.get(definition.id)!;
  const direction = new THREE.Vector3(0, .24, 1).normalize();
  const destination = object.position.clone().add(direction.multiplyScalar(Math.max(5.5, definition.radius * 7)));
  focusTarget = object.position.clone();
  gsap.to(camera.position, { x: destination.x, y: destination.y, z: destination.z, duration: reducedMotion ? .2 : 1.8, ease: 'power3.inOut', onUpdate: () => camera.lookAt(focusTarget ?? object.position) });
  targetZoom = 1;
  toast(`Tracking ${definition.name}`);
}

function returnToSystem(): void {
  selected = null;
  focusTarget = null;
  $('#planet-panel').classList.add('hidden');
  $('#hero-copy').classList.remove('is-away');
  $('#system-ui').classList.remove('is-focused');
  $('#view-label').textContent = 'WIDE ANGLE VIEW';
  [...rail.children].forEach((node) => node.classList.remove('active'));
  gsap.to(camera.position, { x: 0, y: 22, z: 43, duration: reducedMotion ? .2 : 1.4, ease: 'power3.inOut', onUpdate: () => camera.lookAt(0, 0, 0) });
  targetYaw = 0;
  targetPitch = .42;
}

function toast(message: string): void {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('visible');
  window.setTimeout(() => element.classList.remove('visible'), 1800);
}

function endIntro(): void {
  if (introDone) return;
  introDone = true;
  $('#intro-overlay').classList.add('is-hidden');
  app.classList.add('is-ready');
  if (!reducedMotion) {
    camera.position.set(-15, 9, 33);
    gsap.to(camera.position, { x: 0, y: 22, z: 43, duration: 2.8, ease: 'power2.inOut', onUpdate: () => camera.lookAt(0, 0, 0) });
  }
}

$('#begin-button').addEventListener('click', endIntro);
$('#skip-button').addEventListener('click', endIntro);
$('#explore-button').addEventListener('click', () => {
  endIntro();
  toast('Drag to travel through the system');
});
$('#back-button').addEventListener('click', returnToSystem);

const search = $('#planet-search');
const results = $('#search-results');
function renderSearch(query: string): void {
  results.replaceChildren();
  const matches = PLANETS.filter((planet) => planet.name.toLowerCase().includes(query.trim().toLowerCase()));
  if (!query.trim() || !matches.length) {
    results.classList.add('hidden');
    return;
  }
  for (const planet of matches) {
    const button = document.createElement('button');
    button.textContent = planet.name;
    button.addEventListener('click', () => {
      focusPlanet(planet);
      search.value = '';
      results.classList.add('hidden');
    });
    results.appendChild(button);
  }
  results.classList.remove('hidden');
}
search.addEventListener('input', () => renderSearch(search.value));
search.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    const match = PLANETS.find((planet) => planet.name.toLowerCase() === search.value.trim().toLowerCase());
    if (match) focusPlanet(match);
    results.classList.add('hidden');
  }
  if (event.key === 'Escape') results.classList.add('hidden');
});
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && document.activeElement !== search) {
    event.preventDefault();
    search.focus();
  }
  if (event.key === 'Escape') results.classList.add('hidden');
});

canvas.addEventListener('pointerdown', (event) => {
  isDragging = true;
  previousPointer = { x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!isDragging) return;
  const dx = event.clientX - previousPointer.x;
  const dy = event.clientY - previousPointer.y;
  previousPointer = { x: event.clientX, y: event.clientY };
  targetYaw -= dx * .004;
  targetPitch = THREE.MathUtils.clamp(targetPitch + dy * .003, -.18, 1.12);
});
canvas.addEventListener('pointerup', (event) => {
  if (!isDragging) return;
  isDragging = false;
  if (Math.hypot(event.clientX - previousPointer.x, event.clientY - previousPointer.y) < 5) {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(clickable, true)[0];
    const id = hit?.object.userData.planetId ?? hit?.object.parent?.userData.definition?.id;
    if (id) {
      const definition = PLANETS.find((planet) => planet.id === id);
      if (definition) focusPlanet(definition);
    }
  }
});
canvas.addEventListener('pointercancel', () => { isDragging = false; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (selected) {
    targetZoom = THREE.MathUtils.clamp(targetZoom + event.deltaY * .001, .72, 1.65);
    const current = camera.position.clone();
    const target = focusTarget ?? new THREE.Vector3();
    const offset = current.sub(target).normalize().multiplyScalar(Math.max(3.5, selected.radius * 7) * targetZoom);
    gsap.to(camera.position, { x: target.x + offset.x, y: target.y + offset.y, z: target.z + offset.z, duration: .35, ease: 'power2.out' });
  } else {
    const factor = event.deltaY > 0 ? 1.08 : .92;
    camera.position.multiplyScalar(factor);
    camera.position.clampLength(18, 95);
  }
}, { passive: false });

function updateLabels(): void {
  for (const definition of PLANETS) {
    const object = planetObjects.get(definition.id)!;
    const label = planetLabels.get(definition.id)!;
    const projected = object.position.clone().project(camera);
    const visible = projected.z > -1 && projected.z < 1;
    label.style.display = visible ? 'block' : 'none';
    if (visible) {
      label.style.left = `${(projected.x * .5 + .5) * window.innerWidth}px`;
      label.style.top = `${(-projected.y * .5 + .5) * window.innerHeight}px`;
      label.classList.toggle('is-selected', selected?.id === definition.id);
    }
  }
}

function animate(time: number): void {
  requestAnimationFrame(animate);
  const delta = Math.min((time - lastTime) / 1000 || 0, .05);
  lastTime = time;
  const simulationTime = time / 1000;
  for (const definition of PLANETS) {
    const object = planetObjects.get(definition.id)!;
    object.position.copy(orbitalPosition(definition, simulationTime));
    object.rotation.y += delta * .16;
  }
  sun.rotation.y += delta * .04;
  stars.rotation.y += delta * .0012;
  if (!isDragging && !selected) {
    yaw += (targetYaw - yaw) * .055;
    pitch += (targetPitch - pitch) * .055;
    const radius = camera.position.length();
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * radius,
      Math.sin(pitch) * radius,
      Math.cos(yaw) * Math.cos(pitch) * radius,
    );
    camera.lookAt(0, 0, 0);
  }
  if (selected && focusTarget) {
    const object = planetObjects.get(selected.id)!;
    focusTarget.lerp(object.position, .12);
    camera.lookAt(focusTarget);
  }
  updateLabels();
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.25 : 1.65));
}
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) renderer.setAnimationLoop(null);
  else renderer.setAnimationLoop(() => animate(performance.now()));
});

const clock = $('#clock');
function updateClock(): void {
  clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' }).format(new Date());
}
updateClock();
window.setInterval(updateClock, 1000);

if (reducedMotion) endIntro();
