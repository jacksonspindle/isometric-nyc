/// <reference types="vite/client" />

import * as L from 'leaflet';

declare global {
  const L: typeof L;
}
