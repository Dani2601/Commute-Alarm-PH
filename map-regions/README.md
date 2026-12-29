# ParaPo map data

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). This notice applies to the derived databases in this directory and [the included overview](../src/maps/manila.json).

The [build script](../scripts/build-maps.mjs) rounds coordinates, simplifies lines, groups selected features, drops original identifiers and tags, and groups street detail by overlapping neighborhood bounds. The extracts include the upstream timestamp. Coverage is approximate. OSM way bounds can cross region edges. This is a map for orientation, not a routing database.

These bounded queries were used for a one-time development extract through [Overpass](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html). Users download the resulting static files only. Do not use a public Overpass instance as the app backend or scrape public tiles.

## Overview

```text
[out:json][timeout:60][bbox:14.50,120.94,14.70,121.11];
(
  way[highway~"^(motorway|trunk|primary|secondary|tertiary)(_link)?$"];
  way[railway~"^(rail|light_rail)$"];
  way[waterway~"^(river|canal)$"];
  way[leisure=park];
  way[natural~"^(coastline|water)$"];
);
out geom;
```

## Street detail

```text
[out:json][timeout:100];
way[highway~"^(residential|living_street|unclassified|pedestrian|service)$"](14.51,120.96,14.68,121.09);
out geom qt;
```
