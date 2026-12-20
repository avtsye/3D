# Bnei Brak — Offline 3D Data Pipeline

## Goal
Prepare a local source-data package for the Bnei Brak Three.js module in avtsye/3D. The acquisition step runs online once; the viewer must use local files only afterward.

## Windows setup
Python 3.10+ is required for the one-time downloader only. Install its small set of TLS support packages first. On Windows, `truststore` uses the native Windows certificate store while preserving normal certificate verification.

From the repository root, while online:

    py scripts\download_bnei_brak.py

Feature-only first pass:

    py scripts\download_bnei_brak.py --skip-tiles

Skip planning data:

    py scripts\download_bnei_brak.py --skip-planning

Choose another output folder:

    py scripts\download_bnei_brak.py --output D:\Bnei-Brak-Offline

## Sources
- Parcels: national FeatureServer, filtered by LOCALITY_N = 'בני ברק'.
- Neighborhoods: the map's neighborhoods FeatureServer.
- House numbers: the map's HouseNumbers FeatureServer.
- Land use: PlanningPublic/Xplan/MapServer/1.
- Drone orthomosaic: YarkonBneiBrak_Flight1_Orthomosaic MapServer.
- 2019 aerial image: Ortho2019BneyBrak MapServer.
- Buildings: Buildings VectorTileServer.

The inspected parcel layer advertises pagination, GeoJSON query output, a 2,000-record response limit, and hasZ=false. The downloader first obtains object IDs and then downloads features in bounded batches. The extent for the other vector layers is derived from Bnei Brak parcel records in EPSG:2039. The downloader separately asks the parcel service for the same extent projected to Web Mercator (EPSG:3857), which is used for tile-package export.

## Tile export policy
Raster and vector tile packages are requested only through the official ArcGIS REST exportTiles operation. The script does not crawl tile/{z}/{y}/{x} URLs. If a service has disabled export, the failure is recorded in manifest.json; obtain an export-enabled package from the service owner rather than bypassing that restriction.

## Output
    data/bnei-brak/
      manifest.json
      ATTRIBUTION.txt
      vectors/
        parcels.geojson
        neighborhoods.geojson
        house_numbers.geojson
        planning-landuse.geojson
      tiles/
        drone-orthomosaic.tpkx
        aerial-2019.tpkx
        buildings.vtpk
      styles/
        buildings-root.json

Files for failed layers are omitted; status and reason are recorded in the manifest.

## Known limitations and next implementation stage
1. The parcel-derived city extent is a bounding rectangle and may include a small amount of area outside the municipal boundary. Clip final layers to an authoritative municipal polygon before claiming exact municipal coverage.
2. TPKX and VTPK are ArcGIS tile packages, not Three.js meshes. A local conversion stage is still needed: decode vector tiles into building polygons, extrude meshes, and convert the orthomosaic into local texture tiles or a georeferenced raster.
3. The supplied map does not include a terrain/elevation layer. The inspected parcel service has no Z values. Building heights and terrain elevations must not be invented; use an additional permitted elevation source or mark any estimated values clearly.
4. The script requests all advertised tile levels. A service's maximum export tile count can still prevent a city-wide highest-detail package; the failure is recorded instead of silently lowering resolution.
5. Keep source attribution and terms. Redistribution is subject to each service owner's terms.
6. The final viewer must load only files under the local data package and must pass a disconnected-network test.


## Building footprints and the Three.js module

The downloader also queries OpenStreetMap building ways inside the parcel-derived city bounding rectangle and writes `vectors/buildings-osm.geojson`. The module `modules/bnei-brak.js` reads that local file and extrudes building footprints into a combined Three.js mesh. It reads explicit `height` tags first, then `building:levels`; when neither is available it uses a clearly counted 8 m illustrative fallback. The viewer reports how many buildings used estimated heights.

The OSM query currently retains closed building ways. Multipolygon building relations are counted in the manifest as omitted and are not yet reconstructed. The bounding rectangle is not a legal municipal boundary and may include nearby buildings outside the city; a later clipping step against an authoritative municipal boundary is needed for exact city coverage. Building height fallbacks are illustrative, not survey data.

The module is registered as built-in module 004 in the atlas. It reads only `./data/bnei-brak/vectors/buildings-osm.geojson` at runtime. No map API or CDN is called by the viewer. After the download, place the generated `data/bnei-brak` folder at the repository's `data/bnei-brak` path and launch with `start-local.bat`.


## TLS certificate validation on Windows
The downloader prefers Python's `truststore` package, which uses the Windows native certificate store. This supports trusted root certificates installed by Windows or an organization-managed HTTPS proxy. If a certificate error remains, verify that Windows itself trusts the network's certificate chain; do not disable certificate verification or install an untrusted certificate.
