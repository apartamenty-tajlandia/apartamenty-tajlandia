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
  developer: 'Ever Prime Development Co., Ltd.',
  address: '1 Patak Rd, Karon, Mueang Phuket, Phuket 83100',
  completionDate: '2028-12',
  units: 492,
  buildings: 4,
  floors: 8,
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
    { src: `${MEDIA}/wellness-lounge.webp`, caption: FACILITY.wellnessLounge },
    { src: `${MEDIA}/spa.webp`, caption: FACILITY.spa },
    {
      src: `${MEDIA}/facade.webp`,
      caption: $localize`:@@project.photo.entrance:Wejście i Villa Market`,
      wide: true,
    },
  ],
  /** Distances in km, from the developer's brochure. */
  places: [
    { name: $localize`:@@project.place.clinic:Przychodnia Health Plus`, km: 0.2 },
    { name: $localize`:@@project.place.school:Szkoła międzynarodowa ISP`, km: 0.6 },
    { name: $localize`:@@project.place.nightMarket:Nocny targ Kata`, km: 0.8 },
    { name: $localize`:@@project.place.kataBeach:Plaża Kata`, km: 0.9 },
    { name: $localize`:@@project.place.karonBeach:Plaża Karon`, km: 1.4 },
    { name: $localize`:@@project.place.chalongPier:Przystań Chalong`, km: 5.8 },
    { name: $localize`:@@project.place.patongBeach:Plaża Patong`, km: 8.9 },
    { name: $localize`:@@project.place.centralPatong:Centrum handlowe Central Patong`, km: 11 },
  ],
};
