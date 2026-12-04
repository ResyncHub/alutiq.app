import Link from "next/link";
import { ChevronRight, ListTree, Settings, Users } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { formatPln } from "@/lib/domain/money";
import { quoteKindLabel, quoteStatusClasses, quoteStatusLabel } from "@/lib/domain/dictionaries";
import { listQuotes } from "@/lib/db/quotes";
import { listCustomerOptions } from "@/lib/db/customers";
import { listSiteOptions } from "@/lib/db/sites";
import { QuoteCreateButton } from "./quote-create-button";

export default async function QuotesPage() {
  const [quotes, customers, sites] = await Promise.all([
    listQuotes(),
    listCustomerOptions(),
    listSiteOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Wyceny"
        subtitle="Wyceny lameli aluminiowych"
        action={
          <div className="flex gap-2">
            <Link href="/wyceny/cennik">
              <Button variant="outline" aria-label="Cennik">
                <ListTree className="size-4" aria-hidden />
              </Button>
            </Link>
            <Link href="/wyceny/ustawienia">
              <Button variant="outline" aria-label="Ustawienia firmy">
                <Settings className="size-4" aria-hidden />
              </Button>
            </Link>
            <Link href="/wyceny/klienci">
              <Button variant="outline" aria-label="Klienci (wyceny)">
                <Users className="size-4" aria-hidden />
              </Button>
            </Link>
            <QuoteCreateButton customers={customers} sites={sites} />
          </div>
        }
      />

      {quotes.length === 0 ? (
        <EmptyState
          title="Brak wycen"
          description="Dodaj pierwszą wycenę — numer i termin ważności ustawią się automatycznie."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {quotes.map((q) => (
            <li key={q.id}>
              <Link
                href={`/wyceny/${q.id}`}
                className="flex items-center gap-3 rounded-app border border-border bg-surface px-4 py-3 transition-colors hover:border-accent"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium tabular">{q.number}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[11px]",
                        quoteStatusClasses(q.status),
                      )}
                    >
                      {quoteStatusLabel(q.status)}
                    </span>
                    <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
                      {quoteKindLabel(q.kind)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-sm text-muted">
                    <span className="truncate">{q.client_name || "Bez klienta"}</span>
                    <span className="tabular font-medium text-foreground">
                      {formatPln(q.total_price_gr)}
                    </span>
                  </div>
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
