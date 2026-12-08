import type { SupportedLanguage } from "../../config/constants";
import copy from "../../i18n/interface.json";
import { calendarDayDifference, type DateOnly } from "../cycle/dateOnly";
/** Stable across theme/locale changes; no randomness or network. */
export function dailyReminders(date: DateOnly, language: SupportedLanguage) {
  const c = copy[language];
  const day = calendarDayDifference("2020-01-01", date);
  const attention = [
    { id: "listen", text: c.listen },
    { id: "wellbeing", text: c.wellbeing },
    { id: "ask", text: c.ask },
    { id: "periodPrivacy", text: c.periodPrivacy },
  ];
  const thanks = {
    id: "gratitude",
    text: day % 2 === 0 ? c.gratitude : c.thanks,
  };
  const index = ((day % attention.length) + attention.length) % attention.length;
  const lines = [attention[index]!, attention[(index + 1) % attention.length]!, thanks];
  return lines.slice(day % 3).concat(lines.slice(0, day % 3));
}

// Until the new editorial packages are approved, use the two existing localized prompts.
// A package keeps its gratitude prompt in preview, Today and history in every language.
export function gratitudeForCue(cueId: string, language: SupportedLanguage): string {
  const serial = Number(cueId.slice(cueId.lastIndexOf('_') + 1));
  return serial % 2 === 0 ? copy[language].gratitude : copy[language].thanks;
}
