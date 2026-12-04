import { renderToBuffer } from "@react-pdf/renderer";
import { roundHalfUp, sumGr } from "@/lib/domain/money";
import { computeLineValueGr } from "@/lib/domain/quote-totals";
import { getQuoteCompanySettings } from "@/lib/db/quote-catalog";
import { getQuote } from "@/lib/db/quotes";
import { QuoteDocument, type PdfCustomItem, type PdfModuleLine, type PdfOpening } from "@/lib/pdf/quote-document";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [quote, company] = await Promise.all([getQuote(id), getQuoteCompanySettings()]);
  if (!quote) {
    return new Response("Nie znaleziono wyceny.", { status: 404 });
  }

  const markupPercent = quote.markup_percent;

  let itemsSubtotalGr = 0;
  const openings: PdfOpening[] = quote.openings.map((opening) => {
    // System jezdny (szyna + prowadnica) jest wspólny dla całego otworu, ale
    // na wycenie klient ma widzieć JEDNĄ cenę za moduł — rozdzielamy więc ten
    // koszt równo między moduły jezdne w tym otworze zamiast pokazywać go
    // jako osobną pozycję.
    const slidingModules = opening.modules.filter((m) => m.type === "jezdny");
    const railValueGr =
      slidingModules.length > 0 ? computeLineValueGr(opening.sliding_rail_cost_gr, markupPercent) : 0;
    const railSharePerModuleGr =
      slidingModules.length > 0 ? roundHalfUp(railValueGr / slidingModules.length) : 0;

    const modules = opening.modules.map((m) => {
      const isSliding = m.type === "jezdny";
      const valueGr = computeLineValueGr(m.cost_net_gr, markupPercent) + (isSliding ? railSharePerModuleGr : 0);
      itemsSubtotalGr += valueGr;
      return {
        type: m.type,
        widthCm: m.display_width_cm ?? m.actual_width_cm,
        heightCm: m.display_height_cm ?? m.actual_height_cm,
        orientation: m.orientation,
        finish: m.finish,
        ralColor: m.ral_color,
        okucieMaterial: m.okucie_material,
        valueGr,
        hasSlidingSystem: isSliding,
      } as PdfModuleLine;
    });

    return { label: opening.label, modules };
  });

  // Własne pozycje mają cenę wpisaną wprost jako cena dla klienta (bez
  // narzutu silnika), więc dochodzą do sumy "jak są".
  const customItems: PdfCustomItem[] = quote.customItems.map((item) => {
    itemsSubtotalGr += item.total_gr;
    return {
      label: item.label,
      unit: item.unit as PdfCustomItem["unit"],
      quantity: item.quantity,
      unitPriceGr: item.unit_price_gr,
      valueGr: item.total_gr,
    };
  });

  const withInstallationGr = sumGr([itemsSubtotalGr, quote.installation_gr]);
  const discountAmountGr = roundHalfUp((withInstallationGr * quote.discount_percent) / 100);

  const pdfBuffer = await renderToBuffer(
    QuoteDocument({
      kind: quote.kind as "lamela" | "serwis",
      company: {
        name: company?.name ?? "Twoja firma",
        address: company?.address ?? null,
        nip: company?.nip ?? null,
        phone: company?.phone ?? null,
        email: company?.email ?? null,
        bankAccount: company?.bank_account ?? null,
        footerTerms: company?.footer_terms ?? null,
      },
      client: quote.client_name
        ? {
            name: quote.client_name,
            address: quote.client_address,
            nip: quote.client_nip,
            email: quote.client_email,
            phone: quote.client_phone,
          }
        : null,
      quote: {
        number: quote.number,
        createdAt: new Date(quote.created_at),
        validUntil: quote.valid_until ? new Date(quote.valid_until) : null,
        discountPercent: quote.discount_percent,
        discountAmountGr,
        installationGr: quote.installation_gr,
        notes: quote.notes,
        totalPriceGr: quote.total_price_gr,
      },
      openings,
      customItems,
      itemsSubtotalGr,
    }),
  );

  return new Response(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="oferta-${quote.number.replace(/\//g, "-")}.pdf"`,
    },
  });
}
