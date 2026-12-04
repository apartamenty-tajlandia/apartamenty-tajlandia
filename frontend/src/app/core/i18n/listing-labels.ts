import {
  AmenityId,
  ApartmentSort,
  ListingStatus,
  OwnershipType,
  PropertyType,
} from '../models/apartment.model';
import { InquiryBedrooms, InquiryInterest } from '../models/inquiry.model';

export const AMENITY_LABELS: Record<AmenityId, string> = {
  'private-pool': $localize`:@@amenity.privatePool:Prywatny basen`,
  'shared-pool': $localize`:@@amenity.sharedPool:Basen wspólny`,
  'sea-view': $localize`:@@amenity.seaView:Widok na morze`,
  'beach-access': $localize`:@@amenity.beachAccess:Bezpośrednie zejście na plażę`,
  'air-conditioning': $localize`:@@amenity.airConditioning:Klimatyzacja`,
  furnished: $localize`:@@amenity.furnished:Umeblowane`,
  kitchen: $localize`:@@amenity.kitchen:Kuchnia`,
  parking: $localize`:@@amenity.parking:Parking`,
  security: $localize`:@@amenity.security:Ochrona 24/7`,
  gym: $localize`:@@amenity.gym:Siłownia`,
  garden: $localize`:@@amenity.garden:Ogród`,
  workspace: $localize`:@@amenity.workspace:Miejsce do pracy`,
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  condo: $localize`:@@type.condo:Apartament (condo)`,
  villa: $localize`:@@type.villa:Willa`,
  house: $localize`:@@type.house:Dom`,
  land: $localize`:@@type.land:Działka`,
};

export const OWNERSHIP_LABELS: Record<OwnershipType, string> = {
  'foreign-freehold': $localize`:@@ownership.foreignFreehold:Własność na cudzoziemca (Foreign Freehold)`,
  leasehold: $localize`:@@ownership.leasehold:Dzierżawa długoterminowa (Leasehold)`,
  'thai-company': $localize`:@@ownership.thaiCompany:Przez tajską spółkę`,
};

export const OWNERSHIP_HINTS: Record<OwnershipType, string> = {
  'foreign-freehold': $localize`:@@ownership.foreignFreeholdHint:Pełna własność lokalu wpisana na Twoje nazwisko. Cudzoziemcy mogą kupić do 49% powierzchni budynku; pieniądze trzeba przelać z zagranicy (formularz FET).`,
  leasehold: $localize`:@@ownership.leaseholdHint:Prawo do nieruchomości na 30 lat, wpisane do księgi wieczystej, zwykle z opcją przedłużenia. Najczęstsza forma zakupu willi i domów przez cudzoziemców.`,
  'thai-company': $localize`:@@ownership.thaiCompanyHint:Ziemię kupuje tajska spółka z Twoim udziałem. Wymaga obsługi prawnej i księgowej; pomożemy przygotować strukturę zgodną z prawem.`,
};

export const STATUS_LABELS: Record<ListingStatus, string> = {
  ready: $localize`:@@status.ready:Gotowe do odbioru`,
  'off-plan': $localize`:@@status.offPlan:W budowie (off-plan)`,
};

export const SORT_LABELS: Record<ApartmentSort, string> = {
  recommended: $localize`:@@list.sortRecommended:Polecane`,
  'price-asc': $localize`:@@list.sortPriceAsc:Cena: od najniższej`,
  'price-desc': $localize`:@@list.sortPriceDesc:Cena: od najwyższej`,
  newest: $localize`:@@list.sortNewest:Najnowsze`,
  yield: $localize`:@@list.sortYield:Najwyższy zwrot z najmu`,
};

export const BEDROOM_LABELS: Record<InquiryBedrooms, string> = {
  any: $localize`:@@inquiry.bedrooms.any:Dowolny`,
  '1': $localize`:@@inquiry.bedrooms.1:1 bedroom`,
  '2': $localize`:@@inquiry.bedrooms.2:2 bedroom`,
  '3': $localize`:@@inquiry.bedrooms.3:3 bedroom`,
  '4': $localize`:@@inquiry.bedrooms.4:4 bedroom`,
  penthouse: $localize`:@@inquiry.bedrooms.penthouse:Penthouse`,
};

export const INTEREST_LABELS: Record<InquiryInterest, string> = {
  info: $localize`:@@inquiry.interest.info:Więcej informacji i dokumenty`,
  viewing: $localize`:@@inquiry.interest.viewing:Oglądanie na miejscu`,
  'video-call': $localize`:@@inquiry.interest.videoCall:Prezentacja wideo`,
};
