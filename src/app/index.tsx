import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { pawveraTheme } from '../theme/pawvera';
import { LandingHomeScreen } from '../screens/LandingHomeScreen';
import { AuthModal, AuthSession } from '../components/AuthModal';
import { CitizenHomeScreen } from '../screens/citizen/CitizenHomeScreen';
import { NgoDashboardScreen } from '../screens/ngo/NgoDashboardScreen';
import {
  AdoptionPost,
  GeoCoords,
  JobVacancy,
  RescueCase,
  RescueCenter,
  ShelterStaffMember,
} from '../types/app';
import { HAS_SUPABASE, supabase } from '../../lib/supabase';
import {
  clearSavedGoogleRole,
  consumeOAuthErrorFromWebUrl,
  getSavedGoogleRole,
  GoogleAccountRole,
} from '../../lib/googleAuth';
import {
  mapAdoptionRow,
  mapCaseRow,
  mapCenterRow,
  mapStaffRow,
  mapVacancyRow,
} from '../../lib/supabaseMappers';

const DEFAULT_COORDS: GeoCoords = { latitude: 12.9255, longitude: 77.5468 };
const DEFAULT_MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=12.9255,77.5468';

const INITIAL_CENTERS: RescueCenter[] = [
  {
    id: 'c1',
    name: 'Pawvera Care Sanctuary',
    area: 'South Bengaluru',
    locality: 'Banashankari',
    address: '42 Green Glen Layout',
    phone: '+91 98000 11223',
    certification: 'AWBI-KA-204',
    description: 'Emergency trauma care and adoption sanctuary.',
    mapsUrl: DEFAULT_MAPS_URL,
    imageUrl: pawveraTheme.media.shelterCare,
    coords: DEFAULT_COORDS,
    staffCount: 6,
    volunteerCount: 18,
  },
  {
    id: 'c2',
    name: 'Jayanagar Paws & Vet Hub',
    area: 'South Bengaluru',
    locality: 'Jayanagar 4th Block',
    address: '19 11th Main Road',
    phone: '+91 98000 22334',
    certification: 'AWBI-KA-318',
    description: '24/7 street rescue triage, sterilization, and foster support.',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=12.925,77.5938',
    imageUrl: pawveraTheme.media.rescueDog,
    coords: { latitude: 12.925, longitude: 77.5938 },
    staffCount: 5,
    volunteerCount: 14,
  },
  {
    id: 'c3',
    name: 'Indiranagar Feline & Canine Refuge',
    area: 'East Bengaluru',
    locality: 'Indiranagar',
    address: '88 12th Main Road',
    phone: '+91 98000 33445',
    certification: 'AWBI-KA-409',
    description: 'Post-op recovery wards, ambulance dispatch, and adoption desk.',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=12.9784,77.6408',
    imageUrl: pawveraTheme.media.heroCat,
    coords: { latitude: 12.9784, longitude: 77.6408 },
    staffCount: 4,
    volunteerCount: 11,
  },
];

const INITIAL_ADOPTIONS: AdoptionPost[] = [
  {
    id: 'a1',
    animalName: 'Milo',
    species: 'Indie Dog',
    area: 'South Bengaluru',
    locality: 'Jayanagar',
    notes: 'Vaccinated, playful, great with families.',
    imageUrl: pawveraTheme.media.rescueDog,
    source: 'shelter',
    postedByName: 'Pawvera Care Sanctuary',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=12.925,77.5938',
  },
  {
    id: 'a2',
    animalName: 'Ginger',
    species: 'Cat',
    area: 'Central Bengaluru',
    locality: 'Indiranagar',
    notes: 'Rescued from lane, litter-trained.',
    imageUrl: pawveraTheme.media.heroCat,
    source: 'citizen',
    postedByName: 'Ananya R.',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=12.9784,77.6408',
  },
];

const INITIAL_STAFF: ShelterStaffMember[] = [
  { id: 'st1', name: 'Dr. Aarav', role: 'vet', phone: '+91 98000 10001', available: true },
  { id: 'st2', name: 'Rohan Naik', role: 'rescuer', phone: '+91 98000 10002', available: true },
  { id: 'st3', name: 'Meera Krishnan', role: 'caretaker', phone: '+91 98000 10003', available: true },
];

const INITIAL_RESCUE_CASES: RescueCase[] = [
  {
    id: 'rc1',
    animalType: 'Indie Dog · Limping',
    area: 'South Bengaluru',
    locality: 'Banashankari',
    addressSummary: 'Banashankari 2nd Stage, South Bengaluru',
    notes: 'Reported near bus stop.',
    imageUrl: pawveraTheme.media.rescueDog,
    coords: DEFAULT_COORDS,
    injuryLevel: 'critical',
    distanceKm: 1.4,
    withinPreferredRadius: true,
    targetCenterId: 'c1',
    status: 'waiting',
    mapsUrl: DEFAULT_MAPS_URL,
  },
];

export default function Index() {
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [googleAuthError, setGoogleAuthError] = useState('');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [adoptions, setAdoptions] = useState<AdoptionPost[]>(INITIAL_ADOPTIONS);
  const [centers, setCenters] = useState<RescueCenter[]>(INITIAL_CENTERS);
  const [staff, setStaff] = useState<ShelterStaffMember[]>(INITIAL_STAFF);
  const [cases, setCases] = useState<RescueCase[]>(INITIAL_RESCUE_CASES);
  const [vacancies, setVacancies] = useState<JobVacancy[]>([]);
  const staffRef = useRef<ShelterStaffMember[]>(staff);
  staffRef.current = staff;
  const staffById = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);

  useEffect(() => {
    const urlError = consumeOAuthErrorFromWebUrl();
    if (urlError) {
      setGoogleAuthError(urlError);
      setAuthMode('login');
      setAuthModalVisible(true);
    }

    if (!HAS_SUPABASE) return;
    let active = true;
    let applyingRole = false;

    const resolveRole = (raw: unknown): GoogleAccountRole => {
      if (raw === 'shelter' || raw === 'volunteer' || raw === 'citizen') return raw;
      return 'citizen';
    };

    const mapUserToSession = (user: any, resolvedRole: GoogleAccountRole): AuthSession => ({
      mode: 'login',
      role: resolvedRole,
      name:
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Pawvera Member',
      email: user.email ?? '',
    });

    const syncUserSession = async (user: any) => {
      const savedRole = getSavedGoogleRole();
      const metadataRole = user.user_metadata?.role;
      let resolvedRole: GoogleAccountRole = savedRole ?? resolveRole(metadataRole);

      if (savedRole) {
        clearSavedGoogleRole();
        if (metadataRole !== savedRole && !applyingRole) {
          applyingRole = true;
          try {
            const { error } = await supabase.auth.updateUser({
              data: { role: savedRole },
            });
            if (error) {
              console.warn('Could not save role metadata:', error.message);
            }
          } finally {
            applyingRole = false;
          }
        }
      }

      if (!active) return;
      setGoogleAuthError('');
      setSession(mapUserToSession(user, resolvedRole));
      setAuthModalVisible(false);
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.warn('Supabase getSession error:', error.message);
        return;
      }
      if (data.session?.user) {
        void syncUserSession(data.session.user);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, nextAuthSession) => {
      if (nextAuthSession?.user) {
        setTimeout(() => {
          void syncUserSession(nextAuthSession.user);
        }, 0);
      } else if (event === 'SIGNED_OUT') {
        setSession(null);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!HAS_SUPABASE) return;
    let cancelled = false;

    const logLoadError = (label: string, error: { code?: string; message: string }) => {
      if (error.code === '42501') {
        console.warn(
          `Supabase permission denied for ${label} (run supabase/migrations/20261220_fix_table_permissions.sql in Supabase SQL Editor). Using local fallback data.`
        );
      } else {
        console.warn(`Failed to load ${label}:`, error.message);
      }
    };

    async function loadAll() {
      const { data: authData } = await supabase.auth.getSession();
      const isAuthenticated = Boolean(authData.session?.user);

      const [centersRes, adoptionsRes, vacanciesRes, staffRes, casesRes] = await Promise.all([
        supabase.from('rescue_centers').select('*').order('created_at', { ascending: false }),
        supabase.from('adoption_posts').select('*').order('created_at', { ascending: false }),
        supabase.from('job_vacancies').select('*').order('created_at', { ascending: false }),
        isAuthenticated
          ? supabase.from('shelter_staff').select('*').order('created_at', { ascending: false })
          : Promise.resolve({ data: null, error: null }),
        isAuthenticated
          ? supabase.from('rescue_cases').select('*').order('created_at', { ascending: false })
          : Promise.resolve({ data: null, error: null }),
      ]);

      if (cancelled) return;

      const nextStaff = staffRes.data?.length ? staffRes.data.map(mapStaffRow) : null;
      const lookup = new Map((nextStaff ?? staffRef.current).map((s) => [s.id, s]));

      if (centersRes.error) logLoadError('rescue_centers', centersRes.error);
      if (adoptionsRes.error) logLoadError('adoption_posts', adoptionsRes.error);
      if (vacanciesRes.error) logLoadError('job_vacancies', vacanciesRes.error);
      if (staffRes.error) logLoadError('shelter_staff', staffRes.error);
      if (casesRes.error) logLoadError('rescue_cases', casesRes.error);

      if (centersRes.data?.length) setCenters(centersRes.data.map(mapCenterRow));
      if (adoptionsRes.data?.length) setAdoptions(adoptionsRes.data.map(mapAdoptionRow));
      if (vacanciesRes.data?.length) setVacancies(vacanciesRes.data.map(mapVacancyRow));
      if (nextStaff) setStaff(nextStaff);
      if (casesRes.data?.length) {
        setCases(casesRes.data.map((row) => mapCaseRow(row, lookup)));
      }
    }

    void loadAll();

    const { data: reloadAuthListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'SIGNED_OUT') {
        void loadAll();
      }
    });

    const channel = supabase
      .channel('pawvera-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rescue_cases' },
        (payload) => {
          if ((payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') && payload.new) {
            const mapped = mapCaseRow(
              payload.new,
              new Map(staffRef.current.map((s) => [s.id, s]))
            );
            setCases((prev) =>
              payload.eventType === 'INSERT'
                ? prev.some((c) => c.id === mapped.id)
                  ? prev
                  : [mapped, ...prev]
                : prev.map((c) => (c.id === mapped.id ? mapped : c))
            );
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      reloadAuthListener.subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  const openLogin = () => {
    setAuthMode('login');
    setAuthModalVisible(true);
  };

  const openSignup = () => {
    setAuthMode('signup');
    setAuthModalVisible(true);
  };

  const handleAuthSuccess = async (nextSession: AuthSession) => {
    if (nextSession.role === 'shelter' && nextSession.shelterDetails) {
      const d = nextSession.shelterDetails;
      const payload = {
        name: nextSession.name,
        area: d.area,
        locality: d.locality,
        address: `${d.area}, ${d.locality}`,
        phone: nextSession.email,
        certification: d.certification,
        description: d.description,
        maps_url: d.mapsUrl,
        image_url: d.photoUrl,
        latitude: DEFAULT_COORDS.latitude,
        longitude: DEFAULT_COORDS.longitude,
        staff_count: 1,
        volunteer_count: 0,
      };
      const fallbackCenter: RescueCenter = {
        id: `center-${Date.now()}`,
        name: payload.name,
        area: payload.area,
        locality: payload.locality,
        address: payload.address,
        phone: payload.phone,
        certification: payload.certification,
        description: payload.description,
        mapsUrl: payload.maps_url,
        imageUrl: payload.image_url,
        coords: DEFAULT_COORDS,
        staffCount: 1,
        volunteerCount: 0,
      };
      setCenters((prev) => [fallbackCenter, ...prev]);

      if (HAS_SUPABASE) {
        const { data, error } = await supabase
          .from('rescue_centers')
          .insert(payload)
          .select('*')
          .single();
        if (error) {
          console.error('Failed to create rescue center:', error.message);
          setCenters((prev) => prev.filter((c) => c.id !== fallbackCenter.id));
        } else if (data) {
          const saved = mapCenterRow(data);
          setCenters((prev) => prev.map((c) => (c.id === fallbackCenter.id ? saved : c)));
        }
      }
    }
    setSession(nextSession);
    setAuthModalVisible(false);
  };

  const handleAddAdoption = async (post: AdoptionPost) => {
    setAdoptions((prev) => [post, ...prev]);
    if (!HAS_SUPABASE) return;
    const { data, error } = await supabase
      .from('adoption_posts')
      .insert({
        animal_name: post.animalName,
        species: post.species,
        area: post.area,
        locality: post.locality,
        notes: post.notes,
        image_url: post.imageUrl,
        source: post.source,
        posted_by_name: post.postedByName,
        maps_url: post.mapsUrl,
      })
      .select('*')
      .single();
    if (error) {
      console.error('Failed to create adoption post:', error.message);
      setAdoptions((prev) => prev.filter((a) => a.id !== post.id));
    } else if (data) {
      const saved = mapAdoptionRow(data);
      setAdoptions((prev) => prev.map((a) => (a.id === post.id ? saved : a)));
    }
  };

  const handleCreateRescueCase = async (rescueCase: RescueCase) => {
    setCases((prev) => [rescueCase, ...prev.filter((c) => c.id !== rescueCase.id)]);
    if (!HAS_SUPABASE) return;
    const { data, error } = await supabase
      .from('rescue_cases')
      .insert({
        animal_type: rescueCase.animalType,
        area: rescueCase.area,
        locality: rescueCase.locality,
        address_summary: rescueCase.addressSummary,
        notes: rescueCase.notes,
        image_url: rescueCase.imageUrl,
        latitude: rescueCase.coords.latitude,
        longitude: rescueCase.coords.longitude,
        injury_level: rescueCase.injuryLevel,
        distance_km: rescueCase.distanceKm,
        within_preferred_radius: rescueCase.withinPreferredRadius,
        target_center_id: rescueCase.targetCenterId || null,
        status: rescueCase.status,
        maps_url: rescueCase.mapsUrl,
      })
      .select('*')
      .single();
    if (error) {
      console.error('Failed to create rescue case:', error.message);
      setCases((prev) => prev.filter((c) => c.id !== rescueCase.id));
    } else if (data) {
      const saved = mapCaseRow(data, staffById);
      setCases((prev) => prev.map((c) => (c.id === rescueCase.id ? saved : c)));
    }
  };

  const handleAssignStaff = async (caseId: string, member: ShelterStaffMember) => {
    const previousCase = cases.find((c) => c.id === caseId);
    const previousMember = staff.find((s) => s.id === member.id);
    setCases((prev) =>
      prev.map((item) =>
        item.id === caseId
          ? { ...item, status: 'active', assignedStaff: { id: member.id, name: member.name, role: member.role } }
          : item
      )
    );
    setStaff((prev) =>
      prev.map((s) => (s.id === member.id ? { ...s, available: false, activeCaseId: caseId } : s))
    );
    if (!HAS_SUPABASE) return;
    const results = await Promise.all([
      supabase.from('rescue_cases').update({ status: 'active', assigned_staff_id: member.id }).eq('id', caseId),
      supabase.from('shelter_staff').update({ available: false, active_case_id: caseId }).eq('id', member.id),
    ]);
    if (results.some((r) => r.error)) {
      console.error('Failed to assign staff:', results.find((r) => r.error)?.error?.message);
      if (previousCase) setCases((prev) => prev.map((c) => (c.id === caseId ? previousCase : c)));
      if (previousMember) setStaff((prev) => prev.map((s) => (s.id === member.id ? previousMember : s)));
    }
  };

  const handleToggleStaffAvailability = async (staffId: string) => {
    const current = staff.find((s) => s.id === staffId);
    if (!current) return;
    const nextAvailable = !current.available;
    const nextCaseId = nextAvailable ? null : current.activeCaseId ?? null;
    setStaff((prev) =>
      prev.map((s) =>
        s.id === staffId
          ? { ...s, available: nextAvailable, activeCaseId: nextCaseId ?? undefined }
          : s
      )
    );
    if (!HAS_SUPABASE) return;
    const { error } = await supabase
      .from('shelter_staff')
      .update({ available: nextAvailable, active_case_id: nextCaseId })
      .eq('id', staffId);
    if (error) {
      console.error('Failed to update staff availability:', error.message);
      setStaff((prev) => prev.map((s) => (s.id === staffId ? current : s)));
    }
  };

  const handleAddStaff = async (member: Omit<ShelterStaffMember, 'id'>) => {
    const tempId = `st-${Date.now()}`;
    const activeCenter = centers[0];
    setStaff((prev) => [{ ...member, id: tempId }, ...prev]);
    setCenters((prev) =>
      prev.map((c, idx) => (idx === 0 ? { ...c, staffCount: c.staffCount + 1 } : c))
    );
    if (!HAS_SUPABASE) return;
    const { data, error } = await supabase
      .from('shelter_staff')
      .insert({
        shelter_id: activeCenter?.id ?? null,
        name: member.name,
        role: member.role,
        phone: member.phone,
        available: member.available,
        active_case_id: member.activeCaseId ?? null,
      })
      .select('*')
      .single();
    if (error) {
      console.error('Failed to add staff:', error.message);
      setStaff((prev) => prev.filter((s) => s.id !== tempId));
      if (activeCenter) setCenters((prev) => prev.map((c, idx) => (idx === 0 ? activeCenter : c)));
      return;
    }
    if (data) {
      const saved = mapStaffRow(data);
      setStaff((prev) => prev.map((s) => (s.id === tempId ? saved : s)));
    }
    if (activeCenter) {
      const { error: centerError } = await supabase
        .from('rescue_centers')
        .update({ staff_count: activeCenter.staffCount + 1 })
        .eq('id', activeCenter.id);
      if (centerError) console.error('Failed to update shelter staff count:', centerError.message);
    }
  };

  const handleAddVacancy = async (vacancy: Omit<JobVacancy, 'id'>) => {
    const tempId = `job-${Date.now()}`;
    setVacancies((prev) => [{ ...vacancy, id: tempId }, ...prev]);
    if (!HAS_SUPABASE) return;
    const { data, error } = await supabase
      .from('job_vacancies')
      .insert({
        shelter_id: vacancy.shelterId || null,
        shelter_name: vacancy.shelterName,
        title: vacancy.title,
        kind: vacancy.kind,
        area: vacancy.area,
        locality: vacancy.locality,
        schedule: vacancy.schedule,
        description: vacancy.description,
        spots_open: vacancy.spotsOpen,
      })
      .select('*')
      .single();
    if (error) {
      console.error('Failed to create vacancy:', error.message);
      setVacancies((prev) => prev.filter((v) => v.id !== tempId));
    } else if (data) {
      const saved = mapVacancyRow(data);
      setVacancies((prev) => prev.map((v) => (v.id === tempId ? saved : v)));
    }
  };

  const activeShelter = centers[0];
  const handleLogout = async () => {
    setSession(null);
    if (HAS_SUPABASE) {
      const { error } = await supabase.auth.signOut();
      if (error) console.error('Failed to sign out:', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {!session && (
        <LandingHomeScreen
          adoptions={adoptions}
          centers={centers}
          vacancies={vacancies}
          onOpenLogin={openLogin}
          onOpenSignup={openSignup}
          onPromptAuthForPost={openSignup}
        />
      )}

      {session && session.role === 'shelter' && (
        <NgoDashboardScreen
          shelterName={session.name}
          area={session.shelterDetails?.area ?? activeShelter?.area ?? 'South Bengaluru'}
          locality={session.shelterDetails?.locality ?? activeShelter?.locality ?? 'Banashankari'}
          mapsUrl={session.shelterDetails?.mapsUrl ?? activeShelter?.mapsUrl ?? DEFAULT_MAPS_URL}
          staffCount={activeShelter?.staffCount ?? staff.length}
          volunteerCount={activeShelter?.volunteerCount ?? 0}
          cases={cases}
          staff={staff}
          vacancies={vacancies}
          adoptions={adoptions}
          onAssignStaff={handleAssignStaff}
          onToggleStaffAvailability={handleToggleStaffAvailability}
          onAddStaff={handleAddStaff}
          onAddVacancy={handleAddVacancy}
          onLogout={handleLogout}
          onAddAdoption={handleAddAdoption}
        />
      )}

      {session && session.role !== 'shelter' && (
        <CitizenHomeScreen
          userName={session.name}
          role={session.role}
          adoptions={adoptions}
          centers={centers}
          vacancies={vacancies}
          onLogout={handleLogout}
          onAddAdoption={handleAddAdoption}
          onCreateRescueCase={handleCreateRescueCase}
        />
      )}

      <AuthModal
        visible={authModalVisible}
        initialMode={authMode}
        initialGoogleError={googleAuthError}
        onClose={() => {
          setGoogleAuthError('');
          setAuthModalVisible(false);
        }}
        onSuccess={handleAuthSuccess}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: pawveraTheme.colors.cream },
});
