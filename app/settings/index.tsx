import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert, StyleSheet, View } from 'react-native';

import { AppText as Text } from '../../src/components/AppText';
import { Header } from "../../src/components/Header";
import { Screen } from "../../src/components/Screen";
import { SettingsRow } from "../../src/components/SettingsRow";
import { acceleratedDemoEnabled } from "../../src/config/acceleratedDemo";
import { useApp } from "../../src/context/AppContext";
import { internalQAEnabled } from '../../src/devQA/session';
import { getDemoCopy } from "../../src/i18n/acceleratedDemo";
import releaseCopy from "../../src/i18n/releaseCopy.json";
import { useInterface } from "../../src/i18n/useInterface";
import { radius, spacing } from "../../src/theme";
import type { Palette } from "../../src/theme";
import { useTheme } from "../../src/theme/useTheme";

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { preferences, entitlement, appTrial, deleteLocalData } = useApp();
  const ui = useInterface();
  const copy = releaseCopy[preferences.language];
  const confirmDelete = () =>
    Alert.alert(copy.deleteTitle, copy.deleteBody, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: copy.deleteConfirm,
        style: "destructive",
        onPress: () => {
          void deleteLocalData()
            .then(() => router.replace("/onboarding"))
            .catch(() => Alert.alert(copy.deleteError));
        },
      },
    ]);
  const status = entitlement.isActive
    ? t(
        `subscription.${entitlement.status === "active_trial" ? "activeTrial" : "activePaid"}`,
      )
    : appTrial.isActive && appTrial.expiresAt
      ? t('billing.trialActive', { date: new Date(appTrial.expiresAt).toLocaleDateString(preferences.language === 'mbf' ? 'ms' : preferences.language) })
      : t("subscription.inactive");
  return (
    <Screen>
      <Header title={t("settings.title")} />
      {acceleratedDemoEnabled ? (
        <Section title={getDemoCopy(preferences.language).title}>
          <SettingsRow label={getDemoCopy(preferences.language).title} onPress={() => router.push("/demo")} />
        </Section>
      ) : null}
      {internalQAEnabled ? <Section title={t("paywall.mock")}>
        <SettingsRow label={t('qa.title')} onPress={() => router.push('/dev-qa')} />
      </Section> : null}
      <Section title={t("settings.cycle")}>
        {process.env.EXPO_PUBLIC_BILLING_ENVIRONMENT === 'sandbox' && preferences.onboardingComplete ?
          <SettingsRow label={t('picker.previewSetup')}
            onPress={() => router.push({ pathname: '/onboarding', params: { preview: '1' } })} /> : null}
        <SettingsRow
          label={t("settings.cycleDetails")}
          onPress={() => router.push("/cycle")}
        />
        <SettingsRow
          label={t("settings.reminder")}
          value={
            preferences.reminderEnabled
              ? t("settings.enabledAt", {
                  time: formatTime(
                    preferences.reminderHour,
                    preferences.reminderMinute,
                  ),
                })
              : t("settings.disabled")
          }
          onPress={() => router.push("/settings/reminder")}
        />
      </Section>
      <Section title={ui.appearance}>
        <SettingsRow
          label={ui.appearance}
          value={ui[preferences.theme]}
          onPress={() => router.push("/settings/appearance")}
        />
      </Section>
      <Section title={t("settings.language")}>
        <SettingsRow
          label={t(`language.${preferences.language}`)}
          onPress={() => router.push("/settings/language")}
        />
      </Section>
      <Section title={t("settings.subscription")}>
        <SettingsRow
          label={t("settings.subscription")}
          value={status}
          onPress={() => router.push("/settings/subscription")}
        />
      </Section>
      <Section title={t("settings.information")}>
        <SettingsRow
          label={t("settings.privacy")}
          onPress={() => router.push("/privacy")}
        />
        <SettingsRow
          label={t("settings.disclaimer")}
          onPress={() => router.push("/disclaimer")}
        />
        <SettingsRow
          label={copy.termsTitle}
          onPress={() => router.push("/terms")}
        />
        <SettingsRow label={copy.deleteTitle} onPress={confirmDelete} />
        <SettingsRow
          label={t("settings.about")}
          onPress={() => router.push("/about")}
        />
      </Section>
    </Screen>
  );
}

function Section({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}
function formatTime(hour: number, minute: number) {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { marginBottom: spacing.lg },
    sectionTitle: {
      color: colors.secondary,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: '400',
      letterSpacing: 0.45,
      textTransform: "uppercase",
      marginBottom: spacing.sm,
      marginLeft: spacing.sm,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      overflow: "hidden",
    },
  });
