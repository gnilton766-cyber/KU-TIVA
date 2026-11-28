import React, { useState } from 'react';
import {
  BarChart3,
  Code2,
  Compass,
  FlaskConical,
  Layers,
  MapPin,
  Sprout,
  Trees,
} from 'lucide-react';

interface DomainArtworkProps {
  theme: string;
  imageUrl?: string | null;
  alt: string;
  className?: string;
}

const THEME_CONFIG: Record<
  string,
  {
    gradient: string;
    gridStroke: string;
    accent: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  forest: {
    gradient: 'from-[#0B1F19] via-[#122723] to-[#0B121D]',
    gridStroke: 'rgba(163, 244, 91, 0.14)',
    accent: '#A3F45B',
    Icon: Trees,
  },
  agriculture: {
    gradient: 'from-[#102216] via-[#172C1A] to-[#0B131C]',
    gridStroke: 'rgba(98, 201, 75, 0.16)',
    accent: '#62C94B',
    Icon: Sprout,
  },
  tech: {
    gradient: 'from-[#0B162B] via-[#11203B] to-[#080D16]',
    gridStroke: 'rgba(122, 216, 255, 0.14)',
    accent: '#A3F45B',
    Icon: Code2,
  },
  gis: {
    gradient: 'from-[#0D2129] via-[#122A33] to-[#0A131E]',
    gridStroke: 'rgba(163, 244, 91, 0.15)',
    accent: '#A3F45B',
    Icon: MapPin,
  },
  engineering: {
    gradient: 'from-[#1A1F2B] via-[#222836] to-[#0D121B]',
    gridStroke: 'rgba(255, 255, 255, 0.08)',
    accent: '#A3F45B',
    Icon: Compass,
  },
  science: {
    gradient: 'from-[#0F1B2E] via-[#16273F] to-[#0A111D]',
    gridStroke: 'rgba(98, 201, 75, 0.14)',
    accent: '#62C94B',
    Icon: FlaskConical,
  },
  consulting: {
    gradient: 'from-[#121D2D] via-[#1A2638] to-[#0B111C]',
    gridStroke: 'rgba(163, 244, 91, 0.12)',
    accent: '#A3F45B',
    Icon: BarChart3,
  },
};

export const DomainArtwork: React.FC<DomainArtworkProps> = ({
  theme,
  imageUrl,
  alt,
  className = 'h-48 w-full',
}) => {
  const [imgError, setImgError] = useState(false);
  const cfg = THEME_CONFIG[theme] || {
    gradient: 'from-[#101927] via-[#151C27] to-[#080D16]',
    gridStroke: 'rgba(163, 244, 91, 0.12)',
    accent: '#A3F45B',
    Icon: Layers,
  };
  const Icon = cfg.Icon;

  if (imageUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden bg-[#0E1521] select-none ${className}`}
        onContextMenu={(e) => e.preventDefault()}
      >
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080D16]/85 via-[#080D16]/20 to-transparent pointer-events-none" />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${cfg.gradient} ${className}`}
      aria-label={alt}
    >
      {/* Topographic & architectural precision SVG mesh */}
      <svg
        viewBox="0 0 400 220"
        className="absolute inset-0 h-full w-full opacity-90"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${theme}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke={cfg.gridStroke} strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="400" height="220" fill={`url(#grid-${theme})`} />
        <path
          d="M-20 170 Q 95 110 195 145 T 420 95"
          fill="none"
          stroke={cfg.accent}
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <path
          d="M-20 195 Q 115 135 225 168 T 420 125"
          fill="none"
          stroke={cfg.accent}
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        <circle cx="315" cy="68" r="46" fill={cfg.accent} fillOpacity="0.06" />
        <circle
          cx="315"
          cy="68"
          r="28"
          fill="none"
          stroke={cfg.accent}
          strokeOpacity="0.24"
          strokeDasharray="4 4"
        />
      </svg>

      <div className="relative z-10 flex h-full w-full items-center justify-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#080D16]/75 border border-white/10 text-[#A3F45B] shadow-lg backdrop-blur-sm">
          <Icon className="h-6 w-6" />
        </div>
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-[#080D16]/75 via-transparent to-transparent pointer-events-none" />
    </div>
  );
};
