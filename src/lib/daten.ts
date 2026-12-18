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
import {
  gruppenSchuetzenWert,
  rangiere,
  rangiereGruppen,
  rangiereScheibe,
  type Scheibe,
  type ScheibenPlatz,
} from './rangierung';

export type News = CollectionEntry<'news'>;
export type Wettkampf = CollectionEntry<'wettkaempfe'>;
export type Schuetze = CollectionEntry<'schuetzen'>;
export type Gruppe = CollectionEntry<'gruppen'>;
export type Ranglisteneintrag = Wettkampf['data']['eintraege'][number];
export type Gruppenranglisteneintrag = NonNullable<Wettkampf['data']['gruppenrangliste']>[number];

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

type SchuetzenKopie = { schuetzeId: number; name: string; jahrgang: number };

/** Prüft die (optionale) Gruppenrangliste eines Wettkampfs nach DATENFORMAT.md, Abschnitte 5 und 7b. */
function pruefeGruppenrangliste(
  w: Wettkampf,
  ort: string,
  gruppeNachId: Map<number, Gruppe>,
  pruefeSchuetzenKopie: (wer: string, k: SchuetzenKopie) => void,
  fehler: string[],
) {
  const liste = w.data.gruppenrangliste;
  if (liste === undefined) return;
  if (liste.length === 0) {
    fehler.push(`${ort}: "gruppenrangliste" ist leer – ohne Gruppen muss das Feld weggelassen werden.`);
    return;
  }

  const punkte10erNachSchuetze = new Map(w.data.eintraege.map((e) => [e.schuetzeId, e.punkte10er]));

  // In wie vielen Gruppen dieses Wettkampfs ist ein Schütze? (laut Gruppen-Dateien, wie die App)
  const gruppenAnzahl = new Map<number, number>();
  for (const eintrag of liste) {
    for (const m of gruppeNachId.get(eintrag.gruppeId)?.data.mitglieder ?? [])
      gruppenAnzahl.set(m.schuetzeId, (gruppenAnzahl.get(m.schuetzeId) ?? 0) + 1);
  }

  const gesehen = new Set<number>();
  const gewaehlteSerien = new Map<string, string>(); // "schuetzeId:index" → Gruppenname
  const sollWerte: number[][] = [];

  liste.forEach((eintrag, i) => {
    const wo = `${ort}, Gruppe ${i + 1} (${eintrag.name})`;
    if (gesehen.has(eintrag.gruppeId)) fehler.push(`${wo}: Gruppe ${eintrag.gruppeId} kommt mehrfach vor.`);
    gesehen.add(eintrag.gruppeId);

    const g = gruppeNachId.get(eintrag.gruppeId);
    if (!g) {
      fehler.push(`${wo}: Es gibt keine Gruppen-Datei mit id ${eintrag.gruppeId}.`);
    } else {
      if (g.data.name !== eintrag.name || g.data.firma !== eintrag.firma)
        fehler.push(
          `${wo}: Name/Firma "${eintrag.name}, ${eintrag.firma}" passt nicht zur Gruppen-Datei ` +
            `"${g.id}.json" ("${g.data.name}, ${g.data.firma}").`,
        );
      const soll = g.data.mitglieder.map((m) => m.schuetzeId).join(', ');
      const ist = eintrag.schuetzen.map((s) => s.schuetzeId).join(', ');
      if (soll !== ist)
        fehler.push(`${wo}: Die Schützen [${ist}] passen nicht zu den Mitgliedern der Gruppen-Datei [${soll}].`);
    }

    const werte = eintrag.schuetzen.map((s) => {
      const wer = `${wo}, Schütze ${s.name}`;
      pruefeSchuetzenKopie(wer, s);
      const anzahl = gruppenAnzahl.get(s.schuetzeId) ?? 0;
      const p10 = punkte10erNachSchuetze.get(s.schuetzeId) ?? [];

      if (s.punkte10erIndex !== undefined) {
        if (anzahl <= 1)
          fehler.push(`${wer}: "punkte10erIndex" ist nur erlaubt, wenn der Schütze in mehreren Gruppen dieses Wettkampfs ist.`);
        else if (s.punkte10erIndex >= p10.length)
          fehler.push(`${wer}: "punkte10erIndex" ${s.punkte10erIndex} gibt es nicht (${p10.length} Werte auf der 10er-Scheibe).`);
        else {
          const schluessel = `${s.schuetzeId}:${s.punkte10erIndex}`;
          const vorher = gewaehlteSerien.get(schluessel);
          if (vorher)
            fehler.push(`${wer}: Dieselbe 10er-Serie ist schon für die Gruppe "${vorher}" gewählt.`);
          else gewaehlteSerien.set(schluessel, eintrag.name);
        }
      }

      const { wert } = gruppenSchuetzenWert(p10, anzahl, s.punkte10erIndex);
      if (s.bestwert10er !== wert)
        fehler.push(`${wer}: "bestwert10er" ist ${s.bestwert10er}, nach der Gruppenrangierung aber ${wert}.`);
      return wert;
    });
    sollWerte.push(werte);
  });

  rangiereGruppen(sollWerte).forEach((soll, i) => {
    const eintrag = liste[i];
    const wo = `${ort}, Gruppe ${i + 1} (${eintrag.name})`;
    if (eintrag.total !== soll.total)
      fehler.push(`${wo}: "total" ist ${eintrag.total}, nach der Gruppenrangierung aber ${soll.total}.`);
    if (eintrag.platz !== soll.platz)
      fehler.push(`${wo}: "platz" ist ${eintrag.platz}, nach der Gruppenrangierung aber ${soll.platz}.`);
  });
}

let geprueft: Promise<void> | undefined;

/** Prüft alle Dateien einmal pro Build. */
function pruefeAlles(): Promise<void> {
  geprueft ??= (async () => {
    const fehler: string[] = [];
    const schuetzen = await getCollection('schuetzen');
    const gruppen = await getCollection('gruppen');
    const wettkaempfe = await getCollection('wettkaempfe');
    const news = await getCollection('news');

    pruefeEindeutigeIds('Schützen', schuetzen, fehler);
    pruefeEindeutigeIds('Gruppen', gruppen, fehler);
    pruefeEindeutigeIds('Wettkämpfe', wettkaempfe, fehler);
    pruefeEindeutigeIds('News', news, fehler);

    const schuetzeNachId = new Map(schuetzen.map((s) => [s.data.id, s]));
    const gruppeNachId = new Map(gruppen.map((g) => [g.data.id, g]));

    /** Gibt es den Schützen und stimmen die kopierten Angaben Name/Jahrgang? */
    const pruefeSchuetzenKopie = (wer: string, k: { schuetzeId: number; name: string; jahrgang: number }) => {
      const s = schuetzeNachId.get(k.schuetzeId);
      if (!s) {
        fehler.push(`${wer}: Es gibt keine Schützen-Datei mit id ${k.schuetzeId}.`);
      } else if (s.data.name !== k.name || s.data.jahrgang !== k.jahrgang) {
        fehler.push(
          `${wer}: Name/Jahrgang "${k.name}, ${k.jahrgang}" passt nicht zur Schützen-Datei ` +
            `"${s.id}.json" ("${s.data.name}, ${s.data.jahrgang}").`,
        );
      }
    };

    for (const g of gruppen) {
      const ids = new Set<number>();
      g.data.mitglieder.forEach((m, i) => {
        const wer = `Gruppe "${g.id}.json", Mitglied ${i + 1} (${m.name})`;
        if (ids.has(m.schuetzeId)) fehler.push(`${wer}: Schütze ${m.schuetzeId} kommt mehrfach vor.`);
        ids.add(m.schuetzeId);
        pruefeSchuetzenKopie(wer, m);
      });
    }

    for (const w of wettkaempfe) {
      const ort = `Wettkampf "${w.id}.json"`;
      const ids = new Set<number>();
      const rangierung = rangiere(w.data.eintraege);

      w.data.eintraege.forEach((e, i) => {
        const wer = `${ort}, Eintrag ${i + 1} (${e.name})`;
        if (ids.has(e.schuetzeId)) fehler.push(`${wer}: Schütze ${e.schuetzeId} kommt mehrfach vor.`);
        ids.add(e.schuetzeId);
        pruefeSchuetzenKopie(wer, e);

        const soll = rangierung[i];
        if (e.resultat !== soll.resultat)
          fehler.push(`${wer}: "resultat" ist ${e.resultat}, nach der Rangierungsregel aber ${soll.resultat}.`);
        if (e.platz !== soll.platz)
          fehler.push(`${wer}: "platz" ist ${e.platz}, nach der Rangierungsregel aber ${soll.platz}.`);
      });

      pruefeGruppenrangliste(w, ort, gruppeNachId, pruefeSchuetzenKopie, fehler);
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

/** Rangliste einer Scheibe (nur wer darauf geschossen hat), bei gleichem Platz nach Name. */
export function scheibenRangliste(eintraege: Ranglisteneintrag[], scheibe: Scheibe): ScheibenPlatz<Ranglisteneintrag>[] {
  return rangiereScheibe(eintraege, scheibe).sort(
    (a, b) => a.platz - b.platz || vergleicheText(a.eintrag.name, b.eintrag.name),
  );
}

/** Platz eines Schützen in der Rangliste einer Scheibe, z.B. "2. / 7"; nicht geschossen → "–". */
export function scheibenPlatzText(eintraege: Ranglisteneintrag[], schuetzeId: number, scheibe: Scheibe): string {
  const liste = rangiereScheibe(eintraege, scheibe);
  const eigener = liste.find((x) => x.eintrag.schuetzeId === schuetzeId);
  return eigener ? `${eigener.platz}. / ${liste.length}` : '–';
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
  /** Gruppen, in denen der Schütze Mitglied ist (alphabetisch). */
  gruppen: Gruppe[];
}

/** Alle Schützen alphabetisch, je mit ihren Wettkämpfen (neueste zuerst) und Gruppen. */
export async function getAlleSchuetzen(): Promise<SchuetzeMitTeilnahmen[]> {
  await pruefeAlles();
  const schuetzen = await getCollection('schuetzen');
  const wettkaempfe = await getAlleWettkaempfe();
  const gruppen = await getGruppenAlphabetisch();
  return schuetzen
    .sort((a, b) => vergleicheText(a.data.name, b.data.name) || a.data.jahrgang - b.data.jahrgang)
    .map((schuetze) => ({
      schuetze,
      teilnahmen: wettkaempfe.flatMap((wettkampf) =>
        wettkampf.data.eintraege
          .filter((e) => e.schuetzeId === schuetze.data.id)
          .map((eintrag) => ({ wettkampf, eintrag })),
      ),
      gruppen: gruppen.filter((g) => g.data.mitglieder.some((m) => m.schuetzeId === schuetze.data.id)),
    }));
}

/** Slug der Schützen-Seite zu einer SchuetzeId. */
export async function getSchuetzenSlugs(): Promise<Map<number, string>> {
  return new Map((await getCollection('schuetzen')).map((s) => [s.data.id, s.id]));
}

// ---------------------------------------------------------------------------
// Gruppen
// ---------------------------------------------------------------------------

export interface GruppeMitTeilnahmen {
  gruppe: Gruppe;
  teilnahmen: { wettkampf: Wettkampf; eintrag: Gruppenranglisteneintrag }[];
}

async function getGruppenAlphabetisch(): Promise<Gruppe[]> {
  return (await getCollection('gruppen')).sort(
    (a, b) => vergleicheText(a.data.name, b.data.name) || a.data.id - b.data.id,
  );
}

/** Alle Gruppen alphabetisch, je mit ihren Wettkämpfen (neueste zuerst). */
export async function getAlleGruppen(): Promise<GruppeMitTeilnahmen[]> {
  await pruefeAlles();
  const wettkaempfe = await getAlleWettkaempfe();
  return (await getGruppenAlphabetisch()).map((gruppe) => ({
    gruppe,
    teilnahmen: wettkaempfe.flatMap((wettkampf) =>
      (wettkampf.data.gruppenrangliste ?? [])
        .filter((e) => e.gruppeId === gruppe.data.id)
        .map((eintrag) => ({ wettkampf, eintrag })),
    ),
  }));
}

/** Slug der Gruppen-Seite zu einer GruppeId. */
export async function getGruppenSlugs(): Promise<Map<number, string>> {
  return new Map((await getCollection('gruppen')).map((g) => [g.data.id, g.id]));
}

/** Gruppenrangliste sortiert nach Platz, bei gleichem Platz nach Name. */
export function sortiereGruppenrangliste(eintraege: Gruppenranglisteneintrag[]): Gruppenranglisteneintrag[] {
  return [...eintraege].sort((a, b) => a.platz - b.platz || vergleicheText(a.name, b.name));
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

type Preis = NonNullable<Ranglisteneintrag['preise']>[number];

const preisNamen: Record<Preis, string> = {
  goldkranz: 'Goldkranz',
  silberkranz: 'Silberkranz',
  bronzekranz: 'Bronzekranz',
  karte12: '12-Fr.-Karte',
  karte8: '8-Fr.-Karte',
  karte4: '4-Fr.-Karte',
};

/**
 * Preise zusammengefasst in der Reihenfolge Gold … 4-Fr.-Karte:
 * ["karte4", "goldkranz", "goldkranz"] → "2× Goldkranz, 4-Fr.-Karte"; keine → "–"
 */
export function formatPreise(preise: Ranglisteneintrag['preise']): string {
  if (!preise || preise.length === 0) return '–';
  return (Object.keys(preisNamen) as Preis[])
    .map((p) => ({ name: preisNamen[p], anzahl: preise.filter((x) => x === p).length }))
    .filter((x) => x.anzahl > 0)
    .map((x) => (x.anzahl > 1 ? `${x.anzahl}× ${x.name}` : x.name))
    .join(', ');
}

/** [90, 80, 88] → "90 · 80 · 88", leere Liste → "–" */
export function formatPunkte(werte: number[]): string {
  return werte.length === 0 ? '–' : werte.join(' · ');
}
