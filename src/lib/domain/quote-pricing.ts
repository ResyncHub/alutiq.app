/**
 * Silnik cenowy modułu Wycen (lamele aluminiowe) — port logiki z poprzedniej,
 * samodzielnej appki (Next.js + Prisma + Neon, ceny jako Decimal PLN) na
 * integer grosze (CLAUDE.md §6). Czysta logika domenowa — bez Reacta i
 * Supabase (§5); cennik (PriceCatalog) dostarcza warstwa `src/lib/db`.
 *
 * Dzięki groszom jako integer większość pośrednich zaokrągleń z oryginału
 * (round2 po każdej linii kosztu) odpadła — iloczyn dwóch integerów
 * (ilość × cena w groszach) jest zawsze dokładny. Zaokrąglenie (roundHalfUp
 * z money.ts) potrzebne jest tylko tam, gdzie liczymy procent z kwoty
 * (VAT przy przejściu netto->brutto w quote-totals.ts).
 */

import { roundHalfUp } from "./money";

export type LamelaFinish = "malowana_ral" | "drewnopodobna";
export type ProfileType = "rama" | "drzwi_przesuwne_gorny" | "drzwi_przesuwne_dolny";
export type OkucieMaterial = "aluminiowe" | "plastikowe";
export type LamelaOrientation = "poziomo" | "pionowo";
export type ModuleType = "staly" | "jezdny";

export interface CoverageRow {
  orientation: LamelaOrientation;
  coverageCm: number;
  lamelCount: number;
  uchwytSets: number;
}

/** Cennik w groszach — ładowany z bazy przez warstwę db, niezależny od Supabase. */
export interface PriceCatalog {
  lamelaPrices: Record<LamelaFinish, Map<number, number>>;
  framePrices: Map<number, number>;
  slidingTopPrices: Map<number, number>;
  slidingBottomPrices: Map<number, number>;
  okucieSetPrices: Record<OkucieMaterial, number>;
  slidingCarriageSetPriceGr: number;
  slidingGuideRollerPriceGr: number;
  coverageTable: CoverageRow[];
}

export interface ModuleInput {
  type: ModuleType;
  widthCm: number;
  heightCm: number;
  orientation: LamelaOrientation;
  finish: LamelaFinish;
  okucieMaterial: OkucieMaterial;
}

export interface ModuleCostLine {
  label: string;
  quantity: number;
  unitPriceGr: number;
  totalGr: number;
}

export interface ModuleCostResult {
  lamelCount: number;
  lamelLengthCm: number;
  uchwytSets: number;
  frameWidthProfileLengthCm: number;
  frameHeightProfileLengthCm: number;
  /** Rzeczywisty, fizycznie budowany wymiar (<= żądanego widthCm/heightCm —
   * lamela ma sztywną wysokość, więc moduł nie zawsze trafia dokładnie). */
  actualWidthCm: number;
  actualHeightCm: number;
  lines: ModuleCostLine[];
  costNetGr: number;
}

export interface OpeningSlidingRailResult {
  topProfileLengthCm: number;
  bottomProfileLengthCm: number;
  lines: ModuleCostLine[];
  costNetGr: number;
}

export class PricingError extends Error {}

// Stałe geometrii ramy (potwierdzone z klientem):
// - luz między okuciem a ramą liczony w kierunku "stosu" (poprzecznym do
//   długości lameli) wynosi łącznie 3,5 cm (po obu stronach razem)
// - profil ramy ma szerokość 4 cm i wchodzi w wymiar z obu stron (2x)
export const FRAME_LUZ_CM = 3.5;
export const FRAME_PROFILE_WIDTH_CM = 4;

/** Wymiary fizyczne (cm) nie są pieniądzem (§6 ich nie dotyczy), ale
 * zaokrąglamy do 1 miejsca po przecinku (precyzja kolumny numeric(6,1) w
 * bazie) i dodatkowym epsilonem usuwamy błąd reprezentacji float. */
function roundCm(value: number): number {
  return Math.round(value * 10 + (value < 0 ? -1e-9 : 1e-9)) / 10;
}

/** Lamela ma sztywną wysokość — liczba lameli w module rośnie skokowo, nie
 * płynnie, więc nie da się trafić w dowolny wymiar dokładnie. Moduł musi
 * fizycznie zmieścić się w otworze, więc dobieramy NAJWIĘKSZY wiersz z
 * coverageCm <= dostępne miejsce (zaokrąglenie w dół) — budowany moduł
 * wychodzi zawsze mniejszy lub równy żądanemu wymiarowi, nigdy większy. */
export function findCoverageRow(
  orientation: LamelaOrientation,
  maxCoverageCm: number,
  table: CoverageRow[],
): CoverageRow {
  const candidates = table
    .filter((r) => r.orientation === orientation)
    .sort((a, b) => b.coverageCm - a.coverageCm);

  const row = candidates.find((r) => r.coverageCm <= maxCoverageCm);
  if (!row) {
    const min = candidates.at(-1)?.coverageCm ?? 0;
    throw new PricingError(
      `Dostępne miejsce ${maxCoverageCm.toFixed(1)} cm jest mniejsze niż minimalne pokrycie w tabeli (${min} cm) — nawet najmniejszy moduł się nie zmieści.`,
    );
  }
  return row;
}

/** Zasada naddatku przy zamawianiu materiału: zawsze ściśle w górę, nawet
 * przy dokładnym trafieniu w dostępny rozmiar katalogowy (nigdy równo). */
export function pickStrictlyGreaterLength(
  neededCm: number,
  priceByLength: Map<number, number>,
): number {
  const lengths = [...priceByLength.keys()].sort((a, b) => a - b);
  const length = lengths.find((l) => l > neededCm);
  if (length === undefined) {
    const max = lengths.at(-1) ?? 0;
    throw new PricingError(
      `Potrzebna długość ${neededCm.toFixed(1)} cm przekracza maksimum dostępne w cenniku (${max} cm).`,
    );
  }
  return length;
}

function tryPickStrictlyGreaterLength(
  neededCm: number,
  priceByLength: Map<number, number>,
): number | undefined {
  const lengths = [...priceByLength.keys()].sort((a, b) => a - b);
  return lengths.find((l) => l > neededCm);
}

/** Gdy pojedynczy odcinek z cennika nie pokrywa całej potrzebnej długości,
 * klient łączy samodzielnie kilka odcinków najdłuższej dostępnej długości —
 * więc zamiast blokować wycenę, dobieramy tyle sztuk, ile potrzeba. Ilość
 * jest tylko punktem startowym: użytkownik doda/odejmie ją ręcznie w
 * rozpisce kosztu, jeśli łączy odcinki inaczej. */
export function pickJoinedLength(
  neededCm: number,
  priceByLength: Map<number, number>,
): { lengthCm: number; count: number } {
  const single = tryPickStrictlyGreaterLength(neededCm, priceByLength);
  if (single !== undefined) return { lengthCm: single, count: 1 };

  const lengths = [...priceByLength.keys()].sort((a, b) => a - b);
  const maxLen = lengths.at(-1);
  if (maxLen === undefined || maxLen <= 0) {
    throw new PricingError("Brak żadnej długości w cenniku.");
  }
  let count = Math.ceil(neededCm / maxLen);
  if (count * maxLen <= neededCm) count += 1;
  return { lengthCm: maxLen, count };
}

function priceForLength(priceByLength: Map<number, number>, lengthCm: number): number {
  const price = priceByLength.get(lengthCm);
  if (price === undefined) {
    throw new PricingError(`Brak ceny w cenniku dla długości ${lengthCm} cm.`);
  }
  return price;
}

export function computeModuleCost(input: ModuleInput, catalog: PriceCatalog): ModuleCostResult {
  const { type, widthCm, heightCm, orientation, finish, okucieMaterial } = input;

  if (widthCm <= 0 || heightCm <= 0) {
    throw new PricingError("Szerokość i wysokość modułu muszą być większe od zera.");
  }

  // Wymiar "od liczby lameli" (stos okuć) i wymiar "wzdłuż lameli" (długość
  // cięcia) zależą od orientacji.
  const stackDimCm = orientation === "poziomo" ? heightCm : widthCm;
  const lamelDimCm = orientation === "poziomo" ? widthCm : heightCm;

  const maxCoverageCm = stackDimCm - FRAME_LUZ_CM - 2 * FRAME_PROFILE_WIDTH_CM;
  if (maxCoverageCm <= 0) {
    throw new PricingError(`Wymiar ${stackDimCm} cm jest za mały, aby zmieścić ramę i luz montażowy.`);
  }
  const coverageRow = findCoverageRow(orientation, maxCoverageCm, catalog.coverageTable);
  // Rzeczywisty, fizycznie budowany wymiar w kierunku "od liczby lameli" —
  // z racji skokowego wzrostu co lamelę będzie <= żądanemu wymiarowi. Rama
  // musi być dopasowana do tego, co faktycznie powstanie, nie do życzenia.
  const actualStackDimCm = roundCm(coverageRow.coverageCm + FRAME_LUZ_CM + 2 * FRAME_PROFILE_WIDTH_CM);
  const actualWidthCm = orientation === "poziomo" ? widthCm : actualStackDimCm;
  const actualHeightCm = orientation === "poziomo" ? actualStackDimCm : heightCm;

  const neededLamelLengthCm = lamelDimCm - 2 * FRAME_PROFILE_WIDTH_CM;
  if (neededLamelLengthCm <= 0) {
    throw new PricingError(`Wymiar ${lamelDimCm} cm jest za mały, aby zmieścić ramę.`);
  }
  const lamelPrices = catalog.lamelaPrices[finish];
  const lamelLengthCm = pickStrictlyGreaterLength(neededLamelLengthCm, lamelPrices);
  const lamelUnitPriceGr = priceForLength(lamelPrices, lamelLengthCm);

  const frameWidthProfileLengthCm = pickStrictlyGreaterLength(actualWidthCm, catalog.framePrices);
  const frameHeightProfileLengthCm = pickStrictlyGreaterLength(actualHeightCm, catalog.framePrices);
  const frameWidthPriceGr = priceForLength(catalog.framePrices, frameWidthProfileLengthCm);
  const frameHeightPriceGr = priceForLength(catalog.framePrices, frameHeightProfileLengthCm);

  const okucieUnitPriceGr = catalog.okucieSetPrices[okucieMaterial];

  const lines: ModuleCostLine[] = [
    {
      label: `Lamela ${finish === "malowana_ral" ? "malowana RAL" : "drewnopodobna"} ${lamelLengthCm} cm`,
      quantity: coverageRow.lamelCount,
      unitPriceGr: lamelUnitPriceGr,
      totalGr: coverageRow.lamelCount * lamelUnitPriceGr,
    },
    {
      label: `Okucie ${okucieMaterial === "aluminiowe" ? "aluminiowe" : "plastikowe"} (zestaw do 6 lameli)`,
      quantity: coverageRow.uchwytSets,
      unitPriceGr: okucieUnitPriceGr,
      totalGr: coverageRow.uchwytSets * okucieUnitPriceGr,
    },
    {
      label: `Profil ramy ${frameWidthProfileLengthCm} cm (szerokość)`,
      quantity: 2,
      unitPriceGr: frameWidthPriceGr,
      totalGr: 2 * frameWidthPriceGr,
    },
    {
      label: `Profil ramy ${frameHeightProfileLengthCm} cm (wysokość)`,
      quantity: 2,
      unitPriceGr: frameHeightPriceGr,
      totalGr: 2 * frameHeightPriceGr,
    },
  ];

  if (type === "jezdny") {
    lines.push({
      label: "Okucie do drzwi przesuwnych (wózek jezdny)",
      quantity: 1,
      unitPriceGr: catalog.slidingCarriageSetPriceGr,
      totalGr: catalog.slidingCarriageSetPriceGr,
    });
    lines.push({
      label: "Rolka prowadząca dolna",
      quantity: 2,
      unitPriceGr: catalog.slidingGuideRollerPriceGr,
      totalGr: 2 * catalog.slidingGuideRollerPriceGr,
    });
  }

  const costNetGr = lines.reduce((sum, l) => sum + l.totalGr, 0);

  return {
    lamelCount: coverageRow.lamelCount,
    lamelLengthCm,
    uchwytSets: coverageRow.uchwytSets,
    frameWidthProfileLengthCm,
    frameHeightProfileLengthCm,
    actualWidthCm,
    actualHeightCm,
    lines,
    costNetGr,
  };
}

/** Wspólna szyna górna i prowadnica dolna dla całego otworu — liczona raz,
 * na szerokość zadeklarowanego otworu do zabudowy, jeśli otwór zawiera co
 * najmniej jeden moduł jezdny. Jeśli szerokość otworu przekracza najdłuższy
 * dostępny w cenniku odcinek, dobieramy kilka odcinków do złączenia zamiast
 * blokować dodanie modułu — dokładną ilość klient dostosuje sam w rozpisce. */
export function computeOpeningSlidingRailCost(
  openingWidthCm: number,
  catalog: PriceCatalog,
): OpeningSlidingRailResult {
  if (openingWidthCm <= 0) {
    throw new PricingError("Szerokość otworu musi być większa od zera.");
  }

  const top = pickJoinedLength(openingWidthCm, catalog.slidingTopPrices);
  const bottom = pickJoinedLength(openingWidthCm, catalog.slidingBottomPrices);
  const topPriceGr = priceForLength(catalog.slidingTopPrices, top.lengthCm);
  const bottomPriceGr = priceForLength(catalog.slidingBottomPrices, bottom.lengthCm);

  const lines: ModuleCostLine[] = [
    {
      label:
        `Profil górny do drzwi przesuwnych ${top.lengthCm} cm` +
        (top.count > 1 ? ` (${top.count} odcinki, łączone samodzielnie)` : ""),
      quantity: top.count,
      unitPriceGr: topPriceGr,
      totalGr: top.count * topPriceGr,
    },
    {
      label:
        `Profil dolny do drzwi przesuwnych ${bottom.lengthCm} cm` +
        (bottom.count > 1 ? ` (${bottom.count} odcinki, łączone samodzielnie)` : ""),
      quantity: bottom.count,
      unitPriceGr: bottomPriceGr,
      totalGr: bottom.count * bottomPriceGr,
    },
  ];

  return {
    topProfileLengthCm: top.lengthCm,
    bottomProfileLengthCm: bottom.lengthCm,
    lines,
    costNetGr: top.count * topPriceGr + bottom.count * bottomPriceGr,
  };
}

/** Firma nie jest płatnikiem VAT — kupuje materiał w cenach brutto (netto
 * dostawcy × 1,23) i tak samo sprzedaje. Jedyne miejsce zaokrąglenia w tym
 * module (VAT z procentu) — reużywa `grossFromNet` z money.ts (§6: jedno
 * miejsce zaokrąglania). */
export function netToGrossCost(netGr: number): number {
  return roundHalfUp((netGr * 123) / 100);
}

/** Pozycja własna (poza silnikiem lameli) — cena wpisana wprost dla klienta.
 * Ilość może mieć 2 miejsca po przecinku (np. 1,5 mb), więc iloczyn z ceną w
 * groszach zaokrąglamy half-up. */
export function computeCustomItemTotalGr(quantity: number, unitPriceGr: number): number {
  return roundHalfUp(quantity * unitPriceGr);
}
