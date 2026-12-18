/**
 * Zentrale Vereinsangaben.
 * Hier änderst du Name, Ort und Kontakt – sie erscheinen automatisch
 * in Kopfzeile, Footer und Seitentitel.
 */
export const verein = {
  name: 'Schützenverein Musterhausen',
  kurzname: 'SV Musterhausen',
  ort: 'Musterhausen',
  begruessung:
    'Willkommen beim Schützenverein Musterhausen! Wir sind ein offener Verein für ' +
    'Gewehr- und Pistolenschützen jeden Alters. Schau an einem Trainingsabend vorbei – ' +
    'Leihwaffen und eine Einführung stehen bereit.',
  kontakt: {
    email: 'info@sv-musterhausen.ch',
    telefon: '079 123 45 67',
    adresse: ['Schützenhaus Musterhausen', 'Schiessstandweg 1', '1234 Musterhausen'],
  },
};

/** Einträge der Navigation oben. */
export const navigation = [
  { titel: 'Home', href: '/' },
  { titel: 'News', href: '/news' },
  { titel: 'Wettkämpfe', href: '/wettkaempfe' },
  { titel: 'Schützen', href: '/schuetzen' },
  { titel: 'Gruppen', href: '/gruppen' },
  { titel: 'Verein', href: '/verein' },
];
