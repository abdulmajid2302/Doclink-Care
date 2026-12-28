import React, { useId } from 'react';

/**
 * Doc — the Health Passport's guide character.
 *
 * The artwork is drawn as inline SVG so it stays crisp at any size and needs
 * no image asset. The **same design** is drawn by hand in the Flutter app
 * (`app/lib/shared/widgets/health_guardian.dart`); keep the two in step when
 * the artwork changes — app and web must show the identical character.
 *
 * Design box is 120 x 120:
 *   * backdrop badge — a circle clipped at r54 around the centre (60, 60)
 *   * torso from y84, head circle r23 at (60, 56), white medical cap
 *   * eyes at y61, smile at y68, stethoscope with a gold chest piece
 *   * `mood` changes only the hands, the face and a small prop
 *
 * @param {'wave'|'think'|'cheer'|'heart'} mood what Doc is doing right now
 * @param {number} size diameter of the round badge, in pixels
 * @param {boolean} animate gentle idle bob (tests turn this off)
 */
export default function HealthGuardian({ mood = 'wave', size = 64, animate = true }) {
  const uid = useId().replace(/[:]/g, '');
  const wash = `doc-wash-${uid}`;
  const clip = `doc-badge-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-hidden="true"
      focusable="false"
      className={[
        'shrink-0 select-none',
        animate ? 'doclink-guardian' : '',
        mood === 'cheer' ? 'doclink-guardian--cheer' : '',
      ].join(' ')}
    >
      <defs>
        <linearGradient id={wash} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EAF6FF" />
          <stop offset="1" stopColor="#E3F7E6" />
        </linearGradient>
        <clipPath id={clip}>
          <circle cx="60" cy="60" r="54" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clip})`}>
        <circle cx="60" cy="60" r="54" fill={`url(#${wash})`} />

        {/* torso */}
        <path
          d="M30 130 L30 110 A26 26 0 0 1 56 84 L64 84 A26 26 0 0 1 90 110 L90 130 Z"
          fill="#38B6FF"
        />
        {/* white collar V */}
        <path d="M50 84 L60 96 L70 84 Z" fill="#ffffff" />

        {/* stethoscope */}
        <path
          d="M46 86 Q43 106 60 108 Q77 106 74 86"
          fill="none"
          stroke="#1F2937"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="60" cy="110" r="6.2" fill="#B8945F" />
        <circle cx="60" cy="110" r="6.2" fill="none" stroke="#ffffff" strokeWidth="1.8" />

        {/* neck, ears, head */}
        <rect x="54" y="72" width="12" height="16" rx="5" fill="#E8B489" />
        <circle cx="37" cy="60" r="5.4" fill="#F6CBA2" />
        <circle cx="83" cy="60" r="5.4" fill="#F6CBA2" />
        <circle cx="37" cy="60" r="2.2" fill="#E8B489" />
        <circle cx="83" cy="60" r="2.2" fill="#E8B489" />
        <circle cx="60" cy="56" r="23" fill="#F6CBA2" />

        <Face mood={mood} />

        {/* medical cap */}
        <path
          d="M38.4 48 A23 23 0 0 1 81.6 48 Q60 54 38.4 48 Z"
          fill="#ffffff"
          stroke="#E2E8F0"
          strokeWidth="1.2"
        />
        <path
          d="M60 34 L60 44 M55 39 L65 39"
          stroke="#7ED957"
          strokeWidth="3.6"
          strokeLinecap="round"
        />

        <MoodExtras mood={mood} />
      </g>

      {/* White medallion edge — drawn outside the badge clip so Doc reads as
          a proper seal against the blue page header. */}
      <circle cx="60" cy="60" r="56" fill="none" stroke="#ffffff" strokeWidth="3.5" />
    </svg>
  );
}

function Face({ mood }) {
  const lookUp = mood === 'think';
  const ey = lookUp ? 59.5 : 61;

  return (
    <g>
      {/* blush */}
      <circle cx="45" cy="68" r="4.4" fill="#F7A8A2" opacity="0.5" />
      <circle cx="75" cy="68" r="4.4" fill="#F7A8A2" opacity="0.5" />

      {/* eyes */}
      {[52, 68].map((ex) => (
        <g key={ex}>
          <circle cx={ex} cy={ey} r="3.5" fill="#22302A" />
          <circle cx={ex + 1.1} cy={ey - 1.2} r="1.2" fill="#ffffff" />
        </g>
      ))}

      {/* mouth */}
      {mood === 'cheer' && (
        <path d="M52.5 68 A8 6 0 0 0 67.5 68 Z" fill="#22302A" />
      )}
      {mood === 'think' && (
        <path
          d="M56 71 L64 70"
          stroke="#22302A"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      {(mood === 'wave' || mood === 'heart') && (
        <path
          d="M53 68 Q60 76 67 68"
          fill="none"
          stroke="#22302A"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

function MoodExtras({ mood }) {
  const sleeve = {
    stroke: '#38B6FF',
    strokeWidth: 10,
    strokeLinecap: 'round',
    fill: 'none',
  };

  if (mood === 'wave') {
    return (
      <g>
        <path d="M78 96 L90 72" {...sleeve} />
        <circle cx="93" cy="64" r="8.4" fill="#F6CBA2" />
        <path
          d="M103 52 L107 47 M105 60 L111 59"
          stroke="#7ED957"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (mood === 'think') {
    return (
      <g>
        <rect x="56" y="10" width="24" height="20" rx="9" fill="#ffffff" stroke="#CBD5E1" strokeWidth="1.6" />
        <circle cx="74" cy="34" r="3.4" fill="#ffffff" stroke="#CBD5E1" strokeWidth="1.4" />
        <text
          x="68"
          y="20"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="15"
          fontWeight="900"
          fill="#38B6FF"
        >
          ?
        </text>
      </g>
    );
  }

  if (mood === 'cheer') {
    return (
      <g>
        <path d="M42 92 L30 60 M78 92 L90 60" {...sleeve} />
        <circle cx="27" cy="52" r="8.4" fill="#F6CBA2" />
        <circle cx="93" cy="52" r="8.4" fill="#F6CBA2" />
        {[
          [36, 22],
          [84, 22],
          [18, 72],
          [102, 72],
        ].map(([cx, cy]) => (
          <path
            key={`${cx}-${cy}`}
            d={`M${cx} ${cy - 8} Q${cx + 1.44} ${cy - 1.44} ${cx + 8} ${cy} Q${cx + 1.44} ${
              cy + 1.44
            } ${cx} ${cy + 8} Q${cx - 1.44} ${cy + 1.44} ${cx - 8} ${cy} Q${cx - 1.44} ${
              cy - 1.44
            } ${cx} ${cy - 8} Z`}
            fill="#7ED957"
          />
        ))}
      </g>
    );
  }

  // heart
  return (
    <g>
      <path
        d="M60 109.36 C43.8 98.56 51.36 86.2 60 95.92 C68.64 86.2 76.2 98.56 60 109.36 Z"
        fill="#EF4444"
      />
      <circle cx="47" cy="106" r="7.4" fill="#F6CBA2" />
      <circle cx="73" cy="106" r="7.4" fill="#F6CBA2" />
    </g>
  );
}
