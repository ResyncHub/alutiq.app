import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { getQuoteCompanySettings } from "@/lib/db/quote-catalog";
import { QuoteSettingsForm } from "./settings-form";

export default async function QuoteSettingsPage() {
  const settings = await getQuoteCompanySettings();

  return (
    <>
      <Link
        href="/wyceny"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Wyceny
      </Link>

      <PageHeader title="Ustawienia firmy" subtitle="Dane do wycen i PDF, domyślne wartości" />

      {settings ? (
        <QuoteSettingsForm settings={settings} />
      ) : (
        <p className="text-sm text-danger">
          Brak wiersza ustawień firmy w bazie — skontaktuj się z administratorem.
        </p>
      )}
    </>
  );
}
