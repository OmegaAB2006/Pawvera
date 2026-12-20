import React, { useMemo, useState } from 'react';
import {
  Platform,
  View,
  Text,
  ScrollView,
  Image,
  TextInput,
  TouchableOpacity,
  Linking,
  StyleSheet,
} from 'react-native';
import { pawveraTheme } from '../theme/pawvera';
import { BottomTabBar } from '../components/BottomTabBar';
import { AppFooter } from '../components/AppFooter';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { DYNAMIC_STORIES, StorySpotlight } from '../components/StorySpotlight';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { AdoptionPost, JobVacancy, RescueCenter } from '../types/app';

export type PublicTab = 'home' | 'adopt' | 'shelters';

interface Props {
  adoptions: AdoptionPost[];
  centers: RescueCenter[];
  vacancies?: JobVacancy[];
  onOpenLogin: () => void;
  onOpenSignup: () => void;
  onPromptAuthForPost: () => void;
}

type AdoptionGridEntry =
  | { id: string; kind: 'post'; post: AdoptionPost }
  | { id: string; kind: 'cta' };

export function LandingHomeScreen({
  adoptions = [],
  centers = [],
  vacancies = [],
  onOpenLogin,
  onOpenSignup,
  onPromptAuthForPost,
}: Props) {
  const [tab, setTab] = useState<PublicTab>('home');
  const [query, setQuery] = useState('');
  const {
    isDesktopWeb,
    columns,
    gap,
    horizontalPadding,
    contentMaxWidth,
    cardWidth,
  } = useResponsiveLayout();

  const normalizedQuery = query.trim().toLowerCase();

  const filteredStories = useMemo(() => {
    if (!normalizedQuery) return DYNAMIC_STORIES;
    return DYNAMIC_STORIES.filter(
      (s) =>
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.tag.toLowerCase().includes(normalizedQuery) ||
        s.quote.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredAdoptions = useMemo(() => {
    if (!normalizedQuery) return adoptions;
    return adoptions.filter(
      (a) =>
        a.animalName.toLowerCase().includes(normalizedQuery) ||
        a.species.toLowerCase().includes(normalizedQuery) ||
        a.area.toLowerCase().includes(normalizedQuery) ||
        a.locality.toLowerCase().includes(normalizedQuery) ||
        a.postedByName.toLowerCase().includes(normalizedQuery) ||
        a.notes.toLowerCase().includes(normalizedQuery)
    );
  }, [adoptions, normalizedQuery]);

  const filteredCenters = useMemo(() => {
    if (!normalizedQuery) return centers;
    return centers.filter(
      (c) =>
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.area.toLowerCase().includes(normalizedQuery) ||
        c.locality.toLowerCase().includes(normalizedQuery) ||
        (c.description?.toLowerCase().includes(normalizedQuery) ?? false)
    );
  }, [centers, normalizedQuery]);

  const openMaps = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  const navItems = [
    { key: 'home' as const, label: 'Home' },
    { key: 'adopt' as const, label: 'Adopt', badge: adoptions.length },
    { key: 'shelters' as const, label: 'Shelters' },
    { key: 'post' as const, label: 'Post' },
  ];

  // Keep Home sections aligned to a consistent column count so rows line up cleanly.
  const homeAdoptionEntries = useMemo<AdoptionGridEntry[]>(() => {
    const entries: AdoptionGridEntry[] = filteredAdoptions
      .slice(0, columns)
      .map((post) => ({ id: post.id, kind: 'post', post }));

    if (!normalizedQuery && columns >= 3 && entries.length === 2) {
      entries.push({ id: 'adoption-post-cta', kind: 'cta' });
    }
    return entries;
  }, [filteredAdoptions, columns, normalizedQuery]);

  const adoptionGridColumns =
    tab === 'home'
      ? Math.min(columns, Math.max(1, homeAdoptionEntries.length))
      : Math.min(columns, Math.max(1, filteredAdoptions.length));

  const renderAdoptionCard = (post: AdoptionPost, showNotes = false) => (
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
            {post.source === 'shelter' ? 'Shelter' : 'Citizen'}
          </Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTextGroup}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {post.animalName} · {post.species}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {post.area}, {post.locality}
          </Text>
          <Text style={styles.metaMuted} numberOfLines={1}>
            Posted by {post.postedByName}
          </Text>
          {showNotes ? (
            <Text style={styles.summary} numberOfLines={3}>
              {post.notes}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          style={styles.mapBtn}
          onPress={() => openMaps(post.mapsUrl)}
          activeOpacity={0.85}
        >
          <Text style={styles.mapBtnText}>Open in Google Maps</Text>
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
          Sign up to post an adoption listing or report an injured animal for nearby shelter rescue.
        </Text>
        <View style={styles.ctaList}>
          <Text style={styles.ctaListItem}>• Add a photo & vaccination notes</Text>
          <Text style={styles.ctaListItem}>• Pin exact Google Maps location</Text>
          <Text style={styles.ctaListItem}>• Notify nearby verified shelters</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.ctaBtn}
        onPress={onPromptAuthForPost}
        activeOpacity={0.85}
      >
        <Text style={styles.ctaBtnText}>Post an Adoption</Text>
      </TouchableOpacity>
    </View>
  );

  const renderCenterCard = (c: RescueCenter, detailed = false) => (
    <View style={[styles.card, pawveraTheme.shadow]}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: c.imageUrl }} style={styles.cardImg} resizeMode="cover" />
        {c.certification ? (
          <View style={[styles.imageBadge, styles.badgeVerified]}>
            <Text style={[styles.imageBadgeText, styles.badgeVerifiedText]}>Verified</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTextGroup}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {c.name}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {c.area} · {c.locality}
          </Text>
          {detailed ? (
            <>
              <Text style={styles.metaMuted} numberOfLines={1}>
                Contact: {c.phone}
              </Text>
              {c.certification ? (
                <Text style={styles.cert} numberOfLines={1}>
                  Cert: {c.certification}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.metaMuted} numberOfLines={1}>
              {c.staffCount} staff · {c.volunteerCount} volunteers
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.mapBtn}
          onPress={() => openMaps(c.mapsUrl)}
          activeOpacity={0.85}
        >
          <Text style={styles.mapBtnText}>Open in Google Maps</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const authActions = (
    <View style={styles.authBtns}>
      <TouchableOpacity style={styles.loginBtn} onPress={onOpenLogin} activeOpacity={0.8}>
        <Text style={styles.loginText}>Sign In</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.signupBtn} onPress={onOpenSignup} activeOpacity={0.85}>
        <Text style={styles.signupText}>Sign Up</Text>
      </TouchableOpacity>
    </View>
  );

  const handleNavChange = (next: PublicTab | 'post') => {
    if (next === 'post') onPromptAuthForPost();
    else setTab(next);
  };

  const headerSearch = (
    <View style={styles.headerSearchBox}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search shelters, pets..."
        placeholderTextColor={pawveraTheme.colors.textMuted}
        style={styles.headerSearchInput}
      />
      {query ? (
        <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
          <Text style={styles.clearText}>✕</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const emptyState = (message: string) => (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyText}>{message}</Text>
      {normalizedQuery ? (
        <TouchableOpacity onPress={() => setQuery('')} style={styles.emptyBtn}>
          <Text style={styles.emptyBtnText}>Clear search</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      {isDesktopWeb ? (
        <BottomTabBar<PublicTab | 'post'>
          activeKey={tab}
          homeKey="home"
          items={navItems}
          onChange={handleNavChange}
          searchSlot={headerSearch}
          rightSlot={authActions}
        />
      ) : (
        <View style={styles.mobileHeaderWrap}>
          <View style={styles.mobileHeader}>
            <TouchableOpacity onPress={() => setTab('home')} activeOpacity={0.8}>
              <Text style={styles.brand}>{pawveraTheme.brandName}</Text>
            </TouchableOpacity>
            {authActions}
          </View>
          <View style={styles.mobileSearchRow}>{headerSearch}</View>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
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
            <StorySpotlight
              stories={filteredStories}
              active={tab === 'home'}
              emptyFallback={emptyState('No stories match your search.')}
            />

            <View style={styles.section}>
              <View style={styles.rowHeader}>
                <Text style={styles.sectionTitle}>Adoption Animals</Text>
                <TouchableOpacity onPress={() => setTab('adopt')} hitSlop={8}>
                  <Text style={styles.seeAll}>See all →</Text>
                </TouchableOpacity>
              </View>
              {homeAdoptionEntries.length === 0 ? (
                emptyState('No adoption listings match your search.')
              ) : (
                <ResponsiveGrid
                  items={homeAdoptionEntries}
                  keyExtractor={(item) => item.id}
                  columns={adoptionGridColumns}
                  gap={gap}
                  cardWidth={cardWidth}
                  renderItem={(entry) =>
                    entry.kind === 'cta'
                      ? renderPostCtaCard()
                      : renderAdoptionCard(entry.post, false)
                  }
                />
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.rowHeader}>
                <Text style={styles.sectionTitle}>Rescue Centers</Text>
                <TouchableOpacity onPress={() => setTab('shelters')} hitSlop={8}>
                  <Text style={styles.seeAll}>See all →</Text>
                </TouchableOpacity>
              </View>
              {filteredCenters.length === 0 ? (
                emptyState('No rescue centers match your search.')
              ) : (
                <ResponsiveGrid
                  items={filteredCenters.slice(0, columns)}
                  keyExtractor={(item) => item.id}
                  columns={columns}
                  gap={gap}
                  cardWidth={cardWidth}
                  renderItem={(center) => renderCenterCard(center, false)}
                />
              )}
            </View>
          </>
        )}

        {tab === 'adopt' && (
          <View style={styles.section}>
            <View style={styles.rowHeader}>
              <Text style={styles.sectionTitle}>Animals Ready for Adoption</Text>
              <Text style={styles.countMeta}>
                {filteredAdoptions.length} {filteredAdoptions.length === 1 ? 'listing' : 'listings'}
              </Text>
            </View>
            {filteredAdoptions.length === 0 ? (
              emptyState('No adoption listings match your search.')
            ) : (
              <ResponsiveGrid
                items={filteredAdoptions}
                keyExtractor={(item) => item.id}
                columns={Math.min(columns, Math.max(1, filteredAdoptions.length))}
                gap={gap}
                cardWidth={cardWidth}
                renderItem={(post) => renderAdoptionCard(post, true)}
              />
            )}
          </View>
        )}

        {tab === 'shelters' && (
          <>
            <View style={styles.section}>
              <View style={styles.rowHeader}>
                <Text style={styles.sectionTitle}>Verified Rescue Centers</Text>
                <Text style={styles.countMeta}>
                  {filteredCenters.length} {filteredCenters.length === 1 ? 'center' : 'centers'}
                </Text>
              </View>
              {filteredCenters.length === 0 ? (
                emptyState('No rescue centers match your search.')
              ) : (
                <ResponsiveGrid
                  items={filteredCenters}
                  keyExtractor={(item) => item.id}
                  columns={columns}
                  gap={gap}
                  cardWidth={cardWidth}
                  renderItem={(center) => renderCenterCard(center, true)}
                />
              )}
            </View>

            {vacancies.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.rowHeader}>
                  <Text style={styles.sectionTitle}>Volunteer & Job Openings</Text>
                  <Text style={styles.countMeta}>
                    {vacancies.length} {vacancies.length === 1 ? 'opening' : 'openings'}
                  </Text>
                </View>
                <ResponsiveGrid
                  items={vacancies}
                  keyExtractor={(item) => item.id}
                  columns={Math.min(columns, Math.max(1, vacancies.length))}
                  gap={gap}
                  cardWidth={cardWidth}
                  renderItem={(v) => (
                    <View style={[styles.card, pawveraTheme.shadow]}>
                      <View style={styles.cardBody}>
                        <View style={styles.cardTextGroup}>
                          <Text style={styles.era}>{v.kind.toUpperCase()}</Text>
                          <Text style={styles.cardTitle}>{v.title}</Text>
                          <Text style={styles.meta}>
                            {v.shelterName} · {v.area}, {v.locality}
                          </Text>
                          <Text style={styles.metaMuted}>
                            {v.schedule} · {v.spotsOpen} {v.spotsOpen === 1 ? 'spot' : 'spots'} open
                          </Text>
                          <Text style={styles.summary}>{v.description}</Text>
                        </View>
                        <TouchableOpacity
                          style={styles.mapBtn}
                          onPress={onOpenSignup}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.mapBtnText}>Sign Up to Apply</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                />
              </View>
            ) : null}
          </>
        )}
        </View>
        <AppFooter
          links={[
            { label: 'Home', onPress: () => setTab('home') },
            { label: 'Adopt', onPress: () => setTab('adopt') },
            { label: 'Shelters', onPress: () => setTab('shelters') },
            { label: 'Post', onPress: onPromptAuthForPost },
          ]}
          onSignIn={onOpenLogin}
          onSignUp={onOpenSignup}
        />
      </ScrollView>

      {!isDesktopWeb && (
        <BottomTabBar<PublicTab | 'post'>
          activeKey={tab}
          homeKey="home"
          items={navItems}
          onChange={handleNavChange}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: pawveraTheme.colors.cream },
  mobileHeaderWrap: {
    backgroundColor: pawveraTheme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: pawveraTheme.colors.border,
  },
  mobileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  mobileSearchRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: pawveraTheme.colors.cream,
    borderRadius: pawveraTheme.radius.pill,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    paddingHorizontal: 14,
    height: 38,
    gap: 8,
  },
  headerSearchInput: {
    flex: 1,
    height: '100%',
    fontSize: 13,
    lineHeight: 18,
    color: pawveraTheme.colors.text,
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  clearText: {
    fontSize: 12,
    fontWeight: '800',
    color: pawveraTheme.colors.textSecondary,
  },
  brand: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: pawveraTheme.colors.primaryDark,
  },
  authBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  loginBtn: {
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 15,
    borderRadius: pawveraTheme.radius.pill,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    backgroundColor: pawveraTheme.colors.surface,
  },
  loginText: { fontWeight: '700', color: pawveraTheme.colors.primaryDark, fontSize: 13, lineHeight: 16 },
  signupBtn: {
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderRadius: pawveraTheme.radius.pill,
    backgroundColor: pawveraTheme.colors.primary,
  },
  signupText: { fontWeight: '800', color: '#FFF', fontSize: 13, lineHeight: 16 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  body: {
    width: '100%',
    alignSelf: 'center',
  },
  section: {
    gap: 12,
    width: '100%',
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: pawveraTheme.colors.primaryDark,
  },
  countMeta: {
    fontSize: 13,
    fontWeight: '700',
    color: pawveraTheme.colors.textMuted,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '800',
    color: pawveraTheme.colors.primary,
  },
  storyShowcase: {
    width: '100%',
    backgroundColor: pawveraTheme.colors.surface,
    borderRadius: pawveraTheme.radius.xl,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    overflow: 'hidden',
  },
  storyShowcaseRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 460,
  },
  storyShowcaseCol: {
    flexDirection: 'column',
  },
  storyArchOuterDesktop: {
    width: '44%',
    minWidth: 320,
    maxWidth: 680,
    backgroundColor: pawveraTheme.colors.primarySoft,
    borderTopRightRadius: 999,
    borderBottomRightRadius: 999,
    paddingRight: 20,
    overflow: 'hidden',
  },
  storyArchMaskDesktop: {
    width: '100%',
    height: '100%',
    borderTopRightRadius: 999,
    borderBottomRightRadius: 999,
    overflow: 'hidden',
    backgroundColor: pawveraTheme.colors.surfaceSubtle,
  },
  storyArchOuterMobile: {
    width: '100%',
    height: 280,
    backgroundColor: pawveraTheme.colors.primarySoft,
    borderBottomLeftRadius: 999,
    borderBottomRightRadius: 999,
    paddingBottom: 12,
    overflow: 'hidden',
  },
  storyArchMaskMobile: {
    width: '100%',
    height: '100%',
    borderBottomLeftRadius: 999,
    borderBottomRightRadius: 999,
    overflow: 'hidden',
    backgroundColor: pawveraTheme.colors.surfaceSubtle,
  },
  storyArchImg: {
    width: '100%',
    height: '100%',
  },
  storyBody: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 20,
  },
  storyBodyDesktop: {
    paddingHorizontal: 56,
    paddingVertical: 38,
  },
  storyBodyMobile: {
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  storyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  storyTagPill: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: pawveraTheme.radius.pill,
  },
  storyTagText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    color: pawveraTheme.colors.primary,
  },
  storyCounter: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: pawveraTheme.colors.textMuted,
  },
  storyCenterBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    maxWidth: 700,
    alignSelf: 'center',
  },
  storyQuoteMark: {
    fontSize: 64,
    lineHeight: 46,
    fontWeight: '900',
    color: pawveraTheme.colors.primary,
    marginBottom: -4,
  },
  storyQuoteLarge: {
    fontSize: 32,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -0.5,
    fontStyle: 'italic',
    textAlign: 'center',
    color: pawveraTheme.colors.primaryDark,
  },
  storyQuoteLargeMobile: {
    fontSize: 21,
    lineHeight: 30,
  },
  storyTitleSub: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
    color: pawveraTheme.colors.textSecondary,
    marginTop: 4,
    maxWidth: 560,
  },
  storyControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 16,
    paddingTop: 4,
  },
  storySelectorPills: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  storySelectorPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: pawveraTheme.radius.pill,
    backgroundColor: pawveraTheme.colors.cream,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
  },
  storySelectorPillActive: {
    backgroundColor: pawveraTheme.colors.primaryDark,
    borderColor: pawveraTheme.colors.primaryDark,
  },
  storySelectorText: {
    fontSize: 12,
    fontWeight: '700',
    color: pawveraTheme.colors.textSecondary,
  },
  storySelectorTextActive: {
    color: '#FFF',
    fontWeight: '800',
  },
  storyArrows: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  storyArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: pawveraTheme.colors.cream,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyArrowText: {
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '700',
    color: pawveraTheme.colors.primaryDark,
  },
  card: {
    width: '100%',
    flex: 1,
    backgroundColor: pawveraTheme.colors.surface,
    borderRadius: pawveraTheme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
  },
  imageWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    maxHeight: 270,
    backgroundColor: pawveraTheme.colors.surfaceSubtle,
    overflow: 'hidden',
  },
  cardImg: {
    width: '100%',
    height: '100%',
  },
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
  badgeVerified: { backgroundColor: 'rgba(231, 245, 239, 0.96)' },
  imageBadgeText: { fontSize: 11, fontWeight: '800' },
  badgeShelterText: { color: pawveraTheme.colors.primary },
  badgeCitizenText: { color: pawveraTheme.colors.success },
  badgeVerifiedText: { color: pawveraTheme.colors.success },
  cardBody: {
    flex: 1,
    padding: 14,
    gap: 10,
    justifyContent: 'space-between',
  },
  cardTextGroup: {
    gap: 5,
  },
  era: {
    fontSize: 10,
    fontWeight: '900',
    color: pawveraTheme.colors.primary,
    letterSpacing: 0.8,
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: pawveraTheme.colors.primaryDark,
  },
  quote: {
    fontSize: 13,
    lineHeight: 19,
    fontStyle: 'italic',
    color: pawveraTheme.colors.textSecondary,
    marginTop: 2,
  },
  summary: {
    fontSize: 13,
    color: pawveraTheme.colors.textSecondary,
    lineHeight: 19,
    marginTop: 2,
  },
  meta: { fontSize: 13, color: pawveraTheme.colors.textSecondary },
  metaMuted: { fontSize: 12, color: pawveraTheme.colors.textMuted },
  cert: { fontSize: 12, fontWeight: '700', color: pawveraTheme.colors.success },
  mapBtn: {
    marginTop: 'auto',
    backgroundColor: pawveraTheme.colors.primaryDark,
    paddingVertical: 11,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
  },
  mapBtnText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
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
  ctaList: {
    gap: 6,
    marginTop: 6,
  },
  ctaListItem: {
    fontSize: 13,
    fontWeight: '600',
    color: pawveraTheme.colors.primaryDark,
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
  emptyCard: {
    backgroundColor: pawveraTheme.colors.surface,
    borderRadius: pawveraTheme.radius.lg,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    color: pawveraTheme.colors.textSecondary,
    fontWeight: '600',
  },
  emptyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: pawveraTheme.radius.pill,
    backgroundColor: pawveraTheme.colors.primarySoft,
  },
  emptyBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: pawveraTheme.colors.primary,
  },
});
