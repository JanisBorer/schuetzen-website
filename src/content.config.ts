import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Content Collections: Hier ist festgelegt, wie die Dateien aussehen müssen.
 * Das Format ist in DATENFORMAT.md beschrieben. Ist eine Datei falsch, bricht
 * `npm run build` mit einer Fehlermeldung ab, die Datei und Feld nennt.
 *
 * Zusätzliche Prüfungen über mehrere Dateien hinweg (z.B. "gibt es diesen
 * Schützen?", "stimmt der Platz?" oder "stimmt das Gruppen-Total?") stehen
 * in src/lib/daten.ts.
 */

/** Dateiname ohne Endung = Slug = Adresse der Seite (siehe DATENFORMAT.md, Abschnitt 3). */
const slugAusDateiname = ({ entry }: { entry: string }) => entry.replace(/\.(json|md)$/, '');

const aktuellesJahr = new Date().getFullYear();

const id = z
  .number({ error: 'Feld "id" fehlt oder ist keine Zahl.' })
  .int('Feld "id" muss eine ganze Zahl sein.')
  .positive('Feld "id" muss grösser als 0 sein.');

const text = (feld: string) =>
  z.string({ error: `Feld "${feld}" fehlt oder ist kein Text.` }).trim().min(1, `Feld "${feld}" darf nicht leer sein.`);

const jahrgang = z
  .number({ error: 'Feld "jahrgang" fehlt oder ist keine Zahl.' })
  .int('Feld "jahrgang" muss eine ganze Zahl sein.')
  .min(1900, 'Feld "jahrgang" muss 1900 oder später sein.')
  .max(aktuellesJahr, `Feld "jahrgang" darf nicht nach ${aktuellesJahr} liegen.`);

const punkteListe = (feld: string) =>
  z.array(
    z
      .number({ error: `"${feld}" darf nur Zahlen enthalten.` })
      .int(`"${feld}" darf nur ganze Zahlen enthalten.`)
      .min(0, `"${feld}" darf keine negativen Zahlen enthalten.`),
    { error: `Feld "${feld}" fehlt oder ist keine Liste (leere Liste: []).` },
  );

const datumText = z
  .string({ error: 'Feld "datum" fehlt.' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Feld "datum" muss das Format JJJJ-MM-TT haben, z.B. "2026-03-14".')
  .refine((d) => {
    const datum = new Date(d + 'T00:00:00Z');
    return !isNaN(datum.getTime()) && datum.toISOString().slice(0, 10) === d;
  }, 'Feld "datum" ist kein gültiges Datum.');

const schuetzen = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/schuetzen', generateId: slugAusDateiname }),
  schema: z.strictObject({
    id,
    name: text('name'),
    jahrgang,
    /** Lizenzierte haben auf der Wettkampfseite eine eigene 10er-Rangliste; fehlt = nicht lizenziert. */
    lizenziert: z.boolean({ error: 'Feld "lizenziert" muss true oder false sein.' }).optional(),
  }),
});

const firma = z.string({ error: 'Feld "firma" fehlt oder ist kein Text (leer: "").' });

const gruppen = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/gruppen', generateId: slugAusDateiname }),
  schema: z.strictObject({
    id,
    name: text('name'),
    /** Darf leer sein (""). */
    firma,
    mitglieder: z
      .array(
        z.strictObject({
          schuetzeId: id,
          name: text('name'),
          jahrgang,
        }),
        { error: 'Feld "mitglieder" fehlt oder ist keine Liste.' },
      )
      .min(1, 'Eine Gruppe muss mindestens einen Schützen enthalten.')
      .max(5, 'Eine Gruppe darf höchstens 5 Schützen haben.'),
  }),
});

const wettkaempfe = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/wettkaempfe', generateId: slugAusDateiname }),
  schema: z.strictObject({
    id,
    name: text('name'),
    datum: datumText,
    disziplin: text('disziplin'),
    eintraege: z.array(
      z.strictObject({
        platz: z.number({ error: 'Feld "platz" fehlt.' }).int().positive(),
        schuetzeId: id,
        name: text('name'),
        jahrgang,
        anzahlUebungskehr: z
          .number({ error: 'Feld "anzahlUebungskehr" fehlt oder ist keine Zahl.' })
          .int('Feld "anzahlUebungskehr" muss eine ganze Zahl sein.')
          .min(0, 'Feld "anzahlUebungskehr" darf nicht negativ sein.'),
        punkte10er: punkteListe('punkte10er'),
        punkte5er: punkteListe('punkte5er'),
        resultat: z.number({ error: 'Feld "resultat" fehlt.' }).int().min(0),
        /** Gewonnene Preise (mehrere möglich), fehlt = kein Preis (DATENFORMAT.md, Abschnitt 5). */
        preise: z
          .array(
            z.enum(['goldkranz', 'silberkranz', 'bronzekranz', 'karte12', 'karte8', 'karte4'], {
              error: 'Feld "preise" darf nur goldkranz, silberkranz, bronzekranz, karte12, karte8 oder karte4 enthalten.',
            }),
            { error: 'Feld "preise" muss eine Liste sein, z.B. ["goldkranz"].' },
          )
          .optional(),
      }),
      { error: 'Feld "eintraege" fehlt oder ist keine Liste (leere Liste: []).' },
    ),
    /** Nur vorhanden, wenn Gruppen am Wettkampf teilnehmen (DATENFORMAT.md, Abschnitt 5). */
    gruppenrangliste: z
      .array(
        z.strictObject({
          platz: z.number({ error: 'Feld "platz" fehlt.' }).int().positive(),
          gruppeId: id,
          name: text('name'),
          firma,
          schuetzen: z.array(
            z.strictObject({
              schuetzeId: id,
              name: text('name'),
              jahrgang,
              bestwert10er: z
                .number({ error: 'Feld "bestwert10er" fehlt oder ist keine Zahl.' })
                .int('Feld "bestwert10er" muss eine ganze Zahl sein.')
                .min(0, 'Feld "bestwert10er" darf nicht negativ sein.'),
              punkte10erIndex: z
                .number({ error: 'Feld "punkte10erIndex" ist keine Zahl.' })
                .int('Feld "punkte10erIndex" muss eine ganze Zahl sein.')
                .min(0, 'Feld "punkte10erIndex" darf nicht negativ sein.')
                .optional(),
            }),
            { error: 'Feld "schuetzen" fehlt oder ist keine Liste.' },
          ),
          total: z.number({ error: 'Feld "total" fehlt.' }).int().min(0),
        }),
        { error: 'Feld "gruppenrangliste" ist keine Liste.' },
      )
      .optional(),
  }),
});

const news = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/news', generateId: slugAusDateiname }),
  schema: z.strictObject({
    id,
    titel: text('titel'),
    datum: z.coerce.date({ error: 'Feld "datum" fehlt oder ist ungültig (Format: 2026-03-14).' }),
    zusammenfassung: text('zusammenfassung'),
    /** Pfad zu einem Bild im Ordner public/, z.B. /bilder/news/2026-06-15-feldschiessen.jpg */
    bild: z
      .string()
      .regex(
        /^\/bilder\/news\/[a-z0-9-]+\.(jpg|jpeg|png|webp|gif|svg)$/,
        'Feld "bild" muss so aussehen: /bilder/news/<slug>.jpg (Datei liegt in public/bilder/news/).',
      )
      .optional(),
    bildtext: z.string().optional(),
  }),
});

/** Einzelne Inhaltsseiten (z.B. Verein) als Markdown – werden von Hand gepflegt. */
const seiten = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/seiten' }),
  schema: z.object({
    titel: z.string({ error: 'Feld "titel" fehlt.' }),
  }),
});

export const collections = { schuetzen, gruppen, wettkaempfe, news, seiten };
