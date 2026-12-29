import React from 'react';

/**
 * Dotted colorful mosaic logo inspired by the warm Google Business Profile reference UI.
 */
export function BrandLogo({ size = 36, showText = false }) {
  const dots = [
    { cx: 12, cy: 5, fill: '#4285F4' },
    { cx: 19, cy: 5, fill: '#F97316' },
    { cx: 26, cy: 5, fill: '#FBBC05' },
    { cx: 5, cy: 12, fill: '#34A853' },
    { cx: 12, cy: 12, fill: '#5B5FEF' },
    { cx: 26, cy: 12, fill: '#EA4335' },
    { cx: 33, cy: 12, fill: '#4285F4' },
    { cx: 5, cy: 19, fill: '#FBBC05' },
    { cx: 33, cy: 19, fill: '#34A853' },
    { cx: 5, cy: 26, fill: '#EA4335' },
    { cx: 12, cy: 26, fill: '#F97316' },
    { cx: 26, cy: 26, fill: '#4285F4' },
    { cx: 33, cy: 26, fill: '#FBBC05' },
    { cx: 12, cy: 33, fill: '#34A853' },
    { cx: 19, cy: 33, fill: '#5B5FEF' },
    { cx: 26, cy: 33, fill: '#F97316' },
    { cx: 19, cy: 19, fill: '#18181B', r: 3.1 },
  ];

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg width={size} height={size} viewBox="0 0 38 38" fill="none" aria-hidden="true">
        {dots.map((d, i) => (
          <circle key={i} cx={d.cx} cy={d.cy} r={d.r || 2.35} fill={d.fill} />
        ))}
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-bold tracking-tight text-ink">Quick Review</span>
          <span className="text-[10px] font-medium text-ink-muted mt-0.5">Google Reviews MVP</span>
        </div>
      )}
    </div>
  );
}
