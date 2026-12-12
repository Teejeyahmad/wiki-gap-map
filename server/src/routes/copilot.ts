import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Express } from 'express';
import { LANGS, type GapItem, type GapState, type Lang } from '@gapmap/shared';
import { gapStore } from '../store/gapStore.js';

export type GeopoliticalZoneCode = 'NC' | 'NE' | 'NW' | 'SE' | 'SS' | 'SW';
export type VisibleGapState = Exclude<GapState, 'existing'>;
export type SortMode = 'sitelinks' | 'alpha';

export interface CopilotMapAction {
  lang?: Lang;
  zone?: GeopoliticalZoneCode | 'all';
  region?: string | null;
  category?: string | 'all';
  status?: VisibleGapState | 'all';
  sortMode?: SortMode;
  searchQuery?: string;
  focusQid?: string | null;
}

export interface CopilotChatResponse {
  answer: string;
  action?: CopilotMapAction;
  source: 'llm' | 'fallback';
  model?: string;
  fallbackReason?: string;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const VALID_ZONES: readonly GeopoliticalZoneCode[] = ['NC', 'NE', 'NW', 'SE', 'SS', 'SW'];
const VALID_STATUSES: readonly VisibleGapState[] = ['open', 'closed', 'confirmed', 'removed'];

const STATE_TO_ZONE: Record<string, GeopoliticalZoneCode> = {
  benue: 'NC',
  fct: 'NC',
  'federal capital territory': 'NC',
  abuja: 'NC',
  kogi: 'NC',
  kwara: 'NC',
  nasarawa: 'NC',
  niger: 'NC',
  plateau: 'NC',
  adamawa: 'NE',
  bauchi: 'NE',
  borno: 'NE',
  gombe: 'NE',
  taraba: 'NE',
  yobe: 'NE',
  jigawa: 'NW',
  kaduna: 'NW',
  kano: 'NW',
  katsina: 'NW',
  kebbi: 'NW',
  sokoto: 'NW',
  zamfara: 'NW',
  abia: 'SE',
  anambra: 'SE',
  ebonyi: 'SE',
  enugu: 'SE',
  imo: 'SE',
  'akwa ibom': 'SS',
  bayelsa: 'SS',
  'cross river': 'SS',
  delta: 'SS',
  edo: 'SS',
  rivers: 'SS',
  ekiti: 'SW',
  lagos: 'SW',
  ogun: 'SW',
  ondo: 'SW',
  osun: 'SW',
  oyo: 'SW',
};

const LANG_NAMES: Record<Lang, string> = {
  ha: 'Hausa',
  yo: 'Yorùbá',
  ig: 'Igbo',
  pcm: 'Nigerian Pidgin',
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'where', 'which',
  'who', 'how', 'many', 'most', 'top', 'best', 'show', 'zoom', 'into', 'onto',
  'find', 'tell', 'about', 'info', 'information', 'details', 'view', 'open',
  'closed', 'confirmed', 'removed', 'missing', 'gap', 'gaps', 'article',
  'articles', 'wikipedia', 'wikidata', 'hausa', 'yoruba', 'yorùbá', 'igbo',
  'pidgin', 'naija', 'map', 'atlas', 'nigeria', 'nigerian', 'state', 'states',
  'zone', 'north', 'south', 'east', 'west', 'central', 'middle', 'belt',
  'hospital', 'hospitals', 'school', 'schools', 'university', 'universities',
  'landmark', 'landmarks', 'airport', 'airports', 'stadium', 'stadiums',
  'museum', 'museums', 'park', 'parks', 'river', 'rivers', 'dam', 'dams',
  'market', 'markets', 'nuna', 'gosi', 'fihan', 'fihàn', 'duka', 'gbogbo',
]);

function ensureEnvLoaded(): void {
  if (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.GROQ_API_KEY?.trim()
  ) {
    return;
  }

  for (const candidate of [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../.env')]) {
    if (!existsSync(candidate)) continue;
    try {
      process.loadEnvFile?.(candidate);
    } catch {
      // Ignore if already loaded or unreadable
    }
    if (
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      process.env.GROQ_API_KEY?.trim()
    ) {
      return;
    }
  }
}

function findMatchingItems(items: readonly GapItem[], prompt: string, limit = 25) {
  const q = prompt.trim().toLowerCase();
  const qidMatch = q.match(/\bq\d+\b/i)?.[0]?.toUpperCase();

  const tokens = q
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t) && !(t in STATE_TO_ZONE));

  if (!qidMatch && tokens.length === 0) return [];

  const scored: Array<{ item: GapItem; score: number }> = [];

  for (const item of items) {
    if (qidMatch && item.qid === qidMatch) {
      scored.push({ item, score: 1000 });
      continue;
    }

    const labelLower = item.label.toLowerCase();
    let score = 0;

    if (q.includes(labelLower) && labelLower.length >= 4) {
      score += 140;
    }

    for (const token of tokens) {
      if (labelLower.includes(token)) {
        score += token.length >= 5 ? 28 : 16;
      }
    }

    if (score > 0) {
      const regionLower = item.region?.trim().toLowerCase();
      if (regionLower && q.includes(regionLower)) {
        score += 30;
      }
      score += Math.min(20, item.sitelinks / 5);
      scored.push({ item, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item }) => ({
      qid: item.qid,
      label: item.label,
      region: item.region ?? 'Unknown',
      category: item.category ?? 'general',
      sitelinks: item.sitelinks,
      state: item.state,
    }));
}

function buildLiveAtlasContext(items: readonly GapItem[], prompt: string) {
  const editionStats: Record<
    Lang,
    { open: number; closed: number; confirmed: number; removed: number; existing: number; coveragePct: number }
  > = {
    ha: { open: 0, closed: 0, confirmed: 0, removed: 0, existing: 0, coveragePct: 0 },
    yo: { open: 0, closed: 0, confirmed: 0, removed: 0, existing: 0, coveragePct: 0 },
    ig: { open: 0, closed: 0, confirmed: 0, removed: 0, existing: 0, coveragePct: 0 },
    pcm: { open: 0, closed: 0, confirmed: 0, removed: 0, existing: 0, coveragePct: 0 },
  };

  const stateCounts = new Map<string, Record<Lang, number> & { total: number }>();
  const categoryCounts = new Map<string, number>();

  for (const item of items) {
    const region = item.region?.trim();
    if (region) {
      const entry = stateCounts.get(region) ?? { ha: 0, yo: 0, ig: 0, pcm: 0, total: 0 };
      entry.total++;
      for (const l of LANGS) {
        if (item.state[l] === 'open') entry[l]++;
      }
      stateCounts.set(region, entry);
    }

    const cat = item.category?.trim().toLowerCase();
    if (cat) {
      categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
    }

    for (const l of LANGS) {
      editionStats[l][item.state[l]]++;
    }
  }

  for (const l of LANGS) {
    const s = editionStats[l];
    const denom = s.existing + s.closed + s.confirmed + s.open;
    s.coveragePct =
      denom > 0 ? Math.round(((s.existing + s.closed + s.confirmed) / denom) * 1000) / 10 : 0;
  }

  const topStatesByOpen: Record<Lang, Array<{ state: string; open: number }>> = {
    ha: [],
    yo: [],
    ig: [],
    pcm: [],
  };

  for (const l of LANGS) {
    topStatesByOpen[l] = Array.from(stateCounts.entries())
      .map(([state, counts]) => ({ state, open: counts[l] }))
      .filter((x) => x.open > 0)
      .sort((a, b) => b.open - a.open)
      .slice(0, 8);
  }

  const notableOpenItems = [...items]
    .filter((it) => LANGS.some((l) => it.state[l] === 'open'))
    .sort((a, b) => b.sitelinks - a.sitelinks)
    .slice(0, 20)
    .map((it) => ({
      qid: it.qid,
      label: it.label,
      region: it.region ?? 'Unknown',
      category: it.category ?? 'general',
      sitelinks: it.sitelinks,
      openIn: LANGS.filter((l) => it.state[l] === 'open'),
    }));

  return {
    totalEntities: items.length,
    editionStats,
    topStatesByOpen,
    categories: Object.fromEntries(
      Array.from(categoryCounts.entries()).sort((a, b) => b[1] - a[1]),
    ),
    notableOpenItems,
    matchedItems: findMatchingItems(items, prompt, 25),
  };
}

function sanitizeAction(
  rawAction: unknown,
  items: readonly GapItem[],
  availableRegions: Map<string, string>,
  availableCategories: Set<string>,
): CopilotMapAction | undefined {
  if (!rawAction || typeof rawAction !== 'object') return undefined;
  const raw = rawAction as Record<string, unknown>;
  const action: CopilotMapAction = {};

  if (typeof raw.lang === 'string' && LANGS.includes(raw.lang as Lang)) {
    action.lang = raw.lang as Lang;
  }

  if (raw.zone === 'all') {
    action.zone = 'all';
  } else if (
    typeof raw.zone === 'string' &&
    VALID_ZONES.includes(raw.zone.toUpperCase() as GeopoliticalZoneCode)
  ) {
    action.zone = raw.zone.toUpperCase() as GeopoliticalZoneCode;
  }

  if (raw.region === null) {
    action.region = null;
  } else if (typeof raw.region === 'string' && raw.region.trim()) {
    const norm = raw.region.trim().toLowerCase().replace(/\s+state$/, '');
    const canonical =
      norm === 'abuja' || norm === 'federal capital territory'
        ? (availableRegions.get('fct') ?? 'FCT')
        : availableRegions.get(norm);
    if (canonical) action.region = canonical;
  }

  if (raw.category === 'all') {
    action.category = 'all';
  } else if (typeof raw.category === 'string' && raw.category.trim()) {
    const cat = raw.category.trim().toLowerCase();
    if (availableCategories.has(cat)) action.category = cat;
  }

  if (raw.status === 'all') {
    action.status = 'all';
  } else if (typeof raw.status === 'string' && VALID_STATUSES.includes(raw.status as VisibleGapState)) {
    action.status = raw.status as VisibleGapState;
  }

  if (raw.sortMode === 'sitelinks' || raw.sortMode === 'alpha') {
    action.sortMode = raw.sortMode;
  }

  if (typeof raw.searchQuery === 'string') {
    action.searchQuery = raw.searchQuery.trim().slice(0, 80);
  }

  if (typeof raw.focusQid === 'string' && /^Q\d+$/i.test(raw.focusQid.trim())) {
    const qid = raw.focusQid.trim().toUpperCase();
    if (items.some((it) => it.qid === qid)) {
      action.focusQid = qid;
      delete action.region;
      delete action.zone;
    }
  }

  return Object.keys(action).length > 0 ? action : undefined;
}

function smartAnalyticalFallback(
  prompt: string,
  items: readonly GapItem[],
  activeLang: Lang,
  availableRegions: Map<string, string>,
  availableCategories: Set<string>,
): CopilotChatResponse {
  const q = prompt.toLowerCase();
  const ctx = buildLiveAtlasContext(items, prompt);

  let targetLang: Lang = activeLang;
  if (/\b(hausa|ha\b)\b/.test(q)) targetLang = 'ha';
  else if (/\b(yoruba|yorùbá|yo\b)\b/.test(q)) targetLang = 'yo';
  else if (/\b(igbo|ig\b)\b/.test(q)) targetLang = 'ig';
  else if (/\b(pidgin|pcm\b)\b/.test(q)) targetLang = 'pcm';

  const topDirect = ctx.matchedItems[0];
  if (
    topDirect &&
    /\b(zoom|show|find|inspect|open|where|about|info|view|locate|fly|tell)\b/.test(q)
  ) {
    const openEditions = LANGS.filter((l) => topDirect.state[l] === 'open')
      .map((l) => LANG_NAMES[l])
      .join(', ');

    return {
      source: 'fallback',
      action: { focusQid: topDirect.qid },
      answer: `Zooming in on ${topDirect.label} (${topDirect.qid}) in ${topDirect.region} (${topDirect.sitelinks} sitelinks). ${
        openEditions
          ? `Currently missing in ${openEditions}.`
          : 'Already covered across all four Nigerian Wikipedia editions.'
      }`,
    };
  }

  if (
    /\b(compare|lowest|highest|most|least|coverage|how many|stats|statistics|summary)\b/.test(q) &&
    !/\b(show|filter|zoom|fly|find|list)\b/.test(q)
  ) {
    const ranked = [...LANGS]
      .map((l) => ({ lang: l, ...ctx.editionStats[l] }))
      .sort((a, b) => b.open - a.open);

    const topState = ctx.topStatesByOpen[targetLang][0];
    const breakdown = ranked
      .map(
        (r) =>
          `${LANG_NAMES[r.lang]} (${r.lang.toUpperCase()}): ${r.open} open (${r.coveragePct}% covered)`,
      )
      .join(' · ');

    return {
      source: 'fallback',
      answer: `Across ${ctx.totalEntities} tracked Nigerian entities: ${breakdown}. For ${LANG_NAMES[targetLang]}, ${
        topState
          ? `${topState.state} has the highest open gap count (${topState.open}).`
          : 'coverage is balanced across states.'
      }`,
    };
  }

  const action: CopilotMapAction = {};
  const parts: string[] = [];

  if (targetLang !== activeLang || /\b(hausa|yoruba|yorùbá|igbo|pidgin)\b/.test(q)) {
    action.lang = targetLang;
    parts.push(`${LANG_NAMES[targetLang]} (${targetLang.toUpperCase()})`);
  }

  if (/\b(open|missing|gap|gaps|giɓi|àlàfo|oghere|babu)\b/.test(q)) {
    action.status = 'open';
    parts.push('open gaps');
  } else if (/\b(closed|covered|filled|an rufe|parí|emechiri)\b/.test(q)) {
    action.status = 'closed';
    parts.push('closed gaps');
  }

  for (const [key, canonical] of availableRegions.entries()) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(q)) {
      action.region = canonical;
      action.zone = 'all';
      parts.push(`in ${canonical}`);
      break;
    }
  }

  if (!action.region) {
    const zoneRules: Array<[RegExp, GeopoliticalZoneCode, string]> = [
      [/\b(north[\s-]?west|nw|arewa maso yamma)\b/, 'NW', 'North West'],
      [/\b(north[\s-]?east|ne|arewa maso gabas)\b/, 'NE', 'North East'],
      [/\b(north[\s-]?central|nc|middle belt|arewa ta tsakiya)\b/, 'NC', 'North Central'],
      [/\b(south[\s-]?west|sw)\b/, 'SW', 'South West'],
      [/\b(south[\s-]?east|se)\b/, 'SE', 'South East'],
      [/\b(south[\s-]?south|ss|niger delta)\b/, 'SS', 'South South'],
    ];
    for (const [pattern, code, label] of zoneRules) {
      if (pattern.test(q)) {
        action.zone = code;
        parts.push(`in ${label}`);
        break;
      }
    }
  }

  const categoryAliases: Array<[RegExp, string]> = [
    [/\b(hospitals?|clinics?|medical|asibiti|asibitoci|ilé ìwòsàn|ụlọ ọgwụ)\b/, 'hospital'],
    [/\b(universit(?:y|ies)|colleges?|polytechnics?|jami'a|jami'o'i|fáṣítì)\b/, 'university'],
    [/\b(schools?|secondary|primary|makaranta|makarantu|ilé ẹ̀kọ́|ụlọ akwụkwọ)\b/, 'school'],
    [/\b(landmarks?|monuments?|historic)\b/, 'landmark'],
    [/\b(airports?|filin jirgi)\b/, 'airport'],
    [/\b(stadiums?|stadia)\b/, 'stadium'],
    [/\b(museums?)\b/, 'museum'],
    [/\b(rivers?|kogi)\b/, 'river'],
    [/\b(markets?|kasuwa|ọjà|ahịa)\b/, 'market'],
  ];

  for (const [pattern, targetCat] of categoryAliases) {
    if (pattern.test(q)) {
      const matched = Array.from(availableCategories).find((c) => c.includes(targetCat));
      if (matched) {
        action.category = matched;
        parts.push(`${matched}s`);
        break;
      }
    }
  }

  if (parts.length > 0) {
    return {
      source: 'fallback',
      action,
      answer: `Showing ${parts.join(' ')} on the map.`,
    };
  }

  const topItem = ctx.notableOpenItems.find((it) => it.openIn.includes(targetLang));
  return {
    source: 'fallback',
    ...(topItem ? { action: { lang: targetLang, focusQid: topItem.qid } } : {}),
    answer: topItem
      ? `There are ${ctx.editionStats[targetLang].open} open gaps in ${LANG_NAMES[targetLang]}. Highlighting "${topItem.label}" (${topItem.qid}, ${topItem.region})—one of the highest-notability missing topics with ${topItem.sitelinks} Wikipedia sitelinks.`
      : `Tracking ${ctx.totalEntities} entities across Hausa, Yorùbá, Igbo, and Nigerian Pidgin. Ask about any state, place, or language coverage.`,
  };
}

export function registerCopilotRoute(app: Express): void {
  app.post('/api/copilot', async (req, res) => {
    ensureEnvLoaded();

    const body = (req.body ?? {}) as Record<string, unknown>;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const activeLang: Lang =
      typeof body.activeLang === 'string' && LANGS.includes(body.activeLang as Lang)
        ? (body.activeLang as Lang)
        : 'ha';
    const selectedRegion = typeof body.selectedRegion === 'string' ? body.selectedRegion : null;
    const history: ChatTurn[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (m): m is ChatTurn =>
              Boolean(m) &&
              typeof m === 'object' &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.content === 'string',
          )
          .slice(-6)
      : [];

    if (!prompt || prompt.length > 500) {
      res.status(400).json({ error: 'Provide a prompt between 1 and 500 characters.' });
      return;
    }

    const items = gapStore.getSnapshot();
    const availableRegions = new Map<string, string>();
    const availableCategories = new Set<string>();

    for (const key of Object.keys(STATE_TO_ZONE)) {
      availableRegions.set(
        key,
        key === 'fct' || key === 'abuja'
          ? 'FCT'
          : key.replace(/\b\w/g, (c) => c.toUpperCase()),
      );
    }

    for (const item of items) {
      if (item.region) {
        const clean = item.region.trim();
        availableRegions.set(clean.toLowerCase().replace(/\s+state$/, ''), clean);
      }
      if (item.category) {
        availableCategories.add(item.category.trim().toLowerCase());
      }
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openAiKey = (process.env.OPENAI_API_KEY ?? process.env.GROQ_API_KEY)?.trim();

    if (!geminiKey && !openAiKey) {
      res.json({
        ...smartAnalyticalFallback(prompt, items, activeLang, availableRegions, availableCategories),
        fallbackReason: 'missing_api_key',
      } satisfies CopilotChatResponse);
      return;
    }

    const liveContext = buildLiveAtlasContext(items, prompt);

    const systemPrompt = [
      'You are "Ask the Atlas", the AI cartographic & Wikimedia intelligence assistant embedded on WikiNaija Atlas (GapMap).',
      'You help users explore Nigerian Wikipedia knowledge gaps across Hausa (ha), Yorùbá (yo), Igbo (ig), and Nigerian Pidgin (pcm).',
      '',
      'CRITICAL RULES:',
      '1. ALWAYS reply in the EXACT SAME LANGUAGE as the user’s latest message (English, Hausa, Yorùbá, Igbo, Nigerian Pidgin, French, etc.).',
      '2. Answer any analytical, comparative, state, or entity question using ONLY the verified LIVE_ATLAS_DATA below. Never invent numbers, coordinates, or QIDs.',
      '3. Keep "answer" sharp, helpful, and concise (2–4 sentences max, citing exact numbers, states, or QIDs).',
      '4. Include an "action" object whenever the user asks to zoom in, view a state/zone, filter pins, switch Wikipedia edition, or inspect/learn about a specific place or entity.',
      '5. When the user asks about a specific place or entity (found in LIVE_ATLAS_DATA.matchedItems or notableOpenItems), set "focusQid" to its exact QID and omit "region"/"zone" so the map flies straight to that pin and opens its Monograph Card.',
      '',
      'OUTPUT STRICT JSON ONLY with this schema:',
      '{',
      '  "answer": "string (required, in user language)",',
      '  "action": {',
      '    "lang": "ha" | "yo" | "ig" | "pcm" (optional),',
      '    "region": "exact Nigerian state name or FCT, or null to clear" (optional),',
      '    "zone": "NC" | "NE" | "NW" | "SE" | "SS" | "SW" | "all" (optional),',
      '    "category": "exact category from LIVE_ATLAS_DATA.categories or all" (optional),',
      '    "status": "open" | "closed" | "confirmed" | "removed" | "all" (optional),',
      '    "sortMode": "sitelinks" | "alpha" (optional),',
      '    "searchQuery": "specific entity keyword only when needed, else empty string" (optional),',
      '    "focusQid": "exact QID from LIVE_ATLAS_DATA.matchedItems or notableOpenItems when user asks to inspect, zoom to, or learn about a specific place/entity" (optional)',
      '  }',
      '}',
      '',
      `CURRENT_UI_STATE: activeEdition=${activeLang}, selectedState=${selectedRegion ?? 'none'}`,
      `LIVE_ATLAS_DATA: ${JSON.stringify(liveContext)}`,
    ].join('\n');

    let lastFailureReason = 'unknown';

    if (geminiKey) {
      const contents = [
        ...history.map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content }],
        })),
        { role: 'user', parts: [{ text: prompt }] },
      ];

      const GEMINI_MODELS: ReadonlyArray<{ model: string; disableThinking: boolean }> = [
        { model: 'gemini-2.5-flash', disableThinking: true },
        { model: 'gemini-2.5-flash-lite', disableThinking: true },
        { model: 'gemini-3-flash-preview', disableThinking: false },
      ];

      for (const candidate of GEMINI_MODELS) {
        try {
          const generationConfig: Record<string, unknown> = {
            temperature: 0.2,
            maxOutputTokens: 1024,
            responseMimeType: 'application/json',
          };

          if (candidate.disableThinking) {
            generationConfig.thinkingConfig = { thinkingBudget: 0 };
          }

          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${candidate.model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents,
                generationConfig,
              }),
              signal: AbortSignal.timeout(15_000),
            },
          );

          if (!response.ok) {
            const errText = await response.text().catch(() => '');
            lastFailureReason = `${candidate.model}_http_${response.status}`;
            console.warn(
              `[copilot] ${candidate.model} HTTP ${response.status}:`,
              errText.slice(0, 240),
            );
            continue;
          }

          const payload = (await response.json()) as {
            candidates?: Array<{
              finishReason?: string;
              content?: { parts?: Array<{ text?: string; thought?: boolean }> };
            }>;
          };

          const parts = payload.candidates?.[0]?.content?.parts ?? [];
          const rawText = parts.find((p) => !p.thought && typeof p.text === 'string')?.text ?? '';
          const cleanedJson = rawText
            .trim()
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/, '');

          if (!cleanedJson) {
            lastFailureReason = `${candidate.model}_empty_${payload.candidates?.[0]?.finishReason ?? 'unknown'}`;
            console.warn(`[copilot] ${candidate.model} empty output:`, lastFailureReason);
            continue;
          }

          const parsed = JSON.parse(cleanedJson) as { answer?: unknown; action?: unknown };
          if (typeof parsed.answer !== 'string' || !parsed.answer.trim()) {
            lastFailureReason = `${candidate.model}_missing_answer`;
            continue;
          }

          const action = sanitizeAction(parsed.action, items, availableRegions, availableCategories);
          res.json({
            answer: parsed.answer.trim(),
            ...(action ? { action } : {}),
            source: 'llm',
            model: candidate.model,
          } satisfies CopilotChatResponse);
          return;
        } catch (err) {
          lastFailureReason =
            err instanceof Error ? `${candidate.model}_${err.name}` : `${candidate.model}_error`;
          console.warn(`[copilot] ${candidate.model} error:`, err);
        }
      }
    } else if (openAiKey) {
      try {
        const baseUrl = (process.env.AI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
        const model = process.env.AI_MODEL ?? 'gpt-4o-mini';

        const response = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemPrompt },
              ...history,
              { role: 'user', content: prompt },
            ],
          }),
          signal: AbortSignal.timeout(15_000),
        });

        if (response.ok) {
          const data = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const rawText = data.choices?.[0]?.message?.content ?? '{}';
          const parsed = JSON.parse(rawText) as { answer?: unknown; action?: unknown };

          if (typeof parsed.answer === 'string' && parsed.answer.trim()) {
            const action = sanitizeAction(
              parsed.action,
              items,
              availableRegions,
              availableCategories,
            );
            res.json({
              answer: parsed.answer.trim(),
              ...(action ? { action } : {}),
              source: 'llm',
              model,
            } satisfies CopilotChatResponse);
            return;
          }
          lastFailureReason = 'openai_missing_answer';
        } else {
          lastFailureReason = `openai_http_${response.status}`;
        }
      } catch (err) {
        lastFailureReason = err instanceof Error ? `openai_${err.name}` : 'openai_error';
      }
    }

    res.json({
      ...smartAnalyticalFallback(prompt, items, activeLang, availableRegions, availableCategories),
      fallbackReason: lastFailureReason,
    } satisfies CopilotChatResponse);
  });
}