import { useState } from 'react';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/format';
const SIZES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-lg',
};
/**
 * The backend seeds every user with a placehold.co URL, which fails offline.
 * On error we fall back to initials rather than showing a broken image.
 */
export function Avatar({ name, src, size = 'md', className }) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !src.includes('placehold.co') && !failed;
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md',
        'font-semibold select-none',
        [
          'bg-[#ecdbf4] text-[#592465]',
          'bg-[#d7f3ec] text-[#006449]',
          'bg-[#d8f1ff] text-[#1264a3]',
          'bg-rose-100 text-rose-800',
          'bg-amber-100 text-amber-900',
        ][(name?.charCodeAt(0) || 0) % 5],
        SIZES[size],
        className,
      )}
    >
      {showImage ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
      {!showImage && <span className="sr-only">{name}</span>}
    </span>
  );
}
/** Overlapping avatar row with a "+N" overflow chip. */
export function AvatarGroup({ people, max = 4, size = 'sm' }) {
  const visible = people.slice(0, max);
  const overflow = people.length - visible.length;
  return (
    <div className="flex items-center">
      {visible.map((person, index) => (
        <Avatar
          key={`${person.name}-${index}`}
          name={person.name}
          src={person.src}
          size={size}
          className={cn('ring-2 ring-surface', index > 0 && '-ml-2')}
        />
      ))}

      {overflow > 0 && (
        <span
          className={cn(
            '-ml-2 inline-flex items-center justify-center rounded-full',
            'border border-border bg-elevated font-medium text-muted ring-2 ring-surface',
            SIZES[size],
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
