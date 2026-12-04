import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import {
  listCoverageLookupRows,
  listFixedPriceParts,
  listLamelaPriceTiers,
  listOkucieSetPrices,
  listProfilePriceTiers,
} from "@/lib/db/quote-catalog";
import { LamelaPriceSection } from "./lamela-section";
import { ProfilePriceSection } from "./profile-section";
import { OkucieSection } from "./okucie-section";
import { FixedPartSection } from "./fixed-part-section";
import { CoverageSection } from "./coverage-section";

export default async function QuoteCatalogPage() {
  const [lamela, profile, okucie, fixedParts, coverage] = await Promise.all([
    listLamelaPriceTiers(),
    listProfilePriceTiers(),
    listOkucieSetPrices(),
    listFixedPriceParts(),
    listCoverageLookupRows(),
  ]);

  return (
    <>
      <Link
        href="/wyceny"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Wyceny
      </Link>

      <PageHeader
        title="Cennik"
        subtitle="Dane wejściowe silnika cenowego — zmiany wpływają na nowe wyceny od razu"
      />

      <LamelaPriceSection rows={lamela} />
      <ProfilePriceSection rows={profile} />
      <OkucieSection rows={okucie} />
      <FixedPartSection rows={fixedParts} />
      <CoverageSection rows={coverage} />
    </>
  );
}
