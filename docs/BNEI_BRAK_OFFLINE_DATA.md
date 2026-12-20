# Bnei Brak — Offline 3D Data Pipeline

## Goal
Prepare a local source-data package for the Bnei Brak Three.js module in avtsye/3D. The acquisition step runs online once; the viewer must use local files only afterward.

## Windows setup
Python 3.10+ is required for the one-time downloader only. The script uses the Python standard library and needs no pip packages.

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
