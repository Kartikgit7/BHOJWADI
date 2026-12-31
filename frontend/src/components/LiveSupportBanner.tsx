import React from 'react';
import { Video, Mic, Monitor, Square } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LiveSupportBanner() {
  const { activeLiveSupport, stopLiveSupport } = useAuth();
  if (!activeLiveSupport?.active) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[180] w-[calc(100%-24px)] max-w-lg bg-heritage-950 text-white rounded-xl px-4 py-3 shadow-hover border border-red-400/50 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse shrink-0" />
        <div className="min-w-0">
          <div className="text-sm font-bold truncate">
            Live Support Active with {activeLiveSupport.adminName}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-heritage-muted mt-0.5">
            {activeLiveSupport.camera && (
              <span className="inline-flex items-center gap-1">
                <Video className="w-3 h-3 text-emerald-400" /> Camera
              </span>
            )}
            {activeLiveSupport.microphone && (
              <span className="inline-flex items-center gap-1">
                <Mic className="w-3 h-3 text-emerald-400" /> Mic
              </span>
            )}
            {activeLiveSupport.screen && (
              <span className="inline-flex items-center gap-1">
                <Monitor className="w-3 h-3 text-emerald-400" /> Screen
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={stopLiveSupport}
        className="shrink-0 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
      >
        <Square className="w-3 h-3 fill-white" />
        Stop
      </button>
    </div>
  );
}
