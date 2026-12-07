import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useApp } from '../context/AppContext';
import { gratitudeForCue } from '../domain/content/dailyGuidance';
import type { LocalizedCue } from '../domain/content/types';
import { useInterface } from '../i18n/useInterface';
import { useTheme } from '../theme/useTheme';

import { AppText as Text } from './AppText';

export function AdviceBlocks({ advice, cueId, sphere }: { advice: LocalizedCue; cueId: string; sphere?: ReactNode }) {
  const copy = useInterface();
  const { preferences } = useApp();
  const { colors } = useTheme();
  return <View style={styles.blocks}>
    {[[copy.mind, advice.context], [copy.support, advice.support], [copy.do, advice.cue]].map(([label, body], index) => (
      <View key={label}>
        <Text style={[styles.label, { color: colors.secondary }]}>{label}</Text>
        <Text style={[styles.body, { color: colors.text }]}>{body}</Text>
        {index === 0 && sphere ? <View accessible={false} style={styles.sphere}>{sphere}</View> : null}
      </View>
    ))}
    <Text style={[styles.thanks, { color: colors.secondary }]}>{gratitudeForCue(cueId, preferences.language)}</Text>
  </View>;
}

const styles = StyleSheet.create({
  blocks: { gap: 8 },
  label: { fontSize: 14, lineHeight: 18, textAlign: 'center' },
  body: { fontSize: 16, lineHeight: 21, textAlign: 'center' },
  thanks: { fontSize: 15, lineHeight: 20, textAlign: 'center' },
  sphere: { alignItems: 'center' },
});
