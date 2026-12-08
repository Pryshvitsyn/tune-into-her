import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, findNodeHandle, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../context/AppContext';
import { dateOnlyToLocalDate, toDateOnly, type DateOnly } from '../domain/cycle/dateOnly';
import { localeForLanguage } from '../i18n/locale';
import { useTheme } from '../theme/useTheme';

import { AppText } from './AppText';
import { Button } from './Button';
import { CycleCalendar } from './CycleCalendar';

/** Keep calendar days in local date-only format, including while the sheet is open. */
export function CycleDateField({ value, onChange, maximumDate, disabled = false }: {
  value: DateOnly | null;
  onChange(value: DateOnly): void;
  maximumDate: Date;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { preferences } = useApp();
  const [draft, setDraft] = useState<DateOnly | null>(null);
  const [open, setOpen] = useState(false);
  const trigger = useRef<View>(null);
  const heading = useRef<React.ComponentRef<typeof AppText>>(null);
  const insets = useSafeAreaInsets();
  const locale = localeForLanguage(preferences.language);
  const lastDay = toDateOnly(maximumDate);
  const label = value ? dateOnlyToLocalDate(value).toLocaleDateString(locale, {
    day: 'numeric', month: 'long', year: 'numeric',
  }) : t('picker.selectDate');
  const cancel = () => setOpen(false);
  const confirm = (day: DateOnly) => {
    if (day > lastDay) return;
    onChange(day);
    cancel();
  };
  const focus = (target: Parameters<typeof findNodeHandle>[0]) => {
    const tag = target && findNodeHandle(target);
    if (tag) AccessibilityInfo.setAccessibilityFocus(tag);
  };

  return <View style={styles.field}>
    <Pressable ref={trigger} accessibilityRole="button" accessibilityLabel={t('cycle.lastPeriod') + ': ' + label}
      accessibilityState={{ expanded: open, disabled }} testID="cycle-date-open"
      disabled={disabled} onPress={() => { setDraft(value && value <= lastDay ? value : null); setOpen(true); }}
      style={[styles.trigger, { borderColor: colors.border }]}>
      <AppText style={[styles.triggerLabel, { color: colors.primary }]}>{label}</AppText>
    </Pressable>
    {open && <Modal visible transparent animationType="none"
      onRequestClose={cancel} onShow={() => focus(heading.current)} onDismiss={() => focus(trigger.current)}>
      <View style={[styles.backdrop, { paddingTop: insets.top + 8 }]}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={cancel} />
        <View accessibilityViewIsModal importantForAccessibility="yes" onAccessibilityEscape={cancel}
          style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: Math.max(8, insets.bottom) }]}>
          <ScrollView bounces={false} contentContainerStyle={styles.sheetBody}>
            <AppText ref={heading} accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('cycle.lastPeriod')}</AppText>
            <AppText style={[styles.help, { color: colors.secondary }]}>{t('picker.dateHelp')}</AppText>
            <CycleCalendar compact picker={{ initial: value, selected: draft, maximum: lastDay, onSelect: day => { if (day <= lastDay) setDraft(day); } }} />
            <View style={styles.actions}>
              <Button testID="cycle-date-cancel" variant="ghost" label={t('common.cancel')} onPress={cancel} />
              <Button testID="cycle-date-done" label={t('common.done')} disabled={!draft || draft > lastDay}
                onPress={() => { if (draft) confirm(draft); }} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>}
  </View>;
}

const styles = StyleSheet.create({
  field: { alignSelf: 'stretch' },
  trigger: { alignItems: 'center', justifyContent: 'center', minHeight: 46, padding: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16 },
  triggerLabel: { textAlign: 'center', fontSize: 17, lineHeight: 23 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,26,36,0.45)' },
  sheet: { maxHeight: '100%', width: '100%', maxWidth: 480, alignSelf: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  help: { textAlign: 'center', fontSize: 16, lineHeight: 21, paddingHorizontal: 12 },
  calendar: { alignSelf: 'stretch' },
  sheetBody: { paddingVertical: 12, paddingHorizontal: 12, gap: 10 },
  title: { textAlign: 'center', fontSize: 20, lineHeight: 26, marginHorizontal: 8, marginVertical: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-evenly' },
});
