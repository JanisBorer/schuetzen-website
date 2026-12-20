/**
 * Zentrale Vereinsangaben.
 * Hier änderst du Name, Ort und Kontakt – sie erscheinen automatisch
 * in Kopfzeile, Footer, Impressum, Datenschutz und Seitentitel.
 *
 * Alles, was noch nicht feststeht, steht auf KOMMT_NOCH («Coming soon»). Einfach durch die echten Werte ersetzen.
 */
export const KOMMT_NOCH = 'Coming soon';

export const verein = {
  name: 'Sportschützen Kleinlützel',
  kurzname: 'SS Kleinlützel',
  ort: 'Kleinlützel',
  /** Vereinslogo in public/ (erscheint in Kopfzeile und Startseite). */
  logo: '/logo.png',
  begruessung:
    'Willkommen! Wir sind ein offener Verein für Kleinkaliberschützen (50m) jeden Alters – ' +
    'liegend, kniend und stehend. Schau an einem Trainingsabend vorbei.',
  kontakt: {
    email: 'janis.borer09@gmail.com',
    telefon: KOMMT_NOCH,
    adresse: ['Rüttiweg 509', '4245 Kleinlützel'],
  },
  /** Angaben für Impressum und Datenschutzerklärung. */
  rechtliches: {
    /** Rechtsform, z.B. «Verein im Sinne von Art. 60 ff. ZGB». */
    rechtsform: 'Verein im Sinne von Art. 60 ff. ZGB',
    /** Sitz des Vereins gemäss Statuten (Gemeinde). */
    sitz: 'Kleinlützel',
    /** Postadresse für rechtliche Anfragen (oft «Vereinsname, c/o Präsident, Strasse, PLZ Ort»). */
    postadresse: ['Sportschützen Kleinlützel', 'Rüttiweg 509', '4245 Kleinlützel'],
    /** Wer für den Inhalt dieser Website verantwortlich ist (Impressum, Datenschutz). */
    verantwortlich: { name: 'Janis Borer', email: 'janis.borer09@gmail.com' },
    /** Wer den Verein vertritt bzw. für die Website verantwortlich ist, z.B. { name: 'Max Muster', funktion: 'Präsident' }. */
    vertretenDurch: [{ name: KOMMT_NOCH, funktion: '' }],
    /** UID-Nummer (CHE-…), nur wenn im Handelsregister eingetragen; sonst '' (dann wird die Zeile ausgeblendet). */
    uid: KOMMT_NOCH,
    /** Wo die Website gehostet wird, z.B. { name: 'Netlify, Inc.', land: 'USA', datenschutz: 'https://www.netlify.com/privacy/' }. */
    hosting: { name: KOMMT_NOCH, land: '', datenschutz: '' },
    /** Wo die Daten der Website gespeichert werden (Quellcode und Ranglisten-Dateien). */
    speicherort: {
      name: 'GitHub, Inc.',
      land: 'USA',
      datenschutz: 'https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement',
    },
    /** Datum der letzten Änderung von Impressum/Datenschutz. */
    stand: '20. Dezember 2026',
  },
};

/** E-Mail als Link nur, wenn es wirklich eine Adresse ist (nicht «Coming soon»). */
export const istEmail = (wert: string) => wert.includes('@');
/** Telefon als Link nur, wenn eine Nummer drinsteht. */
export const istTelefon = (wert: string) => /\d/.test(wert);

/** Einträge der Navigation oben. */
export const navigation = [
  { titel: 'Home', href: '/' },
  { titel: 'News', href: '/news' },
  { titel: 'Wettkämpfe', href: '/wettkaempfe' },
  { titel: 'Gruppen', href: '/gruppen' },
  { titel: 'Verein', href: '/verein' },
];
