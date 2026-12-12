import * as React from 'react';
import markAsset from '@/assets/omnie/omnie-mark.webp';
import { cn } from '@/lib/utils';

// The Omnie mark is the app's glass octopus (omnie.webp in the app's repository), standing alone: a cut-out on a
// transparent ground, with no tile. It is the one image on the site and never a screenshot. Server-rendered only.
const mark = markAsset as unknown as string | { src: string };
const src = typeof mark === 'string' ? mark : mark.src;

type MarkProps = Omit<React.ComponentProps<'img'>, 'src' | 'alt'> & { label?: string };

/** The glass octopus. Decorative unless it is given a label. Sized by its className (size-*), square. */
export function Octopus({ label, className, ...props }: MarkProps) {
  return (
    <img
      src={src}
      width={384}
      height={384}
      alt={label ?? ''}
      decoding="async"
      draggable={false}
      data-omnie-mark=""
      className={cn('shrink-0 select-none object-contain', className)}
      {...props}
    />
  );
}

/** A small bead of glass, the site's quiet marker: a section's number, a list's bullet. Decorative. */
export function Bead({ className }: { className?: string }) {
  return <span aria-hidden="true" data-bead="" className={cn('omnie-bead inline-block size-2 shrink-0 rounded-full', className)} />;
}

/** A section's marker: the bead, then the section's number and name in mono. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('text-muted-foreground flex items-center gap-2 font-mono text-xs', className)}>
      <Bead />
      {children}
    </p>
  );
}
