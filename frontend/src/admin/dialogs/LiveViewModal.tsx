import React, { useEffect, useRef, useState } from 'react';
import { X, Video, Mic, MicOff, SwitchCamera, PhoneOff } from 'lucide-react';
import type { AdminMember } from '../../types';
import { apiRequest, getStoredToken, getWsUrl } from '../../lib/api';

interface LiveViewModalProps {
  member: AdminMember;
  onClose: () => void;
}

export function LiveViewModal({ member, onClose }: LiveViewModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

  const [state, setState] = useState<'connecting' | 'live' | 'unavailable' | 'rejected' | 'error'>('connecting');
  const [message, setMessage] = useState('Connecting to live-view server…');
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setState('error');
      setMessage('Not signed in.');
      return;
    }

    const ws = new WebSocket(getWsUrl(token));
    wsRef.current = ws;

    const cleanup = () => {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'hangup', userId: member.id }));
        }
      } catch {}
      try { pcRef.current?.close(); } catch {}
      pcRef.current = null;
      ws.close();
    };

    ws.onopen = () => {
      setMessage('Sending live support request…');
      ws.send(JSON.stringify({ type: 'watch', userId: member.id }));
    };

    ws.onmessage = async (event) => {
      let msg: any;
      try { msg = JSON.parse(event.data); } catch { return; }

      if (msg.type === 'watch-unavailable') {
        setState('unavailable');
        setMessage(
          msg.reason === 'sharing-off'
            ? `${member.fullName} has Camera, Mic, and Screen sharing turned OFF in their Privacy settings.`
            : msg.reason === 'offline'
            ? `${member.fullName} is currently offline.`
            : 'Live stream unavailable.'
        );
      } else if (msg.type === 'watch-rejected') {
        setState('rejected');
        setMessage(
          msg.reason === 'permission-denied'
            ? 'Customer declined browser camera/microphone permission.'
            : 'Customer declined the live support session.'
        );
      } else if (msg.type === 'watch-accepted') {
        setMessage('Accepted! Starting WebRTC stream…');
      } else if (msg.type === 'offer') {
        try {
          const iceResp = await apiRequest('/api/rtc-config');
          const pc = new RTCPeerConnection({ iceServers: iceResp.iceServers || [] });
          pcRef.current = pc;

          pc.ontrack = (e) => {
            if (videoRef.current && e.streams[0]) {
              videoRef.current.srcObject = e.streams[0];
              setState('live');
              setMessage('Live stream active');
            }
          };

          pc.onicecandidate = (e) => {
            if (e.candidate && ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ice', userId: member.id, candidate: e.candidate }));
            }
          };

          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          ws.send(JSON.stringify({ type: 'answer', userId: member.id, sdp: answer }));
        } catch (err: any) {
          setState('error');
          setMessage(err.message || 'WebRTC connection failed.');
        }
      } else if (msg.type === 'ice' && pcRef.current && msg.candidate) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
        } catch {}
      } else if (msg.type === 'hangup') {
        setState('unavailable');
        setMessage('Customer ended the live session.');
      }
    };

    ws.onerror = () => {
      setState('error');
      setMessage('Could not connect to signalling WebSocket.');
    };

    return cleanup;
  }, [member.id, member.fullName]);

  const switchCamera = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'switch-camera', userId: member.id }));
    }
  };

  return (
    <div className="fixed inset-0 z-[155] bg-black/75 flex items-center justify-center p-4">
      <div className="bg-heritage-950 text-white rounded-2xl border border-white/15 shadow-hover w-full max-w-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className={`w-2.5 h-2.5 rounded-full ${state === 'live' ? 'bg-red-500 animate-pulse' : 'bg-amber-400'}`} />
            <div>
              <h3 className="font-display font-bold text-base">
                Live View — {member.fullName}
              </h3>
              <p className="text-[11px] text-heritage-muted">{message}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative bg-black aspect-video flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={muted}
            className={`w-full h-full object-contain ${state === 'live' ? 'block' : 'hidden'}`}
          />
          {state !== 'live' && (
            <div className="text-center p-8 max-w-md">
              <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center mx-auto mb-3">
                <Video className="w-7 h-7 text-amber-300" />
              </div>
              <p className="text-sm font-semibold text-white">{message}</p>
              <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${member.cameraEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-white/60'}`}>
                  Camera: {member.cameraEnabled ? 'ON' : 'OFF'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${member.micEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-white/60'}`}>
                  Mic: {member.micEnabled ? 'ON' : 'OFF'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${member.screenEnabled ? 'bg-indigo-500/30 text-indigo-200' : 'bg-white/10 text-white/60'}`}>
                  Screen: {member.screenEnabled ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-xs text-heritage-muted mt-3">
                Customers must explicitly turn ON Camera, Mic, or Screen sharing in their Account → Privacy &amp; Live Support tab.
              </p>
            </div>
          )}
        </div>

        <div className="px-5 py-4 bg-heritage-900 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5"
          >
            {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {muted ? 'Unmute' : 'Mute'}
          </button>
          <button
            type="button"
            onClick={switchCamera}
            disabled={state !== 'live'}
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-semibold flex items-center gap-1.5"
          >
            <SwitchCamera className="w-4 h-4" />
            Switch Camera
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-bold flex items-center gap-1.5"
          >
            <PhoneOff className="w-4 h-4" />
            End Session
          </button>
        </div>
      </div>
    </div>
  );
}
