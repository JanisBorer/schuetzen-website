/**
 * Rangierungsregel – identisch zur WPF-App (siehe DATENFORMAT.md, Abschnitt 7).
 *
 * - Bestwert 10er = höchster Wert der 10er-Scheibe (leer → 0)
 * - Bestwert 5er  = höchster Wert der 5er-Scheibe (leer → 0)
 * - Resultat      = Bestwert 10er + Bestwert 5er
 * - Besser ist: höheres Resultat, bei Gleichstand höherer Bestwert 10er.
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
}

const bestwert = (werte: number[]) => (werte.length === 0 ? 0 : Math.max(...werte));

export function werte(eintrag: Punkte): Wertung {
  const bestwert10er = bestwert(eintrag.punkte10er);
  const bestwert5er = bestwert(eintrag.punkte5er);
  return { bestwert10er, bestwert5er, resultat: bestwert10er + bestwert5er };
}

function istBesser(a: Wertung, b: Wertung): boolean {
  return a.resultat > b.resultat || (a.resultat === b.resultat && a.bestwert10er > b.bestwert10er);
}

/** Liefert für jeden Eintrag (gleiche Reihenfolge) Platz und Resultat. */
export function rangiere<T extends Punkte>(eintraege: T[]): { platz: number; resultat: number }[] {
  const wertungen = eintraege.map(werte);
  return wertungen.map((w) => ({
    platz: 1 + wertungen.filter((andere) => istBesser(andere, w)).length,
    resultat: w.resultat,
  }));
}
