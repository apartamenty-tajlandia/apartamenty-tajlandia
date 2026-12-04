import { ELEMENT } from './element.config';
import { TREES } from './trees.config';
import { OwnershipType } from '../../core/models/apartment.model';

/** Root-relative so one copy serves every language (see `vercel.json`). */
const MEDIA = '/media/ever-prime/project';

const FACILITY = {
  rooftopPool: $localize`:@@project.facility.rooftopPool:Basen na dachu z widokiem na ocean`,
  lapPools: $localize`:@@project.facility.lapPools:Dwa baseny do pływania`,
  kidsPool: $localize`:@@project.facility.kidsPool:Brodzik dla dzieci`,
  playground: $localize`:@@project.facility.playground:Plac zabaw`,
  hotIceBath: $localize`:@@project.facility.hotIceBath:Gorąca i lodowa kąpiel`,
  sauna: $localize`:@@project.facility.sauna:Sauna i łaźnia parowa`,
  spa: $localize`:@@project.facility.spa:Spa i masaż tajski`,
  beauty: $localize`:@@project.facility.beauty:Salon kosmetyczny i manicure`,
  fitness: $localize`:@@project.facility.fitness:Siłownia i joga`,
  wellnessLounge: $localize`:@@project.facility.wellnessLounge:Wellness lounge`,
  villaMarket: $localize`:@@project.facility.villaMarket:Supermarket Villa Market 24h`,
  coffee: $localize`:@@project.facility.coffee:Kawiarnia Chiang Mai Coffee`,
  coworking: $localize`:@@project.facility.coworking:Business hub i coworking`,
  library: $localize`:@@project.facility.library:Biblioteka`,
  gamesRoom: $localize`:@@project.facility.gamesRoom:Sala gier`,
  golf: $localize`:@@project.facility.golf:Symulator golfa`,
  squash: $localize`:@@project.facility.squash:Kort do squasha`,
  lobby: $localize`:@@project.facility.lobby:Lobby`,
  storage: $localize`:@@project.facility.storage:Komórki lokatorskie`,
  parking: $localize`:@@project.facility.parking:Parking podziemny`,
  evCharging: $localize`:@@project.facility.evCharging:Ładowarki do aut elektrycznych`,
};

export const PROJECT = {
  /** Must equal the "Inwestycja" field of its listings in the admin panel. */
  name: 'Ever Prime Residences',
  anchor: 'ever-prime',
  titleLead: 'Ever Prime',
  titleAccent: 'Residences',
  heroPlace: $localize`:@@project.heroPlace:Luksusowe apartamenty Karon / Phuket`,
  heroSubtitle: $localize`:@@project.heroSubtitle:Nowoczesny kompleks w sąsiedztwie plaży Kata, usytuowany na łagodnym zboczu wzgórza z pięknym widokiem na morze i góry oraz basenem na dachu.`,
  developer: 'Ever Prime Development Co., Ltd.',
  address: '1 Patak Rd, Karon, Mueang Phuket, Phuket 83100',
  completionDate: '2028-12',
  /** Shown instead of the month when the brochure gives only a quarter. */
  completionLabel: $localize`:@@project.completion:IV kw.`,
  units: 492,
  buildings: 4,
  floors: 8,
  ownership: 'foreign-freehold' as const,
  beachLabel: $localize`:@@project.factBeach:do plaży Kata`,
  beachValue: '900 m',
  aboutTitle: $localize`:@@project.aboutTitle:Ponad zgiełkiem, w samym sercu Karon`,
  about: [
    $localize`:@@project.about1:Ever Prime Residences to nowa inwestycja premium dewelopera ${'Ever Prime Development Co., Ltd.'}:INTERPOLATION: usytuowana na łagodnym zboczu w Karon na Phuket. ${492}:INTERPOLATION_1: apartamentów w ${4}:INTERPOLATION_2: budynkach ma widok na morze, góry lub miasto, a pod budynkami jest parking podziemny.`,
    $localize`:@@project.about2:Nowoczesna architektura z łagodnymi łukami, białe i kremowe wnętrza z grafitowymi akcentami. Do plaży Kata jest 900 m, a sklepy, restauracje i szkoła międzynarodowa są tuż obok.`,
  ],
  amenitiesTitle: $localize`:@@project.amenitiesTitle:Luksusowy resort na co dzień`,
  galleryTitle: $localize`:@@project.galleryTitle:Kompleks Ever Prime`,
  locationTitle: $localize`:@@project.locationTitle:Przy plaży Kata`,
  aerialAlt: $localize`:@@project.photo.aerial:Widok z lotu ptaka: Karon i plaża Kata`,
  heroImage: `${MEDIA}/facade.webp`,
  aerialImage: `${MEDIA}/birdseye.webp`,
  mapEmbedUrl: 'https://www.google.com/maps?q=Ever+Prime+Residences+Karon+Phuket&z=15&output=embed',
  facilities: Object.values(FACILITY),
  /** The first photo illustrates the about section; the gallery grid shows the rest. */
  photos: [
    { src: `${MEDIA}/rooftop-pool.webp`, caption: FACILITY.rooftopPool },
    { src: `${MEDIA}/pool.webp`, caption: FACILITY.lapPools },
    {
      src: `${MEDIA}/pool-lounge.webp`,
      caption: $localize`:@@project.photo.poolLounge:Strefa wypoczynku przy basenie`,
      wide: true,
    },
    {
      src: `${MEDIA}/balcony.webp`,
      caption: $localize`:@@project.photo.balcony:Balkon z widokiem na morze`,
      wide: true,
    },
    { src: `${MEDIA}/lobby.webp`, caption: FACILITY.lobby },
    { src: `${MEDIA}/fitness.webp`, caption: FACILITY.fitness, wide: true },
    { src: `${MEDIA}/sauna.webp`, caption: FACILITY.sauna },
    { src: `${MEDIA}/wellness-lounge.webp`, caption: FACILITY.wellnessLounge, wide: true },
    { src: `${MEDIA}/spa.webp`, caption: FACILITY.spa, wide: true },
  ],
  /** Distances from the developer's brochure. `unit` chooses kilometres or minutes. */
  places: [
    { name: $localize`:@@project.place.clinic:Przychodnia Health Plus`, value: 0.2, unit: 'km' as const },
    { name: $localize`:@@project.place.school:Szkoła międzynarodowa ISP`, value: 0.6, unit: 'km' as const },
    { name: $localize`:@@project.place.nightMarket:Nocny targ Kata`, value: 0.8, unit: 'km' as const },
    { name: $localize`:@@project.place.kataBeach:Plaża Kata`, value: 0.9, unit: 'km' as const },
    { name: $localize`:@@project.place.karonBeach:Plaża Karon`, value: 1.4, unit: 'km' as const },
    { name: $localize`:@@project.place.chalongPier:Przystań Chalong`, value: 5.8, unit: 'km' as const },
    { name: $localize`:@@project.place.patongBeach:Plaża Patong`, value: 8.9, unit: 'km' as const },
    { name: $localize`:@@project.place.centralPatong:Centrum handlowe Central Patong`, value: 11, unit: 'km' as const },
  ],
};

export interface ProjectContent {
  name: string;
  anchor: string;
  titleLead: string;
  titleAccent: string;
  heroPlace: string;
  heroSubtitle: string;
  developer: string;
  address: string;
  completionDate: string;
  completionLabel: string | null;
  units: number;
  buildings: number;
  floors: number | string;
  ownership: OwnershipType;
  beachLabel: string;
  beachValue: string;
  aboutTitle: string;
  about: string[];
  amenitiesTitle: string;
  galleryTitle: string;
  locationTitle: string;
  aerialAlt: string;
  heroImage: string;
  /** Brochure aerial. Empty when the location card shows the satellite map instead. */
  aerialImage: string | null;
  mapEmbedUrl: string;
  facilities: string[];
  photos: { src: string; caption: string; wide?: boolean }[];
  places: { name: string; value: number; unit: 'km' | 'min' }[];
}

/** Home page slides, in order. */
export const PROJECTS: ProjectContent[] = [PROJECT, ELEMENT, TREES];
