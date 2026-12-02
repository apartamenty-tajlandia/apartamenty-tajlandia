/** Root-relative so one copy serves every language (see `vercel.json`). */
const MEDIA = '/media/the-element/project';

const FACILITY = {
  pools: $localize`:@@project.element.facility.pools:Dwa baseny w ogrodzie`,
  muayThai: $localize`:@@project.element.facility.muayThai:Siłownia muay thai`,
  fitness: $localize`:@@project.element.facility.fitness:Centrum fitness`,
  yoga: $localize`:@@project.element.facility.yoga:Joga`,
  tennis: $localize`:@@project.element.facility.tennis:Kort tenisowy`,
  cafe: $localize`:@@project.element.facility.cafe:Kawiarnia`,
  kitchen: $localize`:@@project.element.facility.kitchen:Wspólna kuchnia`,
  market: $localize`:@@project.element.facility.market:Sklep na terenie`,
  playground: $localize`:@@project.element.facility.playground:Plac zabaw`,
  sauna: $localize`:@@project.element.facility.sauna:Sauna`,
  beauty: $localize`:@@project.element.facility.beauty:Salon kosmetyczny i manicure`,
  coworking: $localize`:@@project.element.facility.coworking:Business hub i coworking`,
  lobby: $localize`:@@project.element.facility.lobby:Lobby`,
  security: $localize`:@@project.element.facility.security:Ochrona i monitoring 24h`,
};

/** The Element by Anocha, Kamala. Copy and distances come from the developer's brochure and the 21 Nov 2026 price list. */
export const ELEMENT = {
  name: 'The Element',
  anchor: 'the-element',
  titleLead: 'The',
  titleAccent: 'Element',
  heroPlace: $localize`:@@project.element.heroPlace:Luksusowe apartamenty w Kamala`,
  heroSubtitle: $localize`:@@project.element.heroSubtitle:278 apartamentów w czterech niskich budynkach, kilka minut od plaży Kamala, z widokiem na góry i dwoma basenami w ogrodzie.`,
  developer: 'The Element by Anocha Co., Ltd.',
  address: '9/258 Moo 6, Kamala, Kathu, Phuket 83150',
  completionDate: '2027-03',
  completionLabel: $localize`:@@project.element.completion:I kw. 2027`,
  units: 278,
  buildings: 4,
  floors: 7,
  ownership: 'foreign-freehold' as const,
  beachLabel: $localize`:@@project.element.beach:do plaży Kamala`,
  beachValue: '5 min',
  aboutTitle: $localize`:@@project.element.aboutTitle:Spokojna elegancja między plażą a górami`,
  about: [
    $localize`:@@project.element.about1:The Element by Anocha to kameralna inwestycja w Kamala, na zachodnim wybrzeżu Phuket. 278 apartamentów w czterech 7-piętrowych budynkach stoi z dala od głównych dróg, z widokiem na zalesione góry.`,
    $localize`:@@project.element.about2:Na terenie są dwa baseny, siłownia i sala muay thai, kort tenisowy, sauna, spa, kawiarnia, coworking i sklep. Plaża Kamala jest 5 minut stąd. Planowane oddanie: pierwszy kwartał 2027.`,
  ],
  amenitiesTitle: $localize`:@@project.element.amenitiesTitle:Udogodnienia tylko dla mieszkańców`,
  galleryTitle: $localize`:@@project.element.galleryTitle:Kompleks The Element`,
  locationTitle: $localize`:@@project.element.locationTitle:W Kamala, kilka minut od plaży`,
  aerialAlt: $localize`:@@project.element.photo.map:Mapa Kamala: The Element i okolica`,
  heroImage: `${MEDIA}/hero.webp`,
  aerialImage: `${MEDIA}/location.webp`,
  mapEmbedUrl: 'https://www.google.com/maps?q=The+Element+by+Anocha+Kamala+Phuket&z=15&output=embed',
  facilities: Object.values(FACILITY),
  /** The first photo illustrates the about section; the gallery grid shows the rest. */
  photos: [
    { src: `${MEDIA}/pool.webp`, caption: FACILITY.pools },
    { src: `${MEDIA}/tennis.webp`, caption: FACILITY.tennis },
    {
      src: `${MEDIA}/living.webp`,
      caption: $localize`:@@project.element.photo.living:Salon z widokiem na góry`,
      wide: true,
    },
    { src: `${MEDIA}/sauna.webp`, caption: FACILITY.sauna },
    { src: `${MEDIA}/lobby.webp`, caption: FACILITY.lobby, wide: true },
    { src: `${MEDIA}/cowork.webp`, caption: FACILITY.coworking },
    {
      src: `${MEDIA}/view.webp`,
      caption: $localize`:@@project.element.photo.view:Widok na góry`,
      wide: true,
    },
    {
      src: `${MEDIA}/penthouse-pool.webp`,
      caption: $localize`:@@project.element.photo.privatePool:Prywatny basen w penthousie`,
      wide: true,
    },
    { src: `${MEDIA}/dining.webp`, caption: $localize`:@@project.element.photo.dining:Jadalnia` },
    { src: `${MEDIA}/building.webp`, caption: $localize`:@@project.element.photo.building:Budynki i lobby` },
  ],
  /** Travel times in minutes, from the developer's brochure map. */
  places: [
    { name: $localize`:@@project.element.place.kamala:Plaża Kamala`, value: 5, unit: 'min' as const },
    { name: $localize`:@@project.element.place.villaMarket:Villa Market Kamala`, value: 5, unit: 'min' as const },
    { name: $localize`:@@project.element.place.bigc:Big C Kamala`, value: 6, unit: 'min' as const },
    { name: $localize`:@@project.element.place.surin:Plaża Surin`, value: 8, unit: 'min' as const },
    { name: $localize`:@@project.element.place.porto:Porto de Phuket`, value: 17, unit: 'min' as const },
    { name: $localize`:@@project.element.place.patong:Plaża Patong`, value: 18, unit: 'min' as const },
    { name: $localize`:@@project.element.place.hospital:Bangkok Hospital`, value: 40, unit: 'min' as const },
    { name: $localize`:@@project.element.place.airport:Lotnisko Phuket`, value: 42, unit: 'min' as const },
  ],
};
