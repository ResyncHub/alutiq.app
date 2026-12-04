/**
 * Sumy wyceny (lamele) — port `recalculateQuoteTotals` z poprzedniej appki,
 * jako czysta funkcja domenowa (bez Prisma/bazy, §5). Warstwa `src/lib/db`
 * woła to po przeliczeniu kosztów modułów/szyn i zapisuje wynik na `quote`.
 */

import { roundHalfUp, sumGr } from "./money";
import { netToGrossCost } from "./quote-pricing";

export interface QuoteTotalsInput {
  /** Koszt netto (dostawcy) każdego modułu w otworach wyceny. */
  modulesCostNetGr: readonly number[];
  /** Koszt netto szyn (góra+dół) tych otworów, które mają moduł jezdny. */
  railsCostNetGr: readonly number[];
  /** Suma pozycji własnych (poza silnikiem) — cena już dla klienta, bez narzutu. */
  customItemsTotalGr: number;
  /** Koszt montażu — dochodzi do ceny tak jak pozycje własne, bez narzutu. */
  installationGr: number;
  /** Narzut/marża indywidualna dla tej wyceny (integer procent, startuje od
   * quote_company_settings.default_markup_percent). */
  markupPercent: number;
  /** Rabat na całej wycenie (integer procent). */
  discountPercent: number;
}

export interface QuoteTotalsResult {
  /** Koszt wycenu brutto (dostawca, po VAT 23%) — do rozliczenia własnego, nie cena dla klienta. */
  totalCostGr: number;
  /** Finalna cena dla klienta: koszt brutto + narzut + montaż + pozycje własne, po rabacie. */
  totalPriceGr: number;
}

/** Zastosowanie procentu (podwyżka albo rabat) do kwoty w groszach —
 * zaokrąglenie half-up w jednym miejscu (§6), tak jak VAT w money.ts. */
function applyPercent(amountGr: number, percent: number, direction: 1 | -1): number {
  return roundHalfUp((amountGr * (100 + direction * percent)) / 100);
}

/** Cena pojedynczej linijki (modułu albo udziału w szynie) do pokazania
 * klientowi, np. na PDF: koszt netto -> brutto (VAT) -> + narzut wyceny.
 * Osobna od `computeQuoteTotals`, bo tam narzut liczy się raz od sumy całej
 * wyceny — tutaj liczymy go per linia, żeby każdy moduł miał swoją cenę.
 * Suma tych wartości może różnić się o pojedyncze grosze (zaokrąglenia per
 * linia) od `total_price_gr` — kwota do zapłaty zawsze bierze zapisaną sumę
 * wyceny, to tylko rozpiska informacyjna. */
export function computeLineValueGr(costNetGr: number, markupPercent: number): number {
  return applyPercent(netToGrossCost(costNetGr), markupPercent, 1);
}

export function computeQuoteTotals(input: QuoteTotalsInput): QuoteTotalsResult {
  const totalCostNetGr = sumGr([...input.modulesCostNetGr, ...input.railsCostNetGr]);
  const totalCostGrossGr = netToGrossCost(totalCostNetGr);

  // Narzut jest indywidualny dla tej wyceny (edytowalny w kreatorze), nie
  // globalny — pozwala dostosować marżę do konkretnego klienta.
  const withMarkupGr = applyPercent(totalCostGrossGr, input.markupPercent, 1);

  // Pozycje własne i montaż dochodzą do sumy bez narzutu silnika, ale
  // nadal podlegają rabatowi na całej wycenie.
  const withInstallationGr = withMarkupGr + input.installationGr + input.customItemsTotalGr;
  const withDiscountGr = applyPercent(withInstallationGr, input.discountPercent, -1);

  return { totalCostGr: totalCostGrossGr, totalPriceGr: withDiscountGr };
}
