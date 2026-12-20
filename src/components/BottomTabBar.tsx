import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { pawveraTheme } from '../theme/pawvera';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

export interface NavItem<T extends string> {
  key: T;
  label: string;
  badge?: number;
}

interface Props<T extends string> {
  activeKey: T;
  items: NavItem<T>[];
  onChange: (key: T) => void;
  brandName?: string;
  homeKey?: T;
  onLogoPress?: () => void;
  searchSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export function BottomTabBar<T extends string>({
  activeKey,
  items,
  onChange,
  brandName = pawveraTheme.brandName,
  homeKey,
  onLogoPress,
  searchSlot,
  rightSlot,
}: Props<T>) {
  const { isDesktopWeb, contentMaxWidth, horizontalPadding } = useResponsiveLayout();

  const handleLogo = () => {
    if (onLogoPress) onLogoPress();
    else if (homeKey) onChange(homeKey);
  };

  if (isDesktopWeb) {
    return (
      <View
        style={[
          styles.desktopBarWrap,
          Platform.OS === 'web' ? ({ position: 'sticky', top: 0, zIndex: 40 } as object) : null,
        ]}
      >
        <View
          style={[
            styles.desktopBar,
            Platform.OS === 'web'
              ? ({
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
                  gridTemplateRows: '1fr',
                  alignItems: 'center',
                } as object)
              : null,
            {
              maxWidth: contentMaxWidth,
              paddingHorizontal: horizontalPadding,
            },
          ]}
        >
          <View style={styles.leftZone}>
            <TouchableOpacity onPress={handleLogo} activeOpacity={0.8}>
              <Text style={styles.logoText}>{brandName}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.desktopNavLinks}>
            {items.map((item) => {
              const active = item.key === activeKey;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.desktopNavItem, active && styles.desktopNavItemActive]}
                  onPress={() => onChange(item.key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.desktopNavText, active && styles.desktopNavTextActive]}>
                    {item.label}
                  </Text>
                  {typeof item.badge === 'number' && item.badge > 0 ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.rightZone}>
            {searchSlot ? <View style={styles.headerSearchWrap}>{searchSlot}</View> : null}
            {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.mobileBar}>
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <TouchableOpacity
            key={item.key}
            style={styles.mobileTab}
            onPress={() => onChange(item.key)}
          >
            <Text style={[styles.mobileText, active && styles.mobileTextActive]}>
              {item.label}
            </Text>
            {typeof item.badge === 'number' && item.badge > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  desktopBarWrap: {
    width: '100%',
    backgroundColor: pawveraTheme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: pawveraTheme.colors.border,
  },
  desktopBar: {
    width: '100%',
    alignSelf: 'center',
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  leftZone: {
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    alignSelf: 'center',
    minWidth: 0,
  },
  logoText: {
    fontSize: 21,
    lineHeight: 24,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: pawveraTheme.colors.primaryDark,
  },
  rightZone: {
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    alignSelf: 'center',
    gap: 10,
    minWidth: 0,
  },
  headerSearchWrap: {
    width: 240,
    maxWidth: 260,
    minWidth: 140,
    flexShrink: 1,
    justifyContent: 'center',
  },
  desktopNavLinks: {
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 4,
  },
  desktopNavItem: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: pawveraTheme.radius.pill,
  },
  desktopNavItemActive: { backgroundColor: pawveraTheme.colors.primarySoft },
  desktopNavText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    color: pawveraTheme.colors.textSecondary,
  },
  desktopNavTextActive: { color: pawveraTheme.colors.primaryDark, fontWeight: '800' },
  rightSlot: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  mobileBar: {
    flexDirection: 'row',
    backgroundColor: pawveraTheme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: pawveraTheme.colors.border,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  mobileTab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, gap: 2 },
  mobileText: { fontSize: 12, fontWeight: '700', color: pawveraTheme.colors.textSecondary },
  mobileTextActive: { color: pawveraTheme.colors.primary, fontWeight: '900' },
  badge: {
    backgroundColor: pawveraTheme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
});
