import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText as Text } from '../src/components/AppText';
import { Header } from '../src/components/Header';
import { Screen } from '../src/components/Screen';
import { useApp } from '../src/context/AppContext';
import { getLocalizedCue } from '../src/domain/content/contentRepository';
import { gratitudeForCue } from '../src/domain/content/dailyGuidance';
import type { GuidanceFeedback } from '../src/domain/content/feedback';
import { guidanceDate } from '../src/domain/content/guidanceDate';
import type { DailySelection } from '../src/domain/content/types';
import { useInterface } from '../src/i18n/useInterface';
import { useTheme } from '../src/theme/useTheme';


type HistoryItem = DailySelection & { feedback: GuidanceFeedback | null };

export default function GuidanceHistoryScreen() {
  const { preferences, selectionStore: selections, feedbackStore: feedback, dataScope, now } = useApp();
  const copy = useInterface();
  const { colors } = useTheme();
  const [loaded, setLoaded] = useState<{ scope: string; items: HistoryItem[] } | null>(null);
  const items = loaded?.scope === dataScope ? loaded.items : null;

  useEffect(() => {
    let mounted = true;
    void Promise.all([selections.readAll(), feedback.readAll()]).then(([stored, ratings]) => {
      if (!mounted) return;
      const ratingByKey = new Map(ratings.map((entry) => [`${entry.date}:${entry.cueId}`, entry]));
      setLoaded({ scope: dataScope, items:
        [...stored]
          .filter(entry => entry.date <= guidanceDate(now()))
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((entry) => ({ ...entry, feedback: ratingByKey.get(`${entry.date}:${entry.cueId}`) ?? null })),
      });
    });
    return () => { mounted = false; };
  }, [selections, feedback, dataScope, now]);

  const labelForFeedback = (entry: GuidanceFeedback | null) => {
    if (!entry) return null;
    if (entry.status === 'helpful') return copy.feedbackHelpful;
    if (entry.status === 'not_helpful') return copy.feedbackNotHelpful;
    return copy.feedbackNotTried;
  };

  return (
    <Screen>
      <Header title={copy.historyTitle} />
      {!items ? null : items.length === 0 ? (
        <Text style={{ color: colors.secondary, fontSize: 17, lineHeight: 25, textAlign: 'center', marginTop: 36 }}>
          {copy.historyEmpty}
        </Text>
      ) : (
        <View style={{ gap: 24 }}>
          {items.map((item) => {
            const cue = getLocalizedCue(preferences.language, item.cueId);
            const rating = labelForFeedback(item.feedback);
            return (
              <View key={`${item.date}:${item.cueId}`} style={{ paddingBottom: 20 }}>
                <Text style={{ color: colors.secondary, fontSize: 14, lineHeight: 21, fontWeight: '400', textAlign: 'center', marginBottom: 8 }}>
                  {item.date}
                </Text>
                <Text style={{ color: colors.text, fontSize: 17, lineHeight: 25, textAlign: 'center' }}>
                  {cue.context}
                </Text>
                <Text style={{ color: colors.text, fontSize: 17, lineHeight: 25, textAlign: 'center', marginTop: 10 }}>
                  {cue.support}
                </Text>
                <Text style={{ color: colors.text, fontSize: 17, lineHeight: 25, textAlign: 'center', marginTop: 10 }}>
                  {cue.cue}
                </Text>
                <Text style={{ color: colors.secondary, fontSize: 15, lineHeight: 20, textAlign: "center", marginTop: 8 }}>
                  {gratitudeForCue(item.cueId, preferences.language)}
                </Text>
                {rating ? (
                  <Text style={{ color: colors.secondary, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 12 }}>
                    {rating}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
