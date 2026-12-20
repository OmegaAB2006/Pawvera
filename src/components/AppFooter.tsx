import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { pawveraTheme } from '../theme/pawvera';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

export interface FooterLink {
  label: string;
  onPress: () => void;
}

interface AppFooterProps {
  links?: FooterLink[];
  onSignIn?: () => void;
  onSignUp?: () => void;
}

export function AppFooter({ links = [], onSignIn, onSignUp }: AppFooterProps) {
  const { isDesktopWeb, horizontalPadding } = useResponsiveLayout();
  const year = new Date().getFullYear();

  return (
    <View style={styles.outer}>
      <View
        style={[
          styles.inner,
          { paddingHorizontal: horizontalPadding },
          isDesktopWeb ? styles.innerRow : styles.innerStack,
        ]}
      >
        <View style={styles.brandCol}>
          <Text style={styles.brand}>{pawveraTheme.brandName}</Text>
          <Text style={styles.tagline}>{pawveraTheme.tagline}</Text>
        </View>

        {links.length > 0 ? (
          <View style={styles.linksRow}>
            {links.map((link) => (
              <TouchableOpacity key={link.label} onPress={link.onPress} activeOpacity={0.75}>
                <Text style={styles.linkText}>{link.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        <View style={[styles.rightCol, isDesktopWeb ? styles.rightColEnd : styles.rightColStart]}>
          {onSignIn || onSignUp ? (
            <View style={styles.authRow}>
              {onSignIn ? (
                <TouchableOpacity onPress={onSignIn} activeOpacity={0.75}>
                  <Text style={styles.authLink}>Sign In</Text>
                </TouchableOpacity>
              ) : null}
              {onSignIn && onSignUp ? <Text style={styles.dot}>·</Text> : null}
              {onSignUp ? (
                <TouchableOpacity onPress={onSignUp} activeOpacity={0.75}>
                  <Text style={styles.authLinkPrimary}>Sign Up</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
          <Text style={styles.copy}>© {year} {pawveraTheme.brandName}. All rights reserved.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    backgroundColor: pawveraTheme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: pawveraTheme.colors.border,
    marginTop: 12,
  },
  inner: {
    width: '100%',
    paddingVertical: 18,
    gap: 14,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  innerStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  brandCol: {
    gap: 3,
    maxWidth: 380,
  },
  brand: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.2,
    color: pawveraTheme.colors.primaryDark,
  },
  tagline: {
    fontSize: 12,
    color: pawveraTheme.colors.textSecondary,
    lineHeight: 17,
  },
  linksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 18,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
    color: pawveraTheme.colors.textSecondary,
  },
  rightCol: {
    gap: 4,
  },
  rightColEnd: {
    alignItems: 'flex-end',
  },
  rightColStart: {
    alignItems: 'flex-start',
  },
  authRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  authLink: {
    fontSize: 12,
    fontWeight: '700',
    color: pawveraTheme.colors.primaryDark,
  },
  authLinkPrimary: {
    fontSize: 12,
    fontWeight: '800',
    color: pawveraTheme.colors.primary,
  },
  dot: {
    fontSize: 12,
    color: pawveraTheme.colors.textMuted,
  },
  copy: {
    fontSize: 11,
    color: pawveraTheme.colors.textMuted,
  },
});
