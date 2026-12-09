import React, { useState } from 'react';
import { ASSET_MANIFEST } from '../assets/assetManifest';
import { getCopy } from '../i18n';
import { NEIGHBORS } from '../sim/data';
import type { NeighborId } from '../sim/types';

export type PortraitId = NeighborId | 'NICKI';

const NICKI_PALETTE = {
  bgTop: '#FDE8D0',
  bgBot: '#F2CFA8',
  skin: '#6F422B',
  skinShadow: '#58311D',
  hair: '#171413',
  shirt: '#B45309',
  collar: '#3A7D5C',
  accent: '#EAB308',
};

export const NeighborPortrait: React.FC<{ neighborId: PortraitId; size?: number }> = ({
  neighborId,
  size = 44,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const portraitMap = ASSET_MANIFEST.portraits as Record<string, string | undefined>;
  const customSrc = portraitMap[neighborId];
  const copy = getCopy();
  const displayName =
    copy.neighbors[neighborId]?.name ?? (neighborId === 'NICKI' ? 'Nicki Abdul' : NEIGHBORS[neighborId].name);

  if (customSrc && !imgFailed) {
    return (
      <img
        src={customSrc}
        alt={displayName}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        className="rounded-2xl shrink-0 border border-[#2C241E]/20 object-cover shadow-sm"
      />
    );
  }

  if (neighborId === 'NICKI') {
    const { bgTop, bgBot, skin, skinShadow, hair, shirt, collar, accent } = NICKI_PALETTE;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        className="rounded-2xl shrink-0 border border-[#2C241E]/20 shadow-sm"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="nickiBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={bgTop} />
            <stop offset="100%" stopColor={bgBot} />
          </linearGradient>
        </defs>
        <rect width="96" height="96" fill="url(#nickiBg)" />
        {/* Soft desert mesa silhouette behind */}
        <path d="M0 78 L20 66 L44 74 L68 62 L96 75 L96 96 L0 96 Z" fill="#E3B98E" opacity="0.55" />
        {/* Desert poncho & sage scarf */}
        <path d="M10 96 L24 62 L72 62 L86 96 Z" fill={shirt} />
        <path d="M24 62 L48 80 L72 62 L64 59 L48 70 L32 59 Z" fill={collar} />
        <path d="M36 96 L42 74 M60 96 L54 74" stroke="#8C3D07" strokeWidth="1.5" opacity="0.5" />
        {/* Neck & collarbone shadow */}
        <rect x="40" y="50" width="16" height="16" rx="6" fill={skinShadow} />
        <rect x="41" y="50" width="14" height="13" rx="5" fill={skin} />
        {/* 80s architectural flat-top fade */}
        <polygon points="27,40 30,13 66,13 69,40 62,27 34,27" fill={hair} />
        <rect x="30" y="15" width="36" height="14" rx="2.5" fill={hair} />
        <path d="M34 17 L62 17" stroke="#362F2D" strokeWidth="1.5" opacity="0.6" />
        {/* Gold hoop earrings */}
        <circle cx="27" cy="47" r="5.2" stroke={accent} strokeWidth="2.6" fill="none" />
        <circle cx="69" cy="47" r="5.2" stroke={accent} strokeWidth="2.6" fill="none" />
        {/* Sculpted cheekbones & jawline */}
        <ellipse cx="48" cy="41" rx="18.5" ry="20" fill={skin} />
        <path d="M32 45 Q36 56 48 58 Q60 56 64 45" stroke={skinShadow} strokeWidth="1.5" fill="none" opacity="0.45" />
        <path d="M31 28 C37 22 59 22 65 28 L65 21 L31 21 Z" fill={hair} />
        {/* Expressive brows, eyes & nose */}
        <path d="M35 35 Q40 33 44 35" stroke="#171413" strokeWidth="2.1" fill="none" strokeLinecap="round" />
        <path d="M52 35 Q56 33 61 35" stroke="#171413" strokeWidth="2.1" fill="none" strokeLinecap="round" />
        <ellipse cx="40.5" cy="40.5" rx="2.7" ry="2.3" fill="#171413" />
        <ellipse cx="55.5" cy="40.5" rx="2.7" ry="2.3" fill="#171413" />
        <circle cx="41.4" cy="39.8" r="0.8" fill="#FFFDF9" />
        <circle cx="56.4" cy="39.8" r="0.8" fill="#FFFDF9" />
        <path d="M48 39 L47 46 L50 47" stroke={skinShadow} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        {/* Warm confident smile */}
        <path d="M41.5 50.5 Q48 55 54.5 50.5" stroke="#2D150D" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  const neighbor = NEIGHBORS[neighborId];
  const { bg, skin, hair, shirt, accent } = neighbor.palette;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      className="rounded-2xl shrink-0 border border-[#2C241E]/20 shadow-sm"
      aria-hidden="true"
    >
      <rect width="96" height="96" fill={bg} />
      {/* Subtle desert horizon */}
      <path d="M0 80 L28 69 L56 76 L96 67 L96 96 L0 96 Z" fill="#2C241E" opacity="0.07" />
      {/* Torso / jacket / apron */}
      <path d="M14 96 C14 70 28 62 48 62 C68 62 82 70 82 96 Z" fill={shirt} />
      <path d="M36 62 L48 75 L60 62" stroke={accent} strokeWidth="2.4" fill="none" />
      {neighborId === 'ELENA' && (
        <path d="M31 66 L65 66 L68 96 L28 96 Z" fill="#FFF8EE" opacity="0.24" />
      )}
      {neighborId === 'MATEO' && (
        <path d="M32 63 L36 96 M64 63 L60 96" stroke={accent} strokeWidth="4" opacity="0.7" />
      )}
      <rect x="40" y="50" width="16" height="16" rx="6" fill={skin} />
      {(neighborId === 'ELENA' || neighborId === 'SAMIRA') && (
        <ellipse cx="48" cy="43" rx="23" ry="26" fill={hair} />
      )}
      <circle cx="48" cy="40" r="19" fill={skin} />
      <path d="M29 38 C29 22 40 18 48 18 C56 18 67 22 67 38 C61 30 35 30 29 38 Z" fill={hair} />
      {neighborId === 'SAMIRA' && (
        <path d="M27 36 Q48 25 69 36" stroke={accent} strokeWidth="4" fill="none" strokeLinecap="round" />
      )}
      {neighborId === 'KOJI' && (
        <g stroke="#2C241E" strokeWidth="2.2" fill="none">
          <rect x="34" y="36" width="11" height="8" rx="2" fill="#FFFDF9" fillOpacity="0.2" />
          <rect x="51" y="36" width="11" height="8" rx="2" fill="#FFFDF9" fillOpacity="0.2" />
          <line x1="45" y1="40" x2="51" y2="40" />
        </g>
      )}
      {neighborId === 'MATEO' && (
        <g>
          <path d="M26 29 C30 17 66 17 70 29 L76 31 L24 31 Z" fill={accent} />
          <rect x="42" y="21" width="12" height="5" rx="1.5" fill="#FFFDF9" opacity="0.7" />
        </g>
      )}
      {/* Brows, eyes, nose & warm smile */}
      <path d="M35 34 Q39.5 32.5 44 34" stroke="#2C241E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M52 34 Q56.5 32.5 61 34" stroke="#2C241E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="40" cy="40" r="2.3" fill="#2C241E" />
      <circle cx="56" cy="40" r="2.3" fill="#2C241E" />
      <circle cx="40.8" cy="39.3" r="0.7" fill="#FFFDF9" />
      <circle cx="56.8" cy="39.3" r="0.7" fill="#FFFDF9" />
      <path d="M48 39 L47 45 L49.5 46" stroke="#2C241E" strokeWidth="1.2" opacity="0.35" fill="none" strokeLinecap="round" />
      <path d="M41.5 49 Q48 53.5 54.5 49" stroke="#2C241E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
};
