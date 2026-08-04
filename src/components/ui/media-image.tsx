import Image from 'next/image';
import { siteConfig } from '@/config/site';
import { cn, seededRandom } from '@/lib/utils';

/* ==========================================================================
   MediaImage
   The template ships without binary photography. Instead, every image is a
   deterministic "studio" placeholder derived from a seed — so a fresh install
   looks intentional and complete rather than like a broken gallery. Drop in a
   real photo by passing `src` (a remote or imported URL) and it renders
   <Image> instead; nothing else has to change.

   The art style, the monogram and the film grain are all settings
   (Admin Studio → Imagery), so the placeholders can be made to feel like your
   brand instead of like a template's default.
   ========================================================================== */

/** Curated, on-brand gradient trios — soft studio backdrops. */
const PALETTES: [string, string, string][] = [
  ['#efe7db', '#d8c7ad', '#b9a488'], // warm sand
  ['#e7e9e4', '#c9cfc4', '#a9b2a3'], // sage stone
  ['#efe3dc', '#dcc2b4', '#c19a86'], // clay blush
  ['#e6e8ec', '#cdd2da', '#aab2bf'], // cool fog
  ['#efe9df', '#e0d0b8', '#cbb48f'], // oat cream
  ['#e9e4e6', '#d3c4cb', '#b7a1ac'], // dusty mauve
  ['#e3e7e7', '#c2cecd', '#9db2b0'], // eucalyptus
  ['#f0e9df', '#e6d3a9', '#d8bd7f'], // butter
  ['#e8e6e2', '#cfc9bf', '#b0a693'], // greige
  ['#ece4de', '#d7bca9', '#bd9179'], // terracotta
];

/** Neutral greys for the 'mono' style. */
const MONO: [string, string, string][] = [
  ['#f2f2f1', '#dcdcda', '#c2c2bf'],
  ['#eeeeec', '#d2d2cf', '#b4b4b0'],
  ['#f4f3f1', '#e0dedb', '#c9c6c2'],
];

function paletteFor(seed: string) {
  const mono = siteConfig.imagery.placeholderStyle === 'mono';
  const source = mono ? MONO : PALETTES;
  const p = source[Math.floor(seededRandom(seed) * source.length) % source.length];
  const angle = 120 + Math.floor(seededRandom(`${seed}a`) * 90);
  return { p, angle };
}

/**
 * Fine film grain as an inline SVG data URI. Self-contained (no network
 * request, no CSP exception) and it's what stops a CSS gradient reading as a
 * flat coloured box.
 */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E\")";

/** The layered backgrounds that make up each placeholder style. */
function layersFor(seed: string): React.CSSProperties {
  const { p, angle } = paletteFor(seed);
  const style = siteConfig.imagery.placeholderStyle;

  switch (style) {
    // Two-tone wash pulled from the store's own accent colour, so the
    // placeholders shift the moment the brand colour does.
    case 'duotone':
      return {
        backgroundImage: [
          'linear-gradient(160deg, rgb(var(--color-accent) / 0.55), transparent 62%)',
          `linear-gradient(${angle}deg, ${p[0]} 0%, ${p[2]} 100%)`,
        ].join(', '),
      };

    // Overlapping colour blooms — softer, more editorial than a linear ramp.
    case 'mesh':
      return {
        backgroundImage: [
          `radial-gradient(70% 60% at 20% 25%, ${p[0]}, transparent 70%)`,
          `radial-gradient(60% 70% at 80% 20%, ${p[1]}, transparent 70%)`,
          `radial-gradient(80% 70% at 60% 90%, ${p[2]}, transparent 70%)`,
          `linear-gradient(${angle}deg, ${p[1]}, ${p[0]})`,
        ].join(', '),
      };

    // Woven texture — reads as fabric or paper stock rather than as a screen.
    case 'linen':
      return {
        backgroundImage: [
          'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.20) 0 1px, transparent 1px 4px)',
          'repeating-linear-gradient(0deg, rgb(0 0 0 / 0.05) 0 1px, transparent 1px 4px)',
          `linear-gradient(${angle}deg, ${p[0]}, ${p[1]} 60%, ${p[2]})`,
        ].join(', '),
      };

    case 'mono':
    case 'studio':
    default:
      return {
        backgroundImage: [
          'radial-gradient(120% 80% at 30% 22%, rgb(255 255 255 / 0.55), transparent 55%)',
          'radial-gradient(120% 120% at 70% 90%, rgb(0 0 0 / 0.10), transparent 60%)',
          `linear-gradient(${angle}deg, ${p[0]} 0%, ${p[1]} 55%, ${p[2]} 100%)`,
        ].join(', '),
      };
  }
}

/** Brand initials, up to three characters, for the placeholder watermark. */
function monogramText(): string {
  const words = siteConfig.name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const initials = words.length > 1 ? words.map((w) => w[0]).join('') : words[0];
  return initials.slice(0, 3).toUpperCase();
}

interface MediaImageProps {
  seed: string;
  alt: string;
  src?: string;
  className?: string;
  /** Show the brand monogram watermark (when Imagery has it enabled). */
  monogram?: boolean;
  /** Priority image (LCP). */
  priority?: boolean;
  sizes?: string;
  rounded?: boolean;
}

export function MediaImage({
  seed,
  alt,
  src,
  className,
  monogram = true,
  priority,
  sizes = '(max-width: 768px) 100vw, 33vw',
  rounded,
}: MediaImageProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn('object-cover', rounded && 'rounded-card', className)}
      />
    );
  }

  const showMonogram = monogram && siteConfig.imagery.monogram;
  const mark = showMonogram ? monogramText() : '';

  return (
    <div
      role="img"
      aria-label={alt}
      className={cn('absolute inset-0 overflow-hidden', rounded && 'rounded-card', className)}
      style={layersFor(seed)}
    >
      {siteConfig.imagery.grain && (
        <span
          aria-hidden
          className="absolute inset-0 opacity-[0.14] mix-blend-multiply"
          style={{ backgroundImage: GRAIN }}
        />
      )}
      {mark && (
        <span
          aria-hidden
          className="absolute bottom-3 right-4 font-serif text-[13px] tracking-[0.25em] text-black/15"
        >
          {mark}
        </span>
      )}
    </div>
  );
}
