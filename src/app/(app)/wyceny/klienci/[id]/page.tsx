import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MapPin, Phone } from "lucide-react";
import { getQuoteClient } from "@/lib/db/quote-clients";
import { QuoteClientActions } from "./quote-client-actions";

export default async function QuoteClientDetailPage({
  params,
}: PageProps<"/wyceny/klienci/[id]">) {
  const { id } = await params;
  const client = await getQuoteClient(id);
  if (!client) notFound();

  const title = client.name || client.phone || "Klient bez nazwy";

  return (
    <>
      <Link
        href="/wyceny/klienci"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Klienci (wyceny)
      </Link>

      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
            <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted">
              {client.is_company ? "Firma" : "Osoba"}
            </span>
          </div>
          {client.is_company && client.nip ? (
            <p className="mt-0.5 text-sm text-muted">NIP: {client.nip}</p>
          ) : null}
        </div>
        <QuoteClientActions client={client} />
      </div>

      <div className="flex flex-col gap-2 text-sm">
        {client.phone ? (
          <a
            href={`tel:${client.phone}`}
            className="tabular inline-flex items-center gap-2 text-foreground hover:text-accent"
          >
            <Phone className="size-4 text-muted" aria-hidden />
            {client.phone}
          </a>
        ) : null}
        {client.email ? (
          <a
            href={`mailto:${client.email}`}
            className="inline-flex items-center gap-2 text-foreground hover:text-accent"
          >
            <Mail className="size-4 text-muted" aria-hidden />
            {client.email}
          </a>
        ) : null}
        {client.address ? (
          <p className="inline-flex items-center gap-2">
            <MapPin className="size-4 text-muted" aria-hidden />
            {client.address}
          </p>
        ) : null}
      </div>

      {client.notes ? (
        <p className="mt-4 whitespace-pre-wrap rounded-app border border-border bg-surface px-4 py-3 text-sm">
          {client.notes}
        </p>
      ) : null}
    </>
  );
}
