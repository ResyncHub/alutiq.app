import path from "node:path";
import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatPln } from "@/lib/domain/money";
import type {
  LamelaFinish,
  LamelaOrientation,
  ModuleType,
  OkucieMaterial,
} from "@/lib/domain/quote-pricing";

/**
 * Układ PDF-a 1:1 port ze starej appki (`vexal.wycena/src/lib/pdf/QuoteDocument.tsx`)
 * — użytkownik chciał "tak jak się generował". Zmienione tylko: wartości
 * domenowe na snake_case zgodne z §3 (zamiast `JEZDNY`/`POZIOMO` itd.),
 * kwoty jako integer grosze sformatowane przez `formatPln` (§6) zamiast
 * ręcznego `toLocaleString`.
 */

Font.register({
  family: "Liberation Sans",
  fonts: [
    { src: path.join(process.cwd(), "src/lib/pdf/fonts/LiberationSans-Regular.ttf") },
    {
      src: path.join(process.cwd(), "src/lib/pdf/fonts/LiberationSans-Bold.ttf"),
      fontWeight: "bold",
    },
  ],
});

Font.register({
  family: "Playfair Display",
  fonts: [
    { src: path.join(process.cwd(), "src/lib/pdf/fonts/PlayfairDisplay-Regular.ttf") },
    {
      src: path.join(process.cwd(), "src/lib/pdf/fonts/PlayfairDisplay-Bold.ttf"),
      fontWeight: "bold",
    },
  ],
});

// Domyślny silnik dzielenia wyrazów łamie polskie słowa w losowych miejscach
// (np. "ok-ienno-drzwiowej") — wyłączone, zawijanie tylko po spacjach/myślnikach.
Font.registerHyphenationCallback((word) => [word]);

const ACCENT = "#1c2333";
const ACCENT_SOFT = "#eef0f4";
const BORDER = "#dfe1e6";
const MUTED = "#6b7280";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Liberation Sans",
    color: "#171717",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  wordmark: {
    fontFamily: "Playfair Display",
    fontWeight: "bold",
    fontSize: 28,
    color: ACCENT,
    letterSpacing: 1,
  },
  companyBlock: { textAlign: "right" },
  companyName: {
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 3,
    color: ACCENT,
  },
  companyLine: { fontSize: 8.5, color: MUTED },
  headerTaglineBox: { width: 190, alignItems: "center" },
  headerTagline: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: "#171717",
    textAlign: "center",
    lineHeight: 1.4,
  },
  headerRule: { height: 2, backgroundColor: ACCENT, marginBottom: 20 },

  title: { fontSize: 19, fontWeight: "bold", color: ACCENT, marginBottom: 3 },
  subtitle: { fontSize: 9, color: MUTED, marginBottom: 16 },

  infoRow: { flexDirection: "row", gap: 12, marginBottom: 22 },
  infoBox: {
    flex: 1,
    backgroundColor: ACCENT_SOFT,
    borderLeftWidth: 3,
    borderLeftColor: ACCENT,
    padding: 10,
  },
  infoLabel: {
    fontSize: 7.5,
    fontWeight: "bold",
    color: ACCENT,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  infoName: { fontSize: 10, fontWeight: "bold", marginBottom: 2 },
  infoValue: {
    fontSize: 9,
    color: "#3f3f46",
    marginBottom: 1,
    lineHeight: 1.3,
  },

  sectionLabel: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 6,
  },
  sectionBullet: { width: 6, height: 6, backgroundColor: ACCENT },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: ACCENT,
    textTransform: "uppercase",
  },

  openingTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#27272a",
    marginTop: 10,
    marginBottom: 6,
  },

  moduleCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 3,
    padding: 10,
    marginBottom: 8,
  },
  moduleHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 5,
  },
  moduleTitle: { fontSize: 10, fontWeight: "bold" },
  moduleValue: { fontSize: 12, fontWeight: "bold", color: ACCENT },
  specLine: { fontSize: 9, color: "#3f3f46", marginBottom: 2, lineHeight: 1.3 },
  specBullet: { color: MUTED },

  itemsTable: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 3,
    marginBottom: 8,
  },
  itemsTableHeaderRow: {
    flexDirection: "row",
    backgroundColor: ACCENT_SOFT,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  itemsTableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  itemsTableHeaderCell: {
    fontSize: 7.5,
    fontWeight: "bold",
    color: ACCENT,
    textTransform: "uppercase",
  },
  itemsTableCell: { fontSize: 9 },
  itemsTableCellLp: { width: 20, color: MUTED },
  itemsTableCellName: { flex: 1, paddingRight: 6 },
  itemsTableCellUnit: { width: 36, textAlign: "center", color: MUTED },
  itemsTableCellQty: { width: 40, textAlign: "center" },
  itemsTableCellPrice: { width: 60, textAlign: "right" },
  itemsTableCellValue: { width: 65, textAlign: "right", fontWeight: "bold" },

  summary: { marginTop: 14, alignSelf: "flex-end", width: "55%" },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  summaryLabel: { fontSize: 9, color: MUTED },
  summaryValue: { fontSize: 9 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginTop: 6,
    backgroundColor: ACCENT,
  },
  totalLabel: { fontSize: 11, fontWeight: "bold", color: "#ffffff" },
  totalValue: { fontSize: 13, fontWeight: "bold", color: "#ffffff" },

  footer: { position: "absolute", bottom: 40, left: 40, right: 40 },
  footerRule: { height: 0.5, backgroundColor: BORDER, marginBottom: 6 },
  footerText: { fontSize: 8, color: MUTED, lineHeight: 1.4 },
});

export interface PdfCompany {
  name: string;
  address: string | null;
  nip: string | null;
  phone: string | null;
  email: string | null;
  bankAccount: string | null;
  footerTerms: string | null;
}

export interface PdfClient {
  name: string;
  address: string | null;
  nip: string | null;
  email: string | null;
  phone: string | null;
}

export interface PdfModuleLine {
  type: ModuleType;
  widthCm: number;
  heightCm: number;
  orientation: LamelaOrientation;
  finish: LamelaFinish;
  ralColor: string | null;
  okucieMaterial: OkucieMaterial;
  /** Wartość tej pozycji — dla modułów jezdnych zawiera już doliczony
   * udział we wspólnej szynie/prowadnicy otworu, żeby była jedna cena. */
  valueGr: number;
  hasSlidingSystem: boolean;
}

export interface PdfOpening {
  label: string;
  modules: PdfModuleLine[];
}

export interface PdfCustomItem {
  label: string;
  unit: "szt" | "mb";
  quantity: number;
  unitPriceGr: number;
  valueGr: number;
}

export interface PdfQuote {
  number: string;
  createdAt: Date;
  validUntil: Date | null;
  discountPercent: number;
  discountAmountGr: number;
  installationGr: number;
  notes: string | null;
  totalPriceGr: number;
}

const FINISH_LABEL: Record<LamelaFinish, string> = {
  malowana_ral: "malowana RAL",
  drewnopodobna: "drewnopodobna",
};

const ORIENTATION_LABEL: Record<LamelaOrientation, string> = {
  poziomo: "poziome",
  pionowo: "pionowe",
};

const UNIT_LABEL: Record<PdfCustomItem["unit"], string> = {
  szt: "szt.",
  mb: "mb",
};

/** Nagłówek PDF wyceny serwisowej pokazuje to zamiast danych firmy (te są
 * już niżej, w boksie „wystawia") — na prośbę użytkownika, żeby róg strony
 * nie powtarzał tych samych danych dwa razy. */
/** Ręczny podział na dwie linie zamiast zdania się na zawijanie — równe
 * linie wyglądają schludniej niż automatyczny wrap (który dzielił nierówno). */
const SERWIS_TAGLINE_LINES = ["Serwis stolarki otworowej i", "automatyki okienno-drzwiowej"];

function fmtDate(d: Date | null): string {
  if (!d) return "—";
  return d.toLocaleDateString("pl-PL");
}

/** Dopisuje "tel." i domyślny kierunkowy +48, żeby numer nigdy nie
 * wyglądał jak goła, nieoznaczona liczba. */
function fmtPhone(raw: string): string {
  const trimmed = raw.trim();
  const withCountryCode = trimmed.startsWith("+") ? trimmed : `+48 ${trimmed}`;
  return `tel. ${withCountryCode}`;
}

export function QuoteDocument({
  kind,
  company,
  client,
  quote,
  openings,
  customItems,
  itemsSubtotalGr,
}: {
  kind: "lamela" | "serwis";
  company: PdfCompany;
  client: PdfClient | null;
  quote: PdfQuote;
  openings: PdfOpening[];
  customItems: PdfCustomItem[];
  itemsSubtotalGr: number;
}) {
  const isServiceQuote = kind === "serwis";
  let counter = 0;
  const moduleNumbers = openings.map((opening) => opening.modules.map(() => ++counter));

  return (
    <Document title={`Oferta ${quote.number}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.wordmark}>VEXAL</Text>
          <View style={styles.companyBlock}>
            {isServiceQuote ? (
              <View style={styles.headerTaglineBox}>
                {SERWIS_TAGLINE_LINES.map((line) => (
                  <Text key={line} style={styles.headerTagline}>
                    {line}
                  </Text>
                ))}
              </View>
            ) : (
              <>
                <Text style={styles.companyName}>{company.name}</Text>
                {company.address && <Text style={styles.companyLine}>{company.address}</Text>}
                {company.nip && <Text style={styles.companyLine}>NIP: {company.nip}</Text>}
                {company.phone && <Text style={styles.companyLine}>{fmtPhone(company.phone)}</Text>}
                {company.email && <Text style={styles.companyLine}>{company.email}</Text>}
              </>
            )}
          </View>
        </View>
        <View style={styles.headerRule} />

        <Text style={styles.title}>OFERTA NR {quote.number}</Text>
        <Text style={styles.subtitle}>
          Data wystawienia: {fmtDate(quote.createdAt)}
          {quote.validUntil ? `   ·   Ważna do: ${fmtDate(quote.validUntil)}` : ""}
        </Text>

        <View style={styles.infoRow}>
          <View style={styles.infoBox}>
            {!isServiceQuote && <Text style={styles.infoLabel}>Wystawia</Text>}
            <Text style={styles.infoName}>{company.name}</Text>
            {company.address && <Text style={styles.infoValue}>{company.address}</Text>}
            {company.nip && <Text style={styles.infoValue}>NIP: {company.nip}</Text>}
            {company.email && <Text style={styles.infoValue}>{company.email}</Text>}
          </View>
          {client && (
            <View style={styles.infoBox}>
              {!isServiceQuote && <Text style={styles.infoLabel}>Dla</Text>}
              <Text style={styles.infoName}>{client.name}</Text>
              {client.address && <Text style={styles.infoValue}>{client.address}</Text>}
              {client.nip && <Text style={styles.infoValue}>NIP: {client.nip}</Text>}
              {client.email && <Text style={styles.infoValue}>{client.email}</Text>}
              {client.phone && <Text style={styles.infoValue}>{fmtPhone(client.phone)}</Text>}
            </View>
          )}
        </View>

        <View style={styles.sectionLabel}>
          <View style={styles.sectionBullet} />
          <Text style={styles.sectionTitle}>Specyfikacja i wycena</Text>
        </View>

        {openings.map((opening, i) => (
          <View key={i} wrap={false}>
            <Text style={styles.openingTitle}>{opening.label}</Text>
            {opening.modules.map((m, j) => (
              <View key={j} style={styles.moduleCard}>
                <View style={styles.moduleHeaderRow}>
                  <Text style={styles.moduleTitle}>
                    Moduł {moduleNumbers[i][j]} · {m.type === "jezdny" ? "przesuwny" : "stały"}
                  </Text>
                  <Text style={styles.moduleValue}>{formatPln(m.valueGr)}</Text>
                </View>
                <Text style={styles.specLine}>
                  <Text style={styles.specBullet}>Lamele: </Text>
                  {FINISH_LABEL[m.finish]}
                  {m.ralColor ? `, ${m.ralColor}` : ""}, ustawienie {ORIENTATION_LABEL[m.orientation]}
                </Text>
                <Text style={styles.specLine}>
                  <Text style={styles.specBullet}>Rama i okucia: </Text>
                  rama aluminiowa, okucia {m.okucieMaterial === "aluminiowe" ? "aluminiowe" : "plastikowe"}
                </Text>
                {m.hasSlidingSystem && (
                  <Text style={styles.specLine}>
                    <Text style={styles.specBullet}>System przesuwny: </Text>
                    szyna górna, prowadnica dolna, wózek jezdny, rolki prowadzące
                  </Text>
                )}
                <Text style={styles.specLine}>
                  <Text style={styles.specBullet}>Wymiary: </Text>
                  {m.widthCm}×{m.heightCm} cm
                </Text>
              </View>
            ))}
          </View>
        ))}

        {customItems.length > 0 && (
          <View wrap={false}>
            {openings.length > 0 && <Text style={styles.openingTitle}>Pozostałe pozycje</Text>}
            <View style={styles.itemsTable}>
              <View style={styles.itemsTableHeaderRow}>
                <Text style={[styles.itemsTableHeaderCell, styles.itemsTableCellLp]}>Lp.</Text>
                <Text style={[styles.itemsTableHeaderCell, styles.itemsTableCellName]}>Nazwa</Text>
                <Text style={[styles.itemsTableHeaderCell, styles.itemsTableCellUnit]}>Jedn.</Text>
                <Text style={[styles.itemsTableHeaderCell, styles.itemsTableCellQty]}>Ilość</Text>
                <Text style={[styles.itemsTableHeaderCell, styles.itemsTableCellPrice]}>Cena jedn.</Text>
                <Text style={[styles.itemsTableHeaderCell, styles.itemsTableCellValue]}>Wartość</Text>
              </View>
              {customItems.map((item, i) => (
                <View
                  key={i}
                  style={[
                    styles.itemsTableRow,
                    i === customItems.length - 1 ? { borderBottomWidth: 0 } : {},
                  ]}
                >
                  <Text style={[styles.itemsTableCell, styles.itemsTableCellLp]}>{i + 1}</Text>
                  <Text style={[styles.itemsTableCell, styles.itemsTableCellName]}>{item.label}</Text>
                  <Text style={[styles.itemsTableCell, styles.itemsTableCellUnit]}>
                    {UNIT_LABEL[item.unit]}
                  </Text>
                  <Text style={[styles.itemsTableCell, styles.itemsTableCellQty]}>{item.quantity}</Text>
                  <Text style={[styles.itemsTableCell, styles.itemsTableCellPrice]}>
                    {formatPln(item.unitPriceGr)}
                  </Text>
                  <Text style={[styles.itemsTableCell, styles.itemsTableCellValue]}>
                    {formatPln(item.valueGr)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Suma pozycji</Text>
            <Text style={styles.summaryValue}>{formatPln(itemsSubtotalGr)}</Text>
          </View>
          {quote.installationGr > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Montaż</Text>
              <Text style={styles.summaryValue}>{formatPln(quote.installationGr)}</Text>
            </View>
          )}
          {quote.discountPercent > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Rabat ({quote.discountPercent}%)</Text>
              <Text style={styles.summaryValue}>-{formatPln(quote.discountAmountGr)}</Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Do zapłaty (brutto)</Text>
            <Text style={styles.totalValue}>{formatPln(quote.totalPriceGr)}</Text>
          </View>
        </View>

        {quote.notes && (
          <View style={{ marginTop: 20 }}>
            <Text style={styles.infoLabel}>Uwagi</Text>
            <Text style={styles.infoValue}>{quote.notes}</Text>
          </View>
        )}

        <View style={styles.footer} fixed>
          <View style={styles.footerRule} />
          {company.bankAccount && <Text style={styles.footerText}>Nr konta: {company.bankAccount}</Text>}
          {company.footerTerms && <Text style={styles.footerText}>{company.footerTerms}</Text>}
        </View>
      </Page>
    </Document>
  );
}
