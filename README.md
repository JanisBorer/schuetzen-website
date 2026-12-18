# Website Schützenverein

Eine einfache, rein statische Vereins-Website, gebaut mit [Astro](https://astro.build).
Keine Datenbank, kein Login, kein Server – nur Dateien.

**Woher kommen die Inhalte?**

| Was                              | Wo                                   | Wer pflegt es?                         |
| -------------------------------- | ------------------------------------ | -------------------------------------- |
| Schützen                         | `src/content/schuetzen/*.json`       | die **WPF-App** («Website veröffentlichen») |
| Gruppen                          | `src/content/gruppen/*.json`         | die **WPF-App**                        |
| Wettkämpfe mit Ranglisten        | `src/content/wettkaempfe/*.json`     | die **WPF-App**                        |
| News                             | `src/content/news/*.md`              | die **WPF-App**                        |
| News-Bilder                      | `public/bilder/news/`                | die **WPF-App**                        |
| Seite «Verein»                   | `src/content/seiten/verein.md`       | du, von Hand                           |
| Vereinsname, Kontakt, Navigation | `src/config.ts`                      | du, von Hand                           |
| Farben                           | `src/styles/global.css` (ganz oben)  | du, von Hand                           |

Das genaue Format der Dateien steht in **[DATENFORMAT.md](DATENFORMAT.md)**.

> ⚠️ Dateien in `schuetzen/`, `gruppen/`, `wettkaempfe/`, `news/` und `public/bilder/news/` **nicht von Hand
> ändern**: Die App überschreibt bzw. löscht sie beim nächsten Veröffentlichen. Änderungen
> immer in der App machen.

---

## 1. Projekt lokal starten

**Einmalig vorbereiten:**

1. [Node.js](https://nodejs.org) installieren (Version 22 oder neuer, «LTS» wählen).
2. Einen Editor installieren, z.B. [Visual Studio Code](https://code.visualstudio.com).
3. Ein Terminal im Projektordner (dort, wo `package.json` liegt) öffnen (in VS Code: Menü *Terminal → Neues Terminal*) und eingeben:

   ```
   npm install
   ```

**Jedes Mal zum Arbeiten:**

```
npm run dev
```

Dann im Browser <http://localhost:4321> öffnen. Änderungen an Dateien sind sofort sichtbar
(auch wenn die WPF-App neue Dateien in diesen Ordner schreibt).
Beenden mit `Ctrl + C` im Terminal.

**Vor dem Veröffentlichen testen:**

```
npm run build
```

Läuft das ohne Fehler durch, wird die Seite auch online funktionieren.
Mit `npm run preview` kannst du das fertige Ergebnis anschauen.

---

## 2. Die Seiten

| Adresse                  | Inhalt                                                              |
| ------------------------ | ------------------------------------------------------------------- |
| `/`                      | Begrüssung, die 3 neusten News und die 3 neusten Wettkämpfe         |
| `/news`                  | alle News, neueste zuerst                                           |
| `/news/<slug>`           | ein News-Beitrag                                                    |
| `/wettkaempfe`           | Tabelle aller Wettkämpfe, ganze Zeile klickbar                      |
| `/wettkaempfe/<slug>`    | Ranglisten umschaltbar: 10er-Scheibe, 5er-Scheibe (je Einzelwerte, Bestwert, ggf. Preise) und Gruppen |
| `/schuetzen`             | alle Schützen alphabetisch mit Anzahl Wettkämpfe                    |
| `/schuetzen/<slug>`      | ein Schütze mit allen Wettkämpfen, Resultaten und Platz pro Scheibe |
| `/gruppen`               | alle Gruppen alphabetisch mit Firma, Anzahl Mitglieder und Wettkämpfe |
| `/gruppen/<slug>`        | eine Gruppe mit Mitgliedern und allen Gruppen-Resultaten            |
| `/verein`                | Kontakt, Trainingszeiten, Adresse (aus `src/content/seiten/verein.md`) |
| `/impressum`             | Impressum (Angaben aus `src/config.ts`)                              |
| `/datenschutz`           | Datenschutzerklärung (Angaben aus `src/config.ts`)                   |

---

## 3. Wenn der Build mit einem Fehler abbricht

Die Website prüft beim Build jede Datei. Ist etwas falsch, bricht `npm run build` ab und
nennt Datei und Feld, zum Beispiel:

```
schuetzen → hans-mueller-1975 data does not match collection schema.
  jahrgang: Feld "jahrgang" fehlt oder ist keine Zahl.
```

Zusätzlich wird geprüft, ob die Dateien zueinander passen:

```
Die Inhaltsdateien passen nicht zusammen (siehe DATENFORMAT.md):
  • Wettkampf "2026-05-09-fruehlings-cup.json", Eintrag 3 (Sandra Keller): "platz" ist 2,
    nach der Rangierungsregel aber 3.
```

Die Website rechnet also Platz und Resultat selbst nach (Regel in `src/lib/rangierung.ts`).
So ist sichergestellt, dass die Website und die App gleich rechnen.

Lösung: In der App korrigieren und nochmals veröffentlichen.

---

## 4. Auf Netlify veröffentlichen

Das Projekt ist fertig konfiguriert (`netlify.toml`), du musst nichts einstellen.

### Mit GitHub (empfohlen – danach geht alles automatisch)

1. Die Website liegt im GitHub-Repository
   `JanisBorer/schuetzen-website`. Die Daten schreibt die App [schuetzen-app](https://github.com/JanisBorer/schuetzen-app) hinein.
2. Kostenloses Konto auf [netlify.com](https://www.netlify.com) erstellen
   (am einfachsten «Sign up with GitHub»).
3. In Netlify: **Add new site → Import an existing project → GitHub** → dein Repository wählen.
4. Die Einstellungen sind bereits ausgefüllt (Build command `npm run build`,
   Publish directory `dist`). Auf **Deploy** klicken.
5. Nach ca. 1 Minute ist die Seite online unter `irgendwas.netlify.app`.
   Unter *Domain management* kannst du den Namen ändern oder eine eigene Domain verbinden.

**Ab jetzt:** In der WPF-App «Website veröffentlichen» (Ziel GitHub) → die App macht einen
Commit → Netlify baut und veröffentlicht die Seite automatisch. Ist eine Datei fehlerhaft,
bleibt die alte Version online und Netlify zeigt dir den Fehler im *Deploy log*.

> Liegt die Website im Repository in einem Unterordner (z.B. `website/`), trage in Netlify
> unter *Site configuration → Build & deploy → Base directory* `website` ein.

### Ohne GitHub (Drag & Drop)

1. Lokal `npm run build` ausführen.
2. Auf <https://app.netlify.com/drop> den Ordner `dist` ins Browserfenster ziehen.

Das musst du bei jeder Änderung wiederholen.

### Alternative: Cloudflare Pages

*Workers & Pages → Create → Pages → Connect to Git* → Repository wählen →
Framework preset **Astro** (Build command `npm run build`, Output directory `dist`).
Die Node-Version wird automatisch aus `.node-version` gelesen.

---

## 5. Farben und Vereinsinfos ändern

### Vereinsname, Ort, Begrüssung, Kontakt

Datei **`src/config.ts`** öffnen und die Texte zwischen den `'…'` ändern.
Sie erscheinen automatisch in Kopfzeile, Footer, Startseite und Browser-Tab.
Dort kannst du auch die Navigation anpassen.

### Impressum und Datenschutz

Die Seiten `/impressum` und `/datenschutz` (verlinkt im Footer) holen alle Angaben aus
**`src/config.ts` → `rechtliches`** (Rechtsform, Sitz, Postadresse, Vertretung, UID, Hosting,
Stand) sowie E-Mail und Telefon aus `kontakt`. Die Texte selbst stehen in
`src/pages/impressum.astro` und `src/pages/datenschutz.astro`. Die Datenschutzerklärung geht
davon aus, dass die Website keine Cookies, kein Tracking und keine fremden Inhalte (Karten,
Videos, Google Fonts …) verwendet – wird so etwas eingebaut, muss der Text angepasst werden.

### Inhalt der Seite «Verein» (Trainingszeiten, Adresse, Kontaktpersonen)

Datei **`src/content/seiten/verein.md`** – normaler Markdown-Text:

```markdown
## Zwischentitel
**fett**, *kursiv*
- Aufzählung
[Linktext](https://www.beispiel.ch)
```

### Farben

Ganz oben in **`src/styles/global.css`** – nur dort:

```css
:root {
  --farbe-primaer: #1f4e3d;       /* Hauptfarbe: Kopfzeile, Links */
  --farbe-primaer-hell: #e6efe9;  /* helle Variante: Tabellenkopf, Hover */
  --farbe-akzent: #c8102e;        /* Akzent: aktive Navigation, Resultat */
  --farbe-akzent-hell: #fbeaec;   /* Hintergrund des Resultats */
  ...
}
```

Farbcodes kannst du z.B. mit <https://htmlcolorcodes.com> aussuchen.
Achte darauf, dass weisse Schrift auf `--farbe-primaer` gut lesbar bleibt (eher dunkle Farbe).

### Favicon

Tab-Symbol: `public/favicon.svg` ersetzen.

---

## Projektstruktur

```
src/
├─ config.ts              Vereinsangaben
├─ content.config.ts      Regeln (Schema) für alle Dateien – siehe DATENFORMAT.md
├─ content/
│  ├─ schuetzen/          ← von der App erzeugt
│  ├─ gruppen/            ← von der App erzeugt
│  ├─ wettkaempfe/        ← von der App erzeugt
│  ├─ news/               ← von der App erzeugt
│  └─ seiten/verein.md    ← von Hand
├─ lib/
│  ├─ daten.ts            einzige Datenquelle für alle Seiten + Prüfungen
│  └─ rangierung.ts       Rangierungsregel inkl. Gruppen (identisch zur App)
├─ layouts/Layout.astro   Navigation + Footer
├─ components/            News-Liste, Wettkampf-Tabelle
├─ pages/                 die einzelnen Seiten (= Adressen)
└─ styles/global.css      Design
public/bilder/news/       ← News-Bilder, von der App erzeugt
```

Einzige Abhängigkeit ist das Paket `astro`.
