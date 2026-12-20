export type AccountRole = 'citizen' | 'foster' | 'volunteer' | 'shelter';
export type AdoptionSource = 'citizen' | 'shelter';
export type InjuryLevel = 'critical' | 'non_critical' | 'can_wait';
export type StaffRole = 'rescuer' | 'vet' | 'caretaker';

export interface GeoCoords {
  latitude: number;
  longitude: number;
}

export interface ShelterStaffMember {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  available: boolean;
  activeCaseId?: string;
}

export interface RescueCenter {
  id: string;
  name: string;
  area: string;
  locality: string;
  address: string;
  phone: string;
  certification?: string;
  description?: string;
  mapsUrl: string;
  imageUrl: string;
  coords: GeoCoords;
  staffCount: number;
  volunteerCount: number;
}

export interface AdoptionPost {
  id: string;
  animalName: string;
  species: string;
  area: string;
  locality: string;
  notes: string;
  imageUrl: string;
  source: AdoptionSource;
  postedByName: string;
  mapsUrl: string;
}

export interface RescueCase {
  id: string;
  animalType: string;
  area: string;
  locality: string;
  addressSummary: string;
  notes: string;
  imageUrl: string;
  coords: GeoCoords;
  injuryLevel: InjuryLevel;
  distanceKm: number;
  withinPreferredRadius: boolean;
  targetCenterId: string;
  status: 'waiting' | 'active';
  assignedStaff?: {
    id: string;
    name: string;
    role: StaffRole;
  };
  mapsUrl: string;
}
export type VacancyKind = 'volunteer' | 'rescuer' | 'vet' | 'caretaker';

export interface JobVacancy {
  id: string;
  shelterId: string;
  shelterName: string;
  title: string;
  kind: VacancyKind;
  area: string;
  locality: string;
  schedule: string;
  description: string;
  spotsOpen: number;
}
