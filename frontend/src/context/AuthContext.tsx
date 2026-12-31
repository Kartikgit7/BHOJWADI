import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { apiRequest, getStoredToken, setStoredToken, getWsUrl } from '../lib/api';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    addressLine?: string;
    city?: string;
    pincode?: string;
  }) => Promise<UserProfile>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  updateSharing: (patch: Partial<{
    cameraEnabled: boolean;
    micEnabled: boolean;
    screenEnabled: boolean;
    locationEnabled: boolean;
    photosEnabled: boolean;
  }>) => Promise<UserProfile>;
  activeLiveSupport: { active: boolean; adminName?: string; camera?: boolean; microphone?: boolean; screen?: boolean } | null;
  stopLiveSupport: () => void;
  wsSocket: WebSocket | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeLiveSupport, setActiveLiveSupport] = useState<AuthContextValue['activeLiveSupport']>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const [wsSocket, setWsSocket] = useState<WebSocket | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const facingRef = useRef<'user' | 'environment'>('user');
  const userRef = useRef<UserProfile | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const stopLiveSupport = useCallback(() => {
    if (pcRef.current) {
      try { pcRef.current.close(); } catch {}
      pcRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setActiveLiveSupport(null);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'hangup' }));
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/api/profile');
      setUser(data.user);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  // Connect WebSocket for live support signalling, CMS updates, chat & presence
  useEffect(() => {
    const token = getStoredToken();
    if (!user || !token) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
        setWsSocket(null);
      }
      return;
    }

    let closedByUs = false;
    let reconnectTimer: any;

    const connect = () => {
      if (closedByUs) return;
      const ws = new WebSocket(getWsUrl(token));
      wsRef.current = ws;
      setWsSocket(ws);

      ws.onmessage = async (event) => {
        let msg: any;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        // Real-time store CMS & notices refresh
        if (msg.type === 'cms-updated' || msg.type === 'settings-updated' || msg.type === 'notice-updated') {
          window.dispatchEvent(new CustomEvent('bhojwadi:cms-updated', { detail: msg }));
        }

        if (msg.type === 'chat-message') {
          window.dispatchEvent(new CustomEvent('bhojwadi:chat-message', { detail: msg.message }));
        }

        if (msg.type === 'order-updated' || msg.type === 'order-created') {
          window.dispatchEvent(new CustomEvent('bhojwadi:order-updated', { detail: msg.order }));
        }

        if (msg.type === 'presence-changed' || msg.type === 'sharing-changed' || msg.type === 'member-registered' || msg.type === 'photo-shared') {
          window.dispatchEvent(new CustomEvent('bhojwadi:admin-event', { detail: msg }));
        }

        // Customer-side consent-gated handlers (never run for admin)
        if (userRef.current?.role === 'customer') {
          // 1. Admin requested a fresh GPS fix (only succeeds when locationEnabled is ON)
          if (msg.type === 'location-request') {
            if (!userRef.current.locationEnabled || !navigator.geolocation) {
              ws.send(JSON.stringify({ type: 'location-unavailable', requestId: msg.requestId, reason: 'sharing-off' }));
              return;
            }
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                ws.send(JSON.stringify({
                  type: 'location-update',
                  requestId: msg.requestId,
                  latitude: pos.coords.latitude,
                  longitude: pos.coords.longitude,
                  accuracy: pos.coords.accuracy,
                }));
              },
              () => {
                ws.send(JSON.stringify({ type: 'location-unavailable', requestId: msg.requestId, reason: 'gps-error' }));
              },
              { enableHighAccuracy: true, timeout: 10000 }
            );
          }

          // 2. Admin requested live support view (only succeeds when user turned ON camera/mic/screen)
          if (msg.type === 'watch-request') {
            const wantCam = Boolean(msg.camera && userRef.current.cameraEnabled);
            const wantMic = Boolean(msg.microphone && userRef.current.micEnabled);
            const wantScreen = Boolean(msg.screen && userRef.current.screenEnabled);
            if (!wantCam && !wantMic && !wantScreen) {
              ws.send(JSON.stringify({ type: 'watch-rejected', reason: 'sharing-off' }));
              return;
            }
            try {
              const iceResp = await apiRequest('/api/rtc-config');
              let stream: MediaStream;
              if (wantScreen && (navigator.mediaDevices as any).getDisplayMedia) {
                stream = await (navigator.mediaDevices as any).getDisplayMedia({
                  video: true,
                  audio: wantMic,
                });
              } else {
                stream = await navigator.mediaDevices.getUserMedia({
                  video: wantCam ? { facingMode: facingRef.current } : false,
                  audio: wantMic,
                });
              }
              streamRef.current = stream;

              const pc = new RTCPeerConnection({ iceServers: iceResp.iceServers || [] });
              pcRef.current = pc;

              stream.getTracks().forEach((track) => pc.addTrack(track, stream));

              pc.onicecandidate = (e) => {
                if (e.candidate && ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ type: 'ice', candidate: e.candidate }));
                }
              };

              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);

              ws.send(JSON.stringify({
                type: 'offer',
                sdp: offer,
                camera: wantCam,
                microphone: wantMic,
                screen: wantScreen,
              }));

              setActiveLiveSupport({
                active: true,
                adminName: msg.adminName || 'Bhojwadi Support',
                camera: wantCam,
                microphone: wantMic,
                screen: wantScreen,
              });
            } catch (err) {
              ws.send(JSON.stringify({ type: 'watch-rejected', reason: 'permission-denied' }));
            }
          }

          if (msg.type === 'answer' && pcRef.current) {
            try {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            } catch {}
          }

          if (msg.type === 'ice' && pcRef.current && msg.candidate) {
            try {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
            } catch {}
          }

          if (msg.type === 'camera-switch' && streamRef.current && pcRef.current) {
            const nextFacing = facingRef.current === 'user' ? 'environment' : 'user';
            try {
              const newStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: nextFacing },
              });
              const newTrack = newStream.getVideoTracks()[0];
              const sender = pcRef.current.getSenders().find((s) => s.track && s.track.kind === 'video');
              if (sender && newTrack) {
                await sender.replaceTrack(newTrack);
                streamRef.current.getVideoTracks().forEach((t) => t.stop());
                streamRef.current.addTrack(newTrack);
                facingRef.current = nextFacing;
                ws.send(JSON.stringify({ type: 'camera-switched', facing: nextFacing }));
              }
            } catch {}
          }

          if (msg.type === 'viewer-left') {
            stopLiveSupport();
          }
        }
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          wsRef.current = null;
          setWsSocket(null);
        }
        if (!closedByUs) {
          reconnectTimer = setTimeout(connect, 3500);
        }
      };
    };

    connect();
    return () => {
      closedByUs = true;
      clearTimeout(reconnectTimer);
      stopLiveSupport();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [user?.id, stopLiveSupport]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user as UserProfile;
  }, []);

  const register = useCallback(async (payload: any) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user as UserProfile;
  }, []);

  const logout = useCallback(() => {
    stopLiveSupport();
    setStoredToken(null);
    setUser(null);
  }, [stopLiveSupport]);

  const updateSharing = useCallback(async (patch: any) => {
    const data = await apiRequest('/api/profile/sharing', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setUser(data.user);
    return data.user as UserProfile;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        updateSharing,
        activeLiveSupport,
        stopLiveSupport,
        wsSocket,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
