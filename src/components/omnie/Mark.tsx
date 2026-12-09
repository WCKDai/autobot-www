import * as React from 'react';
import kitData from '../../../brand/kit.json';
import { cn } from '@/lib/utils';

// The octopus and its curl (brand/kit.json, Omnie's `symbol`). Server-rendered only: never import this into an
// island, or the kit's JSON would ship to the browser.
const symbol = (kitData as unknown as { brands: { omnie: { symbol: { viewBox: string; d: string; curl: { viewBox: string; d: string } } } } }).brands.omnie.symbol;

type MarkProps = React.ComponentProps<'svg'> & { label?: string };

function a11y(label?: string) {
  return label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
}

/** The octopus, pure crisp vector in currentColor with no background. */
export function Octopus({ label, className, ...props }: MarkProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={symbol.viewBox} fill="currentColor" shapeRendering="geometricPrecision" focusable="false" className={cn('shrink-0 text-white', className)} {...a11y(label)} {...props}>
      <path d={symbol.d} />
    </svg>
  );
}

/** The curl: one arm's tightening tip, the motif that runs through the page. Decorative, in currentColor. */
export function Curl({ className, ...props }: React.ComponentProps<'svg'>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={symbol.curl.viewBox} fill="currentColor" shapeRendering="geometricPrecision" focusable="false" aria-hidden="true" data-curl="" className={cn('shrink-0', className)} {...props}>
      <path d={symbol.curl.d} />
    </svg>
  );
}

/** A section's marker: the curl, then the section's number and name in mono. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('text-muted-foreground flex items-center gap-2 font-mono text-xs', className)}>
      <Curl className="h-2.5 w-auto opacity-80" />
      {children}
    </p>
  );
}
