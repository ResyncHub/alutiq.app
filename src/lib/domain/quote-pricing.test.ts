import { describe, expect, it } from "vitest";
import {
  computeCustomItemTotalGr,
  computeModuleCost,
  computeOpeningSlidingRailCost,
  findCoverageRow,
  netToGrossCost,
  pickJoinedLength,
  pickStrictlyGreaterLength,
  PricingError,
  type PriceCatalog,
} from "./quote-pricing";

// Realny cennik (odczytany z produkcyjnej bazy przy migracji, grosze) —
// ten sam benchmark 140×220 cm, co w oryginalnej appce.
function buildTestCatalog(): PriceCatalog {
  const malowanaRal = new Map<number, number>([
    [50, 2342], [60, 2811], [70, 3280], [80, 3748], [90, 4216],
    [100, 4685], [110, 5154], [120, 5622], [130, 6090], [140, 6559],
    [150, 7028], [160, 7496], [170, 7964], [180, 8433], [190, 8902],
    [200, 9370], [210, 9838], [220, 10307], [230, 10776], [240, 11244],
    [250, 11712],
  ]);
  const drewnopodobna = new Map<number, number>([
    [50, 3272], [60, 3927], [70, 4581], [80, 5236], [90, 5890],
    [100, 6545],
  ]);
  const rama = new Map<number, number>([
    [100, 4797], [120, 5756], [140, 6715], [160, 7675], [180, 8634],
    [200, 9593], [220, 10553], [240, 11512], [260, 12472], [280, 13431],
    [300, 14390], [320, 15350], [340, 16309], [360, 17268], [380, 18228],
    [400, 19187], [450, 21585], [500, 23984], [550, 26382], [600, 28780],
  ]);
  const gorny = new Map<number, number>([
    [100, 6451], [120, 7741], [140, 9032], [160, 10322], [180, 11612],
    [200, 12902], [220, 14193], [240, 15483], [260, 16773], [280, 18063],
    [300, 19354], [320, 20644], [340, 21934], [360, 23224], [380, 24515],
    [400, 25805], [450, 29031], [500, 32256], [550, 35482], [600, 38707],
  ]);
  const dolny = new Map<number, number>([
    [100, 2927], [120, 3512], [140, 4098], [160, 4683], [180, 5268],
    [200, 5854], [220, 6439], [240, 7024], [260, 7610], [280, 8195],
    [300, 8780], [320, 9366], [340, 9951], [360, 10537], [380, 11122],
    [400, 11707],
  ]);
  const coverage = [
    [58.4, 6, 1], [68, 7, 2], [77.5, 8, 2], [87.2, 9, 2], [96.8, 10, 2],
    [106.4, 11, 2], [115.9, 12, 2], [125.5, 13, 3], [135, 14, 3],
    [144.6, 15, 3], [154.2, 16, 3], [163.9, 17, 3], [173.5, 18, 3],
    [183, 19, 4], [192.6, 20, 4], [202.2, 21, 4], [211.8, 22, 4],
    [221.4, 23, 4], [230.9, 24, 4], [240.6, 25, 5], [250.2, 26, 5],
    [259.7, 27, 5], [269.4, 28, 5], [278.9, 29, 5], [288.5, 30, 5],
    [298.1, 31, 6], [307.7, 32, 6],
  ] as const;

  return {
    lamelaPrices: { malowana_ral: malowanaRal, drewnopodobna },
    framePrices: rama,
    slidingTopPrices: gorny,
    slidingBottomPrices: dolny,
    okucieSetPrices: { aluminiowe: 19919, plastikowe: 5854 },
    slidingCarriageSetPriceGr: 13200,
    slidingGuideRollerPriceGr: 3525,
    coverageTable: coverage.flatMap(([coverageCm, lamelCount, uchwytSets]) => [
      { orientation: "poziomo" as const, coverageCm, lamelCount, uchwytSets },
      { orientation: "pionowo" as const, coverageCm, lamelCount, uchwytSets },
    ]),
  };
}

describe("pickStrictlyGreaterLength", () => {
  it("wybiera najmniejszą dostępną długość ściśle większą od potrzebnej", () => {
    const map = new Map([[50, 1], [60, 2], [70, 3]]);
    expect(pickStrictlyGreaterLength(55, map)).toBe(60);
  });

  it("przy dokładnym trafieniu w rozmiar katalogowy bierze następny większy (nigdy równo)", () => {
    const map = new Map([[140, 1], [160, 2]]);
    expect(pickStrictlyGreaterLength(140, map)).toBe(160);
  });

  it("dla wartości poniżej minimum katalogowego bierze minimum", () => {
    const map = new Map([[50, 1], [60, 2]]);
    expect(pickStrictlyGreaterLength(10, map)).toBe(50);
  });

  it("rzuca błąd gdy potrzebna długość przekracza maksimum katalogu", () => {
    const map = new Map([[50, 1]]);
    expect(() => pickStrictlyGreaterLength(100, map)).toThrow(PricingError);
  });
});

describe("pickJoinedLength", () => {
  it("gdy potrzebna długość mieści się w jednym odcinku, bierze go (count 1)", () => {
    const map = new Map([[300, 1], [400, 2]]);
    expect(pickJoinedLength(250, map)).toEqual({ lengthCm: 300, count: 1 });
  });

  it("gdy potrzebna długość przekracza maksimum, dobiera kilka odcinków najdłuższej długości", () => {
    const map = new Map([[300, 1], [400, 2]]);
    expect(pickJoinedLength(470, map)).toEqual({ lengthCm: 400, count: 2 });
  });
});

describe("findCoverageRow", () => {
  const table = buildTestCatalog().coverageTable;

  it("przy dokładnym trafieniu w wartość z tabeli zwraca ten sam wiersz (<=, dopuszcza równość)", () => {
    const row = findCoverageRow("poziomo", 58.4, table);
    expect(row.lamelCount).toBe(6);
    expect(row.uchwytSets).toBe(1);
  });

  it("zaokrągla w dół do najbliższej niższej wartości — moduł nie może wyjść większy niż dostępne miejsce", () => {
    const row = findCoverageRow("poziomo", 208.5, table);
    expect(row.coverageCm).toBe(202.2);
    expect(row.lamelCount).toBe(21);
    expect(row.uchwytSets).toBe(4);
    expect(row.coverageCm).toBeLessThanOrEqual(208.5);
  });

  it("rzuca błąd gdy dostępne miejsce jest mniejsze niż minimalne pokrycie w tabeli", () => {
    expect(() => findCoverageRow("poziomo", 10, table)).toThrow(PricingError);
  });
});

describe("computeModuleCost — moduł stały 140×220 (benchmark z produkcyjnego cennika)", () => {
  const catalog = buildTestCatalog();

  it("orientacja poziomo: wysokość steruje liczbą lameli, rzeczywisty moduł wychodzi niższy niż żądany (nigdy wyższy)", () => {
    const result = computeModuleCost(
      { type: "staly", widthCm: 140, heightCm: 220, orientation: "poziomo", finish: "malowana_ral", okucieMaterial: "plastikowe" },
      catalog,
    );

    expect(result.lamelCount).toBe(21);
    expect(result.lamelLengthCm).toBe(140);
    expect(result.uchwytSets).toBe(4);
    expect(result.actualWidthCm).toBe(140);
    expect(result.actualHeightCm).toBe(213.7);
    expect(result.actualHeightCm).toBeLessThanOrEqual(220);
    expect(result.frameWidthProfileLengthCm).toBe(160);
    expect(result.frameHeightProfileLengthCm).toBe(220);
    // 1976,11 zł — identyczny wynik jak w oryginalnej appce (dokładna liczba
    // całkowita groszy, bez zaokrąglania: ilości i ceny są integerami).
    expect(result.costNetGr).toBe(197611);
  });

  it("orientacja pionowo: szerokość steruje liczbą lameli, rzeczywisty moduł wychodzi węższy niż żądany (nigdy szerszy)", () => {
    const result = computeModuleCost(
      { type: "staly", widthCm: 140, heightCm: 220, orientation: "pionowo", finish: "malowana_ral", okucieMaterial: "plastikowe" },
      catalog,
    );

    expect(result.lamelCount).toBe(13);
    expect(result.lamelLengthCm).toBe(220);
    expect(result.uchwytSets).toBe(3);
    expect(result.actualHeightCm).toBe(220);
    expect(result.actualWidthCm).toBeLessThanOrEqual(140);
  });

  it("moduł jezdny dolicza wózek i dwie rolki prowadzące", () => {
    const staly = computeModuleCost(
      { type: "staly", widthCm: 140, heightCm: 220, orientation: "poziomo", finish: "malowana_ral", okucieMaterial: "plastikowe" },
      catalog,
    );
    const jezdny = computeModuleCost(
      { type: "jezdny", widthCm: 140, heightCm: 220, orientation: "poziomo", finish: "malowana_ral", okucieMaterial: "plastikowe" },
      catalog,
    );

    const expectedExtraGr = 13200 + 2 * 3525; // wózek + 2 rolki
    expect(jezdny.costNetGr).toBe(staly.costNetGr + expectedExtraGr);
  });

  it("rzuca błąd dla zbyt małego wymiaru", () => {
    expect(() =>
      computeModuleCost(
        { type: "staly", widthCm: 5, heightCm: 220, orientation: "poziomo", finish: "malowana_ral", okucieMaterial: "plastikowe" },
        catalog,
      ),
    ).toThrow(PricingError);
  });
});

describe("computeOpeningSlidingRailCost", () => {
  const catalog = buildTestCatalog();

  it("liczy szynę górną i prowadnicę dolną na szerokość całego otworu, z naddatkiem ścisłym", () => {
    const result = computeOpeningSlidingRailCost(300, catalog);
    expect(result.topProfileLengthCm).toBe(320);
    expect(result.bottomProfileLengthCm).toBe(320);
    expect(result.costNetGr).toBe(20644 + 9366);
  });

  it("dobiera kilka odcinków do samodzielnego złączenia zamiast blokować wycenę, gdy otwór jest szerszy niż najdłuższy odcinek w cenniku", () => {
    // Prowadnica dolna w danych testowych kończy się na 400 cm — otwór 470
    // cm nie mieści się w jednym odcinku, więc klient łączy dwa po 400 cm.
    const result = computeOpeningSlidingRailCost(470, catalog);
    expect(result.topProfileLengthCm).toBe(500);
    expect(result.bottomProfileLengthCm).toBe(400);
    const bottomLine = result.lines.find((l) => l.label.includes("dolny"));
    expect(bottomLine?.quantity).toBe(2);
    expect(result.costNetGr).toBe(32256 + 2 * 11707);
  });
});

describe("netToGrossCost", () => {
  it("dolicza VAT 23% do kosztu netto z cennika dostawcy (firma kupuje w brutto)", () => {
    expect(netToGrossCost(10000)).toBe(12300);
  });

  it("zaokrągla half-up, gdy procent nie daje całkowitej liczby groszy", () => {
    // 197611 * 1,23 = 243061,53 -> 243062
    expect(netToGrossCost(197611)).toBe(243062);
  });
});

describe("computeCustomItemTotalGr", () => {
  it("iloczyn całkowity zostaje bez zmian", () => {
    expect(computeCustomItemTotalGr(1.5, 13200)).toBe(19800);
  });

  it("zaokrągla half-up, gdy iloczyn wychodzi z ułamkiem grosza", () => {
    expect(computeCustomItemTotalGr(1.01, 333)).toBe(336);
  });
});
