import { useEffect, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  type ExpressionSpecification,
  type GeoJSONSource,
  type LngLatBoundsLike,
  type PaddingOptions,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Feature, FeatureCollection, Geometry, Point } from 'geojson';
import type { GapItem, Lang } from '@gapmap/shared';
import {
  MAP_PALETTES,
  STATE_COLORS_BY_THEME,
  type ThemeMode,
} from '../lib/colors';
import '../lib/maplibreSetup';

// Tight bounds around Nigeria + wide panning box so portrait mobile viewports can pan/zoom freely
const NIGERIA_BOUNDS: [number, number, number, number] = [2.6, 4.2, 14.7, 13.9];
const MAX_PAN_BOUNDS: [number, number, number, number] = [-22.0, -22.0, 38.0, 38.0];
const MIN_ZOOM = 3.5;
const MOBILE_BREAKPOINT_PX = 760;

const ITEMS_SOURCE_ID = 'items';
const STATES_SOURCE_ID = 'nigeria-states';
const BORDER_SOURCE_ID = 'nigeria-border';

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

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toGeoJson(
  items: readonly GapItem[],
  lang: Lang
): FeatureCollection<Point> {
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
        lang,
      },
    })),
  };
}

function getStateName(props: Record<string, unknown> | null | undefined): string {
  if (!props) return 'Unknown State';
  return String(
    props.shapeName ?? props.NAME_1 ?? props.state ?? props.name ?? 'Unknown State'
  );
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
 * Syncs canvas dimensions, clears accumulated camera padding, and clamps
 * non-negative integer insets so MapLibre always has room to fit bounds.
 */
function getSafePadding(
  map: MapLibreMap,
  sheetHeightVh: number,
  extraTop = 40
): PaddingOptions {
  map.resize();

  const canvas = map.getCanvas();
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  const isMobile = window.innerWidth <= MOBILE_BREAKPOINT_PX;

  map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });

  if (!isMobile) {
    const padY = Math.max(0, Math.min(Math.round(extraTop), Math.floor(height * 0.2)));
    const padX = Math.max(0, Math.min(32, Math.floor(width * 0.15)));
    return { top: padY, bottom: Math.min(32, padY), left: padX, right: padX };
  }

  // Always reserve at least 140px of unobstructed canvas height
  const maxVerticalPad = Math.max(0, height - 140);
  const safeTop = Math.max(
    0,
    Math.min(Math.max(Math.round(extraTop), 56), Math.floor(maxVerticalPad * 0.3))
  );
  const desiredBottom = Math.round((window.innerHeight * sheetHeightVh) / 100) + 12;
  const safeBottom = Math.max(
    0,
    Math.min(desiredBottom, Math.max(0, maxVerticalPad - safeTop))
  );
  const safeHorizontal = Math.max(0, Math.min(20, Math.floor(width * 0.1)));

  return {
    top: safeTop,
    bottom: safeBottom,
    left: safeHorizontal,
    right: safeHorizontal,
  };
}

function buildItemPopupHTML(props: Record<string, unknown>): string {
  const rawLabel = String(props.label ?? 'Untitled');
  const rawQid = String(props.qid ?? '');
  const rawLang = String(props.lang ?? 'en');

  const label = escapeHtml(rawLabel);
  const qid = escapeHtml(rawQid);
  const status = escapeHtml(String(props.state ?? ''));
  const category = escapeHtml(String(props.category ?? ''));
  const region = escapeHtml(String(props.region ?? ''));
  const sitelinks = Number(props.sitelinks ?? 0);

  const wikidataUrl = rawQid
    ? `https://www.wikidata.org/wiki/${encodeURIComponent(rawQid)}`
    : '';
  const wikipediaUrl = rawLabel
    ? `https://${encodeURIComponent(rawLang)}.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(rawLabel)}`
    : '';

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

      <div class="map-popup__actions">
        ${
          wikipediaUrl
            ? `<a class="map-popup__link map-popup__link--primary" href="${wikipediaUrl}" target="_blank" rel="noopener noreferrer">
                 ${escapeHtml(rawLang.toUpperCase())} Wikipedia ↗
               </a>`
            : ''
        }
        ${
          wikidataUrl
            ? `<a class="map-popup__link" href="${wikidataUrl}" target="_blank" rel="noopener noreferrer">
                 Wikidata ↗
               </a>`
            : ''
        }
      </div>
    </div>
  `;
}

interface Props {
  items: readonly GapItem[];
  lang: Lang;
  theme?: ThemeMode;
  selectedItem?: GapItem | null;
  onSelectItem?: (item: GapItem | null) => void;
  selectedRegion?: string | null;
  onSelectRegion?: (region: string | null) => void;
  resetLabel?: string;
  sheetHeightVh?: number;
}

export function MapView({
  items,
  lang,
  theme = 'dark',
  selectedItem = null,
  onSelectItem,
  selectedRegion = null,
  onSelectRegion,
  resetLabel = 'Reset view',
  sheetHeightVh = 52,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const statesGeoJsonRef = useRef<FeatureCollection | null>(null);
  const isPopupPinnedRef = useRef(false);
  const selectedStateIdRef = useRef<string | number | null>(null);
  const sheetHeightRef = useRef(sheetHeightVh);

  const [ready, setReady] = useState(false);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [zoomedState, setZoomedState] = useState<string | null>(null);

  useEffect(() => {
    sheetHeightRef.current = sheetHeightVh;
  }, [sheetHeightVh]);

  // Initialize MapLibre once
  useEffect(() => {
    if (!containerRef.current) return;

    const abortController = new AbortController();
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
      maxBounds: MAX_PAN_BOUNDS,
      minZoom: MIN_ZOOM,
      attributionControl: false,
    });

    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');

    const itemPopup = new Popup({
      closeButton: true,
      closeOnClick: false,
      anchor: 'bottom',
      maxWidth: '280px',
      offset: 12,
    });
    popupRef.current = itemPopup;

    let hoveredStateId: string | number | null = null;
    let activePinId: string | undefined = undefined;
    let closeTimer: number | null = null;

    const clearCloseTimer = () => {
      if (closeTimer !== null) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
    };

    const closePopup = () => {
      clearCloseTimer();
      isPopupPinnedRef.current = false;
      activePinId = undefined;
      itemPopup.remove();
    };

    const scheduleClose = () => {
      if (isPopupPinnedRef.current) return;
      clearCloseTimer();
      closeTimer = window.setTimeout(closePopup, 220);
    };

    const openPinPopup = (
      coords: [number, number],
      props: Record<string, unknown>,
      pin: boolean
    ) => {
      clearCloseTimer();
      itemPopup.setLngLat(coords).setHTML(buildItemPopupHTML(props)).addTo(map);
      if (pin) isPopupPinnedRef.current = true;

      const popupEl = itemPopup.getElement();
      if (popupEl && !popupEl.dataset.hoverBound) {
        popupEl.dataset.hoverBound = 'true';
        popupEl.addEventListener('mouseenter', clearCloseTimer);
        popupEl.addEventListener('mouseleave', scheduleClose);
      }
    };

    itemPopup.on('close', () => {
      isPopupPinnedRef.current = false;
      activePinId = undefined;
      onSelectItem?.(null);
    });

    map.on('load', () => {
      map.addSource(STATES_SOURCE_ID, {
        type: 'geojson',
        data: '/data/nigeria-states.geojson',
        generateId: true,
      });

      // Cache full unclipped state polygons so clicking any state fits its complete boundary
      fetch('/data/nigeria-states.geojson', { signal: abortController.signal })
        .then((res) => res.json())
        .then((geojson: FeatureCollection) => {
          statesGeoJsonRef.current = geojson;
          const src = map.getSource(STATES_SOURCE_ID) as GeoJSONSource | undefined;
          src?.setData(geojson);
        })
        .catch(() => {
          // Source already loads directly from URL if fetch is aborted or fails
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
            [
              'any',
              ['boolean', ['feature-state', 'selected'], false],
              ['boolean', ['feature-state', 'hover'], false],
            ],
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
            [
              'any',
              ['boolean', ['feature-state', 'selected'], false],
              ['boolean', ['feature-state', 'hover'], false],
            ],
            palette.stateHoverStroke,
            palette.stateStroke,
          ],
          'line-width': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            2.25,
            ['boolean', ['feature-state', 'hover'], false],
            1.75,
            0.85,
          ],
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

      // GPU-animated radar-pulse halo underneath active 'open' gaps
      map.addLayer({
        id: 'items-dots-pulse',
        type: 'circle',
        source: ITEMS_SOURCE_ID,
        filter: ['==', ['get', 'state'], 'open'],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 4.5, 10, 9.5],
          'circle-color': getCircleColor(theme),
          'circle-opacity': 0.5,
        },
      });

      // Solid interactive core dots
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

      // Fit initial view once canvas has its true measured dimensions
      map.fitBounds(NIGERIA_BOUNDS, {
        padding: getSafePadding(map, sheetHeightRef.current, 32),
        duration: 0,
      });

      // State hover highlight
      map.on('mousemove', 'nigeria-states-fill', (e) => {
        const feature = e.features?.[0];
        if (!feature) return;

        map.getCanvas().style.cursor = 'pointer';

        if (hoveredStateId !== null && hoveredStateId !== feature.id) {
          map.setFeatureState(
            { source: STATES_SOURCE_ID, id: hoveredStateId },
            { hover: false }
          );
        }

        if (feature.id !== undefined) {
          hoveredStateId = feature.id;
          map.setFeatureState(
            { source: STATES_SOURCE_ID, id: hoveredStateId },
            { hover: true }
          );
        }

        setHoveredState(getStateName(feature.properties));
      });

      map.on('mouseleave', 'nigeria-states-fill', () => {
        map.getCanvas().style.cursor = '';
        if (hoveredStateId !== null) {
          map.setFeatureState(
            { source: STATES_SOURCE_ID, id: hoveredStateId },
            { hover: false }
          );
          hoveredStateId = null;
        }
        setHoveredState(null);
      });

      // Click state polygon -> zoom into full unclipped state AND filter side panel
      map.on('click', 'nigeria-states-fill', (e) => {
        const hitDots = map.queryRenderedFeatures(e.point, { layers: ['items-dots'] });
        if (hitDots.length > 0) return;

        const clickedFeature = e.features?.[0] as Feature<Geometry> | undefined;
        if (!clickedFeature) return;

        if (
          selectedStateIdRef.current !== null &&
          selectedStateIdRef.current !== clickedFeature.id
        ) {
          map.setFeatureState(
            { source: STATES_SOURCE_ID, id: selectedStateIdRef.current },
            { selected: false }
          );
        }

        if (clickedFeature.id !== undefined) {
          selectedStateIdRef.current = clickedFeature.id;
          map.setFeatureState(
            { source: STATES_SOURCE_ID, id: clickedFeature.id },
            { selected: true }
          );
        }

        const stateName = getStateName(clickedFeature.properties);
        setZoomedState(stateName);
        onSelectRegion?.(stateName);

        const fullFeature =
          statesGeoJsonRef.current?.features.find(
            (f) => getStateName(f.properties) === stateName
          ) ?? clickedFeature;

        const bounds = getFeatureBounds(fullFeature);
        if (bounds) {
          const targetSheetVh =
            window.innerWidth <= MOBILE_BREAKPOINT_PX && sheetHeightRef.current > 60
              ? 52
              : sheetHeightRef.current;

          map.fitBounds(bounds, {
            padding: getSafePadding(map, targetSheetVh, 48),
            duration: 650,
            maxZoom: 9.5,
          });
        }
      });

      // Pin hover preview
      map.on('mousemove', 'items-dots', (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;

        map.getCanvas().style.cursor = 'pointer';
        if (isPopupPinnedRef.current) return;

        const pinKey = String(feature.properties?.qid ?? feature.id ?? '');
        if (activePinId !== pinKey) {
          activePinId = pinKey;
          openPinPopup(
            feature.geometry.coordinates.slice() as [number, number],
            feature.properties ?? {},
            false
          );
        } else {
          clearCloseTimer();
        }
      });

      map.on('mouseleave', 'items-dots', () => {
        map.getCanvas().style.cursor = '';
        scheduleClose();
      });

      // Click/tap pin to lock popup open
      map.on('click', 'items-dots', (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;

        activePinId = String(feature.properties?.qid ?? feature.id ?? '');
        openPinPopup(
          feature.geometry.coordinates.slice() as [number, number],
          feature.properties ?? {},
          true
        );
      });

      // Click empty map space to dismiss pinned popup
      map.on('click', (e) => {
        const hitDots = map.queryRenderedFeatures(e.point, { layers: ['items-dots'] });
        if (hitDots.length === 0 && isPopupPinnedRef.current) {
          closePopup();
        }
      });

      setReady(true);
    });

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(containerRef.current);

    mapRef.current = map;
    return () => {
      abortController.abort();
      resizeObserver.disconnect();
      clearCloseTimer();
      itemPopup.remove();
      map.remove();
      mapRef.current = null;
      popupRef.current = null;
      setReady(false);
    };
  }, []);

  // Clear polygon selection highlight & zoom out when selectedRegion is cleared from the side panel
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || selectedRegion !== null) return;

    if (selectedStateIdRef.current !== null) {
      map.setFeatureState(
        { source: STATES_SOURCE_ID, id: selectedStateIdRef.current },
        { selected: false }
      );
      selectedStateIdRef.current = null;
    }

    if (!selectedItem && zoomedState !== null) {
      setZoomedState(null);
      map.fitBounds(NIGERIA_BOUNDS, {
        padding: getSafePadding(map, sheetHeightRef.current, 32),
        duration: 650,
      });
    }
  }, [ready, selectedRegion]);

  // Update map paint colors dynamically when light/dark theme toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const palette = MAP_PALETTES[theme];
    const dotColor = getCircleColor(theme);

    map.setPaintProperty('background', 'background-color', palette.canvasBg);
    map.setPaintProperty('nigeria-states-fill', 'fill-color', [
      'case',
      [
        'any',
        ['boolean', ['feature-state', 'selected'], false],
        ['boolean', ['feature-state', 'hover'], false],
      ],
      palette.stateHoverFill,
      palette.countryFill,
    ]);
    map.setPaintProperty('nigeria-states-outline', 'line-color', [
      'case',
      [
        'any',
        ['boolean', ['feature-state', 'selected'], false],
        ['boolean', ['feature-state', 'hover'], false],
      ],
      palette.stateHoverStroke,
      palette.stateStroke,
    ]);
    map.setPaintProperty('nigeria-border-glow', 'line-color', palette.borderGlow);
    map.setPaintProperty('nigeria-border-line', 'line-color', palette.borderLine);
    map.setPaintProperty('items-dots-pulse', 'circle-color', dotColor);
    map.setPaintProperty('items-dots', 'circle-color', dotColor);
    map.setPaintProperty('items-dots', 'circle-stroke-color', palette.dotStroke);
  }, [ready, theme]);

  // Efficient GPU-uniform pulse animation for active gap dots
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      map.setPaintProperty('items-dots-pulse', 'circle-opacity', 0);
      return;
    }

    const CYCLE_MS = 2200;
    let frameId: number | null = null;

    const animate = (now: number) => {
      const progress = (now % CYCLE_MS) / CYCLE_MS;
      const eased = 1 - Math.pow(1 - progress, 2);

      const radiusAtZoom5 = 4.5 + eased * 8.5;
      const radiusAtZoom10 = 9.5 + eased * 13;
      const opacity = Number((0.52 * (1 - eased)).toFixed(3));

      if (map.getLayer('items-dots-pulse')) {
        map.setPaintProperty('items-dots-pulse', 'circle-radius', [
          'interpolate',
          ['linear'],
          ['zoom'],
          5,
          radiusAtZoom5,
          10,
          radiusAtZoom10,
        ]);
        map.setPaintProperty('items-dots-pulse', 'circle-opacity', opacity);
      }

      frameId = window.requestAnimationFrame(animate);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (frameId !== null) {
          window.cancelAnimationFrame(frameId);
          frameId = null;
        }
      } else if (frameId === null) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    if (!document.hidden) {
      frameId = window.requestAnimationFrame(animate);
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [ready]);

  // Push updated GeoJSON whenever items or Wikipedia edition changes
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const source = map.getSource(ITEMS_SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(toGeoJson(items, lang));
  }, [ready, items, lang]);

  // Fly to selected item and keep it centered above the mobile bottom sheet
  useEffect(() => {
    const map = mapRef.current;
    const popup = popupRef.current;
    if (!ready || !map || !popup || !selectedItem) return;

    const coords: [number, number] = [selectedItem.lng, selectedItem.lat];
    setZoomedState(selectedItem.region ?? selectedItem.label);
    isPopupPinnedRef.current = true;

    map.flyTo({
      center: coords,
      zoom: Math.max(map.getZoom(), 8.5),
      padding: getSafePadding(map, sheetHeightVh, 88),
      duration: 700,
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
          lang,
        })
      )
      .addTo(map);
  }, [ready, selectedItem, lang, sheetHeightVh]);

  const handleResetView = () => {
    setZoomedState(null);
    onSelectItem?.(null);
    onSelectRegion?.(null);
    isPopupPinnedRef.current = false;
    popupRef.current?.remove();

    if (selectedStateIdRef.current !== null && mapRef.current) {
      mapRef.current.setFeatureState(
        { source: STATES_SOURCE_ID, id: selectedStateIdRef.current },
        { selected: false }
      );
      selectedStateIdRef.current = null;
    }

    if (mapRef.current) {
      mapRef.current.fitBounds(NIGERIA_BOUNDS, {
        padding: getSafePadding(mapRef.current, sheetHeightRef.current, 32),
        duration: 650,
      });
    }
  };

  const activeHudLabel = hoveredState ?? selectedRegion ?? zoomedState;

  return (
    <div className="map">
      <div className="map__canvas" ref={containerRef} />

      {activeHudLabel && (
        <div className="map-hud">
          <span className="map-hud__label">{activeHudLabel}</span>
          {(zoomedState || selectedRegion) && (
            <button
              type="button"
              className="map-hud__reset"
              onClick={handleResetView}
            >
              {resetLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}