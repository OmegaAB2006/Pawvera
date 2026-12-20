import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { pawveraTheme } from '../theme/pawvera';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

interface Props {
  title: string;
  subtitle?: string;
  rightLabel?: string;
  onRightPress?: () => void;
  centersCount?: number;
  onOpenCenters?: () => void;
}

export function AppHeader({
  title,
  subtitle,
  rightLabel = 'Switch',
  onRightPress,
  centersCount,
  onOpenCenters,
}: Props) {
  const { contentMaxWidth, horizontalPadding } = useResponsiveLayout();

  return (
    <View style={styles.outer}>
      <View
        style={[
          styles.wrap,
          { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.left}>
          <View style={styles.brandRow}>
            <View style={styles.pawDot} />
            <Text style={styles.brand}>{title}</Text>
          </View>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>

        <View style={styles.actions}>
          {typeof centersCount === 'number' && onOpenCenters ? (
            <TouchableOpacity style={styles.centersPill} onPress={onOpenCenters} activeOpacity={0.85}>
              <Text style={styles.centersText}>Centers ({centersCount})</Text>
            </TouchableOpacity>
          ) : null}
          {onRightPress ? (
            <TouchableOpacity style={styles.ghostBtn} onPress={onRightPress} activeOpacity={0.85}>
              <Text style={styles.ghostText}>{rightLabel}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    backgroundColor: pawveraTheme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: pawveraTheme.colors.border,
  },
  wrap: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    paddingVertical: 12,
  },
  left: { flex: 1, paddingRight: 12, justifyContent: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pawDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: pawveraTheme.colors.primary,
  },
  brand: {
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.4,
    color: pawveraTheme.colors.primaryDark,
  },
  subtitle: {
    fontSize: 12,
    color: pawveraTheme.colors.textSecondary,
    marginTop: 2,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  centersPill: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: pawveraTheme.radius.pill,
    borderWidth: 1,
    borderColor: '#F6CCB2',
  },
  centersText: { fontSize: 12, fontWeight: '700', color: pawveraTheme.colors.primary },
  ghostBtn: {
    backgroundColor: pawveraTheme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: pawveraTheme.radius.pill,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
  },
  ghostText: { fontSize: 12, fontWeight: '700', color: pawveraTheme.colors.text },
});
