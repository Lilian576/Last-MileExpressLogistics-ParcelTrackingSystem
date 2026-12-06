import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ParcelLocationUpdate } from "../../types/parcel";

// Bản đồ vector (WebGL) từ OpenFreeMap: miễn phí, không cần API key.
// Đổi style: liberty (nhiều màu) | bright | positron (nhạt, hợp giao diện kính mờ)
const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
// Dự phòng: nếu style vector không tải được (mạng/adblock chặn) thì dùng tile raster OSM
const FALLBACK_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: "© OpenStreetMap",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};
// Chỉ chuyển sang bản đồ dự phòng khi style không tải được, hoặc tile lỗi liên tiếp
// chừng này lần mà chưa có tile nào tải được (1-2 ô rớt mạng thoáng qua thì bỏ qua)
const MAX_TILE_ERRORS = 6;
const MOVE_MS = 1000; // thời gian trượt marker giữa 2 lần cập nhật GPS
const TRAIL_MAX = 60; // số điểm giữ lại cho đường đã đi
const TRAIL_SOURCE = "driver-trail";

type Pos = [number, number]; // [lng, lat]

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function createMarkerElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "driver-marker";
  el.innerHTML = '<span class="driver-marker-pulse"></span><span class="driver-marker-dot"></span>';
  return el;
}

export function DriverMap({ location }: { location: ParcelLocationUpdate }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const current = useRef<Pos>([location.longitude, location.latitude]);
  const trail = useRef<Pos[]>([[location.longitude, location.latitude]]);
  const raf = useRef(0);
  const fellBack = useRef(false);
  const styleReady = useRef(false);
  const tileErrors = useRef(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!el.current) return;
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: el.current,
        style: MAP_STYLE,
        center: current.current,
        zoom: 14.5,
        attributionControl: { compact: true },
      });
    } catch {
      // trình duyệt/thiết bị không hỗ trợ WebGL
      setFailed(true);
      return;
    }
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    marker.current = new maplibregl.Marker({ element: createMarkerElement() }).setLngLat(current.current).addTo(m);

    // Vẽ đường đã đi; chạy lại mỗi khi đổi style (kể cả khi chuyển sang style dự phòng)
    m.on("style.load", () => {
      styleReady.current = true;
      if (m.getSource(TRAIL_SOURCE)) return;
      m.addSource(TRAIL_SOURCE, {
        type: "geojson",
        data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: trail.current } },
      });
      m.addLayer({
        id: TRAIL_SOURCE,
        type: "line",
        source: TRAIL_SOURCE,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#e5559f", "line-width": 4, "line-opacity": 0.7 },
      });
    });

    // Có tile tải được -> mạng ổn, xoá bộ đếm lỗi
    m.on("sourcedata", (e) => {
      if (e.tile) tileErrors.current = 0;
    });

    // Đổi sang bản đồ raster khi: (1) style không tải được, hoặc (2) tile lỗi liên tiếp
    m.on("error", () => {
      if (fellBack.current) return;
      if (styleReady.current) {
        tileErrors.current += 1;
        if (tileErrors.current < MAX_TILE_ERRORS) return;
      }
      fellBack.current = true;
      styleReady.current = false;
      m.setStyle(FALLBACK_STYLE);
    });

    map.current = m;
    return () => {
      cancelAnimationFrame(raf.current);
      marker.current?.remove();
      m.remove();
      map.current = null;
      marker.current = null;
    };
  }, []);

  // Mỗi lần có vị trí mới: trượt marker + bản đồ từ vị trí cũ sang vị trí mới
  useEffect(() => {
    const m = map.current;
    const mk = marker.current;
    if (!m || !mk) return;

    const from = current.current;
    const to: Pos = [location.longitude, location.latitude];
    if (from[0] === to[0] && from[1] === to[1]) return;

    cancelAnimationFrame(raf.current);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();

    const finish = () => {
      current.current = to;
      trail.current = [...trail.current, to].slice(-TRAIL_MAX);
      const src = m.getSource(TRAIL_SOURCE) as maplibregl.GeoJSONSource | undefined;
      src?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: trail.current } });
    };

    const step = (now: number) => {
      const t = Math.min((now - start) / MOVE_MS, 1);
      const k = easeInOut(t);
      const pos: Pos = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
      current.current = pos;
      mk.setLngLat(pos);
      m.setCenter(pos);
      if (t < 1) raf.current = requestAnimationFrame(step);
      else finish();
    };

    if (reduce) {
      mk.setLngLat(to);
      m.setCenter(to);
      finish();
    } else {
      raf.current = requestAnimationFrame(step);
    }
  }, [location.latitude, location.longitude]);

  if (failed) {
    return <div className="driver-map driver-map-fallback muted">Thiết bị không hỗ trợ hiển thị bản đồ (WebGL).</div>;
  }
  return <div ref={el} className="driver-map" role="img" aria-label="Bản đồ vị trí tài xế" />;
}
