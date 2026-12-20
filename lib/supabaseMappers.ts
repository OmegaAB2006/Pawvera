import {
  AdoptionPost,
  JobVacancy,
  RescueCase,
  RescueCenter,
  ShelterStaffMember,
} from '../src/types/app';

export function mapCenterRow(row: any): RescueCenter {
  return {
    id: String(row.id),
    name: row.name,
    area: row.area,
    locality: row.locality,
    address: row.address,
    phone: row.phone,
    certification: row.certification ?? '',
    description: row.description ?? '',
    mapsUrl: row.maps_url,
    imageUrl: row.image_url,
    coords: {
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    },
    staffCount: Number(row.staff_count ?? 0),
    volunteerCount: Number(row.volunteer_count ?? 0),
  };
}

export function mapAdoptionRow(row: any): AdoptionPost {
  return {
    id: String(row.id),
    animalName: row.animal_name,
    species: row.species,
    area: row.area,
    locality: row.locality,
    notes: row.notes,
    imageUrl: row.image_url,
    source: row.source,
    postedByName: row.posted_by_name,
    mapsUrl: row.maps_url,
  };
}

export function mapStaffRow(row: any): ShelterStaffMember {
  return {
    id: String(row.id),
    name: row.name,
    role: row.role,
    phone: row.phone,
    available: Boolean(row.available),
    activeCaseId: row.active_case_id ? String(row.active_case_id) : undefined,
  };
}

export function mapCaseRow(row: any, staffById?: Map<string, ShelterStaffMember>): RescueCase {
  const assigned = row.assigned_staff_id ? staffById?.get(String(row.assigned_staff_id)) : undefined;
  return {
    id: String(row.id),
    animalType: row.animal_type,
    area: row.area,
    locality: row.locality,
    addressSummary: row.address_summary,
    notes: row.notes,
    imageUrl: row.image_url,
    coords: {
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    },
    injuryLevel: row.injury_level,
    distanceKm: Number(row.distance_km ?? 0),
    withinPreferredRadius: Boolean(row.within_preferred_radius ?? true),
    targetCenterId: row.target_center_id ? String(row.target_center_id) : '',
    assignedStaff: assigned
      ? { id: assigned.id, name: assigned.name, role: assigned.role }
      : undefined,
    status: row.status,
    mapsUrl: row.maps_url,
  };
}

export function mapVacancyRow(row: any): JobVacancy {
  return {
    id: String(row.id),
    shelterId: String(row.shelter_id ?? ''),
    shelterName: row.shelter_name,
    title: row.title,
    kind: row.kind,
    area: row.area,
    locality: row.locality,
    schedule: row.schedule,
    description: row.description,
    spotsOpen: Number(row.spots_open ?? 1),
  };
}
