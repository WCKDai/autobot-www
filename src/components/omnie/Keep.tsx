import * as React from 'react';

/** Text in which a hyphenated name (e-conomic, e-conomic.omnie.dk) never breaks at its hyphen. */
export function Keep({ text }: { text: string }) {
  const parts = text.split(/(e-conomic[\w.]*)/);
  return <>{parts.map((part, index) => (index % 2 ? <span key={index} className="whitespace-nowrap">{part}</span> : part))}</>;
}
