import { describe, expect, it } from "vitest";
import { computeLineValueGr, computeQuoteTotals } from "./quote-totals";

describe("computeQuoteTotals", () => {
  it("bez narzutu/montażu/pozycji własnych/rabatu — cena dla klienta = koszt brutto", () => {
    const result = computeQuoteTotals({
      modulesCostNetGr: [197611],
      railsCostNetGr: [],
      customItemsTotalGr: 0,
      installationGr: 0,
      markupPercent: 0,
      discountPercent: 0,
    });

    expect(result.totalCostGr).toBe(243062); // 1976,11 zł netto -> VAT 23% -> 2430,62 zł
    expect(result.totalPriceGr).toBe(243062);
  });

  it("dolicza narzut, montaż i pozycje własne, potem rabat na całości", () => {
    const result = computeQuoteTotals({
      modulesCostNetGr: [197611],
      railsCostNetGr: [],
      customItemsTotalGr: 10000, // 100 zł
      installationGr: 50000, // 500 zł
      markupPercent: 10,
      discountPercent: 5,
    });

    expect(result.totalCostGr).toBe(243062);
    // 243062 * 1,10 = 267368,2 -> 267368; + 50000 + 10000 = 327368;
    // 327368 * 0,95 = 310999,6 -> 311000
    expect(result.totalPriceGr).toBe(311000);
  });

  it("sumuje koszt kilku modułów i szyn przed doliczeniem VAT", () => {
    const result = computeQuoteTotals({
      modulesCostNetGr: [100000, 50000],
      railsCostNetGr: [10000],
      customItemsTotalGr: 0,
      installationGr: 0,
      markupPercent: 0,
      discountPercent: 0,
    });

    // (100000 + 50000 + 10000) * 1,23 = 196800
    expect(result.totalCostGr).toBe(196800);
  });
});

describe("computeLineValueGr", () => {
  it("bez narzutu — tylko VAT", () => {
    expect(computeLineValueGr(197611, 0)).toBe(243062); // jak w computeQuoteTotals
  });

  it("z narzutem — VAT, potem narzut", () => {
    // 197611 * 1,23 = 243061,53 -> 243062; 243062 * 1,10 = 267368,2 -> 267368
    expect(computeLineValueGr(197611, 10)).toBe(267368);
  });
});
