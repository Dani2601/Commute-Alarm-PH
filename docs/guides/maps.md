# Online maps and offline alarms

ParaPo uses MapLibre Native on Android and iOS. It loads [OpenFreeMap](https://openfreemap.org/quick_start/) Liberty in light mode and Dark in dark mode. No map API key or region download is required. MapLibre may cache recently viewed tiles. Do not depend on cached tiles during offline travel.

## Try it

1. Rebuild the native app and restart Metro. Choose **Set commute alarm → Pick on map**. Search for **Ayala Center Cebu** or zoom in and tap to drop a pin. Check the location before using it. The Philippine browsing frame includes water.
2. **Show my location** requests foreground permission only when tapped. It uses a single in-memory fix with accuracy within 100 m. It leaves the stop unchanged.
3. Use **Save place** to bookmark a pin or **Use destination** to configure the alarm. The ring shows the alarm radius. The dotted line shows straight-line distance. Preview simulates the rider. Live trips use validated GPS readings.
4. Test a fresh launch without connectivity in a release build. Use the destination list and confirm the alarm and arrival controls still work. If the style fails or stalls for 15 seconds, reconnect and tap **Try again**. Some tiles can be missing if connectivity drops after the style has loaded. Test tracking independently with the [location guide](location.md).

## Data and privacy

Map requests go to OpenFreeMap when the map is displayed. The provider receives network information such as the IP address and tile identifiers that reveal the viewed area. The app draws pins, the radius and rider position locally. It sends no search queries, trip records or GPS fixes to a geocoder. SQLite migration 4 removes old downloaded map packs. Bookmarks and trip records remain available.

Map tiles use [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/) and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Keep attribution visible.

The [local search index](../../src/maps/places.json) is a derived database under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It contains place names, representative points, categories and optional area names from the 28 December 2026 [Geofabrik Philippines extract](https://download.geofabrik.de/asia/philippines.html) of OpenStreetMap. It includes localities nationwide and selected streets and landmarks in 22 city-center areas. Coordinates are rounded. A street match is one point along that road. Search coverage differs from the online map. There is no routing or full address lookup.
