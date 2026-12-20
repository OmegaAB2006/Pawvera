import React from 'react';
import { Platform, View, StyleSheet } from 'react-native';

interface ResponsiveGridProps<T> {
  items: T[];
  keyExtractor: (item: T) => string;
  columns: number;
  gap: number;
  cardWidth?: number;
  renderItem: (item: T, index: number) => React.ReactNode;
}

export function ResponsiveGrid<T>({
  items,
  keyExtractor,
  columns,
  gap,
  cardWidth,
  renderItem,
}: ResponsiveGridProps<T>) {
  const resolvedColumns = Math.max(1, Math.floor(columns));

  if (resolvedColumns <= 1 || items.length <= 1) {
    return (
      <View style={[styles.stack, { gap }]}>
        {items.map((item, idx) => (
          <View key={keyExtractor(item)} style={styles.singleCell}>
            {renderItem(item, idx)}
          </View>
        ))}
      </View>
    );
  }

  if (Platform.OS === 'web') {
    return (
      <View
        style={
          {
            display: 'grid',
            gridTemplateColumns: `repeat(${resolvedColumns}, minmax(0, 1fr))`,
            gap,
            alignItems: 'stretch',
            width: '100%',
          } as object
        }
      >
        {items.map((item, idx) => (
          <View key={keyExtractor(item)} style={styles.webCell}>
            {renderItem(item, idx)}
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={[styles.nativeWrap, { gap }]}>
      {items.map((item, idx) => (
        <View
          key={keyExtractor(item)}
          style={cardWidth ? { width: cardWidth } : styles.nativeFallbackCell}
        >
          {renderItem(item, idx)}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    width: '100%',
  },
  singleCell: {
    width: '100%',
  },
  webCell: {
    minWidth: 0,
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  nativeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    width: '100%',
  },
  nativeFallbackCell: {
    flexGrow: 1,
    flexBasis: '45%',
  },
});
