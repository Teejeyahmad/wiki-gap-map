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
import { LANGS, type GapItem, type GapState, type Lang } from '@gapmap/shared';
import { MAP_PALETTES, STATE_COLORS_BY_THEME, type ThemeMode } from '../lib/colors';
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
const MAX_PAN_BOUNDS: [number, number, number, number] = [-22.0, -22.0, 38.0, 38.0];
const MIN_ZOOM = 3.5;
const MOBILE_BREAKPOINT_PX = 760;

const ITEMS_SOURCE_ID = 'items';
const STATES_SOURCE_ID = 'nigeria-states';
const BORDER_SOURCE_ID = 'nigeria-border';

type VisibleState = Exclude<GapState, 'existing'>;
const LEGEND_STATES: readonly VisibleState[] = ['open', 'closed', 'confirmed', 'removed'];

const MAP_MICROCOPY: Record<
  UiLang,
  {
    copyStub: string;
    copiedStub: string;
    legendTitle: string;
    toggleLegend: string;
  }
> = {
  en: {
    copyStub: 'Copy stub',
    copiedStub: 'Copied!',
    legendTitle: 'Gap status',
    toggleLegend: 'Toggle map legend',
  },
  ha: {
    copyStub: 'Kwafi samfuri',
    copiedStub: 'An kwafi!',
    legendTitle: 'Matsayin gibi',
    toggleLegend: 'Buɗe ko rufe maʼanar launuka',
  },
  yo: {
    copyStub: 'Da àpẹẹrẹ kọ',
    copiedStub: 'Ti da kọ!',
    legendTitle: 'Ipò àlàfo',
    toggleLegend: 'Ṣí tàbí pa àlàyé àwọ̀',
  },
  ig: {
    copyStub: 'Detuo ndebiri',
    copiedStub: 'Edetuola!',
    legendTitle: 'Ọnọdụ oghere',
    toggleLegend: 'Gbanwee nkọwa agba maapụ',
  },
  pcm: {
    copyStub: 'Copy stub',
    copiedStub: 'Don copy!',
    legendTitle: 'Gap status',
    toggleLegend: 'Show or hide map key',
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
 * Computes padding strictly against the canvas's actual rendered height/width
 * so MapLibre always retains at least 160px x 120px of drawable map area.
 */
function getSafePadding(map: MapLibreMap, sheetHeightVh: number, extraTop = 40): PaddingOptions {
  const canvas = map.getCanvas();
  const width = Math.max(120, canvas.clientWidth || window.innerWidth);
  const height = Math.max(160, canvas.clientHeight || window.innerHeight);
  const isMobile = window.innerWidth <= MOBILE_BREAKPOINT_PX;

  if (!isMobile) {
    const padY = Math.max(0, Math.min(Math.round(extraTop), Math.floor(height * 0.2)));
    const padX = Math.max(0, Math.min(32, Math.floor(width * 0.15)));
    return { top: padY, bottom: Math.min(32, padY), left: padX, right: padX };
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

/**
 * Syncs canvas size before fitting bounds and guards against tight mobile viewports.
 */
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

function buildItemPopupHTML(props: Record<string, unknown>, uiLang: UiLang = 'en'): string {
  const strings = UI_STRINGS[uiLang] ?? UI_STRINGS.en;
  const copy = MAP_MICROCOPY[uiLang] ?? MAP_MICROCOPY.en;

  const rawLabel = String(props.label ?? 'Untitled');
  const rawQid = String(props.qid ?? '');
  const rawLang = String(props.lang ?? 'ha');
  const activeLang: Lang = isValidLang(rawLang) ? rawLang : 'ha';
  const rawCategory = String(props.category ?? '');
  const rawState = String(props.state ?? 'open');

  const translatedStatus =
    rawState in strings.states ? strings.states[rawState as keyof typeof strings.states] : rawState;

  const label = escapeHtml(rawLabel);
  const qid = escapeHtml(rawQid);
  const status = escapeHtml(translatedStatus);
  const category = escapeHtml(formatCategory(rawCategory, uiLang));
  const region = escapeHtml(String(props.region ?? ''));
  const sitelinks = Number(props.sitelinks ?? 0);
  const editLabel = escapeHtml(strings.editArticle ?? 'Edit');
  const copyStubLabel = escapeHtml(copy.copyStub);
  const sitelinksLabel = escapeHtml(strings.sitelinksLabel);

  const itemForLinks = propsToGapItem(props);

  const wikidataUrl = rawQid ? `https://www.wikidata.org/wiki/${encodeURIComponent(rawQid)}` : '';
  const wikipediaUrl = rawQid ? escapeHtml(getTargetArticleUrl(itemForLinks, activeLang)) : '';
  const englishWikipediaUrl = rawQid ? escapeHtml(getEnglishArticleUrl(itemForLinks)) : '';
  const wikipediaEditUrl = rawQid ? escapeHtml(getEditButtonUrl(itemForLinks, activeLang)) : '';

  return `
    <div class="map-popup">
      <div class="map-popup__header">
        <strong class="map-popup__title">${label}</strong>
      </div>

      <div class="map-popup__meta">
        <span class="map-popup__badge">${status}</span>
        ${category ? `<span class="map-popup__chip">${category}</span>` : ''}
        ${region ? `<span class="map-popup__chip">${region}</span>` : ''}
        ${qid ? `<span class="map-popup__qid">${qid}</span>` : ''}
      </div>

      <div class="map-popup__stats">
        <span><strong>${sitelinks}</strong> Wikidata ${sitelinksLabel}</span>
      </div>

      ${
        wikipediaEditUrl
          ? `<div class="map-popup__cta-row">
               <a
                 class="map-popup__edit-btn"
                 href="${wikipediaEditUrl}"
                 target="_blank"
                 rel="noopener noreferrer"
                 title="${editLabel} on ${escapeHtml(activeLang.toUpperCase())} Wikipedia"
               >
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                   <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                 </svg>
                 <span>${editLabel}</span>
               </a>
               <button
                 type="button"
                 class="map-popup__stub-btn"
                 data-action="copy-stub"
               >
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                   <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                   <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                 </svg>
                 <span data-stub-label>${copyStubLabel}</span>
               </button>
             </div>`
          : ''
      }

      <div class="map-popup__actions">
        ${
          wikipediaUrl
            ? `<a class="map-popup__link map-popup__link--primary" href="${wikipediaUrl}" target="_blank" rel="noopener noreferrer">
                 ${escapeHtml(activeLang.toUpperCase())} Wikipedia ↗
               </a>`
            : ''
        }
        ${
          englishWikipediaUrl
            ? `<a class="map-popup__link" href="${englishWikipediaUrl}" target="_blank" rel="noopener noreferrer">
                 EN Wikipedia ↗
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
  uiLang?: UiLang;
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
  uiLang = 'en',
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
  const activePopupPropsRef = useRef<Record<string, unknown> | null>(null);
  const isPopupPinnedRef = useRef(false);
  const selectedStateIdRef = useRef<string | number | null>(null);
  const skipNextRegionResetRef = useRef(false);
  const sheetHeightRef = useRef(sheetHeightVh);
  const uiLangRef = useRef<UiLang>(uiLang);
  const langRef = useRef<Lang>(lang);
  const itemsRef = useRef<readonly GapItem[]>(items);
  const initialThemeRef = useRef<ThemeMode>(theme);
  const onSelectItemRef = useRef(onSelectItem);
  const onSelectRegionRef = useRef(onSelectRegion);

  const [ready, setReady] = useState(false);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [zoomedState, setZoomedState] = useState<string | null>(null);
  const [legendExpanded, setLegendExpanded] = useState(
    () => typeof window === 'undefined' || window.innerWidth > MOBILE_BREAKPOINT_PX,
  );

  const t = UI_STRINGS[uiLang] ?? UI_STRINGS.en;
  const copy = MAP_MICROCOPY[uiLang] ?? MAP_MICROCOPY.en;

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
    onSelectItemRef.current = onSelectItem;
  }, [onSelectItem]);

  useEffect(() => {
    onSelectRegionRef.current = onSelectRegion;
  }, [onSelectRegion]);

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

    const itemPopup = new Popup({
      closeButton: true,
      closeOnClick: false,
      focusAfterOpen: false,
      anchor: 'bottom',
      maxWidth: '300px',
      offset: 12,
    });
    popupRef.current = itemPopup;

    let hoveredStateId: string | number | null = null;
    let activePinId: string | undefined = undefined;
    let closeTimer: number | null = null;
    let resizeTimer: number | null = null;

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
      activePopupPropsRef.current = null;
      itemPopup.remove();
    };

    const scheduleClose = () => {
      if (isPopupPinnedRef.current) return;
      clearCloseTimer();
      closeTimer = window.setTimeout(closePopup, 220);
    };

    const bindPopupInteractions = () => {
      const popupEl = itemPopup.getElement();
      if (!popupEl || popupEl.dataset.eventsBound) return;
      popupEl.dataset.eventsBound = 'true';

      popupEl.addEventListener('mouseenter', clearCloseTimer);
      popupEl.addEventListener('mouseleave', scheduleClose);

      popupEl.addEventListener('click', async (event) => {
        const target = event.target as HTMLElement | null;
        const stubBtn = target?.closest<HTMLButtonElement>('[data-action="copy-stub"]');
        if (!stubBtn || !activePopupPropsRef.current) return;

        event.preventDefault();
        event.stopPropagation();

        const currentProps = activePopupPropsRef.current;
        const qid = String(currentProps.qid ?? '');
        const activeLang = langRef.current;
        const matched = itemsRef.current.find((item) => item.qid === qid);
        const itemForStub = matched ?? propsToGapItem(currentProps);

        const copied = await copyStarterStub(itemForStub, activeLang);
        if (!copied) return;

        const labelEl = stubBtn.querySelector<HTMLElement>('[data-stub-label]');
        const activeCopy = MAP_MICROCOPY[uiLangRef.current] ?? MAP_MICROCOPY.en;

        stubBtn.classList.add('map-popup__stub-btn--copied');
        if (labelEl) {
          labelEl.textContent = activeCopy.copiedStub;
        }

        window.setTimeout(() => {
          stubBtn.classList.remove('map-popup__stub-btn--copied');
          if (labelEl) {
            const latestCopy = MAP_MICROCOPY[uiLangRef.current] ?? MAP_MICROCOPY.en;
            labelEl.textContent = latestCopy.copyStub;
          }
        }, 2_000);
      });
    };

    const openPinPopup = (
      coords: [number, number],
      props: Record<string, unknown>,
      pin: boolean,
    ) => {
      clearCloseTimer();
      activePopupPropsRef.current = props;
      itemPopup.setLngLat(coords).setHTML(buildItemPopupHTML(props, uiLangRef.current)).addTo(map);
      if (pin) isPopupPinnedRef.current = true;
      bindPopupInteractions();
    };

    itemPopup.on('close', () => {
      isPopupPinnedRef.current = false;
      activePinId = undefined;
      activePopupPropsRef.current = null;
      onSelectItemRef.current?.(null);
    });

    map.on('load', () => {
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
        })
        .catch(() => {});

      map.addSource(BORDER_SOURCE_ID, {
        type: 'geojson',
        data: '/data/nigeria-border.geojson',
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
          'circle-color': getCircleColor(initialTheme),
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
          'circle-color': getCircleColor(initialTheme),
          'circle-opacity': 0.95,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': palette.dotStroke,
        },
      });

      // Invisible 18px touch hit-target so mobile finger taps easily hit markers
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

      // Static selection ring around the active item pin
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

      // Fit initial view once canvas has its true measured dimensions
      safeFitBounds(map, NIGERIA_BOUNDS, sheetHeightRef.current, 32, 0);

      // State hover highlight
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

      // Pin hover preview (desktop pointer)
      map.on('mousemove', 'items-dots-hit', (e) => {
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
            false,
          );
        } else {
          clearCloseTimer();
        }
      });

      map.on('mouseleave', 'items-dots-hit', () => {
        map.getCanvas().style.cursor = '';
        scheduleClose();
      });

      // Click/tap pin -> select item so mobile & desktop both zoom in and lock popup
      map.on('click', 'items-dots-hit', (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;

        const qid = String(feature.properties?.qid ?? '');
        activePinId = qid || String(feature.id ?? '');

        const matchedItem = itemsRef.current.find((item) => item.qid === qid);
        if (matchedItem && onSelectItemRef.current) {
          onSelectItemRef.current({ ...matchedItem });
          return;
        }

        openPinPopup(
          feature.geometry.coordinates.slice() as [number, number],
          feature.properties ?? {},
          true,
        );
      });

      // Click/tap empty map space to dismiss pinned popup
      map.on('click', (e) => {
        const hitDots = map.queryRenderedFeatures(e.point, {
          layers: ['items-dots-hit', 'items-dots'],
        });
        if (hitDots.length === 0 && isPopupPinnedRef.current) {
          closePopup();
        }
      });

      setReady(true);
    });

    // Debounce ResizeObserver and defer while camera is moving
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
      clearCloseTimer();
      itemPopup.remove();
      map.remove();
      mapRef.current = null;
      popupRef.current = null;
      setReady(false);
    };
  }, []);

  // Keep the static selection ring synced with selectedItem
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !map.getLayer('items-dots-selected')) return;
    map.setFilter('items-dots-selected', ['==', ['get', 'qid'], selectedItem?.qid ?? '']);
  }, [ready, selectedItem]);

  // Clear polygon selection highlight & zoom out when selectedRegion is cleared from the side panel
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

    if (!selectedItem && zoomedState !== null) {
      setZoomedState(null);
      safeFitBounds(map, NIGERIA_BOUNDS, sheetHeightRef.current, 32, 650);
    }
  }, [ready, selectedRegion, selectedItem, zoomedState]);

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
    map.setPaintProperty('items-dots-selected', 'circle-stroke-color', palette.borderLine);
  }, [ready, theme]);

  // Pulse animation for active gap dots (pauses during camera movement)
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      map.setPaintProperty('items-dots-pulse', 'circle-opacity', 0);
      return;
    }

    const CYCLE_MS = 2200;
    let frameId: number | null = null;

    const animate = (now: number) => {
      if (!map.isMoving() && map.getLayer('items-dots-pulse')) {
        const progress = (now % CYCLE_MS) / CYCLE_MS;
        const eased = 1 - Math.pow(1 - progress, 2);

        const radiusAtZoom5 = 4.5 + eased * 8.5;
        const radiusAtZoom10 = 9.5 + eased * 13;
        const opacity = Number((0.52 * (1 - eased)).toFixed(3));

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

  // Fly smoothly to selected item on desktop & mobile after sheet collapse settles
  useEffect(() => {
    const map = mapRef.current;
    const popup = popupRef.current;
    if (!ready || !map || !popup || !selectedItem) return;
    if (!Number.isFinite(selectedItem.lng) || !Number.isFinite(selectedItem.lat)) return;

    const currentLang = langRef.current;
    const coords: [number, number] = [selectedItem.lng, selectedItem.lat];
    const popupProps: Record<string, unknown> = {
      qid: selectedItem.qid,
      label: selectedItem.label,
      category: selectedItem.category,
      region: selectedItem.region ?? '',
      lat: selectedItem.lat,
      lng: selectedItem.lng,
      sitelinks: selectedItem.sitelinks,
      state: selectedItem.state[currentLang],
      enUrl: selectedItem.enUrl ?? '',
      targetUrl: selectedItem.urls?.[currentLang] ?? '',
      lang: currentLang,
    };

    setZoomedState(selectedItem.region ?? selectedItem.label);
    isPopupPinnedRef.current = true;
    activePopupPropsRef.current = popupProps;

    const rafId = window.requestAnimationFrame(() => {
      map.resize();
      const targetSheetVh =
        window.innerWidth <= MOBILE_BREAKPOINT_PX
          ? Math.min(sheetHeightRef.current, 45)
          : sheetHeightRef.current;

      map.flyTo({
        center: coords,
        zoom: Math.max(map.getZoom(), 11.5),
        speed: 1.5,
        curve: 1.2,
        padding: getSafePadding(map, targetSheetVh, 88),
        essential: true,
      });

      popup.setLngLat(coords).setHTML(buildItemPopupHTML(popupProps, uiLangRef.current));
      if (!popup.isOpen()) {
        popup.addTo(map);
      }

      const popupEl = popup.getElement();
      if (popupEl && !popupEl.dataset.eventsBound) {
        popupEl.dataset.eventsBound = 'true';
        popupEl.addEventListener('click', async (event) => {
          const target = event.target as HTMLElement | null;
          const stubBtn = target?.closest<HTMLButtonElement>('[data-action="copy-stub"]');
          if (!stubBtn || !activePopupPropsRef.current) return;

          event.preventDefault();
          event.stopPropagation();

          const props = activePopupPropsRef.current;
          const qid = String(props.qid ?? '');
          const matched = itemsRef.current.find((item) => item.qid === qid);
          const itemForStub = matched ?? propsToGapItem(props);

          const copied = await copyStarterStub(itemForStub, langRef.current);
          if (!copied) return;

          const labelEl = stubBtn.querySelector<HTMLElement>('[data-stub-label]');
          const activeCopy = MAP_MICROCOPY[uiLangRef.current] ?? MAP_MICROCOPY.en;

          stubBtn.classList.add('map-popup__stub-btn--copied');
          if (labelEl) {
            labelEl.textContent = activeCopy.copiedStub;
          }

          window.setTimeout(() => {
            stubBtn.classList.remove('map-popup__stub-btn--copied');
            if (labelEl) {
              const latestCopy = MAP_MICROCOPY[uiLangRef.current] ?? MAP_MICROCOPY.en;
              labelEl.textContent = latestCopy.copyStub;
            }
          }, 2_000);
        });
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [ready, selectedItem]);

  // Re-translate an already-open popup immediately when uiLang, lang, or items change
  useEffect(() => {
    const popup = popupRef.current;
    const currentProps = activePopupPropsRef.current;
    if (!ready || !popup || !popup.isOpen() || !currentProps) return;

    const qid = String(currentProps.qid ?? '');
    const latestItem = items.find((item) => item.qid === qid);

    const nextProps: Record<string, unknown> = latestItem
      ? {
          qid: latestItem.qid,
          label: latestItem.label,
          category: latestItem.category,
          region: latestItem.region ?? '',
          lat: latestItem.lat,
          lng: latestItem.lng,
          sitelinks: latestItem.sitelinks,
          state: latestItem.state[lang],
          enUrl: latestItem.enUrl ?? '',
          targetUrl: latestItem.urls?.[lang] ?? '',
          lang,
        }
      : {
          ...currentProps,
          lang,
          targetUrl: currentProps.lang === lang ? currentProps.targetUrl : '',
        };

    activePopupPropsRef.current = nextProps;
    popup.setHTML(buildItemPopupHTML(nextProps, uiLang));
  }, [ready, uiLang, lang, items]);

  const handleResetView = () => {
    skipNextRegionResetRef.current = true;
    setZoomedState(null);
    onSelectItem?.(null);
    onSelectRegion?.(null);
    isPopupPinnedRef.current = false;
    activePopupPropsRef.current = null;
    popupRef.current?.remove();

    if (selectedStateIdRef.current !== null && mapRef.current) {
      mapRef.current.setFeatureState(
        { source: STATES_SOURCE_ID, id: selectedStateIdRef.current },
        { selected: false },
      );
      selectedStateIdRef.current = null;
    }

    if (mapRef.current) {
      safeFitBounds(mapRef.current, NIGERIA_BOUNDS, sheetHeightRef.current, 32, 650);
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
            <button type="button" className="map-hud__reset" onClick={handleResetView}>
              {resetLabel}
            </button>
          )}
        </div>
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
          <ul className="map-legend__list" role="list">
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
