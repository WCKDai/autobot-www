import * as React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Keep } from './Keep';

// Interactive desktop app showcase: switches between real high-DPI captures of Omnie Project v0.12
// framed inside a macOS window bezel. Hydrated (client:visible) for the tabs alone; every panel
// is rendered in the HTML (forceMount) so the page reads cleanly without JavaScript.
// Must not import Mark.tsx (so brand/kit.json never ships to the browser).

export type ShowcaseView = {
  id: string;
  tab: string;
  shortcut?: string;
  windowTitle: string;
  summary: string;
  highlights: string[];
  src: string;
  width: number;
  height: number;
  alt: string;
};

export type AppShowcaseProps = {
  tabsLabel: string;
  appName: string;
  exampleBadge: string;
  fictionalNote: string;
  views: ShowcaseView[];
};

export default function AppShowcase({
  tabsLabel,
  appName,
  exampleBadge,
  fictionalNote,
  views,
}: AppShowcaseProps) {
  const first = views[0]?.id ?? 'projects';

  return (
    <Tabs defaultValue={first} className="w-full" data-app-showcase>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <TabsList
          aria-label={tabsLabel}
          className="bg-card/90 border-border/80 flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl border p-1 md:w-fit"
        >
          {views.map(view => (
            <TabsTrigger
              key={view.id}
              value={view.id}
              className="data-[state=active]:bg-secondary data-[state=active]:text-foreground text-muted-foreground hover:text-foreground inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors md:flex-initial md:px-3.5 md:text-sm"
            >
              <span>{view.tab}</span>
              {view.shortcut && (
                <kbd className="border-border/80 bg-background/60 text-muted-foreground hidden rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none lg:inline-block">
                  {view.shortcut}
                </kbd>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        <p className="text-muted-foreground shrink-0 font-mono text-xs sm:whitespace-nowrap">{exampleBadge}</p>
      </div>

      {views.map((view, index) => (
        <TabsContent
          key={view.id}
          value={view.id}
          forceMount
          className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden"
        >
          <figure className="omnie-window overflow-hidden rounded-2xl border border-border/90 bg-card shadow-2xl shadow-black/50">
            {/* Authentic macOS desktop window chrome */}
            <div className="bg-background/85 flex items-center gap-3 border-b border-border/80 px-4 py-2.5">
              <span className="flex items-center gap-1.5" aria-hidden="true">
                <i className="size-2.5 rounded-full bg-[#3a3a40]" />
                <i className="size-2.5 rounded-full bg-[#3a3a40]" />
                <i className="size-2.5 rounded-full bg-[#3a3a40]" />
              </span>
              <span className="text-muted-foreground mx-auto flex items-center gap-2 truncate font-mono text-xs">
                <span className="text-foreground font-medium">{appName}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{view.windowTitle}</span>
              </span>
              <span className="hidden w-12 text-right font-mono text-[11px] text-muted-foreground sm:inline-block" aria-hidden="true">
                {view.shortcut ?? ''}
              </span>
            </div>

            {/* Razor-sharp high-DPI capture of Omnie Project */}
            <div className="bg-[#0c0c0e] relative aspect-[1920/1270] w-full overflow-hidden">
              <img
                src={view.src}
                width={view.width}
                height={view.height}
                alt={view.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding={index === 0 ? 'sync' : 'async'}
                className="block h-full w-full object-cover object-top"
              />
            </div>

            {/* Concise caption bar under the window */}
            <figcaption className="bg-background/70 flex flex-col gap-3 border-t border-border/80 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
              <p className="text-foreground text-sm leading-relaxed">
                <Keep text={view.summary} />
              </p>
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground lg:shrink-0">
                {view.highlights.map(item => (
                  <li key={item} className={cn('inline-flex items-center gap-1.5')}>
                    <span className="bg-muted-foreground/70 size-1 rounded-full" aria-hidden="true" />
                    <span><Keep text={item} /></span>
                  </li>
                ))}
              </ul>
            </figcaption>
          </figure>
        </TabsContent>
      ))}

      <p className="text-muted-foreground mt-3 text-xs">{fictionalNote}</p>
    </Tabs>
  );
}
