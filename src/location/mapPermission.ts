// Use the renderer's ESM entry. Requiring MapLibre directly also loads its
// CommonJS build and registers the same native views twice on Android.
import { LocationManager } from '@maplibre/maplibre-react-native';

export function requestMapPermission() {
  return LocationManager.requestPermissions();
}
