import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

export const CONTENT_MAX_WIDTH = '100%' as const;

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const [mounted, setMounted] = useState(Platform.OS !== 'web');

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDesktopWeb = mounted && Platform.OS === 'web' && width >= 768;
  const isTabletOrDesktop = mounted && width >= 640;

  const columns = !mounted
    ? 1
    : width >= 1024
      ? 3
      : width >= 640
        ? 2
        : 1;

  const horizontalPadding = !mounted ? 12 : isDesktopWeb ? 16 : 12;
  const gap = isDesktopWeb ? 14 : 12;
  const minCardWidth = 280;

  const usableWidth = Math.max(280, width - horizontalPadding * 2);
  const cardWidth =
    columns > 1 ? Math.floor((usableWidth - gap * (columns - 1)) / columns) : usableWidth;

  return {
    width,
    height,
    mounted,
    isDesktopWeb,
    isTabletOrDesktop,
    columns,
    gap,
    minCardWidth,
    horizontalPadding,
    contentMaxWidth: CONTENT_MAX_WIDTH,
    cardWidth,
  };
}
