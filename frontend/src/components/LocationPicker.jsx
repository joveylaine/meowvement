import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [14.5995, 120.9842]; // Manila

export function splitLocation(loc = '') {
  const match = loc.match(/^(.*?)\s*\((-?\d+\.\d+),\s*(-?\d+\.\d+)\)\s*$/);
  if (!match) return { address: loc, coords: null };
  return {
    address: match[1].trim(),
    coords: [parseFloat(match[2]), parseFloat(match[3])],
  };
}

export function joinLocation(address, coords) {
  const clean = (address || '').trim();
  if (!coords) return clean;
  return `${clean} (${coords[0].toFixed(5)}, ${coords[1].toFixed(5)})`;
}

export default function LocationPicker({ value, onChange }) {
  const { address, coords } = splitLocation(value);
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const reverseGeocode = async (lat, lng) => {
    setLoading(true);
    setStatusMsg('Finding exact address...');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      );
      const data = await res.json();
      const shortName = data.display_name
        ? data.display_name.split(',').slice(0, 3).join(',').trim()
        : 'Pinned Location';
      onChange(joinLocation(shortName, [lat, lng]));
      setStatusMsg('Location pinned!');
    } catch {
      onChange(joinLocation(address || 'Pinned Location', [lat, lng]));
      setStatusMsg('Location pinned.');
    } finally {
      setLoading(false);
    }
  };

  const placePin = (lat, lng, shouldGeocode = true) => {
    if (!mapRef.current) return;
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(mapRef.current);
      markerRef.current.on('dragend', () => {
        const pos = markerRef.current.getLatLng();
        reverseGeocode(pos.lat, pos.lng);
      });
    }
    mapRef.current.setView([lat, lng], 16);
    if (shouldGeocode) reverseGeocode(lat, lng);
  };

  useEffect(() => {
    if (mapRef.current || !mapContainerRef.current) return;

    const startCoords = coords || DEFAULT_CENTER;
    const map = L.map(mapContainerRef.current).setView(startCoords, coords ? 16 : 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    map.on('click', (e) => {
      placePin(e.latlng.lat, e.latlng.lng, true);
    });

    mapRef.current = map;

    if (coords) {
      placePin(coords[0], coords[1], false);
    }

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setStatusMsg('Geolocation is not supported by your browser.');
      return;
    }
    setLoading(true);
    setStatusMsg('Getting your current GPS location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => placePin(pos.coords.latitude, pos.coords.longitude, true),
      () => {
        setLoading(false);
        setStatusMsg('Could not access GPS. Tap on the map to drop a pin instead.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchPlace = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setStatusMsg('Searching map...');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`
      );
      const results = await res.json();
      if (results.length > 0) {
        placePin(parseFloat(results[0].lat), parseFloat(results[0].lon), true);
      } else {
        setStatusMsg('Place not found. Try a street or barangay name, or tap the map.');
        setLoading(false);
      }
    } catch {
      setStatusMsg('Map search failed. Tap directly on the map.');
      setLoading(false);
    }
  };

  return (
    <div className="map-picker-box">
      <div className="map-picker-toolbar">
        <div className="map-search-group">
          <input
            type="text"
            placeholder="Search street, barangay, or landmark..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchPlace();
              }
            }}
          />
          <button type="button" className="btn secondary small" onClick={handleSearchPlace} disabled={loading}>
            Search
          </button>
        </div>

        <button type="button" className="btn small" onClick={handleUseMyLocation} disabled={loading}>
          Use My GPS Location
        </button>
      </div>

      <div ref={mapContainerRef} className="map-canvas" />

      <div className="map-picker-foot">
        <small className="muted">
          {statusMsg || 'Tap anywhere on the map or drag the pin to mark where you saw the cat.'}
        </small>
      </div>
    </div>
  );
}