import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function HomeScreen() {
  const theme = useTheme();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <ThemedText type="subtitle">VibeRoom</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Drop in, grab a mic, hang out.
          </ThemedText>
        </View>

        <View style={styles.sectionHeader}>
          <ThemedText type="smallBold">Live rooms</ThemedText>
        </View>

        <ThemedView type="backgroundElement" style={styles.emptyCard}>
          <View style={[styles.dot, { backgroundColor: theme.accent }]} />
          <ThemedText type="default">No rooms are live yet</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.emptyHint}>
            Rooms and categories arrive in the next step.
          </ThemedText>
        </ThemedView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
  },
  header: {
    paddingTop: Spacing.four,
    gap: Spacing.one,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
    borderRadius: Spacing.four,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  emptyHint: {
    textAlign: 'center',
  },
});
