/**
 * Rangierungsregel – identisch zur WPF-App (siehe DATENFORMAT.md, Abschnitt 7).
 *
 * - Bestwert 10er = höchster Wert der 10er-Scheibe (leer → 0)
 * - Bestwert 5er  = höchster Wert der 5er-Scheibe (leer → 0)
 * - Resultat      = Bestwert 10er + Bestwert 5er
 * - Es zählt also das BESTE Resultat (kein Durchschnitt).
 * - Besser ist: höheres Resultat, bei Gleichstand höherer Bestwert 10er,
 *   dann mehr geschossene Resultate (90 · 70 · 69 schlägt 90 · 88).
 * - Platz = 1 + Anzahl Einträge, die echt besser sind (1, 1, 3, …).
 */

export interface Punkte {
  punkte10er: number[];
  punkte5er: number[];
}

export interface Wertung {
  bestwert10er: number;
  bestwert5er: number;
  resultat: number;
  /** Anzahl Werte auf beiden Scheiben zusammen. */
  anzahlResultate: number;
}

const bestwert = (werte: number[]) => (werte.length === 0 ? 0 : Math.max(...werte));

export function werte(eintrag: Punkte): Wertung {
  const bestwert10er = bestwert(eintrag.punkte10er);
  const bestwert5er = bestwert(eintrag.punkte5er);
  return {
    bestwert10er,
    bestwert5er,
    resultat: bestwert10er + bestwert5er,
    anzahlResultate: eintrag.punkte10er.length + eintrag.punkte5er.length,
  };
}

function istBesser(a: Wertung, b: Wertung): boolean {
  if (a.resultat !== b.resultat) return a.resultat > b.resultat;
  if (a.bestwert10er !== b.bestwert10er) return a.bestwert10er > b.bestwert10er;
  return a.anzahlResultate > b.anzahlResultate;
}

/** Liefert für jeden Eintrag (gleiche Reihenfolge) Platz und Resultat. */
export function rangiere<T extends Punkte>(eintraege: T[]): { platz: number; resultat: number }[] {
  const wertungen = eintraege.map(werte);
  return wertungen.map((w) => ({
    platz: 1 + wertungen.filter((andere) => istBesser(andere, w)).length,
    resultat: w.resultat,
  }));
}

// ---------------------------------------------------------------------------
// Ranglisten pro Scheibe (nur Anzeige auf der Website)
//
// - Rangliste 10er: alle, die auf die 10er-Scheibe geschossen haben; Rangliste 5er
//   ebenso für die 5er-Scheibe. Wer auf eine Scheibe nicht geschossen hat, fehlt dort.
// - Es zählt der Bestwert auf dieser Scheibe; bei Gleichstand gewinnt, wer auf dieser
//   Scheibe mehr Resultate geschossen hat (90 · 70 · 69 schlägt 90 · 88).
// - Platz = 1 + Anzahl Einträge, die echt besser sind (1, 1, 3, …).
// ---------------------------------------------------------------------------

export type Scheibe = '10er' | '5er';

export interface ScheibenPlatz<T> {
  eintrag: T;
  platz: number;
  bestwert: number;
  werte: number[];
}

/** Rangliste einer Scheibe, nach Platz sortiert (gleicher Platz: Reihenfolge der Eingabe). */
export function rangiereScheibe<T extends Punkte>(eintraege: T[], scheibe: Scheibe): ScheibenPlatz<T>[] {
  const mitWerten = eintraege
    .map((eintrag) => ({ eintrag, werte: scheibe === '10er' ? eintrag.punkte10er : eintrag.punkte5er }))
    .filter((x) => x.werte.length > 0)
    .map((x) => ({ ...x, bestwert: bestwert(x.werte) }));
  const besser = (a: (typeof mitWerten)[number], b: (typeof mitWerten)[number]) =>
    a.bestwert !== b.bestwert ? a.bestwert > b.bestwert : a.werte.length > b.werte.length;
  return mitWerten
    .map((x) => ({ ...x, platz: 1 + mitWerten.filter((andere) => besser(andere, x)).length }))
    .sort((a, b) => a.platz - b.platz);
}

// ---------------------------------------------------------------------------
// Gruppenrangierung – identisch zur WPF-App (siehe DATENFORMAT.md, Abschnitt 7b).
//
// - Es zählen NUR die Werte der 10er-Scheibe.
// - Pro Mitglied: Ist der Schütze in diesem Wettkampf nur in einer Gruppe, zählt
//   automatisch sein Bestwert 10er (kein Eintrag / leere Liste → 0). Ist er in
//   mehreren Gruppen, zählt die für diese Gruppe gewählte 10er-Serie
//   (punkte10erIndex), ohne gültige Wahl → 0.
// - Total = Summe der zählenden Werte aller Mitglieder.
// - Besser ist: höheres Total, bei Gleichstand werden die Einzelwerte absteigend
//   sortiert verglichen (höchster, dann zweithöchster, …; fehlende Werte = 0).
// - Platz = 1 + Anzahl Gruppen, die echt besser sind (1, 1, 3, …).
// ---------------------------------------------------------------------------

/** Zählender 10er-Wert eines Mitglieds und der dafür verwendete Index (nur bei Mehrfach-Gruppen). */
export function gruppenSchuetzenWert(
  punkte10er: number[],
  gruppenAnzahlImWettkampf: number,
  gewaehlterIndex: number | undefined,
): { wert: number; index: number | undefined } {
  if (gruppenAnzahlImWettkampf <= 1) return { wert: bestwert(punkte10er), index: undefined };
  if (gewaehlterIndex !== undefined && gewaehlterIndex >= 0 && gewaehlterIndex < punkte10er.length)
    return { wert: punkte10er[gewaehlterIndex], index: gewaehlterIndex };
  return { wert: 0, index: undefined };
}

interface GruppenWertung {
  total: number;
  sortiert: number[];
}

function gruppenWertung(werte: number[]): GruppenWertung {
  return { total: werte.reduce((a, b) => a + b, 0), sortiert: [...werte].sort((a, b) => b - a) };
}

function gruppeIstBesser(a: GruppenWertung, b: GruppenWertung): boolean {
  if (a.total !== b.total) return a.total > b.total;
  const laenge = Math.max(a.sortiert.length, b.sortiert.length);
  for (let i = 0; i < laenge; i++) {
    const x = a.sortiert[i] ?? 0;
    const y = b.sortiert[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

/** Liefert für jede Gruppe (gleiche Reihenfolge) Platz und Total. Eingabe: die zählenden Werte der Mitglieder. */
export function rangiereGruppen(gruppenWerte: number[][]): { platz: number; total: number }[] {
  const wertungen = gruppenWerte.map(gruppenWertung);
  return wertungen.map((w) => ({
    platz: 1 + wertungen.filter((andere) => gruppeIstBesser(andere, w)).length,
    total: w.total,
  }));
}
