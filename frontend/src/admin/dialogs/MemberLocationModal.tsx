import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X, Crosshair, ExternalLink, MapPin } from 'lucide-react';
import type { AdminMember, LastLocation } from '../../types';
import { apiRequest, getStoredToken, getWsUrl, relativeTime } from '../../lib/api';

interface MemberLocationModalProps {
  member: AdminMember;
  onClose: () => void;
}

export function MemberLocationModal({ member, onClose }: MemberLocationModalProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [location, setLocation] = useState<LastLocation | null>(member.lastLocation);
  const [locationEnabled, setLocationEnabled] = useState(member.locationEnabled);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    apiRequest(`/api/admin/locations/${member.id}`)
      .then((res) => {
        setLocationEnabled(Boolean(res.locationEnabled));
        if (res.location) setLocation(res.location);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [member.id]);

  // Render Leaflet map when we have coordinates
  useEffect(() => {
    if (!location || !mapContainerRef.current) return;
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current).setView(
        [location.latitude, location.longitude],
        14
      );
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(mapRef.current);
      markerRef.current = L.circleMarker([location.latitude, location.longitude], {
        radius: 10,
        fillColor: '#962305',
        color: '#ffffff',
        weight: 3,
        fillOpacity: 0.95,
      }).addTo(mapRef.current) as any;
    } else {
      mapRef.current.setView([location.latitude, location.longitude], 15);
      if (markerRef.current) {
        (markerRef.current as any).setLatLng([location.latitude, location.longitude]);
      }
    }
    setTimeout(() => mapRef.current?.invalidateSize(), 150);
  }, [location]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  const locateNow = () => {
    const token = getStoredToken();
    if (!token) return;
    setLocating(true);
    setStatusMsg('Requesting fresh GPS pin from customer app…');
    const requestId = `loc_${Date.now()}_${member.id}`;
    const ws = new WebSocket(getWsUrl(token));

    const timer = setTimeout(() => {
      setLocating(false);
      setStatusMsg('No response — customer app may be offline.');
      ws.close();
    }, 12000);

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'location-request', userId: member.id, requestId }));
    };

    ws.onmessage = (e) => {
      let msg: any;
      try { msg = JSON.parse(e.data); } catch { return; }
      if (msg.requestId !== requestId) return;
      clearTimeout(timer);
      setLocating(false);
      if (msg.type === 'location-update') {
        setLocation({
          latitude: msg.latitude,
          longitude: msg.longitude,
          accuracy: msg.accuracy,
          source: 'live_gps',
          updatedAt: msg.updatedAt || new Date().toISOString(),
        });
        setStatusMsg('Fresh live GPS fix received!');
      } else {
        setStatusMsg(
          msg.reason === 'sharing-off'
            ? 'Member has turned OFF Live Location sharing.'
            : msg.reason === 'offline'
            ? 'Member app is currently offline. Showing last known pin.'
            : 'Could not obtain a fresh location.'
        );
      }
      ws.close();
    };

    ws.onerror = () => {
      clearTimeout(timer);
      setLocating(false);
      setStatusMsg('Could not reach signalling server.');
    };
  };

  return (
    <div className="fixed inset-0 z-[155] bg-black/55 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-soft flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Location — {member.fullName}
            </h3>
            <p className="text-xs text-ink-subtle">
              Consent status:{' '}
              <strong className={locationEnabled ? 'text-success' : 'text-amber-700'}>
                {locationEnabled ? 'Sharing ON' : 'Sharing OFF'}
              </strong>
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-surface-low">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {location ? (
            <div ref={mapContainerRef} className="w-full h-72 rounded-xl overflow-hidden border border-outline-soft bg-surface-low" />
          ) : (
            <div className="h-60 rounded-xl bg-surface-low border border-dashed border-outline-variant flex flex-col items-center justify-center text-center p-6">
              <MapPin className="w-8 h-8 text-ink-subtle mb-2" />
              <div className="font-semibold text-sm text-ink">
                {loading ? 'Checking last known pin…' : 'No stored location yet.'}
              </div>
              <p className="text-xs text-ink-subtle mt-1">
                A location appears here when the customer attaches a GPS pin at checkout or enables Share Live Location.
              </p>
            </div>
          )}

          {statusMsg && (
            <div className="px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
              {statusMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-ink-muted">
              {location && (
                <>
                  <span className="font-price font-bold text-ink">
                    {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                  </span>
                  <span className="ml-2">• {relativeTime(location.updatedAt)}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              {location && (
                <a
                  href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-lg border border-outline-soft hover:bg-surface-low text-xs font-semibold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Map
                </a>
              )}
              <button
                type="button"
                disabled={locating}
                onClick={locateNow}
                className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
              >
                <Crosshair className="w-3.5 h-3.5" />
                {locating ? 'Locating…' : 'Locate Now'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
