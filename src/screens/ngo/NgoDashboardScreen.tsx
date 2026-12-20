import React, { useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppHeader } from '../../components/AppHeader';
import { AppFooter } from '../../components/AppFooter';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { pawveraTheme } from '../../theme/pawvera';
import { sortRescueCasesForShelter } from '../../../lib/rescueRouting';
import { pickAnimalPhoto } from '../../../lib/mediaAndLocation';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import {
  AdoptionPost,
  InjuryLevel,
  JobVacancy,
  RescueCase,
  ShelterStaffMember,
  StaffRole,
  VacancyKind,
} from '../../types/app';

type ShelterTab = 'rescues' | 'staff' | 'jobs' | 'adopt' | 'center';

interface FeedbackBanner {
  type: 'success' | 'error';
  message: string;
}

interface Props {
  shelterName: string;
  area: string;
  locality: string;
  mapsUrl: string;
  staffCount: number;
  volunteerCount: number;
  cases: RescueCase[];
  staff: ShelterStaffMember[];
  vacancies: JobVacancy[];
  adoptions: AdoptionPost[];
  onAssignStaff: (caseId: string, member: ShelterStaffMember) => void;
  onToggleStaffAvailability: (staffId: string) => void;
  onAddStaff: (member: Omit<ShelterStaffMember, 'id'>) => void;
  onAddVacancy: (vacancy: Omit<JobVacancy, 'id'>) => void;
  onLogout: () => void;
  onAddAdoption: (post: AdoptionPost) => void;
}

const LEVEL_STYLES: Record<InjuryLevel, { label: string; bg: string; fg: string }> = {
  critical: { label: 'CRITICAL', bg: '#FDECEC', fg: '#B42318' },
  non_critical: { label: 'MODERATE', bg: '#FEF3C7', fg: '#B45309' },
  can_wait: { label: 'LOW / CAN WAIT', bg: '#DCFCE7', fg: '#15803D' },
};

const getVehicleHint = (animalType: string) => {
  const t = animalType.toLowerCase();
  if (t.includes('cat') || t.includes('kitten')) return 'Hard carrier + quiet cabin';
  if (t.includes('puppy') || t.includes('small')) return 'Crated van or hatchback';
  return 'Rescue van / stretcher + muzzle kit';
};

export function NgoDashboardScreen({
  shelterName,
  area,
  locality,
  mapsUrl,
  staffCount,
  volunteerCount,
  cases,
  staff,
  vacancies,
  adoptions,
  onAssignStaff,
  onToggleStaffAvailability,
  onAddStaff,
  onAddVacancy,
  onLogout,
  onAddAdoption,
}: Props) {
  const [tab, setTab] = useState<ShelterTab>('rescues');
  const [assignModalCase, setAssignModalCase] = useState<RescueCase | null>(null);
  const [roleFilter, setRoleFilter] = useState<'all' | StaffRole>('all');
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const { isDesktopWeb, columns, gap, horizontalPadding, contentMaxWidth, cardWidth } =
    useResponsiveLayout();

  // Add staff form
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('rescuer');
  const [staffPhone, setStaffPhone] = useState('');

  // Adoption form
  const [animalName, setAnimalName] = useState('');
  const [species, setSpecies] = useState('Dog');
  const [photoUrl, setPhotoUrl] = useState<string>(pawveraTheme.media.shelterCare);
  const [notes, setNotes] = useState('');

  // Vacancy form
  const [jobTitle, setJobTitle] = useState('');
  const [jobKind, setJobKind] = useState<VacancyKind>('volunteer');
  const [jobSchedule, setJobSchedule] = useState('');
  const [jobSpots, setJobSpots] = useState('1');
  const [jobDesc, setJobDesc] = useState('');

  const sortedCases = useMemo(() => sortRescueCasesForShelter(cases), [cases]);
  const availableStaff = useMemo(() => staff.filter((s) => s.available), [staff]);
  const filteredStaff = useMemo(
    () => (roleFilter === 'all' ? staff : staff.filter((s) => s.role === roleFilter)),
    [staff, roleFilter]
  );

  const shelterAdoptions = useMemo(
    () => adoptions.filter((a) => a.source === 'shelter'),
    [adoptions]
  );

  const showBanner = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
  };

  const switchTab = (next: ShelterTab) => {
    setFeedback(null);
    setTab(next);
  };

  const openMaps = (url: string) => {
    Linking.openURL(url).catch(() =>
      showBanner('error', 'Could not open Google Maps link.')
    );
  };

  const handlePickPhoto = async () => {
    const uri = await pickAnimalPhoto(false);
    if (uri) setPhotoUrl(uri);
  };

  const handleCreateStaff = () => {
    if (!staffName.trim()) {
      showBanner('error', 'Please enter the team member’s full name.');
      return;
    }
    onAddStaff({
      name: staffName.trim(),
      role: staffRole,
      phone: staffPhone.trim() || '+91 98000 00000',
      available: true,
    });
    setStaffName('');
    setStaffPhone('');
    showBanner('success', `Added ${staffName.trim()} to your shelter roster.`);
  };

  const handleCreateVacancy = () => {
    if (!jobTitle.trim()) {
      showBanner('error', 'Please enter a role title before publishing.');
      return;
    }
    const parsedSpots = Number.parseInt(jobSpots.trim() || '1', 10);
    const spotsOpen = Number.isFinite(parsedSpots) && parsedSpots >= 1 ? parsedSpots : 1;

    onAddVacancy({
      shelterId: `shelter-${shelterName}`,
      shelterName,
      title: jobTitle.trim(),
      kind: jobKind,
      area,
      locality,
      schedule: jobSchedule.trim() || 'Flexible',
      description:
        jobDesc.trim() || 'Responsibilities and requirements will be shared on application.',
      spotsOpen,
    });
    const publishedTitle = jobTitle.trim();
    setJobTitle('');
    setJobSchedule('');
    setJobSpots('1');
    setJobDesc('');
    showBanner(
      'success',
      `Published "${publishedTitle}" — now visible in Shelter, Jobs, and Citizen Foster/Vol tabs.`
    );
  };

  const handlePublishAdoption = () => {
    if (!animalName.trim()) {
      showBanner('error', 'Please enter the animal name before publishing.');
      return;
    }
    const publishedName = animalName.trim();
    onAddAdoption({
      id: `shelter-${Date.now()}`,
      animalName: publishedName,
      species: species.trim() || 'Dog',
      area,
      locality,
      notes: notes.trim() || 'Vaccinated and ready for adoption.',
      imageUrl: photoUrl,
      source: 'shelter',
      postedByName: shelterName,
      mapsUrl,
    });
    setAnimalName('');
    setNotes('');
    setTab('center');
    showBanner(
      'success',
      `Published "${publishedName}" — now live in Shelter Adoptions and the Adopt tab.`
    );
  };

  const renderRescueCard = (item: RescueCase, horizontal: boolean) => {
    const sev = LEVEL_STYLES[item.injuryLevel];

    return (
      <View
        style={[
          styles.card,
          pawveraTheme.shadow,
          horizontal ? styles.rescueHorizontal : styles.rescueCard,
        ]}
      >
        {item.imageUrl ? (
          <View style={horizontal ? styles.rescueImgSide : styles.rescueImgWrap}>
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.fillImg}
              resizeMode="cover"
            />
            <View style={[styles.floatingPill, { backgroundColor: sev.bg }]}>
              <Text style={[styles.pillText, { color: sev.fg }]}>{sev.label}</Text>
            </View>
          </View>
        ) : null}

        <View style={[styles.rescueBody, horizontal && styles.rescueBodySide]}>
          <View style={styles.rescueTopInfo}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{item.animalType}</Text>
              {!item.imageUrl ? (
                <View style={[styles.pill, { backgroundColor: sev.bg }]}>
                  <Text style={[styles.pillText, { color: sev.fg }]}>{sev.label}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.vehicleHint}>
              Suggested dispatch: {getVehicleHint(item.animalType)}
            </Text>
            <Text style={styles.meta}>
              {item.distanceKm} km away · {item.area}, {item.locality}
            </Text>
            <Text style={styles.address}>{item.addressSummary}</Text>
            {!item.withinPreferredRadius ? (
              <Text style={styles.fallbackNote}>
                Outside preferred radius — routed as fallback for priority coverage.
              </Text>
            ) : null}
            <Text style={styles.notes}>{item.notes}</Text>
          </View>

          <View style={[styles.actionRow, horizontal && styles.actionRowCompact]}>
            <TouchableOpacity style={styles.darkBtn} onPress={() => openMaps(item.mapsUrl)}>
              <Text style={styles.btnText} numberOfLines={1}>
                Google Maps
              </Text>
            </TouchableOpacity>
            {item.assignedStaff ? (
              <View style={horizontal ? styles.assignedBoxInline : styles.assignedBox}>
                <Text style={styles.assignedText} numberOfLines={1}>
                  {item.assignedStaff.name} ({item.assignedStaff.role.toUpperCase()})
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={horizontal ? styles.primaryBtnInline : styles.primaryBtn}
                onPress={() => setAssignModalCase(item)}
              >
                <Text style={styles.btnText} numberOfLines={1}>
                  Rescue · Assign Staff
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title={shelterName}
        subtitle={`${area} · ${locality} · ${staffCount} Staff · ${volunteerCount} Volunteers`}
        rightLabel="Logout"
        onRightPress={onLogout}
      />

      <View
        style={[
          styles.segmentWrap,
          { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.segmentRow}>
          {(
            [
              { key: 'rescues', label: `Rescues (${sortedCases.length})` },
              { key: 'staff', label: `Staff (${availableStaff.length} free)` },
              { key: 'jobs', label: `Jobs (${vacancies.length})` },
              { key: 'adopt', label: `Post Adopt (${shelterAdoptions.length})` },
              { key: 'center', label: 'Shelter' },
            ] as { key: ShelterTab; label: string }[]
          ).map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.segBtn, tab === t.key && styles.segBtnActive]}
              onPress={() => switchTab(t.key)}
            >
              <Text style={[styles.segText, tab === t.key && styles.segTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.body,
            { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding },
          ]}
        >
          {feedback ? (
            <View
              style={[
                styles.banner,
                feedback.type === 'success' ? styles.bannerSuccess : styles.bannerError,
              ]}
            >
              <Text
                style={[
                  styles.bannerText,
                  feedback.type === 'success' ? styles.bannerTextSuccess : styles.bannerTextError,
                ]}
              >
                {feedback.message}
              </Text>
              <TouchableOpacity onPress={() => setFeedback(null)} hitSlop={8}>
                <Text style={styles.bannerClose}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {tab === 'rescues' &&
            (sortedCases.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No active rescue cases</Text>
                <Text style={styles.meta}>
                  New citizen rescue reports near {area} will appear here automatically.
                </Text>
              </View>
            ) : sortedCases.length === 1 && isDesktopWeb ? (
              renderRescueCard(sortedCases[0], true)
            ) : (
              <ResponsiveGrid
                items={sortedCases}
                keyExtractor={(item) => item.id}
                columns={Math.min(columns, 2)}
                gap={gap}
                cardWidth={cardWidth}
                renderItem={(item) => renderRescueCard(item, false)}
              />
            ))}

          {tab === 'staff' && (
            <>
              <View style={styles.filterRow}>
                {(['all', 'rescuer', 'vet', 'caretaker'] as const).map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.filterChip, roleFilter === r && styles.filterChipActive]}
                    onPress={() => setRoleFilter(r)}
                  >
                    <Text style={[styles.filterText, roleFilter === r && styles.filterTextActive]}>
                      {r.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <ResponsiveGrid
                items={filteredStaff}
                keyExtractor={(item) => item.id}
                columns={columns}
                gap={gap}
                cardWidth={cardWidth}
                renderItem={(member) => (
                  <View style={[styles.card, pawveraTheme.shadow, styles.equalCard]}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{member.name}</Text>
                        <Text style={styles.meta}>
                          Role: {member.role.toUpperCase()} · {member.phone}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[
                          styles.availBtn,
                          member.available ? styles.availFree : styles.availBusy,
                        ]}
                        onPress={() => onToggleStaffAvailability(member.id)}
                      >
                        <Text style={styles.availText}>
                          {member.available ? 'Available' : 'On Rescue'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {member.activeCaseId ? (
                      <Text style={styles.meta}>Active Case: #{member.activeCaseId}</Text>
                    ) : null}
                  </View>
                )}
              />

              <View style={[styles.card, pawveraTheme.shadow, styles.formWidth]}>
                <Text style={styles.cardTitle}>Add Shelter Team Member</Text>
                <TextInput
                  value={staffName}
                  onChangeText={setStaffName}
                  placeholder="Full name"
                  placeholderTextColor={pawveraTheme.colors.textMuted}
                  style={styles.input}
                />
                <TextInput
                  value={staffPhone}
                  onChangeText={setStaffPhone}
                  placeholder="Phone number"
                  placeholderTextColor={pawveraTheme.colors.textMuted}
                  style={styles.input}
                />
                <View style={styles.filterRow}>
                  {(['rescuer', 'vet', 'caretaker'] as StaffRole[]).map((r) => (
                    <TouchableOpacity
                      key={r}
                      style={[styles.filterChip, staffRole === r && styles.filterChipActive]}
                      onPress={() => setStaffRole(r)}
                    >
                      <Text style={[styles.filterText, staffRole === r && styles.filterTextActive]}>
                        {r.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateStaff}>
                  <Text style={styles.btnText}>Add to Shelter Roster</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {tab === 'jobs' && (
            <View style={isDesktopWeb ? styles.splitGrid : styles.stackCol}>
              <View style={[styles.card, pawveraTheme.shadow, isDesktopWeb && styles.splitLeft]}>
                <Text style={styles.sectionTitle}>Post Volunteer or Job Vacancy</Text>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Role title</Text>
                  <TextInput
                    value={jobTitle}
                    onChangeText={setJobTitle}
                    placeholder="e.g. Weekend Rescue Driver, Part-time Vet"
                    placeholderTextColor={pawveraTheme.colors.textMuted}
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Category</Text>
                  <View style={styles.filterRow}>
                    {(['volunteer', 'rescuer', 'vet', 'caretaker'] as VacancyKind[]).map((k) => (
                      <TouchableOpacity
                        key={k}
                        style={[styles.filterChip, jobKind === k && styles.filterChipActive]}
                        onPress={() => setJobKind(k)}
                      >
                        <Text style={[styles.filterText, jobKind === k && styles.filterTextActive]}>
                          {k.toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={[styles.fieldGroup, styles.colFlex]}>
                    <Text style={styles.label}>Schedule / shifts</Text>
                    <TextInput
                      value={jobSchedule}
                      onChangeText={setJobSchedule}
                      placeholder="Sat–Sun, 7 AM–1 PM"
                      placeholderTextColor={pawveraTheme.colors.textMuted}
                      style={styles.input}
                    />
                  </View>
                  <View style={[styles.fieldGroup, styles.spotsField]}>
                    <Text style={styles.label}>Open spots</Text>
                    <TextInput
                      value={jobSpots}
                      onChangeText={setJobSpots}
                      keyboardType="number-pad"
                      placeholder="1"
                      placeholderTextColor={pawveraTheme.colors.textMuted}
                      style={styles.input}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Responsibilities & requirements</Text>
                  <TextInput
                    value={jobDesc}
                    onChangeText={setJobDesc}
                    placeholder="Describe duties, experience, or tools needed"
                    placeholderTextColor={pawveraTheme.colors.textMuted}
                    multiline
                    style={[styles.input, styles.textArea]}
                  />
                </View>

                <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateVacancy}>
                  <Text style={styles.btnText}>Publish Vacancy</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.stackCol, isDesktopWeb && styles.splitRight]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Published Vacancies</Text>
                  <Text style={styles.countMeta}>
                    {vacancies.length} {vacancies.length === 1 ? 'opening' : 'openings'}
                  </Text>
                </View>
                {vacancies.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No vacancies published yet</Text>
                    <Text style={styles.meta}>
                      Publish a volunteer or staff role and it will appear here and in the Citizen
                      Foster/Vol tab.
                    </Text>
                  </View>
                ) : (
                  vacancies.map((v) => (
                    <View key={v.id} style={[styles.card, pawveraTheme.shadow]}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>{v.title}</Text>
                        <View style={styles.kindBadge}>
                          <Text style={styles.kindBadgeText}>{v.kind.toUpperCase()}</Text>
                        </View>
                      </View>
                      <Text style={styles.meta}>
                        {v.shelterName} · {v.area}, {v.locality}
                      </Text>
                      <Text style={styles.meta}>
                        Schedule: {v.schedule} · {v.spotsOpen}{' '}
                        {v.spotsOpen === 1 ? 'spot' : 'spots'} open
                      </Text>
                      <Text style={styles.notes}>{v.description}</Text>
                    </View>
                  ))
                )}
              </View>
            </View>
          )}

          {tab === 'adopt' && (
            <View style={isDesktopWeb ? styles.splitGrid : styles.stackCol}>
              <View style={[styles.card, pawveraTheme.shadow, isDesktopWeb && styles.splitLeft]}>
                <Text style={styles.sectionTitle}>Post Shelter Adoption</Text>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Animal name</Text>
                  <TextInput
                    value={animalName}
                    onChangeText={setAnimalName}
                    placeholder="e.g. Bruno"
                    placeholderTextColor={pawveraTheme.colors.textMuted}
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Species / breed</Text>
                  <TextInput
                    value={species}
                    onChangeText={setSpecies}
                    placeholder="e.g. Indie Dog, Tabby Cat"
                    placeholderTextColor={pawveraTheme.colors.textMuted}
                    style={styles.input}
                  />
                </View>

                <TouchableOpacity style={styles.softBtn} onPress={handlePickPhoto}>
                  <Text style={styles.softBtnText}>Pick Photo from Gallery</Text>
                </TouchableOpacity>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Health & adoption notes</Text>
                  <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Vaccination status, temperament, age..."
                    placeholderTextColor={pawveraTheme.colors.textMuted}
                    multiline
                    style={[styles.input, styles.textArea]}
                  />
                </View>

                <TouchableOpacity style={styles.primaryBtn} onPress={handlePublishAdoption}>
                  <Text style={styles.btnText}>Publish Adoption</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.stackCol, isDesktopWeb && styles.splitRight]}>
                <Text style={styles.sectionTitle}>Live Listing Preview</Text>
                <View style={[styles.previewCard, pawveraTheme.shadow]}>
                  <View style={styles.previewImgWrap}>
                    <Image source={{ uri: photoUrl }} style={styles.fillImg} resizeMode="cover" />
                    <View style={[styles.floatingPill, styles.badgeShelterBg]}>
                      <Text style={styles.badgeShelterFg}>Posted by Shelter</Text>
                    </View>
                  </View>
                  <View style={styles.previewBody}>
                    <Text style={styles.cardTitle}>
                      {animalName.trim() || 'Animal Name'} · {species.trim() || 'Species'}
                    </Text>
                    <Text style={styles.meta}>
                      {area}, {locality} · {shelterName}
                    </Text>
                    <Text style={styles.notes}>
                      {notes.trim() || 'Vaccinated and ready for adoption.'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {tab === 'center' && (
            <View style={styles.stackCol}>
              <View style={[styles.card, pawveraTheme.shadow]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.sectionTitle}>{shelterName}</Text>
                    <Text style={styles.meta}>
                      Area: {area} · Locality: {locality}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.darkBtn} onPress={() => openMaps(mapsUrl)}>
                    <Text style={styles.btnText}>Open in Google Maps</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{staffCount}</Text>
                    <Text style={styles.statLabel}>Staff</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{volunteerCount}</Text>
                    <Text style={styles.statLabel}>Volunteers</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{shelterAdoptions.length}</Text>
                    <Text style={styles.statLabel}>Shelter Adoptions</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{vacancies.length}</Text>
                    <Text style={styles.statLabel}>Open Vacancies</Text>
                  </View>
                </View>
              </View>

              <View style={styles.section}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Published Shelter Adoptions</Text>
                  <TouchableOpacity onPress={() => switchTab('adopt')}>
                    <Text style={styles.seeAll}>+ Post adoption</Text>
                  </TouchableOpacity>
                </View>
                {shelterAdoptions.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No adoptions posted yet</Text>
                    <Text style={styles.meta}>Use the Post Adopt tab to list animals.</Text>
                  </View>
                ) : (
                  <ResponsiveGrid
                    items={shelterAdoptions}
                    keyExtractor={(item) => item.id}
                    columns={Math.min(columns, Math.max(1, shelterAdoptions.length))}
                    gap={gap}
                    cardWidth={cardWidth}
                    renderItem={(post) => (
                      <View style={[styles.previewCard, pawveraTheme.shadow, styles.equalCardNoPad]}>
                        <View style={styles.previewImgWrap}>
                          <Image
                            source={{ uri: post.imageUrl }}
                            style={styles.fillImg}
                            resizeMode="cover"
                          />
                          <View style={[styles.floatingPill, styles.badgeShelterBg]}>
                            <Text style={styles.badgeShelterFg}>Posted by Shelter</Text>
                          </View>
                        </View>
                        <View style={styles.previewBody}>
                          <Text style={styles.cardTitle}>
                            {post.animalName} · {post.species}
                          </Text>
                          <Text style={styles.meta}>
                            {post.area}, {post.locality} · {post.postedByName}
                          </Text>
                          <Text style={styles.notes} numberOfLines={2}>
                            {post.notes}
                          </Text>
                        </View>
                      </View>
                    )}
                  />
                )}
              </View>

              <View style={styles.section}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Open Vacancies</Text>
                  <TouchableOpacity onPress={() => switchTab('jobs')}>
                    <Text style={styles.seeAll}>+ Post vacancy</Text>
                  </TouchableOpacity>
                </View>
                {vacancies.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No open vacancies</Text>
                    <Text style={styles.meta}>
                      Post a volunteer or staff role from the Jobs tab.
                    </Text>
                  </View>
                ) : (
                  <ResponsiveGrid
                    items={vacancies}
                    keyExtractor={(item) => item.id}
                    columns={Math.min(columns, Math.max(1, vacancies.length))}
                    gap={gap}
                    cardWidth={cardWidth}
                    renderItem={(v) => (
                      <View style={[styles.card, pawveraTheme.shadow, styles.equalCard]}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.cardTitle}>{v.title}</Text>
                          <View style={styles.kindBadge}>
                            <Text style={styles.kindBadgeText}>{v.kind.toUpperCase()}</Text>
                          </View>
                        </View>
                        <Text style={styles.meta}>
                          {v.schedule} · {v.spotsOpen} {v.spotsOpen === 1 ? 'spot' : 'spots'} open
                        </Text>
                        <Text style={styles.notes}>{v.description}</Text>
                      </View>
                    )}
                  />
                )}
              </View>
            </View>
          )}
        </View>
        <AppFooter
          links={[
            { label: 'Rescues', onPress: () => switchTab('rescues') },
            { label: 'Staff', onPress: () => switchTab('staff') },
            { label: 'Jobs', onPress: () => switchTab('jobs') },
            { label: 'Post Adopt', onPress: () => switchTab('adopt') },
            { label: 'Shelter', onPress: () => switchTab('center') },
          ]}
        />
      </ScrollView>

      <Modal visible={Boolean(assignModalCase)} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, pawveraTheme.shadow]}>
            <View style={styles.modalHeader}>
              <Text style={styles.cardTitle}>Select Available Worker</Text>
              <TouchableOpacity onPress={() => setAssignModalCase(null)}>
                <Text style={styles.closeText}>Cancel</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalList}>
              {availableStaff.length === 0 ? (
                <Text style={styles.meta}>
                  No staff currently free. Mark a Rescuer, Vet, or Caretaker available in Staff tab.
                </Text>
              ) : (
                availableStaff.map((member) => (
                  <TouchableOpacity
                    key={member.id}
                    style={[styles.card, pawveraTheme.shadow]}
                    onPress={() => {
                      if (!assignModalCase) return;
                      onAssignStaff(assignModalCase.id, member);
                      setAssignModalCase(null);
                      showBanner('success', `Assigned ${member.name} to the rescue.`);
                    }}
                  >
                    <Text style={styles.cardTitle}>{member.name}</Text>
                    <Text style={styles.meta}>
                      Role: {member.role.toUpperCase()} · {member.phone}
                    </Text>
                    <Text style={styles.assignCta}>Tap to assign to rescue →</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: pawveraTheme.colors.cream },
  segmentWrap: { width: '100%', alignSelf: 'center', paddingTop: 12 },
  segmentRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  segBtn: {
    flex: 1,
    minWidth: 110,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: pawveraTheme.radius.pill,
    backgroundColor: pawveraTheme.colors.surface,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: pawveraTheme.colors.primaryDark,
    borderColor: pawveraTheme.colors.primaryDark,
  },
  segText: { fontSize: 12, fontWeight: '800', color: pawveraTheme.colors.textSecondary },
  segTextActive: { color: '#FFF' },
  scrollContent: { flexGrow: 1, justifyContent: 'space-between' },
  body: { width: '100%', alignSelf: 'center', paddingVertical: 14, gap: 14, paddingBottom: 20 },
  section: { gap: 12 },
  stackCol: { gap: 14 },
  splitGrid: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  splitLeft: { flex: 1, minWidth: 0 },
  splitRight: { flex: 1, minWidth: 0 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.2,
    color: pawveraTheme.colors.primaryDark,
  },
  countMeta: { fontSize: 12, fontWeight: '700', color: pawveraTheme.colors.textMuted },
  seeAll: { fontSize: 13, fontWeight: '800', color: pawveraTheme.colors.primary },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: pawveraTheme.radius.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bannerSuccess: {
    backgroundColor: pawveraTheme.colors.successSoft,
    borderColor: '#A8D8C5',
  },
  bannerError: {
    backgroundColor: pawveraTheme.colors.dangerSoft,
    borderColor: '#F2B8B5',
  },
  bannerText: { fontSize: 13, fontWeight: '700', flex: 1 },
  bannerTextSuccess: { color: pawveraTheme.colors.success },
  bannerTextError: { color: pawveraTheme.colors.danger },
  bannerClose: { fontSize: 14, fontWeight: '800', color: pawveraTheme.colors.textSecondary },
  card: {
    backgroundColor: pawveraTheme.colors.surface,
    borderRadius: pawveraTheme.radius.lg,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
  },
  emptyCard: {
    backgroundColor: pawveraTheme.colors.surface,
    borderRadius: pawveraTheme.radius.lg,
    padding: 24,
    gap: 4,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: pawveraTheme.colors.border,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: pawveraTheme.colors.primaryDark },
  equalCard: { flex: 1, height: '100%' },
  equalCardNoPad: { flex: 1, height: '100%' },
  formWidth: { width: '100%', maxWidth: 620 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '900', color: pawveraTheme.colors.primaryDark, flexShrink: 1 },
  rescueCard: { flex: 1, height: '100%', justifyContent: 'space-between', padding: 0, overflow: 'hidden', gap: 0 },
  rescueHorizontal: {
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: 0,
    overflow: 'hidden',
    gap: 0,
    minHeight: 240,
  },
  rescueImgWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 10,
    backgroundColor: pawveraTheme.colors.surfaceSubtle,
    overflow: 'hidden',
  },
  rescueImgSide: {
    position: 'relative',
    width: 340,
    minHeight: 240,
    backgroundColor: pawveraTheme.colors.surfaceSubtle,
    overflow: 'hidden',
  },
  fillImg: { width: '100%', height: '100%' },
  floatingPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: pawveraTheme.radius.pill,
  },
  rescueBody: {
    flex: 1,
    padding: 16,
    gap: 12,
    justifyContent: 'space-between',
  },
  rescueBodySide: {
    padding: 22,
  },
  rescueTopInfo: { gap: 5 },
  vehicleHint: {
    fontSize: 12,
    fontWeight: '700',
    color: pawveraTheme.colors.primaryDark,
  },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: pawveraTheme.radius.pill },
  pillText: { fontSize: 10, fontWeight: '900' },
  meta: { fontSize: 12, color: pawveraTheme.colors.textSecondary },
  address: { fontSize: 13, color: pawveraTheme.colors.primaryDark, fontWeight: '600' },
  fallbackNote: { fontSize: 11, color: '#B45309', fontWeight: '700' },
  notes: { fontSize: 13, lineHeight: 19, color: pawveraTheme.colors.text },
  actionRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 'auto' },
  actionRowCompact: { justifyContent: 'flex-start', flexWrap: 'wrap' },
  primaryBtnInline: {
    backgroundColor: pawveraTheme.colors.primary,
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  assignedBoxInline: {
    backgroundColor: pawveraTheme.colors.successSoft,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  darkBtn: {
    backgroundColor: pawveraTheme.colors.primaryDark,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: pawveraTheme.colors.primary,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 13,
    lineHeight: 16,
    ...(Platform.OS === 'web' ? ({ whiteSpace: 'nowrap' } as object) : null),
  },
  assignedBox: {
    flex: 1,
    backgroundColor: pawveraTheme.colors.successSoft,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assignedText: { color: pawveraTheme.colors.success, fontWeight: '800', fontSize: 12 },
  filterRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: pawveraTheme.radius.pill,
    backgroundColor: pawveraTheme.colors.surface,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
  },
  filterChipActive: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    borderColor: pawveraTheme.colors.primary,
  },
  filterText: { fontSize: 11, fontWeight: '800', color: pawveraTheme.colors.textSecondary },
  filterTextActive: { color: pawveraTheme.colors.primary },
  availBtn: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: pawveraTheme.radius.pill },
  availFree: { backgroundColor: pawveraTheme.colors.successSoft },
  availBusy: { backgroundColor: pawveraTheme.colors.warningSoft },
  availText: { fontSize: 11, fontWeight: '800', color: pawveraTheme.colors.primaryDark },
  fieldGroup: { gap: 5 },
  label: { fontSize: 12, fontWeight: '700', color: pawveraTheme.colors.primaryDark },
  twoCol: { flexDirection: 'row', gap: 10 },
  colFlex: { flex: 1, minWidth: 0 },
  spotsField: { width: 120 },
  input: {
    backgroundColor: pawveraTheme.colors.cream,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    borderRadius: pawveraTheme.radius.md,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
    color: pawveraTheme.colors.text,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  textArea: { minHeight: 78, textAlignVertical: 'top' },
  softBtn: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    paddingVertical: 11,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F6CCB2',
  },
  softBtnText: { color: pawveraTheme.colors.primary, fontWeight: '800', fontSize: 13 },
  previewCard: {
    backgroundColor: pawveraTheme.colors.surface,
    borderRadius: pawveraTheme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
  },
  previewImgWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 10,
    maxHeight: 320,
    backgroundColor: pawveraTheme.colors.surfaceSubtle,
    overflow: 'hidden',
  },
  previewBody: { padding: 16, gap: 5 },
  badgeShelterBg: { backgroundColor: 'rgba(255, 240, 230, 0.96)' },
  badgeShelterFg: { fontSize: 11, fontWeight: '800', color: pawveraTheme.colors.primary },
  kindBadge: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: pawveraTheme.radius.pill,
  },
  kindBadgeText: { fontSize: 10, fontWeight: '800', color: pawveraTheme.colors.primary },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  statBox: {
    flex: 1,
    minWidth: 120,
    backgroundColor: pawveraTheme.colors.cream,
    borderRadius: pawveraTheme.radius.md,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    padding: 12,
    gap: 2,
  },
  statValue: { fontSize: 22, fontWeight: '900', color: pawveraTheme.colors.primaryDark },
  statLabel: { fontSize: 11, fontWeight: '700', color: pawveraTheme.colors.textSecondary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(42, 24, 16, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '80%',
    backgroundColor: pawveraTheme.colors.cream,
    borderRadius: pawveraTheme.radius.xl,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    backgroundColor: pawveraTheme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: pawveraTheme.colors.border,
  },
  modalList: { padding: 16, gap: 10 },
  closeText: { fontSize: 14, fontWeight: '800', color: pawveraTheme.colors.primary },
  assignCta: { fontSize: 12, fontWeight: '800', color: pawveraTheme.colors.primary, marginTop: 4 },
});
