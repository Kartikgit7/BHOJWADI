import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export function StoreFooter() {
  const { content, settings } = useStore();
  const brand = content?.brand;
  const footer = content?.footer;

  return (
    <footer className="bg-heritage-950 text-white mt-14 pb-20 md:pb-0">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <h4 className="font-display font-bold text-lg text-white mb-2.5">
            {brand?.name || 'Bhojwadi Masale'}
          </h4>
          <p className="text-sm text-heritage-muted leading-relaxed">
            {brand?.shortStory || 'Stone-ground Indian spices crafted in small batches since 1984.'}
          </p>
          {settings?.fssaiNumber && (
            <p className="text-xs text-heritage-muted/80 mt-3 font-price">
              FSSAI Lic: {settings.fssaiNumber}
            </p>
          )}
        </div>

        <div>
          <h5 className="font-semibold text-sm text-white mb-3">
            {footer?.shopHeading || 'Shop'}
          </h5>
          <ul className="space-y-2 text-sm text-heritage-muted">
            {(footer?.shopLinks || []).map((link, idx) => (
              <li key={idx}>
                <Link to={link.to || '/catalog'} className="hover:text-white transition">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h5 className="font-semibold text-sm text-white mb-3">
            {footer?.careHeading || 'Customer Care'}
          </h5>
          <ul className="space-y-2 text-sm text-heritage-muted">
            {(footer?.careLinks || []).map((link, idx) => (
              <li key={idx}>
                <Link to={link.to || '/account'} className="hover:text-white transition">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h5 className="font-semibold text-sm text-white mb-3">
            {brand?.officeTitle || 'Registered Office'}
          </h5>
          <p className="text-sm text-heritage-muted leading-relaxed">
            {brand?.officeAddress || '14, Spice Market Road, Unjha, Gujarat 384170'}
          </p>
          <p className="text-xs text-heritage-muted/90 mt-2">
            {settings?.supportPhone} • {settings?.supportEmail}
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-heritage-muted/80">
          <span>{brand?.copyright || '© 2026 Bhojwadi Masale. All rights reserved.'}</span>
          <span className="text-heritage-muted/70">Pure • Stone-Ground • Direct From Origin</span>
        </div>
      </div>
    </footer>
  );
}
