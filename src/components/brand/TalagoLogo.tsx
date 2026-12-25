import Link from 'next/link';

interface TalagoLogoProps {
  href?: string;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  /** Force white wordmark regardless of theme (e.g. over dark hero imagery) */
  inverted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { text: 'text-lg tracking-[0.22em]', o: 'h-[0.74em] w-[0.74em] border-[0.16em]', dot: 'h-[0.26em] w-[0.26em]', sub: 'text-[8px] tracking-[0.3em]' },
  md: { text: 'text-xl sm:text-2xl tracking-[0.24em]', o: 'h-[0.74em] w-[0.74em] border-[0.17em]', dot: 'h-[0.26em] w-[0.26em]', sub: 'text-[9px] tracking-[0.34em]' },
  lg: { text: 'text-3xl sm:text-4xl tracking-[0.24em]', o: 'h-[0.74em] w-[0.74em] border-[0.18em]', dot: 'h-[0.27em] w-[0.27em]', sub: 'text-[10px] tracking-[0.36em]' },
};

/**
 * Official TALAGO Wordmark — geometric sans-serif with the warm sun gold
 * dot centered INSIDE the letter "O", matching the approved brand identity.
 */
export default function TalagoLogo({
  href = '/',
  size = 'md',
  showSubtitle = false,
  inverted = false,
  className = '',
}: TalagoLogoProps) {
  const s = SIZE_MAP[size];
  const colorClass = inverted ? 'text-[#F4F7FA]' : 'text-ink';
  const ringBorder = inverted ? 'border-[#F4F7FA]' : 'border-current';
  const dotColor = inverted ? 'bg-[#E8C15D]' : 'bg-[var(--brand-gold)]';

  const content = (
    <span className={`inline-flex flex-col items-start leading-none select-none ${className}`}>
      <span
        data-brand-wordmark="talago"
        className={`inline-flex items-center font-black uppercase ${s.text} ${colorClass}`}
      >
        <span>TALAG</span>
        <span
          aria-hidden="true"
          className={`relative -ml-[0.06em] inline-flex shrink-0 items-center justify-center rounded-full ${s.o} ${ringBorder}`}
        >
          <span className={`rounded-full ${s.dot} ${dotColor}`} />
        </span>
        <span className="sr-only">O</span>
      </span>
      {showSubtitle && (
        <span
          className={`mt-1.5 font-bold uppercase ${s.sub} ${
            inverted ? 'text-[#C2D1DF]' : 'text-ink-muted'
          }`}
        >
          STAYS &amp; EXPERIENCES
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} aria-label="TALAGO — Stays & Experiences" className="group inline-flex items-center transition-opacity hover:opacity-90">
      {content}
    </Link>
  );
}
