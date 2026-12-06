import React, { useState } from 'react';
import { motion } from 'motion/react';

const BACKDROP_IMAGE = '/src/assets/images/ai_neural_backdrop_1796399535817.jpg';

export default function TechBackdrop() {
  const [imageLoaded, setImageLoaded] = useState(true);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030B2B]" aria-hidden="true">
      {imageLoaded && (
        <img
          src={BACKDROP_IMAGE}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImageLoaded(false)}
          className="w-full h-full object-cover opacity-45 scale-105"
        />
      )}

      {/* Deep Midnight Navy & Tech Blue Readability Scrim */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#030B2B]/92 via-[#071A46]/82 to-[#030B2B]/94" />

      {/* Digital Circuit Grid & Connected Nodes */}
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="sn-circuit-grid" width="90" height="90" patternUnits="userSpaceOnUse">
            <path
              d="M 90 0 L 0 0 0 90"
              fill="none"
              stroke="rgba(0, 212, 255, 0.18)"
              strokeWidth="0.75"
            />
            <path
              d="M 0 45 L 30 45 L 45 30 L 90 30"
              fill="none"
              stroke="rgba(112, 40, 255, 0.18)"
              strokeWidth="0.75"
            />
            <circle cx="0" cy="0" r="2" fill="rgba(0, 212, 255, 0.45)" />
            <circle cx="45" cy="30" r="1.75" fill="rgba(112, 40, 255, 0.45)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#sn-circuit-grid)" />
      </svg>

      {/* Subtle Ambient Electric Blue & Violet Glows */}
      <motion.div
        animate={{ opacity: [0.22, 0.42, 0.22], scale: [1, 1.05, 1] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-32 -left-24 w-[30rem] h-[30rem] rounded-full bg-[#0066FF]/20 blur-3xl"
      />
      <motion.div
        animate={{ opacity: [0.2, 0.38, 0.2], scale: [1, 1.07, 1] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="absolute -bottom-36 -right-24 w-[34rem] h-[34rem] rounded-full bg-[#7028FF]/20 blur-3xl"
      />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[40rem] h-[22rem] rounded-full bg-[#00D4FF]/10 blur-3xl" />
    </div>
  );
}
