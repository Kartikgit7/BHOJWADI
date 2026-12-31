import React, { useEffect, useState } from 'react';
import { X, Image as ImageIcon } from 'lucide-react';
import type { AdminMember, SharedPhoto } from '../../types';
import { apiRequest, relativeTime, resolveAssetUrl } from '../../lib/api';

interface MemberPhotosModalProps {
  member: AdminMember;
  onClose: () => void;
}

export function MemberPhotosModal({ member, onClose }: MemberPhotosModalProps) {
  const [photos, setPhotos] = useState<SharedPhoto[]>([]);
  const [photosEnabled, setPhotosEnabled] = useState(member.photosEnabled);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<SharedPhoto | null>(null);

  useEffect(() => {
    apiRequest(`/api/admin/members/${member.id}/photos`)
      .then((res) => {
        setPhotosEnabled(Boolean(res.photosEnabled));
        setPhotos(res.photos || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [member.id]);

  return (
    <div className="fixed inset-0 z-[155] bg-black/55 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-outline-soft shadow-hover w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-outline-soft flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-primary" />
              Shared Photos — {member.fullName}
            </h3>
            <p className="text-xs text-ink-subtle">
              Consent status:{' '}
              <strong className={photosEnabled ? 'text-success' : 'text-amber-700'}>
                {photosEnabled ? 'Sharing ON' : 'Sharing OFF'}
              </strong>{' '}
              • {photos.length} uploaded
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-surface-low">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {loading ? (
            <p className="text-center text-sm text-ink-subtle py-12">Loading gallery…</p>
          ) : !photosEnabled ? (
            <div className="py-12 text-center bg-surface-low rounded-xl border border-dashed border-outline-variant p-6">
              <ImageIcon className="w-8 h-8 text-ink-subtle mx-auto mb-2" />
              <div className="font-bold text-sm text-ink">Photo sharing is turned OFF</div>
              <p className="text-xs text-ink-subtle mt-1">
                {member.fullName} has not enabled &ldquo;Share Uploaded Photos&rdquo; in their Account privacy settings.
              </p>
            </div>
          ) : photos.length === 0 ? (
            <div className="py-12 text-center bg-surface-low rounded-xl text-sm text-ink-subtle">
              No photos have been shared yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {photos.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setLightbox(p)}
                  className="text-left rounded-xl overflow-hidden border border-outline-soft hover:border-primary/50 transition group"
                >
                  <img src={resolveAssetUrl(p.url)} alt={p.caption || p.filename} className="w-full h-36 object-cover group-hover:scale-105 transition" />
                  <div className="p-2.5 bg-white">
                    <div className="text-xs font-semibold text-ink truncate">{p.caption || p.filename}</div>
                    <div className="text-[10px] text-ink-subtle">{relativeTime(p.createdAt)}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-[170] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <img
            src={resolveAssetUrl(lightbox.url)}
            alt={lightbox.caption || ''}
            className="max-w-full max-h-[85vh] rounded-lg shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
