import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { pawveraTheme } from '../theme/pawvera';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

export interface StoryItem {
  id: string;
  shortLabel: string;
  tag: string;
  title: string;
  quote: string;
  imageUrl: string;
}

export const DYNAMIC_STORIES: StoryItem[] = [
  {
    id: 's1',
    shortLabel: 'Bruno',
    tag: 'DOG STORY',
    title: 'Bruno found his forever yard after 4 months of care',
    quote: '“Saving one animal will not change the world, but for that one animal, the world changes.”',
    imageUrl: pawveraTheme.media.rescueDog,
  },
  {
    id: 's2',
    shortLabel: 'Winter Kitchens',
    tag: 'SHELTER STORY',
    title: 'How neighborhood kitchens kept 300+ paws fed this winter',
    quote: '“Compassion is the loudest language spoken by beings who cannot speak.”',
    imageUrl: pawveraTheme.media.shelterCare,
  },
  {
    id: 's3',
    shortLabel: 'Mochi',
    tag: 'COMMUNITY QUOTE',
    title: 'Mochi’s recovery & foster-to-adoption milestone',
    quote: '“A shelter is a bridge between abandonment and belonging.”',
    imageUrl: pawveraTheme.media.heroCat,
  },
];

interface StorySpotlightProps {
  stories?: StoryItem[];
  active?: boolean;
  intervalMs?: number;
  emptyFallback?: React.ReactNode;
}

export function StorySpotlight({
  stories = DYNAMIC_STORIES,
  active = true,
  intervalMs = 5000,
  emptyFallback = null,
}: StorySpotlightProps) {
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const { isDesktopWeb, height } = useResponsiveLayout();

  useEffect(() => {
    if (!active || stories.length <= 1) return;
    const timer = setInterval(() => {
      setActiveStoryIndex((prev) => (prev + 1) % stories.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [active, stories.length, activeStoryIndex, intervalMs]);

  if (stories.length === 0) {
    return <>{emptyFallback}</>;
  }

  const safeIdx = activeStoryIndex % stories.length;
  const activeStory = stories[safeIdx];
  const heroHeight = isDesktopWeb
    ? Math.max(460, Math.min(620, Math.round(height * 0.68)))
    : undefined;

  const handlePrevStory = () => {
    if (stories.length <= 1) return;
    setActiveStoryIndex((prev) => (prev - 1 + stories.length) % stories.length);
  };

  const handleNextStory = () => {
    if (stories.length <= 1) return;
    setActiveStoryIndex((prev) => (prev + 1) % stories.length);
  };

  return (
    <View
      style={[
        styles.storyShowcase,
        pawveraTheme.shadow,
        isDesktopWeb
          ? [styles.storyShowcaseRow, { height: heroHeight }]
          : styles.storyShowcaseCol,
      ]}
    >
      <View style={isDesktopWeb ? styles.storyArchOuterDesktop : styles.storyArchOuterMobile}>
        <View style={isDesktopWeb ? styles.storyArchMaskDesktop : styles.storyArchMaskMobile}>
          <Image
            source={{ uri: activeStory.imageUrl }}
            style={styles.storyArchImg}
            resizeMode="cover"
          />
        </View>
      </View>

      <View
        style={[
          styles.storyBody,
          isDesktopWeb ? styles.storyBodyDesktop : styles.storyBodyMobile,
        ]}
      >
        <View style={styles.storyTopRow}>
          <View style={styles.storyTagPill}>
            <Text style={styles.storyTagText}>{activeStory.tag}</Text>
          </View>
          <Text style={styles.storyCounter}>
            0{safeIdx + 1} / 0{stories.length}
          </Text>
        </View>

        <View style={styles.storyCenterBlock}>
          <Text style={styles.storyQuoteMark}>“</Text>
          <Text
            style={[
              styles.storyQuoteLarge,
              !isDesktopWeb && styles.storyQuoteLargeMobile,
            ]}
          >
            {activeStory.quote.replace(/^“|”$/g, '')}
          </Text>
          <Text style={styles.storyTitleSub}>{activeStory.title}</Text>
        </View>

        {stories.length > 1 ? (
          <View style={styles.storyControlsRow}>
            <View style={styles.storySelectorPills}>
              {stories.map((story, idx) => {
                const selected = idx === safeIdx;
                return (
                  <TouchableOpacity
                    key={story.id}
                    style={[
                      styles.storySelectorPill,
                      selected && styles.storySelectorPillActive,
                    ]}
                    onPress={() => setActiveStoryIndex(idx)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.storySelectorText,
                        selected && styles.storySelectorTextActive,
                      ]}
                    >
                      {story.shortLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.storyArrows}>
              <TouchableOpacity
                style={styles.storyArrowBtn}
                onPress={handlePrevStory}
                activeOpacity={0.8}
                accessibilityLabel="Previous story"
              >
                <Text style={styles.storyArrowText}>‹</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.storyArrowBtn}
                onPress={handleNextStory}
                activeOpacity={0.8}
                accessibilityLabel="Next story"
              >
                <Text style={styles.storyArrowText}>›</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
