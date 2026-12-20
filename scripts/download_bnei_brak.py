#!/usr/bin/env python3
"""One-time ArcGIS downloader for Bnei Brak offline 3D data.

Uses documented ArcGIS REST query and exportTiles operations only. It does not
crawl tile URLs directly. Run online once; the output is intended for offline use.
"""
from __future__ import annotations
import argparse, json, ssl, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = ROOT / "data" / "bnei-brak"
WKID = 2039
SOURCES = {
    "parcels": ("https://services8.arcgis.com/JcXY3lLZni6BK4El/arcgis/rest/services/חלקות/FeatureServer/0", "LOCALITY_N = 'בני ברק'"),
    "neighborhoods": ("https://services.arcgis.com/b6zSqPB0TQc3mBgU/arcgis/rest/services/שכונות/FeatureServer/0", "1=1"),
    "house_numbers": ("https://services.arcgis.com/b6zSqPB0TQc3mBgU/arcgis/rest/services/HouseNumbers/FeatureServer/0", "1=1"),
    "planning_landuse": ("https://ags.iplan.gov.il/arcgisiplan/rest/services/PlanningPublic/Xplan/MapServer/1", "1=1"),
}
TILES = {
    "drone_orthomosaic": ("https://tiles.arcgis.com/tiles/b6zSqPB0TQc3mBgU/arcgis/rest/services/YarkonBneiBrak_Flight1_Orthomosaic/MapServer", "drone-orthomosaic.tpkx", "map"),
    "aerial_2019": ("https://tiles.arcgis.com/tiles/b6zSqPB0TQc3mBgU/arcgis/rest/services/Ortho2019BneyBrak/MapServer", "aerial-2019.tpkx", "map"),
    "buildings_vector_tiles": ("https://tiles.arcgis.com/tiles/b6zSqPB0TQc3mBgU/arcgis/rest/services/Buildings/VectorTileServer", "buildings.vtpk", "vector"),
}
STYLE_URL = "https://tiles.arcgis.com/tiles/b6zSqPB0TQc3mBgU/arcgis/rest/services/Buildings/VectorTileServer/resources/styles/root.json"
OVERPASS_URL = "https://overpass-api.de/api/interpreter"
UA = "ArchitecturalAtlas-BneiBrak-Offline/1.0"


def tls_context() -> ssl.SSLContext:
    """Use the operating system trust store with normal certificate verification."""
    try:
        import truststore  # type: ignore[import-not-found]
    except ImportError:
        # Fallback for environments where dependencies were not installed yet.
        try:
            import certifi  # type: ignore[import-not-found]
            context = ssl.create_default_context()
            context.load_verify_locations(cafile=certifi.where())
            return context
        except ImportError:
            return ssl.create_default_context()
    return truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)


TLS_CONTEXT = tls_context()


def open_url(request: urllib.request.Request, timeout: int):
    """Open HTTPS with certificate verification and a shared trusted CA bundle."""
    try:
        return urllib.request.urlopen(request, timeout=timeout, context=TLS_CONTEXT)
    except urllib.error.URLError as exc:
        reason = getattr(exc, "reason", None)
        if isinstance(reason, ssl.SSLCertVerificationError):
            raise RuntimeError(
                "HTTPS certificate verification failed. Install/update the downloader "
                "requirements with: py -m pip install -r requirements-bnei-brak.txt. "
                "If you are behind a managed proxy, ask the administrator for its trusted "
                "CA certificate; do not disable certificate verification."
            ) from exc
        raise

def normalize_url(url: str) -> str:
    parts = urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, urllib.parse.quote(parts.path, safe="/:@"), parts.query, parts.fragment))

def api(url: str, params: dict[str, Any] | None = None, timeout: int = 90) -> dict[str, Any]:
    url = normalize_url(url)
    values = {"f": "json", **(params or {})}
    body = urllib.parse.urlencode(values).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"User-Agent": UA}, method="POST")
    try:
        with open_url(req, timeout) as r:
            result = json.loads(r.read().decode("utf-8-sig"))
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"HTTP {e.code}: {e.read().decode('utf-8','replace')[:500]}") from e
    except urllib.error.URLError as e:
        raise RuntimeError(f"Network error: {e}") from e
    if result.get("error"):
        e = result["error"]
        raise RuntimeError(f"ArcGIS {e.get('code')}: {e.get('message')} {e.get('details', [])}")
    return result

def save_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

def download(url: str, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".part")
    req = urllib.request.Request(normalize_url(url), headers={"User-Agent": UA})
    try:
        with open_url(req, 240) as r, temp.open("wb") as f:
            while True:
                chunk = r.read(1024 * 1024)
                if not chunk: break
                f.write(chunk)
        temp.replace(path)
    except Exception:
        temp.unlink(missing_ok=True)
        raise

def get_features(url: str, where: str, bbox: list[float] | None = None) -> dict[str, Any]:
    meta = api(url)
    oid = meta.get("objectIdField") or meta.get("objectIdFieldName")
    if not oid: raise RuntimeError("Layer metadata does not expose an object ID field.")
    qurl = url.rstrip("/") + "/query"
    p: dict[str, Any] = {"where": where, "returnIdsOnly": "true", "returnGeometry": "false"}
    if bbox:
        p.update({
            "geometry": json.dumps({"xmin":bbox[0],"ymin":bbox[1],"xmax":bbox[2],"ymax":bbox[3],"spatialReference":{"wkid":WKID}}),
            "geometryType": "esriGeometryEnvelope", "inSR": WKID, "spatialRel": "esriSpatialRelIntersects"
        })
    ids = sorted(api(qurl, p).get("objectIds") or [])
    print(f"    {len(ids):,} features identified")
    size = max(1, min(int(meta.get("maxRecordCount", 1000)), 1500))
    features: list[dict[str, Any]] = []
    for i in range(0, len(ids), size):
        batch = ids[i:i+size]
        result = api(qurl, {"objectIds": ",".join(map(str,batch)), "outFields":"*", "returnGeometry":"true", "outSR":WKID, "f":"geojson"})
        features.extend(result.get("features") or [])
        print(f"    {len(features):,}/{len(ids):,}", end="\r", flush=True)
    if ids: print()
    return {"type":"FeatureCollection","name":url.rsplit("/",1)[-1],
            "atlasSpatialReference":{"wkid":WKID,"name":"Israel TM Grid"},"features":features}

def bounds(collection: dict[str, Any]) -> list[float]:
    xs: list[float] = []; ys: list[float] = []
    def walk(v: Any) -> None:
        if isinstance(v, (list,tuple)):
            if len(v)>=2 and isinstance(v[0],(int,float)) and isinstance(v[1],(int,float)):
                xs.append(float(v[0])); ys.append(float(v[1]))
            else:
                for x in v: walk(x)
    for f in collection.get("features", []):
        walk((f.get("geometry") or {}).get("coordinates", []))
    if not xs: raise RuntimeError("No parcel geometries found; cannot determine city extent.")
    return [min(xs),min(ys),max(xs),max(ys)]

def export_tiles(name: str, cfg: tuple[str,str,str], bbox_3857: list[float], out: Path) -> dict[str, Any]:
    url, filename, kind = cfg
    meta = api(url)
    lods = (meta.get("tileInfo") or {}).get("lods") or []
    levels = sorted({int(x["level"]) for x in lods if "level" in x})
    if not levels: raise RuntimeError("Service has no advertised tile levels.")
    extent = json.dumps({"xmin":bbox_3857[0],"ymin":bbox_3857[1],"xmax":bbox_3857[2],"ymax":bbox_3857[3],"spatialReference":{"wkid":3857}},separators=(",",":"))
    if kind == "vector":
        params = {"exportExtent":extent,"levels":f"{levels[0]}-{levels[-1]}","f":"json"}
    else:
        params = {"tilePackage":"true","exportExtent":extent,"exportBy":"LevelID","levels":f"{levels[0]}-{levels[-1]}","f":"json","storageFormatType":"esriMapCacheStorageModeCompactV2"}
    job = api(url.rstrip("/") + "/exportTiles", params, timeout=120)
    job_id = job.get("jobId")
    if not job_id: raise RuntimeError(f"exportTiles did not return a job ID: {job}")
    status_url = url.rstrip("/") + "/jobs/" + urllib.parse.quote(job_id)
    deadline = time.time() + 90*60
    while time.time() < deadline:
        state = api(status_url)
        status = state.get("jobStatus") or state.get("status","")
        print(f"    {name}: {status}")
        if status in ("esriJobFailed","esriJobCancelled","failed","cancelled"):
            raise RuntimeError(str(state.get("messages") or state))
        if status in ("esriJobSucceeded","succeeded","success"):
            urls = (state.get("output") or {}).get("outputUrl") or state.get("outputUrl") or []
            if isinstance(urls, str): urls = [urls]
            if not urls:
                results = state.get("results") or {}
                result_entry = results.get("out_service_url") or results.get("outServiceUrl")
                if result_entry:
                    param = result_entry.get("paramUrl", "results/out_service_url")
                    result = api(status_url + "/" + param)
                    value = result.get("value") or {}
                    if value.get("url"): urls = [value["url"]]
            if not urls: raise RuntimeError("Export completed but no package URL was returned. Job status: " + json.dumps(state, ensure_ascii=False)[:900])
            target = out / "tiles" / filename
            download(urls[0], target)
            return {"status":"downloaded","file":str(target.relative_to(ROOT)),"levels":params["levels"],"service":url,"bytes":target.stat().st_size}
        time.sleep(8)
    raise TimeoutError(f"Tile export job timed out: {job_id}")


def download_osm_buildings(bbox_wgs84: list[float], out: Path) -> dict[str, Any]:
    """Download OSM building footprints as GeoJSON for offline extrusion.

    Heights are retained as source tags; the Three.js viewer may use levels or
    an explicitly documented fallback where height tags are absent.
    """
    south, west, north, east = bbox_wgs84[1], bbox_wgs84[0], bbox_wgs84[3], bbox_wgs84[2]
    query = (
        '[out:json][timeout:180];('
        f'way["building"]({south},{west},{north},{east});'
        f'relation["building"]({south},{west},{north},{east});'
        ');out body geom;'
    )
    req = urllib.request.Request(
        OVERPASS_URL, data=urllib.parse.urlencode({"data": query}).encode("utf-8"),
        headers={"User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    try:
        with open_url(req, 240) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except Exception as exc:
        raise RuntimeError(f"OSM Overpass building download failed: {exc}") from exc

    features = []
    for element in payload.get("elements", []):
        tags = element.get("tags") or {}
        geometry = element.get("geometry") or []
        if element.get("type") != "way" or len(geometry) < 4:
            # Multipolygon relations need ring assembly; leave them out rather
            # than creating malformed or misleading geometry.
            continue
        coords = [[p["lon"], p["lat"]] for p in geometry if "lon" in p and "lat" in p]
        if len(coords) < 4:
            continue
        if coords[0] != coords[-1]:
            coords.append(coords[0])
        features.append({
            "type": "Feature",
            "id": f"osm-way-{element['id']}",
            "properties": {"osm_id": element["id"], **tags},
            "geometry": {"type": "Polygon", "coordinates": [coords]},
        })
    collection = {
        "type": "FeatureCollection",
        "name": "osm_building_footprints",
        "crs": {"type": "name", "properties": {"name": "urn:ogc:def:crs:OGC:1.3:CRS84"}},
        "features": features,
        "source": "© OpenStreetMap contributors",
    }
    path = out / "vectors" / "buildings-osm.geojson"
    save_json(path, collection)
    return {
        "status": "downloaded",
        "file": str(path.relative_to(ROOT)),
        "featureCount": len(features),
        "service": OVERPASS_URL,
        "attribution": "© OpenStreetMap contributors",
        "omittedRelationFeatures": sum(1 for e in payload.get("elements", []) if e.get("type") == "relation"),
    }

def main() -> int:
    parser = argparse.ArgumentParser(description="Download Bnei Brak ArcGIS data for offline 3D.")
    parser.add_argument("--output",type=Path,default=DEFAULT_OUT)
    parser.add_argument("--skip-tiles",action="store_true")
    parser.add_argument("--skip-planning",action="store_true")
    args = parser.parse_args(); out=args.output.resolve(); out.mkdir(parents=True,exist_ok=True)
    manifest: dict[str,Any] = {"title":"Bnei Brak offline 3D data","createdUtc":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),
        "spatialReference":{"wkid":WKID,"name":"Israel TM Grid"},"sources":{},"notes":[
        "This is a one-time online acquisition step; the viewer must load local files only.",
        "TPKX and VTPK are source tile packages, not Three.js meshes. A local conversion stage is still required.",
        "The map has no terrain/elevation layer. The inspected parcel layer has hasZ=false.",
        "Tile packages are requested only through the documented ArcGIS exportTiles operation. Direct tile crawling is not used.",
        "Keep source attribution and terms. Redistribution is subject to each service owner's terms."
    ]}
    print("1/4 Parcels")
    parcels=get_features(SOURCES["parcels"][0],SOURCES["parcels"][1])
    ppath=out/"vectors"/"parcels.geojson"; save_json(ppath,parcels); bbox=bounds(parcels)
    manifest["cityBounds2039"]=bbox
    manifest["sources"]["parcels"]={"status":"downloaded","file":str(ppath.relative_to(ROOT)),"featureCount":len(parcels["features"]),"service":SOURCES["parcels"][0]}
    print("    EPSG:2039 bounds:",bbox)
    # Request a WGS84 extent for OSM building footprints.
    extent_wgs84 = api(SOURCES["parcels"][0].rstrip("/") + "/query", {
        "where":SOURCES["parcels"][1],"returnExtentOnly":"true","returnGeometry":"false","outSR":4326
    }).get("extent")
    if extent_wgs84:
        bbox_wgs84=[extent_wgs84["xmin"],extent_wgs84["ymin"],extent_wgs84["xmax"],extent_wgs84["ymax"]]
        manifest["cityBoundsWgs84"]=bbox_wgs84
        print("    WGS84 bounds:",bbox_wgs84)
        try:
            manifest["sources"]["buildings_osm"]=download_osm_buildings(bbox_wgs84,out)
            print("    OSM building footprints:",manifest["sources"]["buildings_osm"]["featureCount"])
        except Exception as e:
            manifest["sources"]["buildings_osm"]={"status":"unavailable","reason":str(e)}
            print("    WARNING: OSM building footprints",e)
    else:
        manifest["sources"]["buildings_osm"]={"status":"unavailable","reason":"Parcel service did not return WGS84 extent."}
    # Tile caches normally use Web Mercator. Ask the same parcel service to
    # project its selected extent rather than assuming EPSG:2039 is accepted.
    projected = api(SOURCES["parcels"][0].rstrip("/") + "/query", {
        "where":SOURCES["parcels"][1],"returnExtentOnly":"true","returnGeometry":"false","outSR":3857
    }).get("extent")
    if not projected:
        raise RuntimeError("Parcel service did not return a Web Mercator extent for tile export.")
    bbox_3857=[projected["xmin"],projected["ymin"],projected["xmax"],projected["ymax"]]
    manifest["cityBounds3857"]=bbox_3857
    print("    Web Mercator tile bounds:",bbox_3857)
    print("2/4 Neighborhoods and house numbers")
    for name in ("neighborhoods","house_numbers"):
        url,where=SOURCES[name]
        try:
            data=get_features(url,where,bbox); path=out/"vectors"/(name+".geojson"); save_json(path,data)
            manifest["sources"][name]={"status":"downloaded","file":str(path.relative_to(ROOT)),"featureCount":len(data["features"]),"service":url}
        except Exception as e:
            manifest["sources"][name]={"status":"unavailable","reason":str(e)}; print("    WARNING:",name,e)
    print("3/4 Planning layer")
    if not args.skip_planning:
        url,where=SOURCES["planning_landuse"]
        try:
            data=get_features(url,where,bbox); path=out/"vectors"/"planning-landuse.geojson"; save_json(path,data)
            manifest["sources"]["planning_landuse"]={"status":"downloaded","file":str(path.relative_to(ROOT)),"featureCount":len(data["features"]),"service":url}
        except Exception as e:
            manifest["sources"]["planning_landuse"]={"status":"unavailable","reason":str(e)}; print("    WARNING: planning layer",e)
    print("4/4 Tile packages")
    if not args.skip_tiles:
        for name,cfg in TILES.items():
            try: manifest["sources"][name]=export_tiles(name,cfg,bbox_3857,out)
            except Exception as e:
                manifest["sources"][name]={"status":"not_exportable_or_failed","reason":str(e)}; print("    WARNING:",name,e)
        try:
            style=api(STYLE_URL); save_json(out/"styles"/"buildings-root.json",style)
            manifest["sources"]["buildings_style"]={"status":"downloaded","file":str((out/"styles"/"buildings-root.json").relative_to(ROOT))}
        except Exception as e: manifest["sources"]["buildings_style"]={"status":"unavailable","reason":str(e)}
    save_json(out/"manifest.json",manifest)
    (out/"ATTRIBUTION.txt").write_text(
        "ArcGIS services: source service owners retain their respective rights and terms.\\n"
        "OpenStreetMap building footprints: © OpenStreetMap contributors; data available under the Open Database License (ODbL).\\n"
        "Keep source terms with the data. Do not redistribute unless permitted.\\n",encoding="utf-8")
    print("Done. Check manifest.json for skipped or failed layers:",out)
    return 0

if __name__=="__main__":
    try: raise SystemExit(main())
    except KeyboardInterrupt:
        print("Cancelled.",file=sys.stderr); raise SystemExit(130)
