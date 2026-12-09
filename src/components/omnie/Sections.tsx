import * as React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarRange,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Monitor,
  ShieldCheck,
  Sparkles,
  SunMoon,
  Users,
  X,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Curl, Octopus } from './Mark';
import { Keep } from './Keep';

// The Omnie homepage's static sections. Rendered on the server only: no client directive, no JavaScript.

/** The five questions under the hero, numbered. */
export function Questions({ label, questions }: { label: string; questions: string[] }) {
  return (
    <div>
      <p id="asks-label" className="text-muted-foreground mb-4 font-mono text-xs">{label}</p>
      <ul
        aria-labelledby="asks-label"
        className="bg-border omnie-panel grid gap-px overflow-hidden rounded-xl border lg:grid-cols-5"
      >
        {questions.map((question, index) => (
          <li key={question} className="bg-card flex flex-col justify-between gap-3 p-4 sm:p-5">
            <span className="text-muted-foreground font-mono text-xs tabular-nums" aria-hidden="true">0{index + 1}</span>
            <span className="text-foreground text-sm font-medium leading-snug">{question}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type FlowStep = {
  name: string;
  role: string;
  tag: string;
  text: string;
  detail: string;
};

/** e-conomic & Budgetark → Omnie Connect → Omnie Project, as three architectural cards and two arrows. */
export function Flow({ steps }: { steps: FlowStep[] }) {
  return (
    <ol className="mt-10 grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch md:gap-0">
      {steps.map((step, index) => (
        <React.Fragment key={step.name}>
          <li className="flex">
            <Card className="omnie-panel w-full gap-4 rounded-xl">
              <CardHeader className="gap-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-muted-foreground flex items-center gap-2 font-mono text-xs">
                    <span className="tabular-nums">0{index + 1}</span>
                    <span aria-hidden="true">·</span>
                    {step.role}
                  </p>
                  <span className="bg-muted text-muted-foreground rounded-md border px-2 py-0.5 font-mono text-[11px]">
                    {step.tag}
                  </span>
                </div>
                <CardTitle className="flex items-center gap-2.5 text-lg tracking-tight">
                  {index === 0 ? (
                    <BookOpen className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Octopus className="size-5 shrink-0" />
                  )}
                  <h3>{step.name}</h3>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <p className="text-muted-foreground text-sm leading-relaxed"><Keep text={step.text} /></p>
                <p className="text-muted-foreground border-t pt-3 font-mono text-xs leading-relaxed">
                  <Keep text={step.detail} />
                </p>
              </CardContent>
            </Card>
          </li>
          {index < steps.length - 1 && (
            <li aria-hidden="true" className="text-muted-foreground flex items-center justify-center md:px-3">
              <span className="bg-card flex size-8 items-center justify-center rounded-full border">
                <ArrowRight className="hidden size-4 md:block" />
                <ArrowDown className="size-4 md:hidden" />
              </span>
            </li>
          )}
        </React.Fragment>
      ))}
    </ol>
  );
}

export type SpotlightCard = {
  id: 'timeline' | 'crew' | 'ask' | 'themes';
  eyebrow: string;
  title: string;
  description: string;
  badge: string;
  image: { src: string; width: number; height: number; alt: string };
  secondaryImage?: { src: string; width: number; height: number; alt: string };
  secondaryLabel?: string;
  primaryLabel?: string;
};

const SPOTLIGHT_ICON = {
  timeline: CalendarRange,
  crew: Users,
  ask: Sparkles,
  themes: SunMoon,
} as const;

/** Focused visual deep-dives into the real desktop app views (Timeline, Crew, Ask AI, Dark & Light themes). */
export function Spotlights({ items }: { items: SpotlightCard[] }) {
  return (
    <div className="mt-12 grid gap-4 lg:grid-cols-2">
      {items.map(item => {
        const Icon = SPOTLIGHT_ICON[item.id];
        return (
          <article
            key={item.id}
            className="omnie-panel bg-card group flex flex-col overflow-hidden rounded-xl border"
          >
            <div className="flex flex-col gap-3 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-muted-foreground flex items-center gap-2 font-mono text-xs">
                  <Icon className="size-3.5" aria-hidden="true" />
                  <span>{item.eyebrow}</span>
                </p>
                <span className="bg-muted text-muted-foreground rounded-md border px-2 py-0.5 font-mono text-[11px]">
                  {item.badge}
                </span>
              </div>
              <h3 className="text-foreground text-lg font-semibold tracking-tight sm:text-xl">
                <Keep text={item.title} />
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                <Keep text={item.description} />
              </p>
            </div>

            {item.secondaryImage ? (
              <div className="bg-background/70 mt-auto border-t px-4 pt-4 sm:px-5 sm:pt-5">
                <div className="overflow-hidden rounded-t-lg border border-b-0 bg-[#0c0c0e]">
                  <div className="flex items-center justify-between border-b border-border/80 bg-background/90 px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="flex gap-1" aria-hidden="true">
                        <i className="size-1.5 rounded-full bg-[#3a3a40]" />
                        <i className="size-1.5 rounded-full bg-[#3a3a40]" />
                        <i className="size-1.5 rounded-full bg-[#3a3a40]" />
                      </span>
                      <span className="ml-1">{item.primaryLabel}</span>
                    </span>
                    <span>{item.secondaryLabel}</span>
                  </div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={item.secondaryImage.src}
                      width={item.secondaryImage.width}
                      height={item.secondaryImage.height}
                      alt={item.secondaryImage.alt}
                      decoding="async"
                      className="block h-full w-full object-cover object-left-top"
                    />
                    <img
                      src={item.image.src}
                      width={item.image.width}
                      height={item.image.height}
                      alt={item.image.alt}
                      decoding="async"
                      className="pointer-events-none absolute inset-0 block h-full w-full object-cover object-left-top [clip-path:inset(0_50%_0_0)]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-px bg-zinc-400/70"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-background/70 mt-auto border-t px-4 pt-4 sm:px-5 sm:pt-5">
                <div className="overflow-hidden rounded-t-lg border border-b-0 bg-[#0c0c0e]">
                  <div className="flex items-center gap-1.5 border-b border-border/80 bg-background/90 px-3 py-1.5" aria-hidden="true">
                    <i className="size-1.5 rounded-full bg-[#3a3a40]" />
                    <i className="size-1.5 rounded-full bg-[#3a3a40]" />
                    <i className="size-1.5 rounded-full bg-[#3a3a40]" />
                  </div>
                  <img
                    src={item.image.src}
                    width={item.image.width}
                    height={item.image.height}
                    alt={item.image.alt}
                    decoding="async"
                    className={
                      item.id === 'ask'
                        ? 'block aspect-[16/10] w-full object-cover object-right-top'
                        : 'block aspect-[16/10] w-full object-cover object-left-top'
                    }
                  />
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

const FEATURE_ICONS = [Monitor, FileSpreadsheet, ShieldCheck, Lock] as const;

/** What Omnie Project does, as four structured cards. The curl surfaces on hover. */
export function Features({ features }: { features: [string, string[]][] }) {
  return (
    <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {features.map(([heading, items], index) => {
        const Icon = FEATURE_ICONS[index % FEATURE_ICONS.length];
        return (
          <Card key={heading} className="omnie-panel group relative gap-3 rounded-xl py-5">
            <Curl className="text-muted-foreground absolute top-5 right-5 h-3 w-auto opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <CardHeader className="px-5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Icon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                <h3>{heading}</h3>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5">
              <ul className="text-muted-foreground space-y-2.5 text-sm leading-relaxed">
                {items.map(item => <li key={item}><Keep text={item} /></li>)}
              </ul>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

type ConnectProps = {
  readsTitle: string;
  reads: string[];
  neverTitle: string;
  never: string[];
  keyTitle: string;
  keyText: string;
  where: string;
};

/** What Omnie Connect answers, what it never does, and how access works. */
export function Connect({ readsTitle, reads, neverTitle, never, keyTitle, keyText, where }: ConnectProps) {
  const list = (items: string[], Icon: typeof X) => (
    <ul className="space-y-3">
      {items.map(item => (
        <li key={item} className="flex gap-3 text-sm leading-relaxed">
          <span className="bg-muted text-muted-foreground mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border" aria-hidden="true"><Icon className="size-3" /></span>
          <span><Keep text={item} /></span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="mt-10 grid gap-3 lg:grid-cols-3">
      <Card className="omnie-panel gap-5 rounded-xl">
        <CardHeader><CardTitle className="text-base"><h3>{readsTitle}</h3></CardTitle></CardHeader>
        <CardContent>{list(reads, ArrowLeft)}</CardContent>
      </Card>
      <Card className="omnie-panel gap-5 rounded-xl">
        <CardHeader><CardTitle className="text-base"><h3>{neverTitle}</h3></CardTitle></CardHeader>
        <CardContent>{list(never, X)}</CardContent>
      </Card>
      <Card className="omnie-panel gap-5 rounded-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><KeyRound className="text-muted-foreground size-4" aria-hidden="true" /><h3>{keyTitle}</h3></CardTitle>
          <CardDescription className="leading-relaxed">{keyText}</CardDescription>
        </CardHeader>
        <CardContent className="mt-auto">
          <Separator className="mb-4" />
          <p className="text-muted-foreground text-sm">{where}</p>
          <a className="mt-1 inline-flex items-center gap-2 font-mono text-sm whitespace-nowrap underline decoration-muted-foreground/60 underline-offset-4 hover:decoration-foreground" href="https://e-conomic.omnie.dk" rel="noopener">e-conomic.omnie.dk</a>
        </CardContent>
      </Card>
    </div>
  );
}
