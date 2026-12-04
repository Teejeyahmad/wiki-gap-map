import { useEffect, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  type ExpressionSpecification,
  type GeoJSONSource,
  type LngLatBoundsLike,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Feature, FeatureCollection, Geometry, Point } from 'geojson';
import type { GapItem, Lang } from '@gapmap/shared';
import { MAP_PALETTES, STATE_COLORS_BY_THEME, type ThemeMode } from '../lib/colors';
// import type { ThemeMode } from './LanguageMenu';
import '../lib/maplibreSetup';

const NIGERIA_BOUNDS: [number, number, number, number] = [2.6, 4.2, 14.7, 13.9];
const MAX_PAN_BOUNDS: [number, number, number, number] = [-1.0, 1.0, 18.5, 17.5];

const ITEMS_SOURCE_ID = 'items';
const STATES_SOURCE_ID = 'nigeria-states';
const BORDER_SOURCE_ID = 'nigeria-border';

// const MAP_PALETTES: Record<
//   ThemeMode,
//   {
//     canvasBg: string;
//     countryFill: string;
//     stateStroke: string;
//     stateHoverFill: string;
//     stateHoverStroke: string;
//     borderGlow: string;
//     borderLine: string;
//     dotStroke: string;
//   }
// > = {
//   dark: {
//     canvasBg: '#0e1116',
//     countryFill: '#161b22',
//     stateStroke: '#303843',
//     stateHoverFill: '#1f2b3d',
//     stateHoverStroke: '#58a6ff',
//     borderGlow: 'rgba(88, 166, 255, 0.22)',
//     borderLine: '#58a6ff',
//     dotStroke: '#0e1116',
//   },
//   light: {
//     canvasBg: '#f8f9fa',
//     countryFill: '#ffffff',
//     stateStroke: '#a2a9b1',
//     stateHoverFill: '#eaf3ff',
//     stateHoverStroke: '#3366cc',
//     borderGlow: 'rgba(51, 102, 204, 0.18)',
//     borderLine: '#2a4b8d',
//     dotStroke: '#ffffff',
//   },
// };

// const circleColor: ExpressionSpecification = [
//   'match',
//   ['get', 'state'],
//   'open',
//   STATE_COLORS.open,
//   'closed',
//   STATE_COLORS.closed,
//   'confirmed',
//   STATE_COLORS.confirmed,
//   'removed',
//   STATE_COLORS.removed,
//   '#202122',
// ];
function getCircleColor(theme: ThemeMode): ExpressionSpecification {
  const colors = STATE_COLORS_BY_THEME[theme];
  return [
    'match',
    ['get', 'state'],
    'open',
    colors.open,
    'closed',
    colors.closed,
    'confirmed',
    colors.confirmed,
    'removed',
    colors.removed,
    '#202122',
  ];
}

function toGeoJson(items: readonly GapItem[], lang: Lang): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: items.map((item) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [item.lng, item.lat] },
      properties: {
        qid: item.qid,
        label: item.label,
        category: item.category,
        region: item.region ?? '',
        sitelinks: item.sitelinks,
        state: item.state[lang],
      },
    })),
  };
}

function getStateName(props: Record<string, unknown> | null | undefined): string {
  if (!props) return 'Unknown State';
  return String(props.shapeName ?? props.NAME_1 ?? props.state ?? props.name ?? 'Unknown State');
}

function getFeatureBounds(feature: Feature<Geometry>): LngLatBoundsLike | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const scanCoords = (coords: unknown): void => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      const [lng, lat] = coords as [number, number];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    } else {
      for (const child of coords) scanCoords(child);
    }
  };

  if ('coordinates' in feature.geometry) {
    scanCoords(feature.geometry.coordinates);
  }

  return Number.isFinite(minLng) ? [minLng, minLat, maxLng, maxLat] : null;
}

/**
 * Editable popup template — uses all fields from GapItem.
 */
function buildItemPopupHTML(props: Record<string, unknown>): string {
  const label = String(props.label ?? 'Untitled');
  const qid = String(props.qid ?? '');
  const status = String(props.state ?? '');
  const category = String(props.category ?? '');
  const region = String(props.region ?? '');
  const sitelinks = Number(props.sitelinks ?? 0);
  const wikidataUrl = qid ? `https://www.wikidata.org/wiki/${encodeURIComponent(qid)}` : '';

  return `
    <div class="map-popup">
      <div class="map-popup__header">
        <strong class="map-popup__title">${label}</strong>
        ${qid ? `<span class="map-popup__qid">${qid}</span>` : ''}
      </div>

      <div class="map-popup__meta">
        <span class="map-popup__badge">${status}</span>
        ${category ? `<span class="map-popup__chip">${category}</span>` : ''}
        ${region ? `<span class="map-popup__chip">${region}</span>` : ''}
      </div>

      <div class="map-popup__stats">
        <span><strong>${sitelinks}</strong> Wikidata sitelinks</span>
      </div>

      ${
        wikidataUrl
          ? `<a class="map-popup__link" href="${wikidataUrl}" target="_blank" rel="noopener noreferrer">
               Open on Wikidata ↗
             </a>`
          : ''
      }
    </div>
  `;
}

interface Props {
  items: readonly GapItem[];
  lang: Lang;
  theme: ThemeMode;
  selectedItem: GapItem | null;
  onSelectItem?: (item: GapItem | null) => void;
  resetLabel?: string;
}

export function MapView({
  items,
  lang,
  theme,
  selectedItem,
  onSelectItem,
  resetLabel = 'Reset view',
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const [ready, setReady] = useState(false);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [zoomedState, setZoomedState] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const palette = MAP_PALETTES[theme];

    const map = new MapLibreMap({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {},
        layers: [
          {
            id: 'background',
            type: 'background',
            paint: { 'background-color': palette.canvasBg },
          },
        ],
      },
      bounds: NIGERIA_BOUNDS,
      fitBoundsOptions: { padding: 32 },
      maxBounds: MAX_PAN_BOUNDS,
      attributionControl: false,
    });

    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');

    const itemPopup = new Popup({
      closeButton: true,
      closeOnClick: false,
      maxWidth: '280px',
      offset: 12,
    });
    popupRef.current = itemPopup;

    let hoveredStateId: string | number | null = null;
    let activePinId: string | undefined = undefined;
    let isPopupPinned = false;
    let closeTimer: number | null = null;

    const clearCloseTimer = () => {
      if (closeTimer !== null) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
    };

    const closePopup = () => {
      clearCloseTimer();
      isPopupPinned = false;
      activePinId = undefined;
      itemPopup.remove();
    };

    const scheduleClose = () => {
      if (isPopupPinned) return;
      clearCloseTimer();
      closeTimer = window.setTimeout(closePopup, 220);
    };

    const openPinPopup = (
      coords: [number, number],
      props: Record<string, unknown>,
      pin: boolean,
    ) => {
      clearCloseTimer();
      itemPopup.setLngLat(coords).setHTML(buildItemPopupHTML(props)).addTo(map);
      if (pin) isPopupPinned = true;

      const popupEl = itemPopup.getElement();
      if (popupEl && !popupEl.dataset.hoverBound) {
        popupEl.dataset.hoverBound = 'true';
        popupEl.addEventListener('mouseenter', clearCloseTimer);
        popupEl.addEventListener('mouseleave', scheduleClose);
      }
    };

    itemPopup.on('close', () => {
      isPopupPinned = false;
      activePinId = undefined;
      onSelectItem?.(null);
    });

    map.on('load', () => {
      map.addSource(STATES_SOURCE_ID, {
        type: 'geojson',
        data: '/data/nigeria-states.geojson',
        generateId: true,
      });

      map.addSource(BORDER_SOURCE_ID, {
        type: 'geojson',
        data: '/data/nigeria-border.geojson',
      });

      map.addSource(ITEMS_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: 'nigeria-states-fill',
        type: 'fill',
        source: STATES_SOURCE_ID,
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            palette.stateHoverFill,
            palette.countryFill,
          ],
          'fill-opacity': 1,
        },
      });

      map.addLayer({
        id: 'nigeria-states-outline',
        type: 'line',
        source: STATES_SOURCE_ID,
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            palette.stateHoverStroke,
            palette.stateStroke,
          ],
          'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 1.75, 0.85],
        },
      });

      map.addLayer({
        id: 'nigeria-border-glow',
        type: 'line',
        source: BORDER_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': palette.borderGlow,
          'line-width': 8,
        },
      });

      map.addLayer({
        id: 'nigeria-border-line',
        type: 'line',
        source: BORDER_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': palette.borderLine,
          'line-width': 2.25,
        },
      });

      map.addLayer({
        id: 'items-dots',
        type: 'circle',
        source: ITEMS_SOURCE_ID,
        filter: ['!=', ['get', 'state'], 'existing'],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 4.5, 10, 9.5],
          'circle-color': getCircleColor(theme),
          'circle-opacity': 0.95,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': palette.dotStroke,
        },
      });

      // State hover
      map.on('mousemove', 'nigeria-states-fill', (e) => {
        const feature = e.features?.[0];
        if (!feature) return;

        map.getCanvas().style.cursor = 'pointer';

        if (hoveredStateId !== null && hoveredStateId !== feature.id) {
          map.setFeatureState({ source: STATES_SOURCE_ID, id: hoveredStateId }, { hover: false });
        }

        if (feature.id !== undefined) {
          hoveredStateId = feature.id;
          map.setFeatureState({ source: STATES_SOURCE_ID, id: hoveredStateId }, { hover: true });
        }

        setHoveredState(getStateName(feature.properties));
      });

      map.on('mouseleave', 'nigeria-states-fill', () => {
        map.getCanvas().style.cursor = '';
        if (hoveredStateId !== null) {
          map.setFeatureState({ source: STATES_SOURCE_ID, id: hoveredStateId }, { hover: false });
          hoveredStateId = null;
        }
        setHoveredState(null);
      });

      // Click state to zoom
      map.on('click', 'nigeria-states-fill', (e) => {
        const hitDots = map.queryRenderedFeatures(e.point, { layers: ['items-dots'] });
        if (hitDots.length > 0) return;

        const feature = e.features?.[0] as Feature<Geometry> | undefined;
        if (!feature) return;

        const bounds = getFeatureBounds(feature);
        if (bounds) {
          setZoomedState(getStateName(feature.properties));
          map.fitBounds(bounds, { padding: 48, duration: 650, maxZoom: 9.5 });
        }
      });

      // Pin hover preview
      map.on('mousemove', 'items-dots', (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;

        map.getCanvas().style.cursor = 'pointer';
        if (isPopupPinned) return;

        const pinKey = String(feature.properties?.qid ?? feature.id ?? '');
        if (activePinId !== pinKey) {
          activePinId = pinKey;
          openPinPopup(
            feature.geometry.coordinates.slice() as [number, number],
            feature.properties ?? {},
            false,
          );
        } else {
          clearCloseTimer();
        }
      });

      map.on('mouseleave', 'items-dots', () => {
        map.getCanvas().style.cursor = '';
        scheduleClose();
      });

      // Click pin to lock popup open
      map.on('click', 'items-dots', (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;

        activePinId = String(feature.properties?.qid ?? feature.id ?? '');
        openPinPopup(
          feature.geometry.coordinates.slice() as [number, number],
          feature.properties ?? {},
          true,
        );
      });

      // Click empty map to dismiss pinned popup
      map.on('click', (e) => {
        const hitDots = map.queryRenderedFeatures(e.point, { layers: ['items-dots'] });
        if (hitDots.length === 0 && isPopupPinned) {
          closePopup();
        }
      });

      setReady(true);
    });

    mapRef.current = map;
    return () => {
      clearCloseTimer();
      itemPopup.remove();
      map.remove();
      mapRef.current = null;
      popupRef.current = null;
      setReady(false);
    };
  }, []);

  // Update map layer colors dynamically when light/dark theme toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const palette = MAP_PALETTES[theme];
    map.setPaintProperty('items-dots', 'circle-color', getCircleColor(theme));
    map.setPaintProperty('background', 'background-color', palette.canvasBg);
    map.setPaintProperty('nigeria-states-fill', 'fill-color', [
      'case',
      ['boolean', ['feature-state', 'hover'], false],
      palette.stateHoverFill,
      palette.countryFill,
    ]);
    map.setPaintProperty('nigeria-states-outline', 'line-color', [
      'case',
      ['boolean', ['feature-state', 'hover'], false],
      palette.stateHoverStroke,
      palette.stateStroke,
    ]);
    map.setPaintProperty('nigeria-border-glow', 'line-color', palette.borderGlow);
    map.setPaintProperty('nigeria-border-line', 'line-color', palette.borderLine);
    map.setPaintProperty('items-dots', 'circle-stroke-color', palette.dotStroke);
  }, [ready, theme]);

  // Push updated GeoJSON when items or Wikipedia language changes
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const source = map.getSource(ITEMS_SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(toGeoJson(items, lang));
  }, [ready, items, lang]);

  // Fly to and open popup when an item is selected from the side panel
  useEffect(() => {
    const map = mapRef.current;
    const popup = popupRef.current;
    if (!ready || !map || !popup || !selectedItem) return;

    const coords: [number, number] = [selectedItem.lng, selectedItem.lat];
    setZoomedState(selectedItem.region ?? selectedItem.label);

    map.flyTo({
      center: coords,
      zoom: Math.max(map.getZoom(), 8.5),
      duration: 750,
    });

    popup
      .setLngLat(coords)
      .setHTML(
        buildItemPopupHTML({
          qid: selectedItem.qid,
          label: selectedItem.label,
          category: selectedItem.category,
          region: selectedItem.region ?? '',
          sitelinks: selectedItem.sitelinks,
          state: selectedItem.state[lang],
        }),
      )
      .addTo(map);
  }, [ready, selectedItem, lang]);

  const handleResetView = () => {
    setZoomedState(null);
    onSelectItem?.(null);
    popupRef.current?.remove();
    mapRef.current?.fitBounds(NIGERIA_BOUNDS, { padding: 32, duration: 650 });
  };

  return (
    <div className="map">
      <div className="map__canvas" ref={containerRef} />

      {(hoveredState || zoomedState) && (
        <div className="map-hud">
          <span className="map-hud__label">{hoveredState ?? zoomedState}</span>
          {zoomedState && (
            <button type="button" className="map-hud__reset" onClick={handleResetView}>
              {resetLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
