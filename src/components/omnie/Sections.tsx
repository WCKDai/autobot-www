import * as React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, KeyRound, X } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Curl, Octopus } from './Mark';
import { Keep } from './Keep';

// The Omnie homepage's static sections. Rendered on the server only: no client directive, no JavaScript.

/** The five questions under the hero, numbered. */
export function Questions({ label, questions }: { label: string; questions: string[] }) {
  return (
    <div>
      <p id="asks-label" className="text-muted-foreground mb-4 text-sm">{label}</p>
      <ul aria-labelledby="asks-label" className="bg-border grid gap-px overflow-hidden rounded-lg border lg:grid-cols-5">
        {questions.map((question, index) => (
          <li key={question} className="bg-card flex gap-3 p-4">
            <span className="text-muted-foreground pt-px font-mono text-xs tabular-nums" aria-hidden="true">0{index + 1}</span>
            <span className="text-sm font-medium leading-snug">{question}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** e-conomic → Omnie Connect → Omnie Project, as three cards and two arrows. */
export function Flow({ steps }: { steps: [string, string, string][] }) {
  return (
    <ol className="mt-10 grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch md:gap-0">
      {steps.map(([name, role, text], index) => (
        <React.Fragment key={name}>
          <li className="flex">
            <Card className="w-full gap-4 rounded-lg">
              <CardHeader className="gap-3">
                <p className="text-muted-foreground flex items-center gap-2 font-mono text-xs">
                  <span className="tabular-nums">0{index + 1}</span>
                  <span aria-hidden="true">·</span>
                  {role}
                </p>
                <CardTitle className="flex items-center gap-2.5 text-lg tracking-tight">
                  {index > 0 ? <Octopus className="size-5" /> : <BookOpen className="text-muted-foreground size-5" aria-hidden="true" />}
                  <h3>{name}</h3>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm leading-relaxed"><Keep text={text} /></p>
              </CardContent>
            </Card>
          </li>
          {index < steps.length - 1 && (
            <li aria-hidden="true" className="text-muted-foreground flex items-center justify-center md:px-3">
              <span className="bg-background flex size-8 items-center justify-center rounded-full border">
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

/** What Omnie Project does, as four cards. The curl surfaces on hover. */
export function Features({ features }: { features: [string, string[]][] }) {
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {features.map(([heading, items]) => (
        <Card key={heading} className="group relative gap-3 rounded-lg py-5">
          <Curl className="text-muted-foreground absolute top-5 right-5 h-3 w-auto opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <CardHeader className="px-5">
            <CardTitle className="text-sm"><h3>{heading}</h3></CardTitle>
          </CardHeader>
          <CardContent className="px-5">
            <ul className="text-muted-foreground space-y-2 text-sm leading-relaxed">
              {items.map(item => <li key={item}><Keep text={item} /></li>)}
            </ul>
          </CardContent>
        </Card>
      ))}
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
      <Card className="gap-5 rounded-lg">
        <CardHeader><CardTitle className="text-base"><h3>{readsTitle}</h3></CardTitle></CardHeader>
        <CardContent>{list(reads, ArrowLeft)}</CardContent>
      </Card>
      <Card className="gap-5 rounded-lg">
        <CardHeader><CardTitle className="text-base"><h3>{neverTitle}</h3></CardTitle></CardHeader>
        <CardContent>{list(never, X)}</CardContent>
      </Card>
      <Card className="gap-5 rounded-lg">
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
