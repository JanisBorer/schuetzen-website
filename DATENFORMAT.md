# Datenformat der Export-Dateien (Version 1)

Diese Datei ist der **Vertrag** zwischen der WPF-App (schreibt die Dateien) und der
Website (liest die Dateien). Beide Projekte halten sich exakt an diese Beschreibung.
Wer etwas am Format ändert, ändert es zuerst hier – und dann in **beiden** Projekten.

Eine identische Kopie dieser Datei liegt in `website/` und in `wpf/`.

---

## 1. Überblick

Die WPF-App erzeugt beim «Veröffentlichen» aus der SQLite-Datenbank **alle** folgenden
Dateien neu. Pfade sind relativ zum Wurzelordner der Website (dort, wo `package.json` liegt)
und verwenden immer `/` als Trennzeichen.

| Inhalt      | Ordner                     | Dateiname                        | Format                    |
| ----------- | -------------------------- | -------------------------------- | ------------------------- |
| Schützen    | `src/content/schuetzen/`   | `<slug>.json`                    | JSON                      |
| Gruppen     | `src/content/gruppen/`     | `<slug>.json`                    | JSON                      |
| Wettkämpfe  | `src/content/wettkaempfe/` | `<slug>.json`                    | JSON                      |
| News        | `src/content/news/`        | `<slug>.md`                      | Markdown mit Frontmatter  |
| News-Bilder | `public/bilder/news/`      | `<news-slug>.<endung>`           | Bilddatei (unverändert)   |

### Verwaltete Bereiche

Die App ist für genau diese fünf Bereiche zuständig:

- `src/content/schuetzen/*.json`
- `src/content/gruppen/*.json`
- `src/content/wettkaempfe/*.json`
- `src/content/news/*.md`
- `public/bilder/news/*` (alle Dateien, keine Unterordner)

Beim Veröffentlichen wird jede Datei in diesen Bereichen, die nicht mehr aus der
Datenbank entsteht, **gelöscht**. Alles andere (z.B. `src/content/seiten/verein.md`,
Layout, CSS) wird nie angefasst und von Hand gepflegt.

---

## 2. Allgemeine Regeln

- **Encoding:** UTF-8 **ohne** BOM.
- **Zeilenende:** LF (`\n`), auch unter Windows. Jede Datei endet mit genau einem `\n`.
- **Umlaute und Sonderzeichen** stehen direkt in der Datei (`"Müller"`, nicht `"Müller"`).
  Escaped werden nur, was JSON verlangt: `"` → `\"`, `\` → `\\`, Steuerzeichen
  (`\n`, `\t`, sonst `\uXXXX`).
- **Datum:** immer `JJJJ-MM-TT` (z.B. `2026-03-14`), ohne Uhrzeit.
- **Zahlen:** ganze Zahlen ohne Anführungszeichen, ohne Tausendertrennzeichen.
- **JSON-Layout:** 2 Leerzeichen Einrückung, Felder in der unten angegebenen Reihenfolge,
  Zahlenlisten auf einer Zeile: `[90, 80, 88]` (Komma + Leerzeichen), leere Liste `[]`.
- **Ids:** positive ganze Zahlen (1, 2, 3, …), pro Typ eindeutig. Die Id eines Datensatzes
  ändert sich **nie**, auch nicht, wenn der Name geändert wird.

Die genaue Formatierung ist wichtig, damit die App erkennt, welche Dateien sich wirklich
geändert haben (Vorschau beim Veröffentlichen) und damit Import → Export exakt dieselben
Dateien ergibt.

---

## 3. Slugs (Dateinamen und Adressen der Seiten)

Der **Slug** ist der Dateiname ohne Endung und gleichzeitig der letzte Teil der Adresse
(z.B. `hans-mueller-1975`). Schützen haben keine eigene Seite auf der Website; Namen erscheinen nur in den Ranglisten.

### Slug-Regel

Aus einem Text wird so ein Slug:

1. In Kleinbuchstaben umwandeln.
2. Ersetzen: `ä` → `ae`, `ö` → `oe`, `ü` → `ue`, `ß` → `ss`.
3. Übrige Akzente entfernen (`é` → `e`, `à` → `a`, `ç` → `c`, …).
4. Jedes Zeichen, das nicht `a–z` oder `0–9` ist, wird zu `-`.
5. Mehrere `-` hintereinander werden zu einem `-`; `-` am Anfang und Ende entfernen.
6. Ist das Ergebnis leer, lautet der Slug `eintrag`.

| Typ        | Ausgangstext                 | Beispiel                                      |
| ---------- | ---------------------------- | --------------------------------------------- |
| Schütze    | `Name` + ` ` + `Jahrgang`    | `René D'Alessandro 1985` → `rene-d-alessandro-1985` |
| Gruppe     | `Name`                       | `Die Geschwister` → `die-geschwister`         |
| Wettkampf  | `Datum` + ` ` + `Name`       | `2026-06-13 Eidgenössisches Feldschiessen` → `2026-06-13-eidgenoessisches-feldschiessen` |
| News       | `Datum` + ` ` + `Titel`      | `2026-11-28 Einladung zur GV` → `2026-11-28-einladung-zur-gv` |

### Eindeutigkeit

Slugs sind pro Typ eindeutig. Ergibt die Regel einen Slug, der schon vergeben ist, wird
`-2`, `-3`, … angehängt (`hans-mueller-1975-2`).

### Stabilität

Der Slug wird in der Datenbank gespeichert. Er wird neu berechnet, wenn sich der
Ausgangstext ändert (z.B. Namensänderung). Die Id bleibt dabei gleich; die alte Datei
verschwindet beim nächsten Veröffentlichen und die neue entsteht.

---

## 4. Schütze: `src/content/schuetzen/<slug>.json`

| Feld       | Typ          | Pflicht | Regeln                                  |
| ---------- | ------------ | ------- | --------------------------------------- |
| `id`       | Zahl         | ja      | positiv, eindeutig, unveränderlich      |
| `name`     | Text         | ja      | nicht leer                              |
| `jahrgang` | Zahl         | ja      | 4-stellig, 1900 bis aktuelles Jahr      |
| `lizenziert` | Wahrheitswert | nein  | `true` = lizenziert; fehlt = nicht lizenziert |

- `lizenziert` wird nur geschrieben, wenn der Schütze lizenziert ist. Die Website führt
  Lizenzierte auf der Wettkampfseite in einer eigenen Rangliste «Lizenziert» (10er-Scheibe);
  in der normalen 10er-Rangliste fehlen sie.

Weitere Felder sind nicht erlaubt.

**Beispiel** `src/content/schuetzen/kaethi-zuercher-1982.json`:

```json
{
  "id": 2,
  "name": "Käthi Zürcher",
  "jahrgang": 1982
}
```

---

## 4b. Gruppe: `src/content/gruppen/<slug>.json`

| Feld         | Typ   | Pflicht | Regeln                             |
| ------------ | ----- | ------- | ---------------------------------- |
| `id`         | Zahl  | ja      | positiv, eindeutig, unveränderlich |
| `name`       | Text  | ja      | nicht leer                         |
| `firma`      | Text  | ja      | darf leer sein (`""`)              |
| `mitglieder` | Liste | ja      | 1 bis 5 Schützen                   |

### Gruppen-Mitglied (Element von `mitglieder`)

| Feld         | Typ  | Pflicht | Regeln                                             |
| ------------ | ---- | ------- | -------------------------------------------------- |
| `schuetzeId` | Zahl | ja      | Id einer vorhandenen Schützen-Datei                |
| `name`       | Text | ja      | Kopie aus der Schützen-Datei (muss übereinstimmen) |
| `jahrgang`   | Zahl | ja      | Kopie aus der Schützen-Datei (muss übereinstimmen) |

- Jeder Schütze kommt pro Gruppe **höchstens einmal** vor.
- Die Reihenfolge der Mitglieder bleibt erhalten.

**Beispiel** `src/content/gruppen/die-geschwister.json`:

```json
{
  "id": 1,
  "name": "Die Geschwister",
  "firma": "Dreier Fabian Service und Montagen",
  "mitglieder": [
    {
      "schuetzeId": 2,
      "name": "Käthi Zürcher",
      "jahrgang": 1982
    },
    {
      "schuetzeId": 1,
      "name": "Hans Müller",
      "jahrgang": 1975
    }
  ]
}
```

---

## 5. Wettkampf: `src/content/wettkaempfe/<slug>.json`

| Feld               | Typ            | Pflicht | Regeln                                   |
| ------------------ | -------------- | ------- | ---------------------------------------- |
| `id`               | Zahl           | ja      | positiv, eindeutig, unveränderlich       |
| `name`             | Text           | ja      | nicht leer                               |
| `datum`            | Text           | ja      | `JJJJ-MM-TT`, gültiges Datum             |
| `disziplin`        | Text           | ja      | `Liegend`, `Kniend` oder `Stehend`       |
| `eintraege`        | Liste          | ja      | darf leer sein                           |
| `gruppenrangliste` | Liste          | nein    | nur vorhanden, wenn Gruppen teilnehmen   |

- `disziplin` ist die Stellung; geschossen wird immer Kleinkaliber 50m. Die App wählt sie aus
  einer Liste (Standard: `Liegend`). Ältere Dateien mit anderem Text (z.B. `Gewehr 300m`)
  übernimmt die App beim Import als `Liegend`.

### Ranglisten-Eintrag (Element von `eintraege`)

| Feld                | Typ               | Pflicht | Regeln                                              |
| ------------------- | ----------------- | ------- | --------------------------------------------------- |
| `platz`             | Zahl              | ja      | berechnet gemäss Abschnitt 7                        |
| `schuetzeId`        | Zahl              | ja      | Id einer vorhandenen Schützen-Datei                 |
| `name`              | Text              | ja      | Kopie aus der Schützen-Datei (muss übereinstimmen)  |
| `jahrgang`          | Zahl              | ja      | Kopie aus der Schützen-Datei (muss übereinstimmen)  |
| `anzahlUebungskehr` | Zahl              | ja      | ganze Zahl ≥ 0                                      |
| `punkte10er`        | Liste von Zahlen  | ja      | beliebig viele ganze Zahlen ≥ 0, darf leer sein     |
| `punkte5er`         | Liste von Zahlen  | ja      | beliebig viele ganze Zahlen ≥ 0, darf leer sein     |
| `resultat`          | Zahl              | ja      | massgebendes Resultat gemäss Abschnitt 7            |
| `preise`            | Liste von Texten  | nein    | gewonnene Preise, siehe unten; fehlt = kein Preis    |

- Jeder Schütze kommt pro Wettkampf **höchstens einmal** vor.
- `preise` wird in der App von Hand erfasst. Erlaubte Werte: `goldkranz`, `silberkranz`,
  `bronzekranz`, `karte12` (12-Fr.-Karte), `karte8` (8-Fr.-Karte), `karte4` (4-Fr.-Karte).
  Ein Schütze kann mehrere Preise haben, auch denselben mehrmals (z.B. an jedem Tag eines
  mehrtägigen Volksschiessens ein Kranz): `["goldkranz", "goldkranz", "karte4"]`.
  Reihenfolge = Erfassungsreihenfolge. Ohne Preis wird die ganze Zeile weggelassen.
  Die Website zeigt die Preise **nicht** an (nur Name und Punkte).
  (Ältere Dateien mit einem einzelnen Feld `preis` liest die App beim Import noch ein.)
- Die Reihenfolge der Werte in `punkte10er`/`punkte5er` ist die Erfassungsreihenfolge
  und bleibt erhalten.
- Die Einträge sind sortiert nach `platz` aufsteigend, bei gleichem Platz nach
  `schuetzeId` aufsteigend.
- Die **Bemerkung**, die man in der App pro Schütze im Wettkampf erfassen kann, steht
  bewusst **nicht** in der Datei (nur in der App-Datenbank). Beim «Neusten Stand holen»
  behält die App die eigenen Bemerkungen.
- `name` und `jahrgang` sind eine Kopie, damit die Datei für sich allein lesbar ist.
  `platz` und `resultat` sind ebenfalls redundant: Die Website rechnet beides nach und
  bricht den Build mit einer Fehlermeldung ab, wenn etwas nicht übereinstimmt.
  So ist sichergestellt, dass App und Website gleich rechnen.

### Gruppenranglisten-Eintrag (Element von `gruppenrangliste`, optional)

| Feld        | Typ   | Pflicht | Regeln                                             |
| ----------- | ----- | ------- | -------------------------------------------------- |
| `platz`     | Zahl  | ja      | berechnet gemäss Abschnitt 7b                      |
| `gruppeId`  | Zahl  | ja      | Id einer vorhandenen Gruppen-Datei                 |
| `name`      | Text  | ja      | Kopie aus der Gruppen-Datei (muss übereinstimmen)  |
| `firma`     | Text  | ja      | Kopie aus der Gruppen-Datei (muss übereinstimmen)  |
| `schuetzen` | Liste | ja      | Mitglieder der Gruppe mit ihrem `bestwert10er`     |
| `total`     | Zahl  | ja      | Summe der `bestwert10er` aller Gruppenschützen     |

Element von `schuetzen`: `{ "schuetzeId", "name", "jahrgang", "bestwert10er" }` (optional mit `"punkte10erIndex"` als 0-basierter Index in `punkte10er`, wenn ein Schütze in mehreren Gruppen dieses Wettkampfs eine bestimmte Serie gewählt hat).

- Jede Gruppe kommt pro Wettkampf **höchstens einmal** vor.
- Die Einträge sind sortiert nach `platz` aufsteigend, bei gleichem Platz nach `gruppeId` aufsteigend.
- Wenn keine Gruppen am Wettkampf teilnehmen, wird das Feld `gruppenrangliste` weggelassen.

**Beispiel** `src/content/wettkaempfe/2026-03-14-vereinsmeisterschaft.json`
(gekürzt auf drei Einträge):

```json
{
  "id": 1,
  "name": "Vereinsmeisterschaft",
  "datum": "2026-03-14",
  "disziplin": "Liegend",
  "eintraege": [
    {
      "platz": 1,
      "schuetzeId": 2,
      "name": "Käthi Zürcher",
      "jahrgang": 1982,
      "anzahlUebungskehr": 2,
      "punkte10er": [92, 95, 89],
      "punkte5er": [48, 47],
      "resultat": 143
    },
    {
      "platz": 2,
      "schuetzeId": 1,
      "name": "Hans Müller",
      "jahrgang": 1975,
      "anzahlUebungskehr": 1,
      "punkte10er": [94, 90],
      "punkte5er": [47, 49],
      "resultat": 143
    },
    {
      "platz": 3,
      "schuetzeId": 6,
      "name": "Lea Gerber",
      "jahrgang": 2007,
      "anzahlUebungskehr": 4,
      "punkte10er": [80, 84, 86, 83],
      "punkte5er": [],
      "resultat": 86
    }
  ]
}
```

---

## 6. News: `src/content/news/<slug>.md`

Aufbau: Frontmatter zwischen zwei Zeilen `---`, danach eine Leerzeile und der Text
in Markdown.

| Feld              | Typ   | Pflicht | Regeln                                                  |
| ----------------- | ----- | ------- | ------------------------------------------------------- |
| `id`              | Zahl  | ja      | positiv, eindeutig, unveränderlich                      |
| `titel`           | Text  | ja      | nicht leer                                              |
| `datum`           | Datum | ja      | `JJJJ-MM-TT`, **ohne** Anführungszeichen                |
| `zusammenfassung` | Text  | ja      | nicht leer, eine Zeile                                  |
| `bild`            | Text  | nein    | `/bilder/news/<news-slug>.<endung>`                     |
| `bildtext`        | Text  | nein    | Bildlegende, nur zusammen mit `bild`                    |

- Felder stehen in genau dieser Reihenfolge, jedes auf einer Zeile: `feld: wert`.
- Textwerte stehen in doppelten Anführungszeichen und werden wie JSON-Texte escaped
  (das ist gültiges YAML). Zahlen und Datum stehen ohne Anführungszeichen.
- Fehlt ein optionales Feld, wird die ganze Zeile weggelassen.
- Der Text (Markdown) ist Pflicht. Er hat keine Leerzeilen am Anfang und keine
  Leerzeichen/Leerzeilen am Ende; die Datei endet mit einem `\n`.
- Bild: Die Bilddatei liegt unter `public/bilder/news/<news-slug>.<endung>`.
  Erlaubte Endungen (klein geschrieben): `jpg`, `jpeg`, `png`, `webp`, `gif`, `svg`.

**Beispiel** `src/content/news/2026-06-15-starke-beteiligung-am-eidgenoessischen-feldschiessen.md`:

```markdown
---
id: 2
titel: "Starke Beteiligung am Eidgenössischen Feldschiessen"
datum: 2026-06-15
zusammenfassung: "48 Schützinnen und Schützen unseres Vereins haben teilgenommen – 19 davon mit Kranzresultat."
bild: "/bilder/news/2026-06-15-starke-beteiligung-am-eidgenoessischen-feldschiessen.svg"
bildtext: "Schiessbetrieb im Schützenhaus"
---

Am vergangenen Wochenende fand das **Eidgenössische Feldschiessen** statt.

Ein grosses Dankeschön an alle Helferinnen und Helfer!
```

dazu die Bilddatei
`public/bilder/news/2026-06-15-starke-beteiligung-am-eidgenoessischen-feldschiessen.svg`.

---

## 7. Rangierung (gilt für App und Website identisch)

Für jeden Ranglisten-Eintrag:

- **Bestwert 10er** = höchster Wert in `punkte10er` (leere Liste → 0)
- **Bestwert 5er** = höchster Wert in `punkte5er` (leere Liste → 0)
- **Resultat** (massgebend) = Bestwert 10er + Bestwert 5er
- Es zählt also immer das **beste** Resultat – kein Durchschnitt, keine Summe aller Werte.
- **Anzahl Resultate** = Anzahl Werte in `punkte10er` + Anzahl Werte in `punkte5er`

Sortierung:

1. Höheres **Resultat** ist besser.
2. Bei gleichem Resultat: höherer **Bestwert 10er** ist besser.
3. Sind beide gleich: wer **mehr Resultate** geschossen hat, ist besser
   (Peter `90 · 70 · 69` schlägt Franz `90 · 88`).
4. Ist auch das gleich, teilen sich die Schützen denselben Platz.

**Platz** = 1 + Anzahl Einträge, die *echt besser* sind. Nach einem geteilten Platz wird
entsprechend übersprungen (1, 1, 3, …).

### Rechenbeispiel

| Schütze | 10er-Scheibe | 5er-Scheibe | Bestwerte | Resultat | Platz | Begründung                         |
| ------- | ------------ | ----------- | --------- | -------- | ----- | ---------------------------------- |
| A       | 92 · 95 · 89 | 48 · 47     | 95 + 48   | 143      | 1     | gleiches Resultat, aber 10er-Bestwert 95 > 94 |
| B       | 94 · 90      | 47 · 49     | 94 + 49   | 143      | 2     |                                    |
| D       | 93 · 96      | 48          | 96 + 48   | 144      | 1     | Gleichstand in allem mit E (je 3 Resultate) |
| E       | 96           | 46 · 48     | 96 + 48   | 144      | 1     | → D und E teilen Platz 1           |
| F       | 91 · 89 · 94 | 47 · 45     | 94 + 47   | 141      | 3     | Platz 2 wird übersprungen          |
| G       | (leer)       | (leer)      | 0 + 0     | 0        | 4     | leere Listen zählen 0              |
| Peter   | 90 · 70 · 69 | (leer)      | 90 + 0    | 90       | 1     | gleiches Resultat, aber 3 Resultate > 2 |
| Franz   | 90 · 88      | (leer)      | 90 + 0    | 90       | 2     |                                    |

(A–B, D–G und Peter–Franz sind drei getrennte Wettkämpfe.)

---

## 7b. Gruppenrangierung (gilt für App und Website identisch)

Für die Gruppenrangliste zählen **nur** die Resultate der **10er-Scheibe** (5er-Scheiben werden für Gruppen nicht berücksichtigt):

- Pro Gruppenmitglied:
  - Ist der Schütze im jeweiligen Wettkampf **nur in einer Gruppe**: zählt automatisch sein **Bestwert 10er** (kein Eintrag oder leere `punkte10er` → 0).
  - Ist der Schütze in **mehreren Gruppen** dieses Wettkampfs: zählt das für diese Gruppe **gewählte** 10er-Resultat (`punkte10erIndex`, ohne Wahl → 0). Jede geschossene 10er-Serie darf pro Wettkampf nur für **eine** Gruppe gewählt werden.
- **Total** = Summe der zählenden 10er-Werte aller Mitglieder der Gruppe.

Sortierung:

1. Höheres **Total** ist besser.
2. Bei gleichem Total: die sortierten Einzel-Bestwerte der Mitglieder absteigend vergleichen (höchstes Einzelresultat einer Gruppe ist besser, bei Gleichstand das zweithöchste usw.).
3. Sind Total und alle sortierten Einzelwerte gleich, teilen sich die Gruppen denselben Platz.

**Platz** = 1 + Anzahl Gruppen, die *echt besser* sind (1, 1, 3, …).

---

## 8. Änderungen am Format

- Neue **optionale** Felder: zuerst hier dokumentieren, dann Website-Schema
  (`website/src/content.config.ts`) und App (Export, Import, Tests) anpassen.
- Änderungen, die bestehende Dateien ungültig machen: Versionsnummer im Titel erhöhen.
