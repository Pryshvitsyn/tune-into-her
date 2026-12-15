import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, Pressable, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';

import { TuneIntoHerSphereV4 } from "../TuneIntoHerSphereV4";
import { AdviceBlocks } from '../src/components/AdviceBlocks';
import { AndroidTimeField } from '../src/components/AndroidDateTimePicker';
import { AppText as Text } from '../src/components/AppText';
import { Button } from '../src/components/Button';
import { CycleDateField } from '../src/components/CycleDateField';
import { LanguagePicker } from '../src/components/LanguagePicker';
import { NumberStepper } from '../src/components/NumberStepper';
import { Screen } from '../src/components/Screen';
import { acceleratedDemoEnabled } from '../src/config/acceleratedDemo';
import { useApp, notificationScheduler } from '../src/context/AppContext';
import { choiceEnabled } from '../src/domain/content/choice';
import { getCatalog, getLocalizedCue } from '../src/domain/content/contentRepository';
import { selectDailyCue } from '../src/domain/content/dailyCueService';
import { cycleDraftFromSaved, cycleSettingsFromDraft } from '../src/domain/cycle/cycleDraft';
import { estimateCycle } from '../src/domain/cycle/cycleEngine';
import { cycleToday } from '../src/domain/cycle/cycleToday';
import { toDateOnly, type DateOnly } from '../src/domain/cycle/dateOnly';
import { getDemoCopy } from '../src/i18n/acceleratedDemo';
import { localeForLanguage } from '../src/i18n/locale';
import releaseCopy from '../src/i18n/releaseCopy.json';
import { DestinationSphere } from '../src/intro/LaunchPresentation';
import { buildSuffix, internalBuild } from '../src/storage/testBuild';
import { type Palette } from '../src/theme';
import { typographyForLanguage } from '../src/theme/typography';
import { useTheme } from '../src/theme/useTheme';

export default function OnboardingScreenRoute() {
  const { dataScope } = useApp();
  return <OnboardingScreen key={dataScope} />;
}

function OnboardingScreen() {
  const { colors, dark } = useTheme();
  const { preferences, updatePreferences, setCycleSettings, now, qaActive, hasAccess, selectionStore } = useApp();
  const {height,width,fontScale} = useWindowDimensions();
  const compact = height < 740 || width < 365;
  const styles = makeStyles(colors,compact);
  const type = typographyForLanguage(preferences.language);
  const [orbSize, setOrbSize] = useState(88);
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ preview?: string }>();
  const preview = process.env.EXPO_PUBLIC_BILLING_ENVIRONMENT === 'sandbox' &&
    params.preview === '1' && preferences.onboardingComplete;
  const closePreview = () => router.dismissTo('/settings');
  const [step, setStep] = useState(1);
  const [acknowledged, setAcknowledged] = useState(false);
  const initialDraft = cycleDraftFromSaved(null);
  const [date, setDate] = useState<DateOnly | null>(initialDraft.lastKnownPeriodStart);
  const [cycleLength, setCycleLength] = useState(initialDraft.typicalCycleLength);
  const [periodLength, setPeriodLength] = useState(initialDraft.typicalPeriodLength);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [working, setWorking] = useState(false);
  const busy = useRef(false);
  const [reminderTime, setReminderTime] = useState(() => {
    const value = new Date();
    value.setHours(preferences.reminderHour, preferences.reminderMinute, 0, 0);
    return value;
  });
  const settings = useMemo(() => date ? cycleSettingsFromDraft({
    lastKnownPeriodStart: date, typicalCycleLength: cycleLength, typicalPeriodLength: periodLength,
  }, toDateOnly(now())) : null, [date, cycleLength, periodLength, now]);
  const estimate = useMemo(() => settings ? estimateCycle({ ...settings, currentLocalDate: toDateOnly(now()) }) : null, [settings, now]);
  const [choicePreview,setChoicePreview] = useState<string|null>(null);
  useEffect(() => {
    if (!choiceEnabled() || !settings || step !== 4) return;
    let active = true;
    const {adviceDate,guidanceEstimate} = cycleToday(settings,now());
    if (!guidanceEstimate) return;
    // Use the actual selection function with a read-only store. No trial or history side effects.
    void selectDailyCue({date:adviceDate,settings,
      phase:guidanceEstimate.requiresPeriodConfirmation ? 'unconfirmed' : guidanceEstimate.estimatedPhase,
      store:{readAll:()=>selectionStore.readAll(),writeAll:async()=>{}}})
      .then(id => {if (active) setChoicePreview(id);})
      .catch(()=>{if (active) Alert.alert(t('cycle.saveError'));});
    return () => {active=false;};
  },[settings,step,now,selectionStore,t]);
  const previewId = choiceEnabled() ? choicePreview : estimate ? getCatalog().find(item => estimate.requiresPeriodConfirmation
    ? item.phases.length === 4 : item.phases.includes(estimate.estimatedPhase))?.id : null;
  const previewCue = previewId ? getLocalizedCue(preferences.language, previewId) : null;

  const next = async () => {
    if (step === 2 && !acknowledged) { Alert.alert(t('onboarding.required')); return; }
    if (!settings) return;
    if (step === 3) setChoicePreview(null);
    if (step === 4 && !preview) await setCycleSettings(settings);
    setStep(current => Math.min(5, current + 1));
  };
  const finish = async () => {
    if (!settings) return;
    if (preview) { closePreview(); return; }
    let enabled = reminderEnabled;
    if (enabled && !qaActive) enabled = await notificationScheduler.requestPermission();
    await updatePreferences({
      onboardingComplete: true, cycleConfirmed: true, reminderEnabled: enabled,
      reminderHour: reminderTime.getHours(), reminderMinute: reminderTime.getMinutes(),
    }, true);
    router.replace(hasAccess ? '/today' : '/paywall');
  };
  const advance = async () => {
    if (busy.current) return;
    busy.current = true; setWorking(true);
    try { if (step === 5) await finish(); else await next(); }
    catch { Alert.alert(t('cycle.saveError')); }
    finally { busy.current = false; setWorking(false); }
  };

  return <Screen compact footer={<View style={[styles.footer, fontScale > 1.25 && styles.stackedFooter]}>
    {step > 1 || preview ? <Button label={t(step > 1 ? 'common.back' : 'common.close')} variant="ghost" disabled={working}
      style={styles.backButton} onPress={() => step > 1 ? setStep(step - 1) : closePreview()} /> : null}
    <Button label={t(working ? 'common.loading' : step === 5 ? (preview ? 'common.close' : 'onboarding.finish') : 'common.continue')}
      disabled={working || !settings} style={styles.nextButton} onPress={() => void advance()} />
  </View>}>
    <View style={styles.progressHeader} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: 5, now: step }}>
      <Text style={[styles.progressLabel, type]}>{buildSuffix ? 'TestFlight ' + internalBuild + ' · ' : ''}{String(step).padStart(2, '0')} / 05</Text>
      <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${step / 5 * 100}%` }]} /></View>
    </View>
    {step === 1 ? <View style={styles.center}>
      <View style={styles.sphere} onLayout={({ nativeEvent: { layout } }) => setOrbSize(Math.floor(Math.min(layout.width, layout.height)))}>
        <DestinationSphere interactive style={{ position: 'absolute', width: orbSize, height: orbSize }}>
          <TuneIntoHerSphereV4 size={orbSize} interactive />
        </DestinationSphere>
      </View>
      <Text style={[styles.hero, type]}>{t('onboarding.dateTitle')}</Text>
      <Text style={[styles.subtitle, type]}>{t('onboarding.dateBody')}</Text>
      <View style={styles.picker}>
        <CycleDateField value={date} maximumDate={now()} disabled={working}
          onChange={setDate} />
      </View>
      <View style={styles.language}>
        <LanguagePicker value={preferences.language} disabled={working || preview} onConfirm={language => updatePreferences({ language })} />
      </View>
      {acceleratedDemoEnabled ? <Button label={getDemoCopy(preferences.language).title} variant="secondary" onPress={() => router.push('/demo')} /> : null}
      {preferences.language === 'mbf' ? <Text style={[styles.noteText, type]}>{releaseCopy.mbf.beta}</Text> : null}
    </View> : null}
    {step === 2 ? <View style={styles.stack}>
      <Text style={[styles.hero, type]}>{t('onboarding.contextTitle')}</Text>
      <Text style={[styles.body, type]}>{t('onboarding.contextBody')}</Text>
      <View style={styles.note}><Text style={[styles.noteText, type]}>{t('onboarding.privacy')}</Text></View>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: acknowledged }}
        onPress={() => setAcknowledged(!acknowledged)} style={styles.checkRow}>
        <View style={[styles.checkbox, acknowledged && styles.checked]}>{acknowledged ? <Text allowFontScaling={false} style={styles.checkmark}>✓</Text> : null}</View>
        <Text style={[styles.checkLabel, type]}>{t('onboarding.acknowledge')}</Text>
      </Pressable>
    </View> : null}
    {step === 3 ? <View style={styles.stack}>
      <Text style={[styles.hero, type]}>{t('onboarding.typicalTitle')}</Text>
      <Text style={[styles.body, type]}>{t('onboarding.typicalBody')}</Text>
      <View>
        <NumberStepper compact label={t('onboarding.cycleLength')} value={cycleLength} min={21} max={40} onChange={setCycleLength} />
        <NumberStepper compact label={t('onboarding.periodLength')} value={periodLength} min={2} max={10} onChange={setPeriodLength} />
      </View>
    </View> : null}
    {step === 4 ? <View style={styles.preview}>
      <Text style={[styles.hero, type]}>{t('onboarding.previewTitle')}</Text>
      {previewCue && previewId ? <AdviceBlocks advice={previewCue} cueId={previewId} /> : null}
    </View> : null}
    {step === 5 ? <View style={styles.stack}>
      <Text style={[styles.hero, type]}>{t('onboarding.reminderTitle')}</Text>
      <Text style={[styles.body, type]}>{t('onboarding.reminderBody')}</Text>
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, type]}>{t('onboarding.enableReminder')}</Text>
        <Switch value={reminderEnabled} onValueChange={setReminderEnabled} trackColor={{ true: colors.button }} />
      </View>
      {reminderEnabled ? <View style={styles.picker}>
        <Text style={[styles.cardLabel, type]}>{t('onboarding.reminderTime')}</Text>
        {Platform.OS === 'android' ? <AndroidTimeField value={reminderTime} language={preferences.language} onChange={setReminderTime} /> : <DateTimePicker themeVariant={dark ? 'dark' : 'light'} value={reminderTime} mode="time" display="compact"
          locale={Platform.OS === 'ios' ? localeForLanguage(preferences.language) : undefined}
          onChange={(_, selected) => selected && setReminderTime(selected)} />}
      </View> : null}
    </View> : null}
  </Screen>;
}
const makeStyles = (colors: Palette, compact:boolean) => StyleSheet.create({
  progressHeader: { marginTop: 0, marginBottom: 6, gap: 4 },
  progressLabel: { color: colors.secondary, textAlign: 'center', fontSize: 13, lineHeight: 18, letterSpacing: 1.2 },
  progressTrack: { height: 2, backgroundColor: colors.border, overflow: 'hidden', borderRadius: 2 },
  progressFill: { height: 2, backgroundColor: colors.primary },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'stretch', gap: 8, paddingVertical: 4 },
  stack: { flexGrow: 1, justifyContent: 'center', gap: compact ? 6 : 10, paddingVertical: 4 },
  preview: { flexGrow: 1, justifyContent: 'center', gap: 8, paddingVertical: 4 },
  sphere: { alignItems: 'center', justifyContent: 'center', flexGrow: 1, flexBasis: compact ? 54 : 78, minHeight: compact ? 54 : 78, maxHeight: compact ? 116 : 164, position: 'relative' },
  hero: { color: colors.text, fontSize: compact ? 23 : 27, lineHeight: compact ? 27 : 32, textAlign: 'center' },
  subtitle: { color: colors.secondary, fontSize: compact ? 15 : 16, lineHeight: compact ? 19 : 21, textAlign: 'center' },
  body: { color: colors.secondary, fontSize: compact ? 15 : 16, lineHeight: compact ? 19 : 21, textAlign: 'center' },
  language: { alignSelf: 'stretch' },
  note: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingVertical: 8 },
  noteText: { color: colors.secondary, fontSize: 15, lineHeight: compact ? 19 : 21, textAlign: 'center' },
  checkRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  checkbox: { width: 26, height: 26, borderRadius: 7, borderWidth: 1, borderColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  checked: { backgroundColor: colors.button, borderColor: colors.button },
  checkmark: { color: colors.buttonText, fontSize: 17 },
  checkLabel: { flex: 1, color: colors.text, fontSize: 15, lineHeight: compact ? 19 : 21 },
  picker: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingVertical: 5, alignItems: 'center' },
  cardLabel: { color: colors.secondary, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  switchRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingVertical: 5 },
  switchLabel: { color: colors.text, fontSize: compact ? 15 : 16, lineHeight: compact ? 19 : 21, flex: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  stackedFooter: { flexDirection: 'column', alignItems: 'stretch' },
  backButton: { minHeight: 44, paddingVertical: 6, paddingHorizontal: 10 },
  nextButton: { minHeight: 46, paddingVertical: 7, flexGrow: 1 },
});
