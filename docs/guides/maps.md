# Offline maps

ParaPo uses MapLibre Native on Android and iOS. The app includes a vector overview of the sample Metro Manila destinations. Its coverage is limited to the area around the catalog. It contains selected major roads, rail lines, parks and water features. Street names, turn-by-turn directions and complete city coverage are outside this dataset.

## Try it

1. Run `npm ci`, install iOS pods with `cd ios && pod install && cd ..` and restart Metro with `npm start`. Rebuild the native app using `npm run android` or `npm run ios`.
2. Choose **Set commute alarm** and **Pick on map**. Tap a pin or its matching button, then **Use destination**. The selection does not start GPS.
3. Change the radius. The dashed ring represents the selected distance in meters. A live trip uses the latest valid GPS reading for the blue dot. The dotted line shows straight-line distance. Preview uses a simulated illustration.
4. In **Settings → Offline maps**, download a neighborhood for additional local streets. Return to the map and zoom in. Detail appears from zoom 12. Verify that the streets survive an app restart without connectivity. Delete a region and confirm that the overview, destinations and trip history remain available.
5. Test GPS independently with the [location guide](location.md). Start a trip with no downloaded regions. Simulate entering the radius while backgrounded. Also test denied network access and an interrupted download.

## Resources and storage

The app uses an inline style with local GeoJSON and native annotations. It requests no remote basemap, glyphs, sprites or public tiles. Monitoring does not depend on rendering, downloads or a map API. GPS readings stay in the existing live monitor. Map requests contain a fixed region identifier, never a GPS coordinate.

The version 3 SQLite migration adds `map_regions`. Each row stores the region ID, UTF-8 byte count, save time and street geometry in one atomic write. Only a successful, validated download replaces a row. Malformed regions are skipped when drawing. Deletion removes the row, although SQLite may reuse the allocated space later.

Development builds request the versioned files from the Metro host that served the JS bundle. Restart Metro after changing its middleware. A release build uses `https://raw.githubusercontent.com/Dani2601/Commute-Alarm-PH/main/map-regions/v1/` for user-initiated downloads. The files must be publicly readable there before release. Keep v1 files immutable for installed clients. For a new dataset publish a new directory and update the app catalog, versioned URLs and validation together. Only the overview and catalog are imported by the app.

## Data notice and regeneration

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived overview and neighborhood datasets are offered under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The local attribution link is displayed with each geographic map. Source data and modification details are in the [region notice](../../map-regions/README.md). MapLibre React Native and MapLibre Native retain their respective licenses.

The developer script consumes existing JSON extracts. It makes no network requests. Run it from the repository root with the two Overpass JSON files in this order.

```sh
node scripts/build-maps.mjs overview.json detail.json
npm run test:ci
```

Inspect changes to the bounds, sizes, date and number of lines before release. The script writes `src/maps/manila.json` with a serialized GeoJSON string to keep coordinate arrays out of the JavaScript transform, `src/maps/catalog.json` and the five optional GeoJSON files.
