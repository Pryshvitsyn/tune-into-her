import { useState } from "react";
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';


import { useApp } from "../context/AppContext";
import { isEstimatedPeriodDate } from "../domain/cycle/calendarPeriodEstimate";
import { dateOnlyToLocalDate, toDateOnly, type DateOnly } from "../domain/cycle/dateOnly";
import { useInterface } from "../i18n/useInterface";
import { useTheme } from "../theme/useTheme";

import { AppText as Text } from './AppText';
type DateSelection = {
  initial: DateOnly | null;
  selected: DateOnly | null;
  maximum: DateOnly;
  onSelect(day: DateOnly): void;
};

export function CycleCalendar({ compact = false, picker }: { compact?: boolean; picker?: DateSelection }) {
  const { cycleSettings, preferences, now: currentTime } = useApp();
  const { colors } = useTheme();
  const c = useInterface();
  const { width, fontScale } = useWindowDimensions();
  const gridWidth = Math.max(width - 48, (width - 48) * fontScale);
  const [offset, setOffset] = useState(() => {
    if (!picker) return 0;
    const start = dateOnlyToLocalDate(picker.initial && picker.initial <= picker.maximum ? picker.initial : picker.maximum);
    const today = currentTime();
    return (start.getFullYear() - today.getFullYear()) * 12 + start.getMonth() - today.getMonth();
  });
  const now = currentTime();
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const locale =
    preferences.language === "mbf"
      ? "ms"
      : preferences.language === "zh-Hans"
        ? "zh-CN"
        : preferences.language;
  const cells = (() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const monday = (first.getDay() + 6) % 7;
    return Array.from(
      { length: 42 },
      (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - monday + i),
    );
  })();
  const GridContainer = picker ? View : ScrollView;
  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: compact ? 4 : 20,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={c.previousMonth}
          onPress={() => setOffset((n) => n - 1)}
          style={compact ? { minWidth: 44, minHeight: 44, paddingHorizontal: 10, paddingVertical: 6, alignItems: "center", justifyContent: "center" } : { padding: 15 }}
        >
          <Text accessible={false} allowFontScaling={false} style={{ color: colors.text, fontSize: 28, ...(compact ? { lineHeight: 32 } : {}) }}>‹</Text>
        </Pressable>
        <Text style={{ color: colors.text, fontSize: 20, lineHeight: 28, flex: 1, textAlign: "center" }}>
          {month.toLocaleDateString(locale, { month: "long", year: "numeric" })}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={c.nextMonth}
          disabled={!!picker && toDateOnly(new Date(month.getFullYear(), month.getMonth() + 1, 1)) > picker.maximum}
          onPress={() => setOffset((n) => n + 1)}
          style={compact ? { minWidth: 44, minHeight: 44, paddingHorizontal: 10, paddingVertical: 6, alignItems: "center", justifyContent: "center" } : { padding: 15 }}
        >
          <Text accessible={false} allowFontScaling={false} style={{ color: colors.text, fontSize: 28, ...(compact ? { lineHeight: 32 } : {}) }}>›</Text>
        </Pressable>
      </View>
      <GridContainer {...(picker ? {} : { horizontal: true, showsHorizontalScrollIndicator: fontScale > 1, contentContainerStyle: { minWidth: gridWidth } })}>
      <View style={{ width: picker ? "100%" : gridWidth, flexDirection: "row", flexWrap: "wrap" }}>
        {Array.from({ length: 7 }, (_, i) => (
          <Text
            key={i}
            style={{
              width: "14.2857%",
              textAlign: "center",
              color: colors.secondary,
              paddingVertical: compact ? 1 : 10,
              ...(compact ? { fontSize: 14, lineHeight: 20 } : {}),
            }}
          >
            {cells[i]!.toLocaleDateString(locale, {
              weekday: "short",
            })}
          </Text>
        ))}
        {cells.map((date) => {
          const key = toDateOnly(date);
          if (picker) {
            const disabled = key > picker.maximum;
            const selected = key === picker.selected;
            return <Pressable key={key} accessibilityRole="button" accessibilityLabel={date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              accessibilityState={{ selected, disabled }} disabled={disabled} onPress={() => picker.onSelect(key)}
              style={{ width: "14.2857%", minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: selected ? colors.card : colors.text, opacity: disabled ? 0.32 : date.getMonth() === month.getMonth() ? 1 : 0.62,
                backgroundColor: selected ? colors.primary : 'transparent', borderWidth: 1,
                borderColor: key === toDateOnly(now) ? colors.primary : 'transparent', borderRadius: 20,
                minWidth: 34, paddingVertical: 5, textAlign: 'center' }}>{date.getDate()}</Text>
            </Pressable>;
          }
          const estimatedPeriod = isEstimatedPeriodDate(cycleSettings, key);
          return (
            <View
              key={key}
              style={{
                width: "14.2857%",
                minHeight: compact ? 34 : 46,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                accessibilityLabel={`${date.toLocaleDateString(locale)}${estimatedPeriod ? `, ${c.estimatedPeriod}` : ""}`}
                style={{
                  color:
                    date.getMonth() !== month.getMonth()
                      ? colors.secondary
                      : colors.text,
                  textAlign: "center",
                  borderRadius: 18,
                  paddingVertical: compact ? 5 : 9,
                  paddingHorizontal: compact ? 6 : 9,
                  ...(compact ? { fontSize: 14, lineHeight: 20 } : {}),
                  backgroundColor:
                    estimatedPeriod ? colors.overlay : "transparent",
                  fontWeight: "400",
                  textDecorationLine: key === toDateOnly(now) ? "underline" : "none",
                }}
              >
                {date.getDate()}
              </Text>
            </View>
          );
        })}
      </View>
      </GridContainer>
      {!picker && <Text
        style={{
          color: colors.secondary,
          fontSize: 14,
          lineHeight: compact ? 20 : 22,
          marginVertical: compact ? 4 : 24,
        }}
      >
        {c.estimatedPeriod} · {c.wellbeing}
      </Text>}
    </View>
  );
}
