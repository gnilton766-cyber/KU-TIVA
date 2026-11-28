import React from 'react';
import { motion } from 'motion/react';

export const KuTivaLogoMark: React.FC<{ size?: number; animate?: boolean }> = ({
  size = 38,
  animate = true,
}) => {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      initial={animate ? { opacity: 0, scale: 0.9 } : undefined}
      animate={animate ? { opacity: 1, scale: 1 } : undefined}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="kutivaLeaf" x1="6" y1="6" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A3F45B" />
          <stop offset="100%" stopColor="#62C94B" />
        </linearGradient>
        <linearGradient id="kutivaBars" x1="16" y1="16" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7AD8FF" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      {/* Technological ascending bars */}
      <motion.rect
        x="10"
        y="28"
        width="7"
        height="13"
        rx="2"
        fill="url(#kutivaBars)"
        initial={animate ? { scaleY: 0.2 } : undefined}
        animate={animate ? { scaleY: 1 } : undefined}
        transition={{ duration: 0.4, delay: 0.08 }}
        style={{ transformOrigin: '13.5px 41px' }}
      />
      <motion.rect
        x="21"
        y="21"
        width="7"
        height="20"
        rx="2"
        fill="url(#kutivaBars)"
        initial={animate ? { scaleY: 0.2 } : undefined}
        animate={animate ? { scaleY: 1 } : undefined}
        transition={{ duration: 0.45, delay: 0.16 }}
        style={{ transformOrigin: '24.5px 41px' }}
      />
      <motion.rect
        x="32"
        y="12"
        width="7"
        height="29"
        rx="2"
        fill="url(#kutivaBars)"
        initial={animate ? { scaleY: 0.2 } : undefined}
        animate={animate ? { scaleY: 1 } : undefined}
        transition={{ duration: 0.5, delay: 0.24 }}
        style={{ transformOrigin: '35.5px 41px' }}
      />
      {/* Botanical leaf uniting nature and knowledge */}
      <motion.path
        d="M7 22C7 12.5 14.2 6 24.5 6C24.5 15.8 17.5 22 7 22Z"
        fill="url(#kutivaLeaf)"
        initial={animate ? { opacity: 0, x: -4 } : undefined}
        animate={animate ? { opacity: 1, x: 0 } : undefined}
        transition={{ duration: 0.45, delay: 0.12 }}
      />
      <path
        d="M9 20.5C13.5 16 17.5 12.5 22 9.5"
        stroke="#080D16"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.55"
      />
    </motion.svg>
  );
};

export const KuTivaLoader: React.FC<{ label?: string }> = ({
  label = 'A preparar ambiente KU TIVA...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="relative flex items-center justify-center w-16 h-16 mb-4">
        <motion.div
          className="absolute inset-0 rounded-2xl border border-[#A3F45B]/35"
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        />
        <KuTivaLogoMark size={34} animate />
      </div>
      <p className="text-sm text-[#AAB3C0] tracking-wide">{label}</p>
    </div>
  );
};
