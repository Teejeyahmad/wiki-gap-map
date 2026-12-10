import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type Position = [number, number]; // GeoJSON order: [lng, lat]
type LinearRing = Position[];
type PolygonCoords = LinearRing[];

interface GeoJsonFeature {
  properties?: Record<string, unknown>;
  geometry?: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: PolygonCoords | PolygonCoords[];
  };
}

interface IndexedState {
  name: string;
  bbox: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  polygons: PolygonCoords[];
}

function normalizeStateName(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/\s+State$/i, '').trim();
  if (!cleaned) return undefined;
  if (/federal capital territory|abuja/i.test(cleaned)) return 'FCT';
  return cleaned;
}

/**
 * Ray-casting point-in-ring test (x = lng, y = lat).
 */
function pointInRing(lng: number, lat: number, ring: LinearRing): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];

    const intersects =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;

    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lng: number, lat: number, polygon: PolygonCoords): boolean {
  const [exterior, ...holes] = polygon;
  if (!exterior || !pointInRing(lng, lat, exterior)) return false;
  return !holes.some((hole) => pointInRing(lng, lat, hole));
}

function loadIndexedStates(): IndexedState[] {
  const candidates = [
    fileURLToPath(new URL('../../../client/public/data/nigeria-states.geojson', import.meta.url)),
    resolve(process.cwd(), 'client/public/data/nigeria-states.geojson'),
    resolve(process.cwd(), '../client/public/data/nigeria-states.geojson'),
  ];

  const geoJsonPath = candidates.find((p) => existsSync(p));
  if (!geoJsonPath) {
    console.warn('[geo] nigeria-states.geojson not found; coordinate region lookup disabled');
    return [];
  }

  const raw = JSON.parse(readFileSync(geoJsonPath, 'utf8')) as {
    features?: GeoJsonFeature[];
  };

  const indexed: IndexedState[] = [];

  for (const feature of raw.features ?? []) {
    const props = feature.properties ?? {};
    const rawName =
      (props.shapeName as string | undefined) ??
      (props.NAME_1 as string | undefined) ??
      (props.name as string | undefined);

    const name = normalizeStateName(rawName);
    const geom = feature.geometry;
    if (!name || !geom) continue;

    const polygons: PolygonCoords[] =
      geom.type === 'Polygon'
        ? [geom.coordinates as PolygonCoords]
        : geom.type === 'MultiPolygon'
          ? (geom.coordinates as PolygonCoords[])
          : [];

    if (polygons.length === 0) continue;

    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;

    for (const poly of polygons) {
      for (const [lng, lat] of poly[0] ?? []) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }

    indexed.push({
      name,
      bbox: [minLng, minLat, maxLng, maxLat],
      polygons,
    });
  }

  console.log(`[geo] indexed ${indexed.length} Nigerian state polygons`);
  return indexed;
}

const INDEXED_STATES = loadIndexedStates();

export function findStateByCoords(lat: number, lng: number): string | undefined {
  for (const state of INDEXED_STATES) {
    const [minLng, minLat, maxLng, maxLat] = state.bbox;
    if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) {
      continue;
    }

    if (state.polygons.some((poly) => pointInPolygon(lng, lat, poly))) {
      return state.name;
    }
  }
  return undefined;
}

/**
 * Resolves a Nigerian state/FCT name from Wikidata's label first,
 * falling back to Point-in-Polygon lookup using (lat, lng).
 */
export function normalizeNigerianRegion(
  rawLabel: string | undefined,
  lat: number,
  lng: number
): string | undefined {
  return normalizeStateName(rawLabel) ?? findStateByCoords(lat, lng);
}