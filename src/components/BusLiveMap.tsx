import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  Marker,
  Popup,
  NavigationControl,
  LngLatBounds,
  type GeoJSONSource
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { BusRoute, BusTrip } from '../types';
import { Bus, MapPin, Navigation, Radio } from 'lucide-react';

interface BusLiveMapProps {
  route?: BusRoute;
  trip?: BusTrip;
  allRoutes?: BusRoute[];
  allTrips?: BusTrip[];
  highlightStopId?: string | null;
  heightClass?: string;
}

const DEFAULT_STYLE_URL =
  import.meta.env.VITE_MAPLIBRE_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty';

function canCreateWebGLContext(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl') || canvas.getContext('webgl2'))
    );
  } catch {
    return false;
  }
}

export const BusLiveMap: React.FC<BusLiveMapProps> = ({
  route,
  trip,
  allRoutes,
  allTrips,
  highlightStopId,
  heightClass = 'h-[320px] sm:h-[360px]'
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const lastFittedKeyRef = useRef<string>('');
  const [mapMode, setMapMode] = useState<'maplibre' | 'schematic'>(() =>
    canCreateWebGLContext() ? 'maplibre' : 'schematic'
  );
  const [mapReady, setMapReady] = useState(false);

  const routesToRender = useMemo(() => {
    if (allRoutes && allRoutes.length > 0) return allRoutes;
    return route ? [route] : [];
  }, [allRoutes, route]);

  const activeTripsByBus = useMemo(() => {
    const map = new Map<string, BusTrip>();
    if (allTrips) {
      for (const t of allTrips) {
        const existing = map.get(t.busId);
        if (!existing || t.status === 'in_progress') {
          map.set(t.busId, t);
        }
      }
    }
    if (trip) {
      map.set(trip.busId, trip);
    }
    return map;
  }, [allTrips, trip]);

  const primaryCenter: [number, number] = useMemo(() => {
    if (trip?.lastLng && trip?.lastLat) return [trip.lastLng, trip.lastLat];
    if (route?.stops[0]) return [route.stops[0].lng, route.stops[0].lat];
    return [78.4041, 17.4342]; // Campus Square, Jubilee Hills, Hyderabad
  }, [route, trip]);

  useEffect(() => {
    if (mapMode !== 'maplibre' || !containerRef.current) return;

    let cancelled = false;
    let map: MapLibreMap | null = null;

    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: DEFAULT_STYLE_URL,
        center: primaryCenter,
        zoom: 13.2,
        attributionControl: { compact: true }
      });

      map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

      map.on('load', () => {
        if (!cancelled) setMapReady(true);
      });

      map.on('error', () => {
        if (!cancelled && !mapReady) {
          setMapMode('schematic');
        }
      });

      mapRef.current = map;
    } catch {
      setMapMode('schematic');
    }

    return () => {
      cancelled = true;
      markersRef.current.forEach(m => m.remove());
      markersRef.current = [];
      map?.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [mapMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || mapMode !== 'maplibre') return;

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Draw route lines
    const features = routesToRender
      .filter(r => r.stops.length >= 2)
      .map(r => ({
        type: 'Feature' as const,
        properties: { busId: r.id, busNumber: r.busNumber },
        geometry: {
          type: 'LineString' as const,
          coordinates: r.stops.map(s => [s.lng, s.lat])
        }
      }));

    const sourceId = 'classbridge-bus-routes-src';
    const layerId = 'classbridge-bus-routes-line';
    const geojsonData = { type: 'FeatureCollection' as const, features };

    const existingSource = map.getSource(sourceId) as GeoJSONSource | undefined;
    if (existingSource) {
      existingSource.setData(geojsonData);
    } else {
      map.addSource(sourceId, { type: 'geojson', data: geojsonData });
      map.addLayer({
        id: layerId,
        type: 'line',
        source: sourceId,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#163829',
          'line-width': 3.5,
          'line-opacity': 0.72
        }
      });
    }

    const bounds = new LngLatBounds();
    let hasPoint = false;

    // Add stop markers for single-route mode (avoid overcrowding on fleet map)
    if (route && (!allRoutes || allRoutes.length <= 1)) {
      route.stops.forEach(stop => {
        const isHighlighted = stop.id === highlightStopId;
        const isSchool = stop.stopOrder === route.stops.length;

        const el = document.createElement('div');
        el.className = 'flex items-center justify-center';
        el.style.width = isHighlighted || isSchool ? '28px' : '22px';
        el.style.height = isHighlighted || isSchool ? '28px' : '22px';
        el.style.borderRadius = '9999px';
        el.style.fontSize = '11px';
        el.style.fontWeight = '700';
        el.style.border = '2px solid #FFFFFF';
        el.style.boxShadow = '0 2px 8px rgba(18, 41, 31, 0.28)';
        el.style.backgroundColor = isHighlighted ? '#B45309' : isSchool ? '#12291F' : '#F1ECE3';
        el.style.color = isHighlighted || isSchool ? '#FFFFFF' : '#12291F';
        el.textContent = isSchool ? 'S' : String(stop.stopOrder);

        const marker = new Marker({ element: el })
          .setLngLat([stop.lng, stop.lat])
          .setPopup(
            new Popup({ offset: 14 }).setHTML(
              `<div style="font-family: Inter, sans-serif; font-size: 12px; color: #111915;">
                <strong>${stop.stopOrder}. ${stop.stopName}</strong><br/>
                <span>Pickup: ${stop.pickupTime} • Drop: ${stop.dropTime}</span>
              </div>`
            )
          )
          .addTo(map);
        markersRef.current.push(marker);
        bounds.extend([stop.lng, stop.lat]);
        hasPoint = true;
      });
    }

    // Add live bus vehicle pins
    routesToRender.forEach(r => {
      const t = activeTripsByBus.get(r.id);
      const lat = t?.lastLat ?? r.stops[r.stops.length - 1]?.lat;
      const lng = t?.lastLng ?? r.stops[r.stops.length - 1]?.lng;
      if (lat == null || lng == null) return;

      const isLive = t?.status === 'in_progress';
      const el = document.createElement('div');
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.gap = '4px';
      el.style.padding = '4px 9px';
      el.style.borderRadius = '9999px';
      el.style.fontSize = '11px';
      el.style.fontWeight = '700';
      el.style.fontFamily = 'Inter, sans-serif';
      el.style.border = '2px solid #FFFFFF';
      el.style.boxShadow = '0 4px 12px rgba(18, 41, 31, 0.36)';
      el.style.backgroundColor = isLive ? '#163829' : '#4B5563';
      el.style.color = '#FFFFFF';
      el.style.whiteSpace = 'nowrap';
      el.textContent = isLive ? `${r.busNumber} • LIVE` : `${r.busNumber}`;

      const marker = new Marker({ element: el })
        .setLngLat([lng, lat])
        .setPopup(
          new Popup({ offset: 16 }).setHTML(
            `<div style="font-family: Inter, sans-serif; font-size: 12px; color: #111915;">
              <strong>${r.busNumber} — ${r.routeName}</strong><br/>
              <span>Driver: ${r.driverName} (${r.driverPhone})</span><br/>
              <span>Status: ${isLive ? 'En Route' : t?.status || 'Parked at Campus'}</span>
            </div>`
          )
        )
        .addTo(map);
      markersRef.current.push(marker);
      bounds.extend([lng, lat]);
      hasPoint = true;
    });

    const fitKey = `${route?.id || 'fleet'}-${routesToRender.map(r => r.id).join(',')}`;
    if (hasPoint && lastFittedKeyRef.current !== fitKey) {
      lastFittedKeyRef.current = fitKey;
      try {
        map.fitBounds(bounds, { padding: 48, maxZoom: 14.5, duration: 500 });
      } catch {
        // Safe fallback if single point
      }
    }
  }, [routesToRender, activeTripsByBus, route, allRoutes, highlightStopId, mapReady, mapMode]);

  // Schematic route fallback if WebGL / map tiles are blocked or unavailable
  if (mapMode === 'schematic') {
    const displayRoute = route || routesToRender[0];
    const displayTrip = displayRoute ? activeTripsByBus.get(displayRoute.id) : trip;
    const isLive = displayTrip?.status === 'in_progress';

    return (
      <div className={`rounded-2xl bg-[#F5F6F4] border border-[#E5E7E4] p-4 flex flex-col justify-between ${heightClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7E4]">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#163829] text-white flex items-center justify-center">
              <Navigation className="w-3.5 h-3.5" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#111915]">
                {displayRoute ? `${displayRoute.busNumber} • ${displayRoute.routeName}` : 'Fleet Route Schematic'}
              </p>
              <p className="text-[11px] text-[#525E58] tabular-nums">
                {displayTrip?.lastLat && displayTrip?.lastLng
                  ? `GPS: ${displayTrip.lastLat.toFixed(4)}, ${displayTrip.lastLng.toFixed(4)}`
                  : 'Waiting for GPS coordinates'}
              </p>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 ${
              isLive ? 'bg-[#163829] text-white' : 'bg-white border border-[#E5E7E4] text-[#525E58]'
            }`}
          >
            <Radio className="w-3 h-3" />
            {isLive ? 'Live Route Progress' : 'Parked / Scheduled'}
          </span>
        </div>

        <div className="my-auto py-4 overflow-x-auto">
          {displayRoute ? (
            <div className="flex items-center gap-2 min-w-[460px] px-2">
              {displayRoute.stops.map((st, idx) => {
                const isTarget = st.id === highlightStopId;
                const isLast = idx === displayRoute.stops.length - 1;
                return (
                  <React.Fragment key={st.id}>
                    <div className="flex flex-col items-center text-center min-w-[88px] flex-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                          isTarget
                            ? 'bg-[#B45309] text-white border-[#FDE68A]'
                            : isLast
                            ? 'bg-[#12291F] text-white border-[#E6DEC8]'
                            : 'bg-white text-[#12291F] border-[#163829]'
                        }`}
                      >
                        {isLast ? 'S' : st.stopOrder}
                      </div>
                      <span className="text-[11px] font-semibold text-[#111915] mt-1.5 leading-tight">
                        {st.stopName}
                      </span>
                      <span className="text-[10px] text-[#525E58] tabular-nums mt-0.5">
                        {displayTrip?.shift === 'evening' ? st.dropTime : st.pickupTime}
                      </span>
                    </div>
                    {!isLast && <div className="h-0.5 flex-1 bg-[#163829]/30 min-w-[20px] -mt-7" />}
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <div className="text-center text-xs text-[#525E58]">No bus route selected.</div>
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#525E58] pt-2 border-t border-[#E5E7E4]">
          <span>OpenFreeMap tiles unavailable offline — schematic view active</span>
          {canCreateWebGLContext() && (
            <button
              type="button"
              onClick={() => setMapMode('maplibre')}
              className="font-semibold text-[#163829] hover:underline cursor-pointer"
            >
              Retry Live Map
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative rounded-2xl overflow-hidden border border-[#E5E7E4] bg-[#ECEEEB] ${heightClass}`}>
      <div ref={containerRef} className="w-full h-full" />
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-full bg-[#12291F]/90 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-sm">
          <Bus className="w-3.5 h-3.5 text-[#F1ECE3]" />
          {route ? route.busNumber : `${routesToRender.length} Active Routes`}
        </span>
        {trip?.status === 'in_progress' && (
          <span className="px-2.5 py-1 rounded-full bg-[#163829] text-white text-[11px] font-bold inline-flex items-center gap-1.5 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse" />
            Live GPS{trip.lastSpeedKmh ? ` • ${Math.round(trip.lastSpeedKmh)} km/h` : ''}
          </span>
        )}
        {highlightStopId && (
          <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#111915] border border-[#E5E7E4] text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm">
            <MapPin className="w-3 h-3 text-[#B45309]" />
            Child Stop Highlighted
          </span>
        )}
      </div>
    </div>
  );
};
