import { AmenityId } from '../models/apartment.model';

export const AMENITY_LABELS: Record<AmenityId, string> = {
  'private-pool': $localize`:@@amenity.privatePool:Prywatny basen`,
  'shared-pool': $localize`:@@amenity.sharedPool:Basen wspólny`,
  'sea-view': $localize`:@@amenity.seaView:Widok na morze`,
  'air-conditioning': $localize`:@@amenity.airConditioning:Klimatyzacja`,
  wifi: $localize`:@@amenity.wifi:Szybkie Wi-Fi`,
  kitchen: $localize`:@@amenity.kitchen:Kuchnia`,
  parking: $localize`:@@amenity.parking:Parking`,
  washer: $localize`:@@amenity.washer:Pralka`,
  cleaning: $localize`:@@amenity.cleaning:Sprzątanie w trakcie pobytu`,
  gym: $localize`:@@amenity.gym:Siłownia`,
  garden: $localize`:@@amenity.garden:Ogród`,
  workspace: $localize`:@@amenity.workspace:Miejsce do pracy`,
};
