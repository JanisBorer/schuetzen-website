/**
 * Datenzugriff für alle Seiten.
 *
 * Die Seiten holen ihre Inhalte NUR über diese Funktionen. Hier wird auch
 * geprüft, ob die Dateien zueinander passen (gibt es den Schützen? stimmen
 * Platz und Resultat?). Ist etwas falsch, bricht der Build mit einer
 * verständlichen Fehlermeldung ab.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { rangiere } from './rangierung';

export type News = CollectionEntry<'news'>;
export type Wettkampf = CollectionEntry<'wettkaempfe'>;
export type Schuetze = CollectionEntry<'schuetzen'>;
export type Ranglisteneintrag = Wettkampf['data']['eintraege'][number];

const vergleicheText = (a: string, b: string) => a.localeCompare(b, 'de-CH');

// ---------------------------------------------------------------------------
// Prüfungen über mehrere Dateien
// ---------------------------------------------------------------------------

class DatenFehler extends Error {
  constructor(meldungen: string[]) {
    super(
      '\n\nDie Inhaltsdateien passen nicht zusammen (siehe DATENFORMAT.md):\n' +
        meldungen.map((m) => '  • ' + m).join('\n') +
        '\n',
    );
    this.name = 'DatenFehler';
  }
}

function pruefeEindeutigeIds(typ: string, eintraege: { id: string; data: { id: number } }[], fehler: string[]) {
  const gesehen = new Map<number, string>();
  for (const e of eintraege) {
    const vorher = gesehen.get(e.data.id);
    if (vorher) fehler.push(`${typ}: Die Id ${e.data.id} kommt in "${vorher}" und "${e.id}" vor.`);
    else gesehen.set(e.data.id, e.id);
  }
}

let geprueft: Promise<void> | undefined;

/** Prüft alle Dateien einmal pro Build. */
function pruefeAlles(): Promise<void> {
  geprueft ??= (async () => {
    const fehler: string[] = [];
    const schuetzen = await getCollection('schuetzen');
    const wettkaempfe = await getCollection('wettkaempfe');
    const news = await getCollection('news');

    pruefeEindeutigeIds('Schützen', schuetzen, fehler);
    pruefeEindeutigeIds('Wettkämpfe', wettkaempfe, fehler);
    pruefeEindeutigeIds('News', news, fehler);

    const schuetzeNachId = new Map(schuetzen.map((s) => [s.data.id, s]));

    for (const w of wettkaempfe) {
      const ort = `Wettkampf "${w.id}.json"`;
      const ids = new Set<number>();
      const rangierung = rangiere(w.data.eintraege);

      w.data.eintraege.forEach((e, i) => {
        const wer = `${ort}, Eintrag ${i + 1} (${e.name})`;
        if (ids.has(e.schuetzeId)) fehler.push(`${wer}: Schütze ${e.schuetzeId} kommt mehrfach vor.`);
        ids.add(e.schuetzeId);

        const s = schuetzeNachId.get(e.schuetzeId);
        if (!s) {
          fehler.push(`${wer}: Es gibt keine Schützen-Datei mit id ${e.schuetzeId}.`);
        } else if (s.data.name !== e.name || s.data.jahrgang !== e.jahrgang) {
          fehler.push(
            `${wer}: Name/Jahrgang "${e.name}, ${e.jahrgang}" passt nicht zur Schützen-Datei ` +
              `"${s.id}.json" ("${s.data.name}, ${s.data.jahrgang}").`,
          );
        }

        const soll = rangierung[i];
        if (e.resultat !== soll.resultat)
          fehler.push(`${wer}: "resultat" ist ${e.resultat}, nach der Rangierungsregel aber ${soll.resultat}.`);
        if (e.platz !== soll.platz)
          fehler.push(`${wer}: "platz" ist ${e.platz}, nach der Rangierungsregel aber ${soll.platz}.`);
      });
    }

    for (const n of news) {
      if (n.data.bild && !existsSync(path.join('public', n.data.bild))) {
        fehler.push(`News "${n.id}.md": Das Bild "public${n.data.bild}" fehlt.`);
      }
    }

    if (fehler.length > 0) throw new DatenFehler(fehler);
  })();
  return geprueft;
}

// ---------------------------------------------------------------------------
// News
// ---------------------------------------------------------------------------

/** Alle News, neueste zuerst. */
export async function getAlleNews(): Promise<News[]> {
  await pruefeAlles();
  return (await getCollection('news')).sort(
    (a, b) => b.data.datum.getTime() - a.data.datum.getTime() || vergleicheText(a.data.titel, b.data.titel),
  );
}

export async function getNeusteNews(anzahl: number): Promise<News[]> {
  return (await getAlleNews()).slice(0, anzahl);
}

// ---------------------------------------------------------------------------
// Wettkämpfe
// ---------------------------------------------------------------------------

/** Alle Wettkämpfe, neueste zuerst. */
export async function getAlleWettkaempfe(): Promise<Wettkampf[]> {
  await pruefeAlles();
  return (await getCollection('wettkaempfe')).sort(
    (a, b) => b.data.datum.localeCompare(a.data.datum) || vergleicheText(a.data.name, b.data.name),
  );
}

export async function getNeusteWettkaempfe(anzahl: number): Promise<Wettkampf[]> {
  return (await getAlleWettkaempfe()).slice(0, anzahl);
}

/** Rangliste sortiert nach Platz, bei gleichem Platz nach Name. */
export function sortiereRangliste(eintraege: Ranglisteneintrag[]): Ranglisteneintrag[] {
  return [...eintraege].sort((a, b) => a.platz - b.platz || vergleicheText(a.name, b.name));
}

// ---------------------------------------------------------------------------
// Schützen
// ---------------------------------------------------------------------------

export interface SchuetzeMitTeilnahmen {
  schuetze: Schuetze;
  teilnahmen: { wettkampf: Wettkampf; eintrag: Ranglisteneintrag }[];
}

/** Alle Schützen alphabetisch, je mit ihren Wettkämpfen (neueste zuerst). */
export async function getAlleSchuetzen(): Promise<SchuetzeMitTeilnahmen[]> {
  await pruefeAlles();
  const schuetzen = await getCollection('schuetzen');
  const wettkaempfe = await getAlleWettkaempfe();
  return schuetzen
    .sort((a, b) => vergleicheText(a.data.name, b.data.name) || a.data.jahrgang - b.data.jahrgang)
    .map((schuetze) => ({
      schuetze,
      teilnahmen: wettkaempfe.flatMap((wettkampf) =>
        wettkampf.data.eintraege
          .filter((e) => e.schuetzeId === schuetze.data.id)
          .map((eintrag) => ({ wettkampf, eintrag })),
      ),
    }));
}

/** Slug der Schützen-Seite zu einer SchuetzeId. */
export async function getSchuetzenSlugs(): Promise<Map<number, string>> {
  return new Map((await getCollection('schuetzen')).map((s) => [s.data.id, s.id]));
}

// ---------------------------------------------------------------------------
// Seiten und Formatierung
// ---------------------------------------------------------------------------

/** Eine Inhaltsseite aus src/content/seiten/ (z.B. "verein"). */
export async function getSeite(id: string) {
  const seite = await getEntry('seiten', id);
  if (!seite) throw new Error(`Seite "${id}" fehlt: Lege die Datei src/content/seiten/${id}.md an.`);
  return seite;
}

const alsDatum = (datum: Date | string) => (typeof datum === 'string' ? new Date(datum + 'T00:00:00Z') : datum);

/** 14.03.2026 */
export function formatDatum(datum: Date | string): string {
  return alsDatum(datum).toLocaleDateString('de-CH', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Samstag, 14. März 2026 */
export function formatDatumLang(datum: Date | string): string {
  return alsDatum(datum).toLocaleDateString('de-CH', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** 2026-03-14 (für <time datetime>) */
export function isoDatum(datum: Date | string): string {
  return typeof datum === 'string' ? datum : datum.toISOString().slice(0, 10);
}

/** [90, 80, 88] → "90 · 80 · 88", leere Liste → "–" */
export function formatPunkte(werte: number[]): string {
  return werte.length === 0 ? '–' : werte.join(' · ');
}
