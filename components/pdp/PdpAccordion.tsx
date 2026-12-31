import type { ReactNode } from "react";
import { ChevronDownIcon } from "@/components/header/icons";

/** One folding section of the product page (Description, Product details, Delivery and returns).
 * Plain `<details>`: it works without scripts, and its text is in the page for search engines. */
export function PdpAccordion({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details className="group border-t border-sf-line last:border-b" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-heading text-base font-medium text-sf-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-sf-ink-soft transition-transform duration-200 group-open:rotate-180">
          <ChevronDownIcon size={20} />
        </span>
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  );
}
