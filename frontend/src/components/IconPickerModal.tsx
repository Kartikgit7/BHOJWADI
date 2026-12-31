import React, { useState } from 'react';
import { X, Search } from 'lucide-react';
import { ICON_NAMES, DynamicIcon } from '../lib/icons';

interface IconPickerModalProps {
  value: string;
  onSelect: (iconName: string) => void;
  onClose: () => void;
}

export function IconPickerModal({ value, onSelect, onClose }: IconPickerModalProps) {
  const [search, setSearch] = useState('');
  const filtered = ICON_NAMES.filter((name) =>
    name.toLowerCase().includes(search.toLowerCase().trim())
  );

  return (
    <div className="fixed inset-0 z-[150] bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-soft flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-ink">Choose Icon</h3>
            <p className="text-xs text-ink-subtle">Select any crisp icon for your website section</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-low text-ink-subtle"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-outline-soft">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search icons (e.g. Flame, Crown, Truck)..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-outline-variant bg-canvas focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
        </div>

        <div className="p-4 max-h-72 overflow-y-auto grid grid-cols-5 sm:grid-cols-6 gap-2">
          {filtered.map((name) => {
            const active = value === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  onSelect(name);
                  onClose();
                }}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border transition text-center ${
                  active
                    ? 'border-primary bg-primary-soft/50 text-primary'
                    : 'border-outline-soft hover:border-primary/40 hover:bg-surface-low text-ink'
                }`}
              >
                <DynamicIcon name={name} className="w-5 h-5" />
                <span className="text-[10px] font-medium truncate w-full">{name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
