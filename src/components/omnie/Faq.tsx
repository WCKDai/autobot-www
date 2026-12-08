import * as React from 'react';
import { Keep } from './Keep';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

// The questions, as shadcn's Accordion. Hydrated (client:visible). Every answer is rendered into the HTML
// (forceMount) and hidden while closed, so the page reads the same without JavaScript and to a crawler.
export default function Faq({ items }: { items: [string, string][] }) {
  return (
    <Accordion type="single" collapsible className="bg-card rounded-lg border px-4 sm:px-6">
      {items.map(([question, answer], index) => (
        <AccordionItem key={question} value={`q${index}`}>
          <AccordionTrigger className="min-h-11 text-base"><span><Keep text={question} /></span></AccordionTrigger>
          <AccordionContent forceMount className="text-muted-foreground max-w-[68ch] leading-relaxed"><Keep text={answer} /></AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
