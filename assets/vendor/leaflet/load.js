// Local copy of Leaflet 1.9.4 (BSD-2-Clause, see LICENSE), used only when the CDN copy can't load.
import * as L from './src/Leaflet.js';
window.L = L;
window.dispatchEvent(new Event('leaflet-ready'));
