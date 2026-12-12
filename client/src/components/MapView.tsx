import { useEffect, useMemo, useRef, useState } from 'react';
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
import type { Feature, FeatureCollection, Geometry, LineString, Point } from 'geojson';
import { LANGS, type GapItem, type GapState, type Lang } from '@gapmap/shared';
import { MAP_PALETTES, STATE_COLORS_BY_THEME, type ThemeMode } from '../lib/colors';
import { getGeopoliticalZone, getZoneName, type GeopoliticalZoneCode } from '../lib/nigerianZones';
import { formatCategory, UI_STRINGS, type UiLang } from '../lib/uiStrings';
import {
  copyStarterStub,
  getEditButtonUrl,
  getEnglishArticleUrl,
  getTargetArticleUrl,
} from '../utils/wikiLinks';
import '../lib/maplibreSetup';

// Tight bounds around Nigeria + wide panning box so portrait mobile viewports can pan/zoom freely
const NIGERIA_BOUNDS: [number, number, number, number] = [2.6, 4.2, 14.7, 13.9];

// WGS84 bounding boxes [[west, south], [east, north]] for Nigeria's 6 geopolitical zones
const ZONE_BOUNDS: Record<GeopoliticalZoneCode, [[number, number], [number, number]]> = {
  NW: [
    [3.6, 9.0],
    [10.6, 13.9],
  ],
  NE: [
    [8.7, 6.5],
    [14.7, 13.7],
  ],
  NC: [
    [2.7, 6.4],
    [10.6, 11.3],
  ],
  SW: [
    [2.7, 5.8],
    [6.05, 9.2],
  ],
  SE: [
    [6.6, 4.8],
    [8.5, 7.1],
  ],
  SS: [
    [5.0, 4.25],
    [9.45, 7.6],
  ],
};

const MAX_PAN_BOUNDS: [number, number, number, number] = [-22.0, -22.0, 38.0, 38.0];
const MIN_ZOOM = 3.5;
const MOBILE_BREAKPOINT_PX = 760;

const ITEMS_SOURCE_ID = 'items';
const STATES_SOURCE_ID = 'nigeria-states';
const BORDER_SOURCE_ID = 'nigeria-border';
const GRATICULE_SOURCE_ID = 'survey-graticule';
const RIVERS_SOURCE_ID = 'niger-benue-rivers';

type VisibleState = Exclude<GapState, 'existing'>;
const LEGEND_STATES: readonly VisibleState[] = ['open', 'closed', 'confirmed', 'removed'];
const EDITIONS: readonly Lang[] = ['ha', 'yo', 'ig', 'pcm'];

const MAP_MICROCOPY: Record<
  UiLang,
  {
    copyStub: string;
    copiedStub: string;
    legendTitle: string;
    toggleLegend: string;
    closeCard: string;
    loadingSummary: string;
  }
> = {
  en: {
    copyStub: 'Copy stub',
    copiedStub: 'Copied!',
    legendTitle: 'Gap status',
    toggleLegend: 'Toggle map legend',
    closeCard: 'Close details',
    loadingSummary: 'Fetching Wikipedia context…',
  },
  ha: {
    copyStub: 'Kwafi samfuri',
    copiedStub: 'An kwafi!',
    legendTitle: 'Matsayin gibi',
    toggleLegend: 'Buɗe ko rufe maʼanar launuka',
    closeCard: 'Rufe bayani',
    loadingSummary: 'Ana nemo taƙaitaccen bayani…',
  },
  yo: {
    copyStub: 'Da àpẹẹrẹ kọ',
    copiedStub: 'Ti da kọ!',
    legendTitle: 'Ipò àlàfo',
    toggleLegend: 'Ṣí tàbí pa àlàyé àwọ̀',
    closeCard: 'Pa àlàyé dé',
    loadingSummary: 'Ń mú àkótán Wikipedia wá…',
  },
  ig: {
    copyStub: 'Detuo ndebiri',
    copiedStub: 'Edetuola!',
    legendTitle: 'Ọnọdụ oghere',
    toggleLegend: 'Gbanwee nkọwa agba maapụ',
    closeCard: 'Mechie nkọwa',
    loadingSummary: 'Na-eweta nkọwa Wikipedia…',
  },
  pcm: {
    copyStub: 'Copy stub',
    copiedStub: 'Don copy!',
    legendTitle: 'Gap status',
    toggleLegend: 'Show or hide map key',
    closeCard: 'Close details',
    loadingSummary: 'De fetch Wikipedia summary…',
  },
};

function isValidLang(value: string): value is Lang {
  return LANGS.includes(value as Lang);
}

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

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// 2-degree OSGOF cartographic graticule lines spanning Nigeria & West Africa frame
function buildGraticuleGeoJson(): FeatureCollection<LineString> {
  const features: Feature<LineString>[] = [];

  for (let lng = -20; lng <= 36; lng += 2) {
    features.push({
      type: 'Feature',
      properties: { kind: 'meridian', deg: lng },
      geometry: {
        type: 'LineString',
        coordinates: [
          [lng, -20],
          [lng, 36],
        ],
      },
    });
  }

  for (let lat = -20; lat <= 36; lat += 2) {
    features.push({
      type: 'Feature',
      properties: { kind: 'parallel', deg: lat },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-20, lat],
          [36, lat],
        ],
      },
    });
  }

  return { type: 'FeatureCollection', features };
}

// Generalized Niger & Benue river courses meeting at Lokoja (7.80°N, 6.74°E)
function buildNigerBenueGeoJson(): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { name: 'River Niger' },
        geometry: {
          type: 'LineString',
          coordinates: [
            [3.62, 11.72],
            [4.12, 11.42],
            [4.56, 10.68],
            [4.63, 9.88],
            [5.05, 9.15],
            [5.85, 8.78],
            [6.48, 8.42],
            [6.74, 7.8],
            [6.72, 6.85],
            [6.55, 6.12],
            [6.28, 5.42],
            [6.08, 4.55],
          ],
        },
      },
      {
        type: 'Feature',
        properties: { name: 'River Benue' },
        geometry: {
          type: 'LineString',
          coordinates: [
            [12.88, 9.48],
            [12.05, 9.25],
            [11.12, 8.95],
            [10.25, 8.55],
            [9.35, 8.15],
            [8.52, 7.76],
            [7.68, 7.82],
            [6.74, 7.8],
          ],
        },
      },
    ],
  };
}

function toGeoJson(items: readonly GapItem[], lang: Lang): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: items
      .filter((item) => Number.isFinite(item.lng) && Number.isFinite(item.lat))
      .map((item) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [item.lng, item.lat] },
        properties: {
          qid: item.qid,
          label: item.label,
          category: item.category,
          region: item.region ?? '',
          lat: item.lat,
          lng: item.lng,
          sitelinks: item.sitelinks,
          state: item.state[lang],
          enUrl: item.enUrl ?? '',
          targetUrl: item.urls?.[lang] ?? '',
          lang,
        },
      })),
  };
}

function getStateName(props: Record<string, unknown> | null | undefined): string {
  if (!props) return 'Unknown State';
  return String(props.shapeName ?? props.NAME_1 ?? props.state ?? props.name ?? 'Unknown State');
}

function normalizeStateKey(name: string): string {
  const clean = name
    .trim()
    .toLowerCase()
    .replace(/\s+state$/, '');
  if (clean === 'fct' || clean === 'abuja' || clean === 'federal capital territory') {
    return 'fct';
  }
  return clean;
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

function getSafePadding(map: MapLibreMap, sheetHeightVh: number, extraTop = 40): PaddingOptions {
  const canvas = map.getCanvas();
  const width = Math.max(120, canvas.clientWidth || window.innerWidth);
  const height = Math.max(160, canvas.clientHeight || window.innerHeight);
  const isMobile = window.innerWidth <= MOBILE_BREAKPOINT_PX;

  if (!isMobile) {
    const padY = Math.max(0, Math.min(Math.round(extraTop), Math.floor(height * 0.2)));
    const padX = Math.max(0, Math.min(36, Math.floor(width * 0.15)));
    return { top: padY, bottom: Math.min(44, padY), left: padX, right: padX };
  }

  const maxVerticalPad = Math.max(0, height - 160);
  const safeTop = Math.max(
    0,
    Math.min(Math.max(Math.round(extraTop), 48), Math.floor(maxVerticalPad * 0.35)),
  );
  const effectiveSheetVh = Math.min(Math.max(sheetHeightVh, 15), 52);
  const desiredBottom = Math.round((height * effectiveSheetVh) / 100) + 12;
  const safeBottom = Math.max(0, Math.min(desiredBottom, Math.max(0, maxVerticalPad - safeTop)));
  const safeHorizontal = Math.max(0, Math.min(16, Math.floor((width - 120) / 2)));

  return {
    top: safeTop,
    bottom: safeBottom,
    left: safeHorizontal,
    right: safeHorizontal,
  };
}

function safeFitBounds(
  map: MapLibreMap,
  bounds: LngLatBoundsLike,
  sheetHeightVh: number,
  extraTop = 32,
  duration = 650,
  maxZoom?: number,
): void {
  map.resize();
  const padding = getSafePadding(map, sheetHeightVh, extraTop);
  try {
    map.fitBounds(bounds, {
      padding,
      duration,
      ...(maxZoom !== undefined ? { maxZoom } : {}),
    });
  } catch {
    map.fitBounds(bounds, {
      padding: 16,
      duration,
      ...(maxZoom !== undefined ? { maxZoom } : {}),
    });
  }
}

function propsToGapItem(props: Record<string, unknown>): GapItem {
  const rawLang = String(props.lang ?? 'ha');
  const activeLang: Lang = isValidLang(rawLang) ? rawLang : 'ha';
  const rawState = String(props.state ?? 'open');
  const rawEnUrl = typeof props.enUrl === 'string' && props.enUrl ? props.enUrl : undefined;
  const rawTargetUrl =
    typeof props.targetUrl === 'string' && props.targetUrl ? props.targetUrl : undefined;
  const rawRegion = typeof props.region === 'string' && props.region ? props.region : undefined;

  const itemState: GapState =
    rawState === 'open' ||
    rawState === 'closed' ||
    rawState === 'confirmed' ||
    rawState === 'removed' ||
    rawState === 'existing'
      ? rawState
      : 'open';

  return {
    qid: String(props.qid ?? ''),
    label: String(props.label ?? 'Untitled'),
    category: String(props.category ?? ''),
    ...(rawRegion ? { region: rawRegion } : {}),
    lat: Number(props.lat ?? 0),
    lng: Number(props.lng ?? 0),
    sitelinks: Number(props.sitelinks ?? 0),
    ...(rawEnUrl ? { enUrl: rawEnUrl } : {}),
    ...(rawTargetUrl ? { urls: { [activeLang]: rawTargetUrl } } : {}),
    state: {
      ha: 'open',
      yo: 'open',
      ig: 'open',
      pcm: 'open',
      [activeLang]: itemState,
    },
  };
}

function buildHoverTooltipHTML(props: Record<string, unknown>, uiLang: UiLang): string {
  const strings = UI_STRINGS[uiLang] ?? UI_STRINGS.en;
  const label = escapeHtml(String(props.label ?? 'Untitled'));
  const rawState = String(props.state ?? 'open');
  const status =
    rawState in strings.states ? strings.states[rawState as keyof typeof strings.states] : rawState;
  const stateColor =
    rawState === 'closed' || rawState === 'existing'
      ? 'var(--state-closed)'
      : rawState === 'confirmed'
        ? 'var(--state-confirmed)'
        : rawState === 'removed'
          ? 'var(--state-removed)'
          : 'var(--state-open)';

  return `
    <div class="map-hover-tip">
      <span class="map-hover-tip__dot" style="background:${stateColor}"></span>
      <span class="map-hover-tip__title">${label}</span>
      <span class="map-hover-tip__status">${escapeHtml(status)}</span>
    </div>
  `;
}

function extractEnglishWikiTitle(enUrl?: string): string | null {
  if (!enUrl) return null;
  try {
    const parsed = new URL(enUrl);
    const match = parsed.pathname.match(/\/wiki\/(.+)$/);
    return match ? decodeURIComponent(match[1] || '') : null;
  } catch {
    return null;
  }
}

function formatSurveyCoords(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(3)}°${latDir}, ${Math.abs(lng).toFixed(3)}°${lngDir}`;
}

function getEditionMod(state: GapState): string {
  if (state === 'existing' || state === 'closed') return 'covered';
  if (state === 'confirmed') return 'confirmed';
  if (state === 'open') return 'open';
  return 'removed';
}

interface Props {
  items: readonly GapItem[];
  lang: Lang;
  uiLang: UiLang;
  theme: ThemeMode;
  selectedItem: GapItem | null;
  onSelectItem: (item: GapItem | null) => void;
  selectedRegion: string | null;
  onSelectRegion: (region: string | null) => void;
  selectedZone?: GeopoliticalZoneCode | 'all' | undefined;
  onSelectZone?: ((zone: GeopoliticalZoneCode | 'all') => void) | undefined;
  resetLabel: string;
  sheetHeightVh: number;
}

export function MapView({
  items,
  lang,
  uiLang = 'en',
  theme = 'light',
  selectedItem = null,
  onSelectItem,
  selectedRegion = null,
  onSelectRegion,
  selectedZone = 'all',
  onSelectZone,
  resetLabel = 'Reset view',
  sheetHeightVh = 52,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const hoverPopupRef = useRef<Popup | null>(null);
  const statesGeoJsonRef = useRef<FeatureCollection | null>(null);
  const summaryCacheRef = useRef(new Map<string, string>());
  const selectedStateIdRef = useRef<string | number | null>(null);
  const skipNextRegionResetRef = useRef(false);
  const skipNextZoneResetRef = useRef(false);
  const prevZoneRef = useRef<GeopoliticalZoneCode | 'all'>(selectedZone);
  const sheetHeightRef = useRef(sheetHeightVh);
  const uiLangRef = useRef<UiLang>(uiLang);
  const langRef = useRef<Lang>(lang);
  const itemsRef = useRef<readonly GapItem[]>(items);
  const selectedItemRef = useRef<GapItem | null>(selectedItem);
  const initialThemeRef = useRef<ThemeMode>(theme);
  const onSelectItemRef = useRef(onSelectItem);
  const onSelectRegionRef = useRef(onSelectRegion);

  const [ready, setReady] = useState(false);
  const [statesLoaded, setStatesLoaded] = useState(false);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [zoomedState, setZoomedState] = useState<string | null>(null);
  const [stubCopied, setStubCopied] = useState(false);
  const [wikiSummary, setWikiSummary] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(
    () => typeof window === 'undefined' || window.innerWidth > MOBILE_BREAKPOINT_PX,
  );

  const t = UI_STRINGS[uiLang] ?? UI_STRINGS.en;
  const copy = MAP_MICROCOPY[uiLang] ?? MAP_MICROCOPY.en;

  // Always resolve the latest item object from `items` so live SSE updates reflect immediately
  const activeItem = useMemo(() => {
    if (!selectedItem) return null;
    return items.find((item) => item.qid === selectedItem.qid) ?? selectedItem;
  }, [items, selectedItem]);

  useEffect(() => {
    sheetHeightRef.current = sheetHeightVh;
  }, [sheetHeightVh]);

  useEffect(() => {
    uiLangRef.current = uiLang;
  }, [uiLang]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    selectedItemRef.current = selectedItem;
    if (selectedItem) {
      hoverPopupRef.current?.remove();
    }
  }, [selectedItem]);

  useEffect(() => {
    onSelectItemRef.current = onSelectItem;
  }, [onSelectItem]);

  useEffect(() => {
    onSelectRegionRef.current = onSelectRegion;
  }, [onSelectRegion]);

  // Fetch concise English Wikipedia lead paragraph for the Monograph Detail Card
  useEffect(() => {
    setStubCopied(false);

    if (!activeItem?.enUrl) {
      setWikiSummary(null);
      setSummaryLoading(false);
      return;
    }

    const title = extractEnglishWikiTitle(activeItem.enUrl);
    if (!title) {
      setWikiSummary(null);
      setSummaryLoading(false);
      return;
    }

    const cached = summaryCacheRef.current.get(title);
    if (cached !== undefined) {
      setWikiSummary(cached || null);
      setSummaryLoading(false);
      return;
    }

    const controller = new AbortController();
    setSummaryLoading(true);
    setWikiSummary(null);

    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { extract?: string } | null) => {
        const extract = typeof data?.extract === 'string' ? data.extract.trim() : '';
        summaryCacheRef.current.set(title, extract);
        setWikiSummary(extract || null);
        setSummaryLoading(false);
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setSummaryLoading(false);
      });

    return () => controller.abort();
  }, [activeItem?.qid, activeItem?.enUrl]);

  // Initialize MapLibre once
  useEffect(() => {
    if (!containerRef.current) return;

    const abortController = new AbortController();
    const initialTheme = initialThemeRef.current;
    const palette = MAP_PALETTES[initialTheme];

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

    // Lightweight desktop pointer hover tooltip (never blocks or clips)
    const hoverPopup = new Popup({
      closeButton: false,
      closeOnClick: false,
      focusAfterOpen: false,
      anchor: 'bottom',
      maxWidth: '240px',
      offset: 10,
      className: 'map-hover-popup',
    });
    hoverPopupRef.current = hoverPopup;

    let hoveredStateId: string | number | null = null;
    let hoveredPinId: string | undefined = undefined;
    let resizeTimer: number | null = null;

    map.on('load', () => {
      // 1. Survey Graticule Grid (2° meridians & parallels)
      map.addSource(GRATICULE_SOURCE_ID, {
        type: 'geojson',
        data: buildGraticuleGeoJson(),
      });

      map.addLayer({
        id: 'survey-graticule-lines',
        type: 'line',
        source: GRATICULE_SOURCE_ID,
        paint: {
          'line-color': palette.graticuleLine,
          'line-width': 1,
        },
      });

      // 2. Nigerian States Polygons
      map.addSource(STATES_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        generateId: true,
      });

      fetch('/data/nigeria-states.geojson', { signal: abortController.signal })
        .then((res) => res.json())
        .then((geojson: FeatureCollection) => {
          statesGeoJsonRef.current = geojson;
          const src = map.getSource(STATES_SOURCE_ID) as GeoJSONSource | undefined;
          src?.setData(geojson);
          setStatesLoaded(true);
        })
        .catch(() => {});

      map.addSource(BORDER_SOURCE_ID, {
        type: 'geojson',
        data: '/data/nigeria-border.geojson',
      });

      map.addSource(RIVERS_SOURCE_ID, {
        type: 'geojson',
        data: buildNigerBenueGeoJson(),
      });

      map.addSource(ITEMS_SOURCE_ID, {
        type: 'geojson',
        data: toGeoJson(itemsRef.current, langRef.current),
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
            2.1,
            ['boolean', ['feature-state', 'hover'], false],
            1.6,
            0.85,
          ],
        },
      });

      // 3. Niger & Benue Y-Confluence Hydrography Reference Line
      map.addLayer({
        id: 'niger-benue-rivers-line',
        type: 'line',
        source: RIVERS_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': palette.stateHoverStroke,
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.35, 10, 2.6],
          'line-opacity': 0.28,
        },
      });

      // 4. Ink Registration Frame & National Boundary
      map.addLayer({
        id: 'nigeria-border-glow',
        type: 'line',
        source: BORDER_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': palette.borderGlow,
          'line-width': 6,
        },
      });

      map.addLayer({
        id: 'nigeria-border-line',
        type: 'line',
        source: BORDER_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': palette.borderLine,
          'line-width': 2.1,
        },
      });

      // 5. Beacon Pulse for Active Open Gaps
      map.addLayer({
        id: 'items-dots-pulse',
        type: 'circle',
        source: ITEMS_SOURCE_ID,
        filter: ['==', ['get', 'state'], 'open'],
        paint: {
          'circle-radius': 6,
          'circle-color': getCircleColor(initialTheme),
          'circle-opacity': 0.5,
        },
      });

      // 6. Solid Interactive Core Dots
      map.addLayer({
        id: 'items-dots',
        type: 'circle',
        source: ITEMS_SOURCE_ID,
        filter: ['!=', ['get', 'state'], 'existing'],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 4.5, 10, 9.5],
          'circle-color': getCircleColor(initialTheme),
          'circle-opacity': 0.96,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': palette.dotStroke,
        },
      });

      // 7. Invisible 18px Touch Hit-Target for Mobile Taps
      map.addLayer({
        id: 'items-dots-hit',
        type: 'circle',
        source: ITEMS_SOURCE_ID,
        filter: ['!=', ['get', 'state'], 'existing'],
        paint: {
          'circle-radius': 18,
          'circle-color': '#000000',
          'circle-opacity': 0,
        },
      });

      // 8. Static Selection Ring Around Active Item Pin
      map.addLayer({
        id: 'items-dots-selected',
        type: 'circle',
        source: ITEMS_SOURCE_ID,
        filter: ['==', ['get', 'qid'], ''],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 8.5, 10, 14.5],
          'circle-color': 'transparent',
          'circle-stroke-width': 2.25,
          'circle-stroke-color': palette.borderLine,
        },
      });

      safeFitBounds(map, NIGERIA_BOUNDS, sheetHeightRef.current, 32, 0);

      // State polygon hover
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

      // Click/tap state polygon -> zoom into state AND filter side panel
      map.on('click', 'nigeria-states-fill', (e) => {
        const hitDots = map.queryRenderedFeatures(e.point, {
          layers: ['items-dots-hit', 'items-dots'],
        });
        if (hitDots.length > 0) return;

        const clickedFeature = e.features?.[0] as Feature<Geometry> | undefined;
        if (!clickedFeature) return;

        if (
          selectedStateIdRef.current !== null &&
          selectedStateIdRef.current !== clickedFeature.id
        ) {
          map.setFeatureState(
            { source: STATES_SOURCE_ID, id: selectedStateIdRef.current },
            { selected: false },
          );
        }

        if (clickedFeature.id !== undefined) {
          selectedStateIdRef.current = clickedFeature.id;
          map.setFeatureState(
            { source: STATES_SOURCE_ID, id: clickedFeature.id },
            { selected: true },
          );
        }

        const stateName = getStateName(clickedFeature.properties);
        setZoomedState(stateName);
        onSelectItemRef.current?.(null);
        onSelectRegionRef.current?.(stateName);

        const fullFeature =
          statesGeoJsonRef.current?.features.find(
            (f) => getStateName(f.properties) === stateName,
          ) ?? clickedFeature;

        const bounds = getFeatureBounds(fullFeature);
        if (bounds) {
          safeFitBounds(map, bounds, sheetHeightRef.current, 48, 650, 9.5);
        }
      });

      // Lightweight desktop hover tooltip when no Monograph Card is open
      map.on('mousemove', 'items-dots-hit', (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;

        map.getCanvas().style.cursor = 'pointer';
        if (selectedItemRef.current) return;

        const pinKey = String(feature.properties?.qid ?? feature.id ?? '');
        if (hoveredPinId !== pinKey) {
          hoveredPinId = pinKey;
          hoverPopup
            .setLngLat(feature.geometry.coordinates.slice() as [number, number])
            .setHTML(buildHoverTooltipHTML(feature.properties ?? {}, uiLangRef.current))
            .addTo(map);
        }
      });

      map.on('mouseleave', 'items-dots-hit', () => {
        map.getCanvas().style.cursor = '';
        hoveredPinId = undefined;
        hoverPopup.remove();
      });

      // Click/tap pin -> select item & open anchored Monograph Detail Card
      map.on('click', 'items-dots-hit', (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;

        hoveredPinId = undefined;
        hoverPopup.remove();

        const qid = String(feature.properties?.qid ?? '');
        const matchedItem = itemsRef.current.find((item) => item.qid === qid);
        if (matchedItem) {
          onSelectItemRef.current?.({ ...matchedItem });
        } else {
          onSelectItemRef.current?.(propsToGapItem(feature.properties ?? {}));
        }
      });

      // Click/tap empty map space to dismiss active Monograph Card
      map.on('click', (e) => {
        const hitDots = map.queryRenderedFeatures(e.point, {
          layers: ['items-dots-hit', 'items-dots'],
        });
        if (hitDots.length === 0 && selectedItemRef.current) {
          onSelectItemRef.current?.(null);
        }
      });

      setReady(true);
    });

    const resizeObserver = new ResizeObserver(() => {
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        if (!map.isMoving()) {
          map.resize();
        }
      }, 150);
    });
    resizeObserver.observe(containerRef.current);

    mapRef.current = map;
    return () => {
      abortController.abort();
      resizeObserver.disconnect();
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      hoverPopup.remove();
      map.remove();
      mapRef.current = null;
      hoverPopupRef.current = null;
      setReady(false);
    };
  }, []);

  // Fly smoothly to geopolitical zone bounds when filtered by zone (e.g. via Ask the Atlas)
  useEffect(() => {
    const map = mapRef.current;
    const prevZone = prevZoneRef.current;
    prevZoneRef.current = selectedZone;

    if (!ready || !map) return;

    // Specific state or pin selections take camera priority
    if (selectedRegion || selectedItem) return;

    const rafId = window.requestAnimationFrame(() => {
      if (!selectedZone || selectedZone === 'all') {
        if (skipNextZoneResetRef.current) {
          skipNextZoneResetRef.current = false;
          return;
        }
        if (prevZone && prevZone !== 'all') {
          setZoomedState(null);
          safeFitBounds(map, NIGERIA_BOUNDS, sheetHeightRef.current, 32, 650);
        }
        return;
      }

      const bounds = ZONE_BOUNDS[selectedZone];
      if (!bounds) return;

      setZoomedState(getZoneName(selectedZone));
      safeFitBounds(map, bounds, sheetHeightRef.current, 48, 950, 7.4);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [ready, selectedZone, selectedRegion, selectedItem]);

  // Keep the static selection ring synced with activeItem
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !map.getLayer('items-dots-selected')) return;
    map.setFilter('items-dots-selected', ['==', ['get', 'qid'], activeItem?.qid ?? '']);
  }, [ready, activeItem]);

  // Highlight polygon & fly smoothly when selectedRegion is set programmatically (e.g. via Ask the Atlas)
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !statesLoaded || !map || !selectedRegion || !statesGeoJsonRef.current) return;

    const targetKey = normalizeStateKey(selectedRegion);
    const featureIndex = statesGeoJsonRef.current.features.findIndex(
      (f) => normalizeStateKey(getStateName(f.properties)) === targetKey,
    );
    if (featureIndex === -1) return;

    const matchedFeature = statesGeoJsonRef.current.features[featureIndex]!;
    const featureId = matchedFeature.id ?? featureIndex;

    if (selectedStateIdRef.current !== null && selectedStateIdRef.current !== featureId) {
      map.setFeatureState(
        { source: STATES_SOURCE_ID, id: selectedStateIdRef.current },
        { selected: false },
      );
    }

    selectedStateIdRef.current = featureId;
    map.setFeatureState({ source: STATES_SOURCE_ID, id: featureId }, { selected: true });
    setZoomedState(selectedRegion);

    if (!selectedItem) {
      const bounds = getFeatureBounds(matchedFeature);
      if (bounds) {
        safeFitBounds(map, bounds, sheetHeightRef.current, 48, 700, 9.5);
      }
    }
  }, [ready, statesLoaded, selectedRegion, selectedItem]);

  // Clear polygon selection highlight & zoom out when selectedRegion is cleared from side panel
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || selectedRegion !== null) return;

    if (selectedStateIdRef.current !== null) {
      map.setFeatureState(
        { source: STATES_SOURCE_ID, id: selectedStateIdRef.current },
        { selected: false },
      );
      selectedStateIdRef.current = null;
    }

    if (skipNextRegionResetRef.current) {
      skipNextRegionResetRef.current = false;
      return;
    }

    if (!activeItem && zoomedState !== null && (!selectedZone || selectedZone === 'all')) {
      setZoomedState(null);
      safeFitBounds(map, NIGERIA_BOUNDS, sheetHeightRef.current, 32, 650);
    }
  }, [ready, selectedRegion, activeItem, zoomedState, selectedZone]);

  // Update map paint colors dynamically when light/dark theme toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const palette = MAP_PALETTES[theme];
    const dotColor = getCircleColor(theme);

    map.setPaintProperty('background', 'background-color', palette.canvasBg);
    map.setPaintProperty('survey-graticule-lines', 'line-color', palette.graticuleLine);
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
    map.setPaintProperty('niger-benue-rivers-line', 'line-color', palette.stateHoverStroke);
    map.setPaintProperty('nigeria-border-glow', 'line-color', palette.borderGlow);
    map.setPaintProperty('nigeria-border-line', 'line-color', palette.borderLine);
    map.setPaintProperty('items-dots-pulse', 'circle-color', dotColor);
    map.setPaintProperty('items-dots', 'circle-color', dotColor);
    map.setPaintProperty('items-dots', 'circle-stroke-color', palette.dotStroke);
    map.setPaintProperty('items-dots-selected', 'circle-stroke-color', palette.borderLine);
  }, [ready, theme]);

  // Pulse animation for active gap dots (uses scalar uniforms for 60fps production performance)
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      if (map.getLayer('items-dots-pulse')) {
        map.setPaintProperty('items-dots-pulse', 'circle-opacity', 0);
      }
      return;
    }

    const CYCLE_MS = 2200;
    let frameId: number | null = null;

    const animate = (now: number) => {
      if (map.getLayer('items-dots-pulse')) {
        const progress = (now % CYCLE_MS) / CYCLE_MS;
        const eased = 1 - Math.pow(1 - progress, 2);

        // Match core dot radius (4.5px at z5 -> 9.5px at z10) + 1.5px stroke clearance
        const zoomFactor = Math.max(0, Math.min(1, (map.getZoom() - 5) / 5));
        const baseRadius = 4.5 + zoomFactor * 5;
        const pulseRadius = Number((baseRadius + 1.5 + eased * 10).toFixed(2));
        const opacity = Number((0.55 * (1 - eased)).toFixed(3));

        map.setPaintProperty('items-dots-pulse', 'circle-radius', pulseRadius);
        map.setPaintProperty('items-dots-pulse', 'circle-opacity', opacity);
        map.triggerRepaint();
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

  // Fly smoothly to selected item while keeping neighboring pins in frame
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !selectedItem) return;
    if (!Number.isFinite(selectedItem.lng) || !Number.isFinite(selectedItem.lat)) return;

    const coords: [number, number] = [selectedItem.lng, selectedItem.lat];
    setZoomedState(selectedItem.region ?? selectedItem.label);

    const rafId = window.requestAnimationFrame(() => {
      map.resize();
      const isMobile = window.innerWidth <= MOBILE_BREAKPOINT_PX;
      const targetSheetVh = isMobile
        ? Math.min(sheetHeightRef.current, 45)
        : sheetHeightRef.current;

      // Regional zoom (~7.4 mobile, ~7.8 desktop) preserves neighboring pins
      const minComfortZoom = isMobile ? 7.4 : 7.8;
      const targetZoom = Math.min(Math.max(map.getZoom(), minComfortZoom), 9.2);

      map.flyTo({
        center: coords,
        zoom: targetZoom,
        speed: 1.35,
        curve: 1.2,
        padding: getSafePadding(map, targetSheetVh, 64),
        essential: true,
      });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [ready, selectedItem]);

  const handleCopyMonographStub = async () => {
    if (!activeItem) return;
    const copied = await copyStarterStub(activeItem, lang);
    if (!copied) return;
    setStubCopied(true);
    window.setTimeout(() => setStubCopied(false), 2_000);
  };

  const handleResetView = () => {
    const map = mapRef.current;
    skipNextRegionResetRef.current = true;
    skipNextZoneResetRef.current = true;
    setZoomedState(null);
    onSelectItem?.(null);
    onSelectRegion?.(null);
    onSelectZone?.('all');

    if (selectedStateIdRef.current !== null && map) {
      map.setFeatureState(
        { source: STATES_SOURCE_ID, id: selectedStateIdRef.current },
        { selected: false },
      );
      selectedStateIdRef.current = null;
    }

    if (map) {
      safeFitBounds(map, NIGERIA_BOUNDS, sheetHeightRef.current, 32, 650);
    }
  };

  const activeHudLabel = hoveredState ?? selectedRegion ?? zoomedState;
  const activeItemZone = activeItem?.region ? getGeopoliticalZone(activeItem.region) : null;

  return (
    <div className={`map ${activeItem ? 'map--has-monograph' : ''}`}>
      <div className="map__canvas" ref={containerRef} />

      {/* OSGOF Cartographic Coordinate Frame Ticks */}
      <div className="map-graticule-ticks" aria-hidden="true">
        <span className="map-graticule-ticks__top">4°E · 8°E · 12°E</span>
        <span className="map-graticule-ticks__side">4°N – 14°N</span>
      </div>

      {activeHudLabel && (
        <div className="map-hud">
          <span className="map-hud__label">{activeHudLabel}</span>
          {(zoomedState || selectedRegion) && (
            <button type="button" className="map-hud__reset" onClick={handleResetView}>
              {resetLabel}
            </button>
          )}
        </div>
      )}

      {/* Anchored Wikimedia Monograph Detail Card (Replaces Clipping MapLibre Popups) */}
      {activeItem && (
        <aside className="monograph-card" aria-label={activeItem.label}>
          <div className="monograph-card__header">
            <div className="monograph-card__kicker">
              <span
                className="dot"
                style={{ background: `var(--state-${activeItem.state[lang]})` }}
              />
              <span>
                {activeItem.state[lang] in t.states
                  ? t.states[activeItem.state[lang] as keyof typeof t.states]
                  : activeItem.state[lang]}
              </span>
              {activeItem.qid && (
                <>
                  <span>·</span>
                  <span className="monograph-card__qid">{activeItem.qid}</span>
                </>
              )}
              {Number.isFinite(activeItem.lat) && Number.isFinite(activeItem.lng) && (
                <>
                  <span>·</span>
                  <span className="monograph-card__coords">
                    {formatSurveyCoords(activeItem.lat, activeItem.lng)}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              className="monograph-card__close"
              onClick={() => onSelectItem?.(null)}
              aria-label={copy.closeCard}
              title={copy.closeCard}
            >
              ×
            </button>
          </div>

          <h3 className="monograph-card__title">{activeItem.label}</h3>

          <div className="monograph-card__meta">
            {activeItem.category && (
              <span className="monograph-card__chip">
                {formatCategory(activeItem.category, uiLang)}
              </span>
            )}
            {activeItem.region && (
              <span className="monograph-card__chip">
                {activeItem.region}
                {activeItemZone ? ` · ${activeItemZone}` : ''}
              </span>
            )}
            <span className="monograph-card__sitelinks">
              <strong>{activeItem.sitelinks}</strong> {t.sitelinksLabel}
            </span>
          </div>

          {/* Live Lead Extract from English Wikipedia REST API */}
          {summaryLoading ? (
            <p className="monograph-card__extract monograph-card__extract--loading">
              {copy.loadingSummary}
            </p>
          ) : (
            wikiSummary && <p className="monograph-card__extract">{wikiSummary}</p>
          )}

          {/* 4-Edition Cross-Language Coverage Matrix */}
          <div className="edition-matrix" aria-label="Coverage across Nigerian Wikipedias">
            {EDITIONS.map((ed) => {
              const edState = activeItem.state[ed];
              const mod = getEditionMod(edState);
              const isCurrent = ed === lang;

              return (
                <span
                  key={ed}
                  className={`edition-matrix__cell edition-matrix__cell--${mod} ${
                    isCurrent ? 'edition-matrix__cell--current' : ''
                  }`}
                >
                  {ed.toUpperCase()}
                </span>
              );
            })}
          </div>

          {/* Primary Editorial Action Bar */}
          {activeItem.qid && (
            <div className="monograph-card__cta-row">
              <a
                className="map-popup__edit-btn"
                href={getEditButtonUrl(activeItem, lang)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                </svg>
                <span>{t.editArticle ?? 'Edit'}</span>
              </a>

              <button
                type="button"
                className={`map-popup__stub-btn ${stubCopied ? 'map-popup__stub-btn--copied' : ''}`}
                onClick={handleCopyMonographStub}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
                <span>{stubCopied ? copy.copiedStub : copy.copyStub}</span>
              </button>
            </div>
          )}

          {/* Reference Links */}
          {activeItem.qid && (
            <div className="monograph-card__links">
              <a
                className="map-popup__link map-popup__link--primary"
                href={getTargetArticleUrl(activeItem, lang)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {lang.toUpperCase()} Wikipedia ↗
              </a>
              <a
                className="map-popup__link"
                href={getEnglishArticleUrl(activeItem)}
                target="_blank"
                rel="noopener noreferrer"
              >
                EN Wikipedia ↗
              </a>
              <a
                className="map-popup__link"
                href={`https://www.wikidata.org/wiki/${encodeURIComponent(activeItem.qid)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Wikidata ↗
              </a>
            </div>
          )}
        </aside>
      )}

      {/* Floating Sheet-Aware Gap Status Legend */}
      <div className={`map-legend ${legendExpanded ? 'map-legend--expanded' : ''}`}>
        <button
          type="button"
          className="map-legend__toggle"
          aria-expanded={legendExpanded}
          aria-label={copy.toggleLegend}
          onClick={() => setLegendExpanded((prev) => !prev)}
        >
          <span className="map-legend__dots-preview" aria-hidden="true">
            {LEGEND_STATES.map((state) => (
              <span
                key={state}
                className="map-legend__dot"
                style={{ background: `var(--state-${state})` }}
              />
            ))}
          </span>
          <span className="map-legend__heading">{copy.legendTitle}</span>
          <span className="map-legend__chevron" aria-hidden="true">
            {legendExpanded ? '▾' : '▴'}
          </span>
        </button>

        {legendExpanded && (
          <ul className="map-legend__list">
            {LEGEND_STATES.map((state) => (
              <li key={state} className="map-legend__item">
                <span
                  className="map-legend__dot"
                  style={{ background: `var(--state-${state})` }}
                  aria-hidden="true"
                />
                <span>{t.states[state]}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
