import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { formatDatePl } from "@/lib/domain/dates";
import { formatPln } from "@/lib/domain/money";
import { quoteStatusClasses, quoteStatusLabel } from "@/lib/domain/dictionaries";
import { getQuote } from "@/lib/db/quotes";
import { cn } from "@/lib/utils";
import { OpeningsEditor } from "./openings-editor";
import { QuoteHeaderActions } from "./quote-header-actions";

export default async function QuoteDetailPage({ params }: PageProps<"/wyceny/[id]">) {
  const { id } = await params;
  const quote = await getQuote(id);
  if (!quote) notFound();

  return (
    <>
      <Link
        href="/wyceny"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Wyceny
      </Link>

      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-xl font-semibold tracking-tight tabular">
              {quote.number}
            </h1>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[11px]",
                quoteStatusClasses(quote.status),
              )}
            >
              {quoteStatusLabel(quote.status)}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {quote.client_name ? <span>{quote.client_name}</span> : null}
            {quote.client_phone ? (
              <a
                href={`tel:${quote.client_phone}`}
                className="tabular inline-flex items-center gap-1 hover:text-foreground"
              >
                <Phone className="size-3.5" aria-hidden />
                {quote.client_phone}
              </a>
            ) : null}
            {quote.client_email ? (
              <a
                href={`mailto:${quote.client_email}`}
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                <Mail className="size-3.5" aria-hidden />
                {quote.client_email}
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <QuoteHeaderActions quote={quote} />

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-app border border-border bg-surface px-4 py-3">
          <p className="text-xs text-muted">Koszt (z VAT)</p>
          <p className="tabular text-lg font-semibold">{formatPln(quote.total_cost_gr)}</p>
        </div>
        <div className="rounded-app border border-border bg-surface px-4 py-3">
          <p className="text-xs text-muted">Cena dla klienta</p>
          <p className="tabular text-lg font-semibold">{formatPln(quote.total_price_gr)}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span>Narzut: {quote.markup_percent}%</span>
        <span>Rabat: {quote.discount_percent}%</span>
        <span>Montaż: {formatPln(quote.installation_gr)}</span>
        {quote.valid_until ? <span>Ważna do: {formatDatePl(new Date(quote.valid_until))}</span> : null}
      </div>

      {quote.notes ? (
        <p className="mt-4 whitespace-pre-wrap rounded-app border border-border bg-surface px-4 py-3 text-sm">
          {quote.notes}
        </p>
      ) : null}

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Otwory i moduły
        </h2>

        <OpeningsEditor quoteId={quote.id} openings={quote.openings} />
      </section>

      {quote.customItems.length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            Pozycje własne
          </h2>
          <ul className="flex flex-col gap-2">
            {quote.customItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between rounded-app border border-border bg-surface px-4 py-3"
              >
                <span>{item.label}</span>
                <span className="tabular font-medium">{formatPln(item.total_gr)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
