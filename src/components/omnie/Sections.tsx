import * as React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarRange,
  Check,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Monitor,
  ShieldCheck,
  Sparkles,
  SunMoon,
  TrendingDown,
  Users,
  X,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Curl, Octopus } from './Mark';
import { Keep } from './Keep';

// The Omnie homepage's static sections. Rendered on the server only: no client directive, no JavaScript.

export type QuestionItem = {
  question: string;
  answerSource: string;
};

/** The five questions under the hero, numbered, each linked to where Omnie answers it. */
export function Questions({ label, questions }: { label: string; questions: QuestionItem[] }) {
  return (
    <div>
      <p id="asks-label" className="text-muted-foreground mb-4 font-mono text-xs">{label}</p>
      <ul
        aria-labelledby="asks-label"
        className="bg-border omnie-panel grid gap-px overflow-hidden rounded-xl border lg:grid-cols-5"
      >
        {questions.map((item, index) => (
          <li key={item.question} className="bg-card flex flex-col justify-between gap-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground font-mono text-xs tabular-nums" aria-hidden="true">0{index + 1}</span>
              <span className="bg-muted text-muted-foreground rounded border px-1.5 py-0.5 font-mono text-[10px]">
                {item.answerSource}
              </span>
            </div>
            <span className="text-foreground text-sm font-medium leading-snug">{item.question}</span>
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

export type ChapterItem = {
  id: 'forecast' | 'timeline' | 'crew' | 'ask';
  eyebrow: string;
  badge: string;
  title: string;
  description: string;
  points: { label: string; detail: string }[];
  windowTitle: string;
  image: { src: string; srcset: string; sizes: string; width: number; height: number; alt: string };
  reverse?: boolean;
};

const CHAPTER_ICON = {
  forecast: TrendingDown,
  timeline: CalendarRange,
  crew: Users,
  ask: Sparkles,
} as const;

/** Full-scale alternating editorial chapters: large readable macOS windows paired with concrete facts. */
export function Chapters({ items }: { items: ChapterItem[] }) {
  return (
    <div className="mt-14 space-y-20 md:space-y-28">
      {items.map(item => {
        const Icon = CHAPTER_ICON[item.id];
        return (
          <article
            key={item.id}
            className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12"
          >
            <div className={item.reverse ? 'min-w-0 lg:order-2 lg:col-span-5' : 'min-w-0 lg:col-span-5'}>
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-muted-foreground flex items-center gap-2 font-mono text-xs">
                  <Icon className="size-3.5" aria-hidden="true" />
                  <span>{item.eyebrow}</span>
                </p>
                <span className="bg-muted text-muted-foreground rounded-md border px-2 py-0.5 font-mono text-[11px]">
                  {item.badge}
                </span>
              </div>
              <h3 className="text-foreground mt-4 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
                <Keep text={item.title} />
              </h3>
              <p className="text-muted-foreground mt-4 text-base leading-relaxed">
                <Keep text={item.description} />
              </p>
              <dl className="mt-6 space-y-3 border-t pt-6">
                {item.points.map(point => (
                  <div key={point.label} className="flex items-start gap-3">
                    <span className="bg-card text-foreground mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border" aria-hidden="true">
                      <Check className="size-3" />
                    </span>
                    <div className="text-sm leading-relaxed">
                      <dt className="text-foreground inline font-medium"><Keep text={point.label} /></dt>
                      <span className="text-muted-foreground" aria-hidden="true"> — </span>
                      <dd className="text-muted-foreground inline"><Keep text={point.detail} /></dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>

            <div className={item.reverse ? 'min-w-0 lg:order-1 lg:col-span-7' : 'min-w-0 lg:col-span-7'}>
              <figure className="omnie-window overflow-hidden rounded-2xl border border-border/90 bg-card">
                <div className="bg-background/90 flex items-center gap-3 border-b border-border/80 px-4 py-2.5">
                  <span className="flex items-center gap-1.5" aria-hidden="true">
                    <i className="size-2.5 rounded-full bg-[#3a3a40]" />
                    <i className="size-2.5 rounded-full bg-[#3a3a40]" />
                    <i className="size-2.5 rounded-full bg-[#3a3a40]" />
                  </span>
                  <span className="text-muted-foreground mx-auto truncate font-mono text-xs">
                    {item.windowTitle}
                  </span>
                  <span className="hidden w-10 sm:inline-block" aria-hidden="true" />
                </div>
                <div className="bg-[#0c0c0e] aspect-[1920/1270] w-full overflow-hidden">
                  <img
                    src={item.image.src}
                    srcSet={item.image.srcset}
                    sizes={item.image.sizes}
                    width={item.image.width}
                    height={item.image.height}
                    alt={item.image.alt}
                    loading="lazy"
                    decoding="async"
                    className="block h-full w-full object-cover object-top"
                  />
                </div>
              </figure>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export type ThemeSplitProps = {
  eyebrow: string;
  badge: string;
  title: string;
  description: string;
  darkLabel: string;
  lightLabel: string;
  caption: string;
  darkImage: { src: string; srcset: string; sizes: string; width: number; height: number; alt: string };
  lightImage: { src: string; srcset: string; sizes: string; width: number; height: number };
};

/** Full-width 50/50 pixel-aligned Dark / Light split-screen showcase of Omnie Project v0.12. */
export function ThemeSplit({
  eyebrow,
  badge,
  title,
  description,
  darkLabel,
  lightLabel,
  caption,
  darkImage,
  lightImage,
}: ThemeSplitProps) {
  return (
    <div className="mt-20 border-t pt-16 md:mt-28 md:pt-20">
      <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-muted-foreground flex items-center gap-2 font-mono text-xs">
              <SunMoon className="size-3.5" aria-hidden="true" />
              <span>{eyebrow}</span>
            </p>
            <span className="bg-muted text-muted-foreground rounded-md border px-2 py-0.5 font-mono text-[11px]">
              {badge}
            </span>
          </div>
          <h3 className="text-foreground mt-4 text-2xl font-semibold tracking-tight text-balance sm:text-4xl">
            <Keep text={title} />
          </h3>
        </div>
        <p className="text-muted-foreground text-sm leading-relaxed sm:text-base">
          <Keep text={description} />
        </p>
      </div>

      <figure className="omnie-window mt-8 overflow-hidden rounded-2xl border border-border/90 bg-card">
        <div className="bg-background/90 flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-4 py-2.5 font-mono text-xs text-muted-foreground">
          <span className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <i className="size-2.5 rounded-full bg-[#3a3a40]" />
              <i className="size-2.5 rounded-full bg-[#3a3a40]" />
              <i className="size-2.5 rounded-full bg-[#3a3a40]" />
            </span>
            <span className="text-foreground">{darkLabel}</span>
          </span>
          <span className="text-foreground">{lightLabel}</span>
        </div>
        <div className="relative aspect-[1920/1270] w-full overflow-hidden bg-[#0c0c0e]">
          {/* Single combined accessible description on the dark layer; light layer is decorative visual counterpart */}
          <img
            src={lightImage.src}
            srcSet={lightImage.srcset}
            sizes={lightImage.sizes}
            width={lightImage.width}
            height={lightImage.height}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover object-left-top"
          />
          <img
            src={darkImage.src}
            srcSet={darkImage.srcset}
            sizes={darkImage.sizes}
            width={darkImage.width}
            height={darkImage.height}
            alt={darkImage.alt}
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 block h-full w-full object-cover object-left-top [clip-path:inset(0_50%_0_0)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-px bg-zinc-400/80"
          />
        </div>
        <figcaption className="bg-background/80 text-muted-foreground flex items-center gap-2 border-t px-4 py-3 text-xs">
          <Curl className="h-2 w-auto" />
          <span>{caption}</span>
        </figcaption>
      </figure>
    </div>
  );
}

const FEATURE_ICONS = [Monitor, FileSpreadsheet, ShieldCheck, Lock] as const;

/** What Omnie Project does, as four structured cards. The curl surfaces on hover. */
export function Features({ features }: { features: [string, string[]][] }) {
  return (
    <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
