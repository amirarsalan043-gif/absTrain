import type { ExercisePose } from '../types'

interface Props {
  pose: ExercisePose
  className?: string
  accent?: string
}

/**
 * Minimalist geometric athletic line-art poses so every move has a clean,
 * instant visual cue without cluttering the interface.
 */
export function ExerciseIllustration({ pose, className = 'w-28 h-20', accent = '#FF6B3D' }: Props) {
  const stroke = '#E6ECF5'
  const common = {
    fill: 'none',
    strokeWidth: 3.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }

  return (
    <svg viewBox="0 0 140 90" className={className} aria-hidden="true">
      {/* Subtle floor mat line */}
      <line x1="16" y1="78" x2="124" y2="78" stroke="#252C3D" strokeWidth="2.5" strokeLinecap="round" />

      {pose === 'plank' && (
        <g {...common}>
          <circle cx="104" cy="44" r="6.5" stroke={accent} />
          <path d="M98 49 L48 56 L26 73" stroke={stroke} />
          <path d="M92 50 L92 67 L104 74" stroke={stroke} />
          <path d="M62 46 L82 46" stroke={accent} strokeWidth="2.5" strokeDasharray="4 4" />
        </g>
      )}

      {pose === 'side-plank' && (
        <g {...common}>
          <circle cx="102" cy="34" r="6.5" stroke={accent} />
          <path d="M96 40 L54 58 L26 74" stroke={stroke} />
          <path d="M88 45 L88 74" stroke={stroke} />
          <path d="M84 44 L80 22" stroke={accent} />
        </g>
      )}

      {pose === 'mountain-climber' && (
        <g {...common}>
          <circle cx="106" cy="40" r="6.5" stroke={accent} />
          <path d="M100 45 L56 54 L26 74" stroke={stroke} />
          <path d="M94 46 L94 74" stroke={stroke} />
          <path d="M58 54 L76 62 L66 74" stroke={accent} />
        </g>
      )}

      {pose === 'crunch' && (
        <g {...common}>
          <circle cx="44" cy="46" r="6.5" stroke={accent} />
          <path d="M48 53 L64 72 L86 52 L106 74" stroke={stroke} />
          <path d="M52 54 L70 46" stroke={accent} />
        </g>
      )}

      {pose === 'leg-raise' && (
        <g {...common}>
          <circle cx="34" cy="68" r="6.5" stroke={accent} />
          <path d="M41 72 L76 72 L96 26" stroke={stroke} />
          <path d="M52 72 L74 72" stroke={stroke} />
          <path d="M104 38 C108 48 106 58 98 64" stroke={accent} strokeWidth="2.5" strokeDasharray="4 4" />
        </g>
      )}

      {pose === 'flutter' && (
        <g {...common}>
          <circle cx="30" cy="64" r="6.5" stroke={accent} />
          <path d="M37 68 L70 72 L114 54" stroke={stroke} />
          <path d="M70 72 L114 68" stroke={accent} />
          <path d="M50 70 L72 74" stroke={stroke} />
        </g>
      )}

      {pose === 'bicycle' && (
        <g {...common}>
          <circle cx="42" cy="48" r="6.5" stroke={accent} />
          <path d="M48 54 L66 72 L84 50 L68 50" stroke={stroke} />
          <path d="M66 72 L110 58" stroke={stroke} />
          <path d="M52 54 L72 48" stroke={accent} />
        </g>
      )}

      {pose === 'twist' && (
        <g {...common}>
          <circle cx="52" cy="32" r="6.5" stroke={accent} />
          <path d="M56 39 L68 68 L92 54 L106 66" stroke={stroke} />
          <path d="M60 48 L82 44" stroke={accent} />
          <path d="M60 48 L44 52" stroke={accent} />
        </g>
      )}

      {pose === 'dead-bug' && (
        <g {...common}>
          <circle cx="34" cy="68" r="6.5" stroke={accent} />
          <path d="M41 72 L78 72" stroke={stroke} />
          <path d="M52 72 L52 40" stroke={stroke} />
          <path d="M78 72 L78 48 L100 48" stroke={stroke} />
          <path d="M78 72 L114 64" stroke={accent} />
        </g>
      )}

      {pose === 'v-up' && (
        <g {...common}>
          <circle cx="44" cy="30" r="6.5" stroke={accent} />
          <path d="M48 37 L68 72 L102 32" stroke={stroke} />
          <path d="M54 46 L86 38" stroke={accent} />
        </g>
      )}

      {pose === 'high-knees' && (
        <g {...common}>
          <circle cx="70" cy="18" r="6.5" stroke={accent} />
          <path d="M70 25 L68 50 L64 74" stroke={stroke} />
          <path d="M68 50 L90 48 L90 66" stroke={accent} />
          <path d="M69 32 L52 44 M69 32 L86 38" stroke={stroke} />
        </g>
      )}

      {pose === 'jumping-jacks' && (
        <g {...common}>
          <circle cx="70" cy="20" r="6.5" stroke={accent} />
          <path d="M70 27 L70 52" stroke={stroke} />
          <path d="M70 32 L46 16 M70 32 L94 16" stroke={accent} />
          <path d="M70 52 L52 74 M70 52 L88 74" stroke={stroke} />
        </g>
      )}

      {pose === 'squat' && (
        <g {...common}>
          <circle cx="62" cy="24" r="6.5" stroke={accent} />
          <path d="M64 31 L56 54 L82 56 L80 74" stroke={stroke} />
          <path d="M62 36 L86 36" stroke={accent} />
        </g>
      )}

      {pose === 'skater' && (
        <g {...common}>
          <circle cx="74" cy="22" r="6.5" stroke={accent} />
          <path d="M72 29 L62 50 L74 74" stroke={stroke} />
          <path d="M62 50 L42 62" stroke={accent} />
          <path d="M68 34 L92 40 M68 34 L50 44" stroke={stroke} />
        </g>
      )}

      {pose === 'burpee' && (
        <g {...common}>
          <circle cx="70" cy="16" r="6.5" stroke={accent} />
          <path d="M70 23 L70 48 L62 66 M70 48 L78 66" stroke={stroke} />
          <path d="M70 28 L56 12 M70 28 L84 12" stroke={accent} />
          <path d="M46 70 L94 70" stroke={accent} strokeWidth="2" strokeDasharray="3 4" />
        </g>
      )}

      {pose === 'stretch' && (
        <g {...common}>
          <circle cx="96" cy="44" r="6.5" stroke={accent} />
          <path d="M90 49 C78 40 62 40 50 52" stroke={stroke} />
          <path d="M86 50 L86 74 M52 52 L52 74" stroke={stroke} />
          <path d="M52 52 L28 50" stroke={accent} />
        </g>
      )}
    </svg>
  )
}
