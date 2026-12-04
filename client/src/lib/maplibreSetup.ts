import { setWorkerUrl } from 'maplibre-gl';
// MapLibre 6 keeps its worker in a separate file. When Vite bundles everything
// into one script, MapLibre can no longer find that file by itself, so we give
// Vite the file as a URL and tell MapLibre where it is.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

setWorkerUrl(workerUrl);
