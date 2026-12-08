import * as React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { Keep } from './Keep';

// The Omnie Project example: the project list and one project's page, in three tabs. Hydrated (client:visible)
// for the tabs alone. Every string and figure arrives formatted from the server, so the client renders exactly
// what the server did. It must not import Mark.tsx (the kit's JSON would ship with it).

export type ExampleView = {
  projectsLabel: string;
  vsBudgetLabel: string;
  projects: { id: string; name: string; delta: string; warn: boolean; current: boolean }[];
  title: string;
  asOf: string;
  figures: { label: string; value: string }[];
  tabsLabel: string;
  tabs: { overview: string; economic: string; months: string };
  overview: {
    ending: string;
    expected: string;
    big: string;
    bigUnit: string;
    verdict: string;
    why: string;
    whyText: string;
    progress: string;
    meters: { label: string; value: number }[];
  };
  economic: {
    caption: string;
    costType: string;
    amount: string;
    rows: { label: string; value: string }[];
    total: { label: string; value: string };
    invoiced: { label: string; value: string };
    card: string;
    cardText: string;
  };
  months: {
    title: string;
    columns: [string, string, string];
    rows: { month: string; booked: string; bookedShare: number; invoiced: string; invoicedShare: number }[];
  };
};

const panel = 'data-[state=inactive]:hidden mt-4';
// On a phone the three labels wrap inside equal columns; from sm up they sit on one line.
const trigger = 'min-h-9 px-1 py-1.5 text-xs leading-tight whitespace-normal sm:px-3 sm:text-sm sm:whitespace-nowrap';

export default function ProjectExample({ view }: { view: ExampleView }) {
  const { overview, economic, months } = view;
  return (
    <div className="grid lg:grid-cols-[230px_minmax(0,1fr)]">
      <div className="bg-background/40 border-b p-3 lg:border-r lg:border-b-0">
        <p className="text-muted-foreground mb-2 flex justify-between gap-2 px-2 text-xs">
          <span>{view.projectsLabel}</span>
          <span>{view.vsBudgetLabel}</span>
        </p>
        <ul className="grid gap-0.5 sm:grid-cols-2 lg:grid-cols-1">
          {view.projects.map(project => (
            <li
              key={project.id}
              aria-current={project.current ? 'true' : undefined}
              className={cn('flex items-center justify-between gap-2 rounded-md px-2 py-2 text-sm', project.current ? 'bg-accent text-foreground' : 'text-muted-foreground')}
            >
              <span className="truncate">{project.id} · {project.name}</span>
              <span className={cn('flex items-center gap-1.5 font-mono text-xs tabular-nums', project.warn && 'text-foreground')}>
                {project.warn && <span className="bg-warn size-1.5 rounded-full" aria-hidden="true" />}
                {project.delta}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0 p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="text-xl font-semibold tracking-tight">{view.title}</h3>
          <p className="text-muted-foreground text-xs">{view.asOf}</p>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-4">
          {view.figures.map(figure => (
            <div key={figure.label} className="bg-card p-3 sm:p-4">
              <dt className="text-muted-foreground text-xs">{figure.label}</dt>
              <dd className="mt-1 text-lg font-semibold tracking-tight tabular-nums sm:text-xl">{figure.value}</dd>
            </div>
          ))}
        </dl>

        <Tabs defaultValue="overview" className="mt-6">
          <TabsList aria-label={view.tabsLabel} className="grid h-auto w-full grid-cols-3 sm:inline-flex sm:w-fit">
            <TabsTrigger value="overview" className={trigger}>{view.tabs.overview}</TabsTrigger>
            <TabsTrigger value="economic" className={trigger}><span><Keep text={view.tabs.economic} /></span></TabsTrigger>
            <TabsTrigger value="months" className={trigger}>{view.tabs.months}</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" forceMount className={panel}>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-medium">{overview.ending}</h4>
                <p className="text-muted-foreground mt-3 text-xs">{overview.expected}</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
                  {overview.big} <span className="text-muted-foreground block text-xs font-normal tracking-normal sm:inline">{overview.bigUnit}</span>
                </p>
                <p className="mt-3 flex items-baseline gap-2 text-sm">
                  <span className="bg-warn size-1.5 shrink-0 -translate-y-px rounded-full" aria-hidden="true" />
                  {overview.verdict}
                </p>
                <p className="text-muted-foreground mt-1 text-sm"><strong className="text-foreground font-medium">{overview.why}</strong> {overview.whyText}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium">{overview.progress}</h4>
                <div className="mt-4 space-y-4">
                  {overview.meters.map(meter => (
                    <div key={meter.label}>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{meter.label}</span>
                        <span className="tabular-nums">{meter.value} %</span>
                      </div>
                      <div className="bg-muted mt-2 h-1.5 overflow-hidden rounded-full" aria-hidden="true">
                        <div className="bg-foreground/70 h-full rounded-full" style={{ width: `${meter.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="economic" forceMount className={panel}>
            <Table>
              <TableCaption className="text-foreground mt-0 mb-2 caption-top text-left text-sm font-medium">{economic.caption}</TableCaption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead scope="col" className="text-muted-foreground px-0 text-xs font-normal">{economic.costType}</TableHead>
                  <TableHead scope="col" className="text-muted-foreground px-0 text-right text-xs font-normal">{economic.amount}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {economic.rows.map(row => (
                  <TableRow key={row.label}>
                    <TableHead scope="row" className="text-muted-foreground px-0 font-normal">{row.label}</TableHead>
                    <TableCell className="px-0 text-right tabular-nums">{row.value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter className="bg-transparent">
                <TableRow className="hover:bg-transparent">
                  <TableHead scope="row" className="px-0">{economic.total.label}</TableHead>
                  <TableCell className="px-0 text-right tabular-nums">{economic.total.value}</TableCell>
                </TableRow>
                <TableRow className="hover:bg-transparent">
                  <TableHead scope="row" className="px-0">{economic.invoiced.label}</TableHead>
                  <TableCell className="px-0 text-right tabular-nums">{economic.invoiced.value}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
            <p className="bg-muted/60 mt-4 flex flex-wrap justify-between gap-x-4 gap-y-1 rounded-md border px-3 py-2 text-xs">
              <span className="text-foreground">{economic.card}</span>
              <span className="text-muted-foreground tabular-nums">{economic.cardText}</span>
            </p>
          </TabsContent>

          <TabsContent value="months" forceMount className={panel}>
            <h4 id="months-title" className="text-sm font-medium">{months.title}</h4>
            <div className="table-wrap mt-2 overflow-x-auto rounded-md [&_[data-slot=table-container]]:overflow-visible" tabIndex={0} role="region" aria-labelledby="months-title">
              <Table className="min-w-[19rem]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {months.columns.map((column, index) => (
                      <TableHead key={column} scope="col" className={cn('text-muted-foreground px-0 text-xs font-normal', index > 0 && 'text-right')}>{column}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {months.rows.map(row => (
                    <TableRow key={row.month}>
                      <TableHead scope="row" className="text-muted-foreground w-16 px-0 font-normal">{row.month}</TableHead>
                      <TableCell className="px-0 text-right tabular-nums">
                        <span className="inline-flex items-center justify-end gap-3">
                          <span className="bg-foreground/60 hidden h-1.5 rounded-full sm:inline-block" style={{ width: `${row.bookedShare * 6}rem` }} aria-hidden="true" />
                          {row.booked}
                        </span>
                      </TableCell>
                      <TableCell className="px-0 text-right tabular-nums">
                        <span className="inline-flex items-center justify-end gap-3">
                          <span className={cn('hidden h-1.5 rounded-full border border-foreground/60 sm:inline-block', row.invoicedShare === 0 && 'sm:invisible')} style={{ width: `${row.invoicedShare * 6}rem` }} aria-hidden="true" />
                          {row.invoiced}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
