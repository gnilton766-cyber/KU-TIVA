import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { feature, mesh as topoMesh } from 'topojson-client';
import land50m from 'world-atlas/land-50m.json';
import countries110m from 'world-atlas/countries-110m.json';

type TopoInput = Parameters<typeof feature>[0];
type TopoObj = Parameters<typeof feature>[1];
type MeshObj = NonNullable<Parameters<typeof topoMesh>[1]>;

interface GeoHub {
  name: string;
  lat: number;
  lon: number;
  primary?: boolean;
}

const HUBS: GeoHub[] = [
  { name: 'Maputo', lat: -25.97, lon: 32.57, primary: true },
  { name: 'Beira', lat: -19.84, lon: 34.84, primary: true },
  { name: 'Nampula', lat: -15.12, lon: 39.26, primary: true },
  { name: 'Nairobi', lat: -1.29, lon: 36.82 },
  { name: 'Luanda', lat: -8.84, lon: 13.23 },
  { name: 'Cairo', lat: 30.04, lon: 31.24 },
  { name: 'Lisboa', lat: 38.72, lon: -9.14 },
  { name: 'São Paulo', lat: -23.55, lon: -46.63 },
  { name: 'Singapura', lat: 1.35, lon: 103.82 },
];

const ARC_CONNECTIONS: Array<[number, number]> = [
  [0, 1], // Maputo -> Beira
  [1, 2], // Beira -> Nampula
  [0, 4], // Maputo -> Luanda
  [1, 3], // Beira -> Nairobi
  [3, 5], // Nairobi -> Cairo
  [5, 6], // Cairo -> Lisboa
  [4, 7], // Luanda -> São Paulo
  [2, 8], // Nampula -> Singapura
];

const EARTH_RADIUS = 1.0;

/**
 * Converts geographic latitude/longitude (degrees) into 3D coordinates matching
 * Three.js SphereGeometry UV orientation so pins & arcs align exactly with equirectangular textures.
 */
function latLonToVector3(lat: number, lon: number, radius: number, out = new THREE.Vector3()): THREE.Vector3 {
  const latRad = THREE.MathUtils.degToRad(lat);
  const lonRad = THREE.MathUtils.degToRad(lon);
  const cosLat = Math.cos(latRad);
  out.set(
    radius * cosLat * Math.cos(lonRad),
    radius * Math.sin(latRad),
    -radius * cosLat * Math.sin(lonRad),
  );
  return out;
}

function hash3(ix: number, iy: number, iz: number): number {
  let n = (ix * 374761393 + iy * 668265263 + iz * 2147483647) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise3D(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const fz = smoothstep(z - iz);

  const c000 = hash3(ix, iy, iz);
  const c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz);
  const c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1);
  const c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1);
  const c111 = hash3(ix + 1, iy + 1, iz + 1);

  const x00 = c000 + (c100 - c000) * fx;
  const x10 = c010 + (c110 - c010) * fx;
  const x01 = c001 + (c101 - c001) * fx;
  const x11 = c011 + (c111 - c011) * fx;

  const y0 = x00 + (x10 - x00) * fy;
  const y1 = x01 + (x11 - x01) * fy;

  return y0 + (y1 - y0) * fz;
}

function fbm3D(x: number, y: number, z: number): number {
  return (
    noise3D(x, y, z) * 0.56 +
    noise3D(x * 2.03 + 11.3, y * 2.03 - 7.1, z * 2.03 + 5.7) * 0.29 +
    noise3D(x * 4.17 - 3.9, y * 4.17 + 9.4, z * 4.17 - 13.2) * 0.15
  );
}

function drawRing(ctx: CanvasRenderingContext2D, ring: number[][], w: number, h: number) {
  if (ring.length === 0) return;
  let prevLon = ring[0][0];
  ctx.moveTo(((prevLon + 180) / 360) * w, ((90 - ring[0][1]) / 180) * h);
  for (let i = 1; i < ring.length; i++) {
    const lon = ring[i][0];
    const lat = ring[i][1];
    const px = ((lon + 180) / 360) * w;
    const py = ((90 - lat) / 180) * h;
    if (Math.abs(lon - prevLon) > 180) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
    prevLon = lon;
  }
}

function traceGeoGeometry(ctx: CanvasRenderingContext2D, geom: GeoJSON.Geometry, w: number, h: number) {
  if (geom.type === 'Polygon') {
    for (const ring of geom.coordinates) {
      drawRing(ctx, ring, w, h);
    }
  } else if (geom.type === 'MultiPolygon') {
    for (const poly of geom.coordinates) {
      for (const ring of poly) {
        drawRing(ctx, ring, w, h);
      }
    }
  } else if (geom.type === 'MultiLineString') {
    for (const line of geom.coordinates) {
      drawRing(ctx, line, w, h);
    }
  } else if (geom.type === 'LineString') {
    drawRing(ctx, geom.coordinates, w, h);
  } else if (geom.type === 'GeometryCollection') {
    for (const sub of geom.geometries) {
      traceGeoGeometry(ctx, sub, w, h);
    }
  }
}

function createEarthTextures(width: number, height: number) {
  const landTopo = land50m as unknown as TopoInput;
  const countriesTopo = countries110m as unknown as TopoInput;

  const landCollection = feature(
    landTopo,
    (landTopo as unknown as { objects: { land: TopoObj } }).objects.land,
  );
  const countriesCollection = feature(
    countriesTopo,
    (countriesTopo as unknown as { objects: { countries: TopoObj } }).objects.countries,
  );
  const countryBorders = topoMesh(
    countriesTopo,
    (countriesTopo as unknown as { objects: { countries: MeshObj } }).objects.countries,
  );

  // 1. Land mask canvas
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, width, height);
  maskCtx.fillStyle = '#ffffff';
  maskCtx.beginPath();
  if (landCollection.type === 'FeatureCollection') {
    for (const f of landCollection.features) {
      if (f.geometry) traceGeoGeometry(maskCtx, f.geometry, width, height);
    }
  } else if (landCollection.geometry) {
    traceGeoGeometry(maskCtx, landCollection.geometry, width, height);
  }
  maskCtx.fill('nonzero');

  // 2. Coastal shelf halo canvas (for realistic shallow turquoise ocean shelves)
  const shelfCanvas = document.createElement('canvas');
  shelfCanvas.width = width;
  shelfCanvas.height = height;
  const shelfCtx = shelfCanvas.getContext('2d')!;
  shelfCtx.fillStyle = '#000000';
  shelfCtx.fillRect(0, 0, width, height);
  shelfCtx.filter = `blur(${Math.max(4, Math.round(width / 220))}px)`;
  shelfCtx.drawImage(maskCanvas, 0, 0);
  shelfCtx.filter = 'none';

  const maskData = maskCtx.getImageData(0, 0, width, height).data;
  const shelfData = shelfCtx.getImageData(0, 0, width, height).data;

  // 3. Output canvases
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(width, height);
  const albedoPx = albedoImg.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(width, height);
  const roughPx = roughImg.data;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(width, height);
  const bumpPx = bumpImg.data;

  // Precompute trigonometric tables for fast distortion-free 3D spherical noise
  const cosLatTable = new Float32Array(height);
  const sinLatTable = new Float32Array(height);
  const latDegTable = new Float32Array(height);
  for (let y = 0; y < height; y++) {
    const latDeg = 90 - ((y + 0.5) / height) * 180;
    const latRad = (latDeg * Math.PI) / 180;
    latDegTable[y] = latDeg;
    cosLatTable[y] = Math.cos(latRad);
    sinLatTable[y] = Math.sin(latRad);
  }

  const cosLonTable = new Float32Array(width);
  const sinLonTable = new Float32Array(width);
  const lonDegTable = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const lonDeg = ((x + 0.5) / width) * 360 - 180;
    const lonRad = (lonDeg * Math.PI) / 180;
    lonDegTable[x] = lonDeg;
    cosLonTable[x] = Math.cos(lonRad);
    sinLonTable[x] = Math.sin(lonRad);
  }

  for (let y = 0; y < height; y++) {
    const lat = latDegTable[y];
    const absLat = Math.abs(lat);
    const cosLat = cosLatTable[y];
    const sinLat = sinLatTable[y];
    const rowOffset = y * width;

    for (let x = 0; x < width; x++) {
      const idx = (rowOffset + x) * 4;
      const landFactor = maskData[idx] / 255;
      const shelfFactor = shelfData[idx] / 255;
      const lon = lonDegTable[x];

      // Unit sphere vector scaled for multi-scale geological noise
      const sx = cosLat * cosLonTable[x];
      const sy = sinLat;
      const sz = cosLat * sinLonTable[x];

      const macro = fbm3D(sx * 4.5, sy * 4.5, sz * 4.5);
      const detail = noise3D(sx * 16.0 + 3.2, sy * 16.0 - 1.4, sz * 16.0 + 8.1);
      const ridge = 1 - Math.abs(macro * 2 - 1);

      if (landFactor < 0.35) {
        // Realistic Ocean Bathymetry + Coastal Continental Shelf
        const depthBlend = Math.min(1, shelfFactor * 1.45);
        const oceanVar = (macro - 0.5) * 18 + (detail - 0.5) * 8;

        // Deep pelagic navy -> continental shelf turquoise
        let r = 8 + depthBlend * 22 + oceanVar * 0.4;
        let g = 29 + depthBlend * 72 + oceanVar * 0.7;
        let b = 62 + depthBlend * 88 + oceanVar * 0.9;

        // Subtle polar sea ice cap
        if (absLat > 78 + (macro - 0.5) * 8) {
          const iceT = Math.min(1, (absLat - 76) / 10);
          r = r + (208 - r) * iceT;
          g = g + (226 - g) * iceT;
          b = b + (238 - b) * iceT;
        }

        albedoPx[idx] = Math.max(0, Math.min(255, r));
        albedoPx[idx + 1] = Math.max(0, Math.min(255, g));
        albedoPx[idx + 2] = Math.max(0, Math.min(255, b));
        albedoPx[idx + 3] = 255;

        const oceanRough = absLat > 79 ? 175 : 58;
        roughPx[idx] = oceanRough;
        roughPx[idx + 1] = oceanRough;
        roughPx[idx + 2] = oceanRough;
        roughPx[idx + 3] = 255;

        bumpPx[idx] = 85;
        bumpPx[idx + 1] = 85;
        bumpPx[idx + 2] = 85;
        bumpPx[idx + 3] = 255;
      } else {
        // Realistic Continental Biomes
        // Regional aridity weights (Sahara, Arabia, Kalahari/Namib, Central Asia, Outback, SW US)
        let desertWeight = 0;

        // Sahara & Arabian Peninsula
        if (lat > 12 && lat < 34 && lon > -17 && lon < 60) {
          const core = Math.exp(-Math.pow((lat - 23) / 9, 2)) * Math.exp(-Math.pow((lon - 20) / 34, 2));
          desertWeight = Math.max(desertWeight, core * 1.15);
        }
        // Namib & Kalahari (Southern Africa West/Interior)
        if (lat > -30 && lat < -16 && lon > 11 && lon < 26) {
          const core = Math.exp(-Math.pow((lat + 23) / 6, 2)) * Math.exp(-Math.pow((lon - 18) / 7, 2));
          desertWeight = Math.max(desertWeight, core * 0.92);
        }
        // Central Asia / Gobi
        if (lat > 33 && lat < 48 && lon > 52 && lon < 112) {
          const core = Math.exp(-Math.pow((lat - 41) / 7, 2)) * Math.exp(-Math.pow((lon - 82) / 26, 2));
          desertWeight = Math.max(desertWeight, core * 0.82);
        }
        // Australian Interior
        if (lat > -31 && lat < -17 && lon > 114 && lon < 144) {
          const core = Math.exp(-Math.pow((lat + 24) / 6, 2)) * Math.exp(-Math.pow((lon - 129) / 13, 2));
          desertWeight = Math.max(desertWeight, core * 0.95);
        }
        // SW North America
        if (lat > 23 && lat < 39 && lon > -118 && lon < -98) {
          const core = Math.exp(-Math.pow((lat - 31) / 6, 2)) * Math.exp(-Math.pow((lon + 109) / 8, 2));
          desertWeight = Math.max(desertWeight, core * 0.78);
        }

        // Moist tropics & Mozambique lush corridor
        let forestWeight = Math.max(0, 1 - Math.abs(lat) / 22) * 0.78;
        if (lat >= -28 && lat <= -9 && lon >= 29 && lon <= 42) {
          // Mozambique & Southeast Africa fertile savanna/forest corridor
          forestWeight = Math.max(forestWeight, 0.85);
        }
        // Temperate forests (Europe, East NA, East Asia)
        if (absLat > 34 && absLat < 60 && desertWeight < 0.3) {
          forestWeight = Math.max(forestWeight, 0.62);
        }

        const aridFactor = Math.max(0, Math.min(1, desertWeight + (macro - 0.5) * 0.32 - forestWeight * 0.35));
        const lushFactor = Math.max(0, Math.min(1, forestWeight + (detail - 0.45) * 0.35 - aridFactor * 0.75));

        // Base savanna / temperate green
        let r = 64 + (1 - lushFactor) * 48 + (detail - 0.5) * 26;
        let g = 104 + lushFactor * 26 + (macro - 0.5) * 22;
        let b = 52 + (1 - lushFactor) * 14 + (detail - 0.5) * 16;

        // Blend lush tropical emerald rainforest
        r = r * (1 - lushFactor * 0.55) + 34 * (lushFactor * 0.55);
        g = g * (1 - lushFactor * 0.55) + 92 * (lushFactor * 0.55);
        b = b * (1 - lushFactor * 0.55) + 46 * (lushFactor * 0.55);

        // Blend warm Sahara/Kalahari sandstone ochre
        const sandR = 198 + (detail - 0.5) * 32;
        const sandG = 162 + (detail - 0.5) * 26;
        const sandB = 112 + (detail - 0.5) * 20;
        r = r * (1 - aridFactor) + sandR * aridFactor;
        g = g * (1 - aridFactor) + sandG * aridFactor;
        b = b * (1 - aridFactor) + sandB * aridFactor;

        // Mountain ridges shading
        if (ridge > 0.78) {
          const m = (ridge - 0.78) / 0.22;
          r = r * (1 - m * 0.45) + 116 * (m * 0.45);
          g = g * (1 - m * 0.45) + 114 * (m * 0.45);
          b = b * (1 - m * 0.45) + 108 * (m * 0.45);
        }

        // Polar ice caps (Antarctica, Greenland, high Arctic)
        const isGreenland = lat > 60 && lat < 84 && lon > -62 && lon < -12;
        const iceThreshold = isGreenland ? 61 : 65;
        if (lat < -61 || absLat > iceThreshold + (macro - 0.5) * 6) {
          const iceT = lat < -61 ? Math.min(1, (-lat - 61) / 7) : Math.min(1, (absLat - iceThreshold) / 7);
          r = r * (1 - iceT) + 228 * iceT;
          g = g * (1 - iceT) + 239 * iceT;
          b = b * (1 - iceT) + 247 * iceT;
        }

        // Subtle coastline crispness
        if (landFactor < 0.85) {
          r *= 0.9;
          g *= 0.94;
        }

        albedoPx[idx] = Math.max(0, Math.min(255, r));
        albedoPx[idx + 1] = Math.max(0, Math.min(255, g));
        albedoPx[idx + 2] = Math.max(0, Math.min(255, b));
        albedoPx[idx + 3] = 255;

        const landRough = 212 + Math.round((detail - 0.5) * 24);
        roughPx[idx] = landRough;
        roughPx[idx + 1] = landRough;
        roughPx[idx + 2] = landRough;
        roughPx[idx + 3] = 255;

        const elev = Math.max(125, Math.min(255, Math.round(145 + macro * 55 + ridge * 45 + detail * 15)));
        bumpPx[idx] = elev;
        bumpPx[idx + 1] = elev;
        bumpPx[idx + 2] = elev;
        bumpPx[idx + 3] = 255;
      }
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  // Subtle country boundaries overlay
  albedoCtx.save();
  albedoCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  albedoCtx.lineWidth = Math.max(0.6, width / 2600);
  albedoCtx.beginPath();
  traceGeoGeometry(albedoCtx, countryBorders, width, height);
  albedoCtx.stroke();

  // Subtle luminous KU TIVA emerald-lime border around Mozambique (ISO 508)
  if (countriesCollection.type === 'FeatureCollection') {
    const moz = countriesCollection.features.find((f) => String(f.id) === '508');
    if (moz && moz.geometry) {
      albedoCtx.strokeStyle = 'rgba(163, 244, 91, 0.72)';
      albedoCtx.lineWidth = Math.max(1.4, width / 1100);
      albedoCtx.beginPath();
      traceGeoGeometry(albedoCtx, moz.geometry, width, height);
      albedoCtx.stroke();
    }
  }
  albedoCtx.restore();

  return { albedoCanvas, roughCanvas, bumpCanvas };
}

function createCloudCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const px = img.data;

  for (let y = 0; y < height; y++) {
    const latRad = ((90 - ((y + 0.5) / height) * 180) * Math.PI) / 180;
    const cosLat = Math.cos(latRad);
    const sinLat = Math.sin(latRad);
    for (let x = 0; x < width; x++) {
      const lonRad = ((((x + 0.5) / width) * 360 - 180) * Math.PI) / 180;
      const sx = cosLat * Math.cos(lonRad);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lonRad);

      // Slight trade-wind swirl warp
      const warp = noise3D(sx * 3.1, sy * 3.1, sz * 3.1) * 0.65;
      const cloud = fbm3D(sx * 5.2 + warp, sy * 6.8, sz * 5.2 - warp);
      const density = Math.max(0, (cloud - 0.53) / 0.47);
      const alpha = Math.min(255, Math.pow(density, 1.35) * 230);

      const idx = (y * width + x) * 4;
      px[idx] = 242;
      px[idx + 1] = 248;
      px[idx + 2] = 255;
      px[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Multi-part articulated 3D survey drone orbiting Earth.
 */
function buildSurveyDroneGroup(): { group: THREE.Group; rotors: THREE.Mesh[] } {
  const drone = new THREE.Group();
  const rotors: THREE.Mesh[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xa3f45b,
    emissive: 0x4ea828,
    emissiveIntensity: 0.45,
    metalness: 0.35,
    roughness: 0.3,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    metalness: 0.1,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const rotorMat = new THREE.MeshBasicMaterial({
    color: 0xcbe9ff,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Fuselage hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.16), bodyMat);
  drone.add(hull);

  // Top canopy dome
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), canopyMat);
  canopy.position.set(0, 0.012, 0.01);
  canopy.scale.set(0.9, 0.7, 1.25);
  drone.add(canopy);

  // Lime tech spine stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.006, 0.12), trimMat);
  stripe.position.set(0, 0.019, -0.01);
  drone.add(stripe);

  // Under-belly LiDAR / optical sensor gimbal
  const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), canopyMat);
  gimbal.position.set(0, -0.022, 0.035);
  drone.add(gimbal);

  // 4 swept rotor arms + motor pods + rotor discs
  const armOffsets: Array<[number, number, number]> = [
    [0.082, 0.008, 0.072],
    [-0.082, 0.008, 0.072],
    [0.082, 0.008, -0.072],
    [-0.082, 0.008, -0.072],
  ];

  const armGeo = new THREE.CylinderGeometry(0.0055, 0.0065, 0.115, 8);
  const podGeo = new THREE.CylinderGeometry(0.014, 0.012, 0.02, 12);
  const rotorGeo = new THREE.RingGeometry(0.008, 0.046, 20);

  for (const [ax, ay, az] of armOffsets) {
    const arm = new THREE.Mesh(armGeo, bodyMat);
    arm.position.set(ax * 0.5, ay, az * 0.5);
    arm.lookAt(ax, ay, az);
    arm.rotateX(Math.PI / 2);
    drone.add(arm);

    const pod = new THREE.Mesh(podGeo, bodyMat);
    pod.position.set(ax, ay + 0.006, az);
    drone.add(pod);

    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.rotation.x = -Math.PI / 2;
    rotor.position.set(ax, ay + 0.018, az);
    drone.add(rotor);
    rotors.push(rotor);
  }

  return { group: drone, rotors };
}

export const HeroGlobe3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Probe WebGL2 & detect software renderer without blocking functionality
    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl2 = probe.getContext('webgl2');
      const gl = gl2 || probe.getContext('webgl');
      if (!gl) {
        setWebglUnavailable(true);
        return;
      }
      if (gl2) {
        const dbg = gl2.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = dbg
          ? String(gl2.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
          : String(gl2.getParameter(gl2.RENDERER));
        isSoftwareGl = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(rendererStr);
      }
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(280, container.clientWidth || 440);
    const height = Math.max(280, container.clientHeight || 420);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute(
      'aria-label',
      'Globo terrestre 3D interativo focado em Moçambique e África com conexões geoespaciais',
    );
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Environment map via PMREMGenerator + RoomEnvironment for natural PBR ocean/metal speculars
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.12, 3.95);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = 0.65;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.autoRotate = !prefersReduced && !isSoftwareGl;
    controls.autoRotateSpeed = 0.45;

    // Lighting: warm directional sunlight highlighting Africa + soft atmospheric sky/ground fill
    const sunLight = new THREE.DirectionalLight(0xfff7e8, 2.75);
    sunLight.position.set(4.5, 2.4, 5.2);
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0x9bd2ff, 0x0b1628, 0.75);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x52c4ff, 1.15);
    rimLight.position.set(-4.2, -1.8, -3.5);
    scene.add(rimLight);

    // Subtle deep-space starfield around the planet
    const starCount = 180;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 4.5 + hash3(i, 3, 7) * 5.0;
      const theta = Math.acos(2 * hash3(i, 11, 19) - 1);
      const phi = hash3(i, 23, 31) * Math.PI * 2;
      starPositions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      starPositions[i * 3 + 1] = r * Math.cos(theta);
      starPositions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcfe8ff,
      size: 0.022,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Earth container oriented directly toward Africa & Mozambique on initial frame
    const earthGroup = new THREE.Group();
    // Point lon=+28E (Central/Southern Africa & Mozambique) toward +Z camera and tilt slightly
    earthGroup.rotation.y = -(Math.PI / 2 + THREE.MathUtils.degToRad(28));
    earthGroup.rotation.x = THREE.MathUtils.degToRad(-12);
    scene.add(earthGroup);

    const texWidth = isSoftwareGl ? 1024 : 2048;
    const texHeight = isSoftwareGl ? 512 : 1024;
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const { albedoCanvas, roughCanvas, bumpCanvas } = createEarthTextures(texWidth, texHeight);

    const albedoTex = new THREE.CanvasTexture(albedoCanvas);
    albedoTex.colorSpace = THREE.SRGBColorSpace;
    albedoTex.anisotropy = maxAnisotropy;

    const roughTex = new THREE.CanvasTexture(roughCanvas);
    roughTex.anisotropy = maxAnisotropy;

    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.anisotropy = maxAnisotropy;

    const segs = isSoftwareGl ? 48 : 72;
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, segs, segs);
    const earthMat = new THREE.MeshStandardMaterial({
      map: albedoTex,
      roughnessMap: roughTex,
      roughness: 1.0,
      metalness: 0.04,
      bumpMap: bumpTex,
      bumpScale: 0.022,
      envMapIntensity: 0.55,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    // Cloud layer sphere
    const cloudCanvas = createCloudCanvas(isSoftwareGl ? 512 : 1024, isSoftwareGl ? 256 : 512);
    const cloudTex = new THREE.CanvasTexture(cloudCanvas);
    cloudTex.colorSpace = THREE.SRGBColorSpace;
    const cloudGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.016, segs, segs);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.44,
      roughness: 0.95,
      metalness: 0.0,
      depthWrite: false,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    earthGroup.add(cloudMesh);

    // Atmospheric Fresnel rim glow shell
    const atmosGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.115, segs, segs);
    const atmosMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorInner: { value: new THREE.Color(0x4cc9ff) },
        uColorOuter: { value: new THREE.Color(0xa3f45b) },
      },
      vertexShader: `
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorInner;
        uniform vec3 uColorOuter;
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;
        void main() {
          float rim = clamp(-dot(vNormalWorld, vViewDir), 0.0, 1.0);
          float glowStrength = pow(rim * 1.55, 2.2) * 0.72;
          vec3 glow = mix(uColorInner, uColorOuter, rim * 0.25);
          gl_FragColor = vec4(glow, clamp(glowStrength, 0.0, 0.75));
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    scene.add(atmosMesh);

    // Hub markers on Earth surface
    const hubVectors = HUBS.map((h) => latLonToVector3(h.lat, h.lon, EARTH_RADIUS * 1.006));
    const primaryPinGeo = new THREE.SphereGeometry(0.017, 12, 12);
    const secondaryPinGeo = new THREE.SphereGeometry(0.011, 10, 10);
    const primaryPinMat = new THREE.MeshBasicMaterial({ color: 0xa3f45b });
    const secondaryPinMat = new THREE.MeshBasicMaterial({ color: 0x6ce5ff });
    const ringGeo = new THREE.RingGeometry(0.022, 0.032, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xa3f45b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const pulseRings: THREE.Mesh[] = [];
    const upVec = new THREE.Vector3(0, 0, 1);
    const tmpDir = new THREE.Vector3();

    HUBS.forEach((hub, i) => {
      const pos = hubVectors[i];
      const pin = new THREE.Mesh(
        hub.primary ? primaryPinGeo : secondaryPinGeo,
        hub.primary ? primaryPinMat : secondaryPinMat,
      );
      pin.position.copy(pos);
      earthGroup.add(pin);

      if (hub.primary) {
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(pos).multiplyScalar(1.004);
        tmpDir.copy(pos).normalize();
        ring.quaternion.setFromUnitVectors(upVec, tmpDir);
        earthGroup.add(ring);
        pulseRings.push(ring);
      }
    });

    // Geodesic arcs & moving data pulses
    const arcCurves: THREE.CatmullRomCurve3[] = [];
    const arcPulses: THREE.Mesh[] = [];
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0x99f267,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const pulseSphereGeo = new THREE.SphereGeometry(0.012, 10, 10);
    const pulseSphereMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const tmpMid = new THREE.Vector3();
    for (const [fromIdx, toIdx] of ARC_CONNECTIONS) {
      const a = hubVectors[fromIdx];
      const b = hubVectors[toIdx];
      const chordDist = a.distanceTo(b);
      const peakHeight = EARTH_RADIUS + 0.08 + chordDist * 0.22;

      const p1 = a.clone().lerp(b, 0.28).normalize().multiplyScalar(EARTH_RADIUS + (peakHeight - EARTH_RADIUS) * 0.78);
      tmpMid.copy(a).add(b).normalize().multiplyScalar(peakHeight);
      const p3 = a.clone().lerp(b, 0.72).normalize().multiplyScalar(EARTH_RADIUS + (peakHeight - EARTH_RADIUS) * 0.78);

      const curve = new THREE.CatmullRomCurve3([a.clone(), p1, tmpMid.clone(), p3, b.clone()]);
      arcCurves.push(curve);

      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.0032, 6, false);
      const tubeMesh = new THREE.Mesh(tubeGeo, arcMat);
      earthGroup.add(tubeMesh);

      const pulse = new THREE.Mesh(pulseSphereGeo, pulseSphereMat);
      earthGroup.add(pulse);
      arcPulses.push(pulse);
    }

    // Subtle inclined orbital rings
    const createOrbitRing = (radius: number, tiltX: number, tiltZ: number, color: number, opacity: number) => {
      const pts: THREE.Vector3[] = [];
      const segments = 96;
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      const line = new THREE.Line(geo, mat);
      line.rotation.set(tiltX, 0, tiltZ);
      scene.add(line);
    };

    createOrbitRing(1.24, 0.42, -0.28, 0xa3f45b, 0.2);
    createOrbitRing(1.31, -0.36, 0.44, 0x70d6ff, 0.16);

    // Orbiting 3D Survey Drone
    const { group: droneGroup, rotors: droneRotors } = buildSurveyDroneGroup();
    scene.add(droneGroup);

    const clock = new THREE.Clock();
    const dronePos = new THREE.Vector3();
    const droneLookTarget = new THREE.Vector3();
    const pulsePos = new THREE.Vector3();
    let animId = 0;
    let isDisposed = false;

    const updateFrame = () => {
      const elapsed = clock.getElapsedTime();

      if (!prefersReduced) {
        cloudMesh.rotation.y = elapsed * 0.018;
        stars.rotation.y = elapsed * 0.005;

        // Animate survey drone on inclined orbit above Africa/Indian Ocean
        const orbitAngle = elapsed * 0.34 + 0.55;
        const rOrbit = 1.24;
        const rawX = Math.cos(orbitAngle) * rOrbit;
        const rawZ = Math.sin(orbitAngle) * rOrbit;
        dronePos.set(rawX, Math.sin(orbitAngle * 2) * 0.09 + 0.24, rawZ);
        // Apply slight orbital inclination
        dronePos.applyAxisAngle(upVec, -0.28);
        droneGroup.position.copy(dronePos);

        const nextAngle = orbitAngle + 0.06;
        droneLookTarget.set(
          Math.cos(nextAngle) * rOrbit,
          Math.sin(nextAngle * 2) * 0.09 + 0.24,
          Math.sin(nextAngle) * rOrbit,
        );
        droneLookTarget.applyAxisAngle(upVec, -0.28);
        droneGroup.lookAt(droneLookTarget);

        for (const rotor of droneRotors) {
          rotor.rotation.z += 0.38;
        }

        // Pulse rings on Mozambican hubs
        for (let i = 0; i < pulseRings.length; i++) {
          const s = 1 + Math.sin(elapsed * 2.4 + i * 1.1) * 0.28;
          pulseRings[i].scale.set(s, s, 1);
        }

        // Data beads gliding along geodesic arcs
        for (let i = 0; i < arcCurves.length; i++) {
          const u = (elapsed * 0.28 + i * 0.17) % 1;
          arcCurves[i].getPointAt(u, pulsePos);
          arcPulses[i].position.copy(pulsePos);
        }
      } else {
        // Static clean placement for reduced motion
        droneGroup.position.set(0.82, 0.55, 0.72);
        droneGroup.lookAt(0, 0.3, 0);
        for (let i = 0; i < arcCurves.length; i++) {
          arcCurves[i].getPointAt(0.5, pulsePos);
          arcPulses[i].position.copy(pulsePos);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (isDisposed) return;
      updateFrame();
      if (!prefersReduced) {
        animId = requestAnimationFrame(animate);
      }
    };

    // For reduced motion, still re-render when the user drags OrbitControls
    const onControlChange = () => {
      if (prefersReduced && !isDisposed) {
        renderer.render(scene, camera);
      }
    };
    controls.addEventListener('change', onControlChange);

    const resizeObserver = new ResizeObserver((entries) => {
      if (isDisposed) return;
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(240, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (prefersReduced) {
          renderer.render(scene, camera);
        }
      }
    });
    resizeObserver.observe(container);

    animate();

    return () => {
      isDisposed = true;
      if (animId) cancelAnimationFrame(animId);
      controls.removeEventListener('change', onControlChange);
      resizeObserver.disconnect();
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.Points).isPoints) {
          const renderable = obj as THREE.Mesh;
          if (renderable.geometry) renderable.geometry.dispose();
          const mat = renderable.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });

      albedoTex.dispose();
      roughTex.dispose();
      bumpTex.dispose();
      cloudTex.dispose();
      envRT.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="relative flex items-center justify-center w-full max-w-[460px] h-[380px] sm:h-[430px] mx-auto select-none">
        <div
          role="img"
          aria-label="Representação do planeta Terra centrado em África e Moçambique"
          className="relative h-72 w-72 sm:h-80 sm:w-80 rounded-full bg-[radial-gradient(circle_at_35%_35%,#2f7d44_0%,#14496b_52%,#071529_100%)] border border-[#A3F45B]/30 shadow-[0_0_70px_rgba(76,201,255,0.22)]"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      title="Arraste para rodar o globo 3D"
      className="relative w-full max-w-[460px] h-[380px] sm:h-[430px] mx-auto select-none cursor-grab active:cursor-grabbing"
    />
  );
};
