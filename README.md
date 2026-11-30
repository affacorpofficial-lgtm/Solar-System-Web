# ORBITAL · Solar System Explorer

An atmospheric, interactive 3D exploration of the Solar System. Built with Three.js, TypeScript, and Vite.

## Development

```bash
npm install
npm run dev
```

## Production

```bash
npm run typecheck
npm run build
npm run preview
```

## Current foundation

- Three.js scene with a procedural star field, Sun glow, and eight stylized planets.
- Individual elliptical orbital paths using a simplified Kepler solver and per-planet orbital parameters.
- Responsive desktop/tablet interface, planet search, clickable planet labels, and a selectable planet rail.
- Camera pan/orbit, zoom, focus transitions, and a reduced-motion-aware intro entry.
- Procedural canvas textures; no external planet texture licensing or network dependency.

## Accuracy note

This is an artistic, accelerated visualization, not a live ephemeris. Distances, radii, orbital speed, and initial phases are visually scaled for exploration. The orbital elements are simplified and should not be used for scientific measurement.

## Roadmap

1. Foundation scene and navigation.
2. Refine camera states, intro sequence, and orbital controls.
3. Build the full 3D planet explorer with seven interactive regions per world.
4. Add confirmed external-link markers and confirmation UI.
5. Optimize, test, and prepare deployment.
