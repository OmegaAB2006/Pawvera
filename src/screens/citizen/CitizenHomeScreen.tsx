import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TextInput,
  TouchableOpacity,
  Linking,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { pawveraTheme } from '../../theme/pawvera';
import { AppHeader } from '../../components/AppHeader';
import { BottomTabBar } from '../../components/BottomTabBar';
import { AppFooter } from '../../components/AppFooter';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { StorySpotlight } from '../../components/StorySpotlight';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { getCurrentCoords, pickAnimalPhoto } from '../../../lib/mediaAndLocation';
import {
  analyzeInjurySilently,
  rankSheltersForCase,
} from '../../../lib/rescueRouting';
import {
  AccountRole,
  AdoptionPost,
  GeoCoords,
  JobVacancy,
  RescueCase,
  RescueCenter,
} from '../../types/app';

type CitizenTab = 'home' | 'adopt' | 'shelters' | 'post' | 'shifts' | 'profile';

type AdoptionGridEntry =
  | { id: string; kind: 'post'; post: AdoptionPost }
  | { id: string; kind: 'cta' };

interface Props {
  userName: string;
  role: AccountRole;
  adoptions: AdoptionPost[];
  centers: RescueCenter[];
  vacancies?: JobVacancy[];
  onLogout: () => void;
  onAddAdoption: (post: AdoptionPost) => void;
  onCreateRescueCase?: (rescueCase: RescueCase) => void;
}

export function CitizenHomeScreen({
  userName,
  role,
  adoptions = [],
  centers = [],
  vacancies = [],
  onLogout,
  onAddAdoption,
  onCreateRescueCase,
}: Props) {
  const {
    isDesktopWeb,
    columns,
    gap,
    horizontalPadding,
    contentMaxWidth,
    cardWidth,
  } = useResponsiveLayout();

  const [tab, setTab] = useState<CitizenTab>('home');
  const [composerMode, setComposerMode] = useState<'adopt' | 'rescue'>('adopt');

  const [animalName, setAnimalName] = useState('');
  const [species, setSpecies] = useState('Dog');
  const [area, setArea] = useState('South Bengaluru');
  const [locality, setLocality] = useState('Banashankari');
  const [notes, setNotes] = useState('');
  const [photoUri, setPhotoUri] = useState<string>(pawveraTheme.media.rescueDog);
  const [coords, setCoords] = useState<GeoCoords>({ latitude: 12.9255, longitude: 77.5468 });
  const [mapsUrl, setMapsUrl] = useState('https://www.google.com/maps/search/?api=1&query=12.9255,77.5468');
  const [submitting, setSubmitting] = useState(false);

  const openMaps = (url: string) => Linking.openURL(url).catch(() => {});

  const attachPhotoAndGps = async () => {
    const uri = await pickAnimalPhoto(false);
    if (uri) setPhotoUri(uri);
    const live = await getCurrentCoords();
    if (live) {
      setCoords(live);
      setMapsUrl(`https://www.google.com/maps/search/?api=1&query=${live.latitude},${live.longitude}`);
      Alert.alert('GPS Attached', 'Location ready for Google Maps.');
    }
  };

  const handleSubmit = async () => {
    if (composerMode === 'adopt') {
      if (!animalName.trim()) {
        Alert.alert('Name required', 'Enter the animal name or tag.');
        return;
      }
      onAddAdoption({
        id: `citizen-${Date.now()}`,
        animalName: animalName.trim(),
        species: species.trim() || 'Dog',
        area: area.trim() || 'Local Area',
        locality: locality.trim() || 'Nearby',
        notes: notes.trim() || 'Ready for adoption.',
        imageUrl: photoUri,
        source: 'citizen',
        postedByName: userName,
        mapsUrl,
      });
      setAnimalName('');
      setNotes('');
      setTab('adopt');
      Alert.alert('Published', 'Added to Adoption with "Posted by Citizen" badge.');
      return;
    }

    setSubmitting(true);
    try {
      const level = await analyzeInjurySilently({ imageBase64OrUrl: photoUri, notes });
      const { candidates, nearest } = rankSheltersForCase(coords, centers, level);
      const nearestNames =
        candidates.map((c) => c.center.name).join(', ') || 'Nearest Shelter';

      if (onCreateRescueCase && nearest) {
        onCreateRescueCase({
          id: `rc-${Date.now()}`,
          animalType: species.trim() || 'Stray Animal',
          area: area.trim() || 'Local Area',
          locality: locality.trim() || 'Nearby',
          addressSummary: `${locality.trim() || 'Nearby'}, ${area.trim() || 'Local Area'}`,
          notes: notes.trim() || 'Citizen rescue report.',
          imageUrl: photoUri,
          coords,
          injuryLevel: level,
          distanceKm: Number(nearest.distanceKm.toFixed(1)),
          withinPreferredRadius: nearest.withinPreferredRadius,
          targetCenterId: nearest.center.id,
          status: 'waiting',
          mapsUrl,
        });
      }

      setNotes('');
      setTab('shelters');
      Alert.alert(
        'Rescue Sent',
        `Routed to nearby shelters: ${nearestNames}. Dr. Aarav queue notified.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const homeAdoptionEntries = useMemo<AdoptionGridEntry[]>(() => {
    const entries: AdoptionGridEntry[] = adoptions
      .slice(0, columns)
      .map((post) => ({ id: post.id, kind: 'post', post }));

    if (columns >= 3 && entries.length === 2) {
      entries.push({ id: 'citizen-post-cta', kind: 'cta' });
    }
    return entries;
  }, [adoptions, columns]);

  const navItems: { key: CitizenTab; label: string; badge?: number }[] = [
    { key: 'home', label: 'Home' },
    { key: 'adopt', label: 'Adopt', badge: adoptions.length },
    { key: 'shelters', label: 'Shelters' },
    { key: 'post', label: 'Post' },
    { key: 'shifts', label: 'Foster/Vol', badge: vacancies.length },
    { key: 'profile', label: 'Profile' },
  ];

  const desktopRightSlot = (
    <View style={styles.desktopUserSlot}>
      <Text style={styles.desktopUserText} numberOfLines={1}>
        {userName} · {role.toUpperCase()}
      </Text>
      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout} activeOpacity={0.8}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );

  const renderAdoptionCard = (post: AdoptionPost, showNotes = true) => (
    <View style={[styles.card, pawveraTheme.shadow]}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: post.imageUrl }} style={styles.cardImg} resizeMode="cover" />
        <View
          style={[
            styles.imageBadge,
            post.source === 'shelter' ? styles.badgeShelter : styles.badgeCitizen,
          ]}
        >
          <Text
            style={[
              styles.imageBadgeText,
              post.source === 'shelter' ? styles.badgeShelterText : styles.badgeCitizenText,
            ]}
          >
            {post.source === 'shelter' ? 'Posted by Shelter' : 'Posted by Citizen'}
          </Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTextGroup}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {post.animalName} · {post.species}
          </Text>
          <Text style={styles.meta}>
            {post.area}, {post.locality} · {post.postedByName}
          </Text>
          {showNotes ? (
            <Text style={styles.notes} numberOfLines={3}>
              {post.notes}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          style={styles.darkBtn}
          onPress={() => openMaps(post.mapsUrl)}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>Open in Google Maps</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPostCtaCard = () => (
    <View style={styles.ctaCard}>
      <View style={styles.ctaTopGroup}>
        <View style={styles.ctaBadge}>
          <Text style={styles.ctaBadgeText}>COMMUNITY</Text>
        </View>
        <Text style={styles.ctaTitle}>Know an animal looking for a home?</Text>
        <Text style={styles.ctaSubtitle}>
          Share an adoption listing or report an injured animal for nearby shelter rescue.
        </Text>
        <View style={styles.ctaList}>
          <Text style={styles.ctaListItem}>• Add a photo & vaccination notes</Text>
          <Text style={styles.ctaListItem}>• Pin exact Google Maps location</Text>
          <Text style={styles.ctaListItem}>• Notify nearby verified shelters</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.ctaBtn}
        onPress={() => {
          setComposerMode('adopt');
          setTab('post');
        }}
        activeOpacity={0.85}
      >
        <Text style={styles.ctaBtnText}>Post an Adoption</Text>
      </TouchableOpacity>
    </View>
  );

  const renderCenterCard = (c: RescueCenter) => (
    <View style={[styles.card, pawveraTheme.shadow]}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: c.imageUrl }} style={styles.cardImg} resizeMode="cover" />
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTextGroup}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {c.name}
          </Text>
          <Text style={styles.meta}>
            Area: {c.area} · Locality: {c.locality}
          </Text>
          <Text style={styles.meta}>Phone: {c.phone}</Text>
        </View>
        <TouchableOpacity
          style={styles.darkBtn}
          onPress={() => openMaps(c.mapsUrl)}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>Open in Google Maps</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderVacancyCard = (v: JobVacancy) => (
    <View style={[styles.formCard, pawveraTheme.shadow, styles.vacancyCard]}>
      <View style={styles.vacancyTop}>
        <Text style={styles.cardTitle}>{v.title}</Text>
        <View style={styles.kindBadge}>
          <Text style={styles.kindBadgeText}>{v.kind.toUpperCase()}</Text>
        </View>
      </View>
      <Text style={styles.meta}>
        {v.shelterName} · {v.area}, {v.locality}
      </Text>
      <Text style={styles.meta}>
        Schedule: {v.schedule} · {v.spotsOpen} {v.spotsOpen === 1 ? 'spot' : 'spots'} open
      </Text>
      <Text style={styles.notes}>{v.description}</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      {isDesktopWeb ? (
        <BottomTabBar<CitizenTab>
          activeKey={tab}
          homeKey="home"
          items={navItems}
          onChange={setTab}
          rightSlot={desktopRightSlot}
        />
      ) : (
        <AppHeader
          title={pawveraTheme.brandName}
          subtitle={`${userName} · ${role.toUpperCase()}`}
          rightLabel="Logout"
          onRightPress={onLogout}
        />
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.body,
            {
              maxWidth: contentMaxWidth,
              paddingHorizontal: horizontalPadding,
              paddingTop: isDesktopWeb ? 14 : 12,
              paddingBottom: 16,
              gap: isDesktopWeb ? 20 : 16,
            },
          ]}
        >
          {tab === 'home' && (
            <>
              <StorySpotlight active={tab === 'home'} />

              <View style={styles.section}>
                <View style={styles.rowHeader}>
                  <Text style={styles.sectionTitle}>Adoption Animals</Text>
                  <TouchableOpacity onPress={() => setTab('adopt')} hitSlop={8}>
                    <Text style={styles.seeAll}>See all →</Text>
                  </TouchableOpacity>
                </View>
                <ResponsiveGrid
                  items={homeAdoptionEntries}
                  keyExtractor={(item) => item.id}
                  columns={Math.min(columns, Math.max(1, homeAdoptionEntries.length))}
                  gap={gap}
                  cardWidth={cardWidth}
                  renderItem={(entry) =>
                    entry.kind === 'cta'
                      ? renderPostCtaCard()
                      : renderAdoptionCard(entry.post, false)
                  }
                />
              </View>

              <View style={styles.section}>
                <View style={styles.rowHeader}>
                  <Text style={styles.sectionTitle}>Rescue Centers</Text>
                  <TouchableOpacity onPress={() => setTab('shelters')} hitSlop={8}>
                    <Text style={styles.seeAll}>See all →</Text>
                  </TouchableOpacity>
                </View>
                <ResponsiveGrid
                  items={centers.slice(0, columns)}
                  keyExtractor={(item) => item.id}
                  columns={columns}
                  gap={gap}
                  cardWidth={cardWidth}
                  renderItem={renderCenterCard}
                />
              </View>

              {vacancies.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.rowHeader}>
                    <Text style={styles.sectionTitle}>Volunteer & Job Openings</Text>
                    <TouchableOpacity onPress={() => setTab('shifts')} hitSlop={8}>
                      <Text style={styles.seeAll}>See all →</Text>
                    </TouchableOpacity>
                  </View>
                  <ResponsiveGrid
                    items={vacancies.slice(0, columns)}
                    keyExtractor={(item) => item.id}
                    columns={Math.min(columns, Math.max(1, vacancies.slice(0, columns).length))}
                    gap={gap}
                    cardWidth={cardWidth}
                    renderItem={renderVacancyCard}
                  />
                </View>
              ) : null}
            </>
          )}

          {tab === 'adopt' && (
            <View style={styles.section}>
              <View style={styles.rowHeader}>
                <Text style={styles.sectionTitle}>Animals Ready for Adoption</Text>
                <Text style={styles.countMeta}>
                  {adoptions.length} {adoptions.length === 1 ? 'listing' : 'listings'}
                </Text>
              </View>
              <ResponsiveGrid
                items={adoptions}
                keyExtractor={(item) => item.id}
                columns={Math.min(columns, Math.max(1, adoptions.length))}
                gap={gap}
                cardWidth={cardWidth}
                renderItem={(post) => renderAdoptionCard(post, true)}
              />
            </View>
          )}

          {tab === 'shelters' && (
            <View style={styles.section}>
              <View style={styles.rowHeader}>
                <Text style={styles.sectionTitle}>Verified Rescue Centers</Text>
                <Text style={styles.countMeta}>
                  {centers.length} {centers.length === 1 ? 'center' : 'centers'}
                </Text>
              </View>
              <ResponsiveGrid
                items={centers}
                keyExtractor={(item) => item.id}
                columns={columns}
                gap={gap}
                cardWidth={cardWidth}
                renderItem={renderCenterCard}
              />
            </View>
          )}

          {tab === 'post' && (
            <View style={styles.centeredPane}>
              <View style={[styles.formCard, pawveraTheme.shadow]}>
                <Text style={styles.sectionTitle}>
                  {composerMode === 'adopt' ? 'Post an Adoption Listing' : 'Report a Rescue'}
                </Text>
                <View style={styles.modeRow}>
                  <TouchableOpacity
                    style={[styles.modePill, composerMode === 'adopt' && styles.modePillActive]}
                    onPress={() => setComposerMode('adopt')}
                  >
                    <Text style={[styles.modeText, composerMode === 'adopt' && styles.modeTextActive]}>
                      Post Adoption
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modePill, composerMode === 'rescue' && styles.modePillActive]}
                    onPress={() => setComposerMode('rescue')}
                  >
                    <Text style={[styles.modeText, composerMode === 'rescue' && styles.modeTextActive]}>
                      Report Rescue
                    </Text>
                  </TouchableOpacity>
                </View>

                {composerMode === 'adopt' ? (
                  <>
                    <TextInput
                      value={animalName}
                      onChangeText={setAnimalName}
                      placeholder="Animal name"
                      placeholderTextColor={pawveraTheme.colors.textMuted}
                      style={styles.input}
                    />
                    <TextInput
                      value={species}
                      onChangeText={setSpecies}
                      placeholder="Species (Dog, Cat)"
                      placeholderTextColor={pawveraTheme.colors.textMuted}
                      style={styles.input}
                    />
                    <View style={styles.twoCol}>
                      <TextInput
                        value={area}
                        onChangeText={setArea}
                        placeholder="Area"
                        placeholderTextColor={pawveraTheme.colors.textMuted}
                        style={[styles.input, styles.colFlex]}
                      />
                      <TextInput
                        value={locality}
                        onChangeText={setLocality}
                        placeholder="Locality"
                        placeholderTextColor={pawveraTheme.colors.textMuted}
                        style={[styles.input, styles.colFlex]}
                      />
                    </View>
                  </>
                ) : null}

                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder={
                    composerMode === 'adopt'
                      ? 'Temperament & vaccination details'
                      : 'Describe what you see near the animal'
                  }
                  placeholderTextColor={pawveraTheme.colors.textMuted}
                  multiline
                  style={[styles.input, styles.textArea]}
                />

                <TouchableOpacity style={styles.softBtn} onPress={attachPhotoAndGps}>
                  <Text style={styles.softBtnText}>Pick Photo & Attach GPS</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.darkBtn} onPress={() => openMaps(mapsUrl)}>
                  <Text style={styles.btnText}>Preview in Google Maps</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleSubmit}
                  disabled={submitting}
                >
                  <Text style={styles.btnText}>
                    {submitting
                      ? 'Routing to Nearest Shelter...'
                      : composerMode === 'adopt'
                      ? 'Publish (Posted by Citizen)'
                      : 'Submit Rescue Request'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {tab === 'shifts' && (
            <View style={styles.section}>
              <View style={styles.rowHeader}>
                <Text style={styles.sectionTitle}>Foster, Volunteer & Shelter Openings</Text>
                <Text style={styles.countMeta}>
                  {vacancies.length} {vacancies.length === 1 ? 'opening' : 'openings'}
                </Text>
              </View>
              {vacancies.length > 0 ? (
                <ResponsiveGrid
                  items={vacancies}
                  keyExtractor={(item) => item.id}
                  columns={Math.min(columns, Math.max(1, vacancies.length))}
                  gap={gap}
                  cardWidth={cardWidth}
                  renderItem={renderVacancyCard}
                />
              ) : (
                <View style={[styles.formCard, pawveraTheme.shadow]}>
                  <Text style={styles.cardTitle}>Community Opportunities</Text>
                  <Text style={styles.meta}>
                    Weekend feeding run · Sat 07:30 AM · Open to volunteers
                  </Text>
                  <Text style={styles.meta}>Quiet foster crate · 14 days · Recovering puppy</Text>
                  <Text style={styles.meta}>
                    New volunteer and job openings posted by shelters will appear here automatically.
                  </Text>
                </View>
              )}
            </View>
          )}

          {tab === 'profile' && (
            <View style={styles.centeredPane}>
              <View style={[styles.formCard, pawveraTheme.shadow]}>
                <Text style={styles.cardTitle}>{userName}</Text>
                <Text style={styles.meta}>Active Role: {role.toUpperCase()}</Text>
                <TouchableOpacity style={styles.darkBtn} onPress={onLogout}>
                  <Text style={styles.btnText}>Sign Out</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
        <AppFooter
          links={[
            { label: 'Home', onPress: () => setTab('home') },
            { label: 'Adopt', onPress: () => setTab('adopt') },
            { label: 'Shelters', onPress: () => setTab('shelters') },
            { label: 'Post', onPress: () => setTab('post') },
            { label: 'Foster/Vol', onPress: () => setTab('shifts') },
            { label: 'Profile', onPress: () => setTab('profile') },
          ]}
        />
      </ScrollView>

      {!isDesktopWeb && (
        <BottomTabBar<CitizenTab> activeKey={tab} onChange={setTab} items={navItems} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: pawveraTheme.colors.cream },
  desktopUserSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  desktopUserText: {
    fontSize: 12,
    fontWeight: '700',
    color: pawveraTheme.colors.textSecondary,
    maxWidth: 160,
  },
  logoutBtn: {
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderRadius: pawveraTheme.radius.pill,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    backgroundColor: pawveraTheme.colors.surface,
  },
  logoutText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: pawveraTheme.colors.primaryDark,
  },
  scrollContent: { flexGrow: 1, justifyContent: 'space-between' },
  body: { width: '100%', alignSelf: 'center', gap: 16 },
  section: { width: '100%', gap: 12 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: pawveraTheme.colors.primaryDark,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '800',
    color: pawveraTheme.colors.primary,
  },
  countMeta: { fontSize: 13, fontWeight: '700', color: pawveraTheme.colors.textMuted },
  centeredPane: { width: '100%', maxWidth: 620, alignSelf: 'center' },
  card: {
    width: '100%',
    flex: 1,
    backgroundColor: pawveraTheme.colors.surface,
    borderRadius: pawveraTheme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
  },
  formCard: {
    backgroundColor: pawveraTheme.colors.surface,
    borderRadius: pawveraTheme.radius.lg,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    padding: 20,
    gap: 12,
  },
  imageWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    maxHeight: 270,
    backgroundColor: pawveraTheme.colors.surfaceSubtle,
    overflow: 'hidden',
  },
  cardImg: { width: '100%', height: '100%' },
  imageBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: pawveraTheme.radius.pill,
  },
  badgeShelter: { backgroundColor: 'rgba(255, 240, 230, 0.96)' },
  badgeCitizen: { backgroundColor: 'rgba(231, 245, 239, 0.96)' },
  imageBadgeText: { fontSize: 11, fontWeight: '800' },
  badgeShelterText: { color: pawveraTheme.colors.primary },
  badgeCitizenText: { color: pawveraTheme.colors.success },
  cardBody: { flex: 1, padding: 14, gap: 10, justifyContent: 'space-between' },
  cardTextGroup: { gap: 5 },
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: pawveraTheme.colors.primaryDark,
  },
  ctaCard: {
    width: '100%',
    flex: 1,
    backgroundColor: pawveraTheme.colors.primarySoft,
    borderRadius: pawveraTheme.radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#E9B99B',
    padding: 22,
    justifyContent: 'space-between',
    gap: 16,
  },
  ctaTopGroup: {
    alignItems: 'flex-start',
    gap: 10,
  },
  ctaBadge: {
    backgroundColor: pawveraTheme.colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: pawveraTheme.radius.pill,
  },
  ctaBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: pawveraTheme.colors.primary,
  },
  ctaTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    color: pawveraTheme.colors.primaryDark,
  },
  ctaSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: pawveraTheme.colors.textSecondary,
  },
  ctaList: {
    gap: 6,
    marginTop: 6,
  },
  ctaListItem: {
    fontSize: 13,
    fontWeight: '600',
    color: pawveraTheme.colors.primaryDark,
  },
  ctaBtn: {
    width: '100%',
    backgroundColor: pawveraTheme.colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
  },
  ctaBtnText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 13,
  },
  vacancyCard: { flex: 1, height: '100%' },
  vacancyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  kindBadge: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: pawveraTheme.radius.pill,
  },
  kindBadgeText: { fontSize: 10, fontWeight: '800', color: pawveraTheme.colors.primary },
  meta: { fontSize: 12, color: pawveraTheme.colors.textSecondary },
  notes: { fontSize: 13, lineHeight: 19, color: pawveraTheme.colors.text },
  modeRow: { flexDirection: 'row', gap: 8 },
  modePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: pawveraTheme.radius.md,
    backgroundColor: pawveraTheme.colors.cream,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
  },
  modePillActive: {
    backgroundColor: pawveraTheme.colors.primaryDark,
    borderColor: pawveraTheme.colors.primaryDark,
  },
  modeText: { fontSize: 12, fontWeight: '800', color: pawveraTheme.colors.text },
  modeTextActive: { color: '#FFF' },
  twoCol: { flexDirection: 'row', gap: 10 },
  colFlex: { flex: 1, minWidth: 0 },
  input: {
    backgroundColor: pawveraTheme.colors.cream,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    borderRadius: pawveraTheme.radius.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: pawveraTheme.colors.text,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  softBtn: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    paddingVertical: 12,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
  },
  softBtnText: { color: pawveraTheme.colors.primary, fontWeight: '800', fontSize: 13 },
  darkBtn: {
    marginTop: 'auto',
    backgroundColor: pawveraTheme.colors.primaryDark,
    paddingVertical: 11,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
  },
  primaryBtn: {
    backgroundColor: pawveraTheme.colors.primary,
    paddingVertical: 13,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
  },
  btnText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
});
