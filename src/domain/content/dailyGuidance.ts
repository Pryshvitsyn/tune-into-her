import type { SupportedLanguage } from "../../config/constants";
import copy from "../../i18n/interface.json";
import { calendarDayDifference, type DateOnly } from "../cycle/dateOnly";

import { choiceEnabled, phrase } from './choice';

const attentionIds = [1,2,3,4,7,8,9,10,11,12];
/** Stable across theme/locale changes; no randomness or network. */
export function dailyReminders(date: DateOnly, language: SupportedLanguage, cueId?: string) {
  const c = copy[language];
  const day = calendarDayDifference("2020-01-01", date);
  if (cueId ? cueId.startsWith('cf1_') : choiceEnabled()) {
    const detail = (n:number) => {
      const index = ((n % attentionIds.length) + attentionIds.length) % attentionIds.length;
      const id = 'reminders_' + String(attentionIds[index]).padStart(3,'0');
      return {id, text:phrase(language,id)};
    };
    return [detail(day),detail(day+5),{id:'gratitude',text:gratitudeForCue(cueId ?? 'cf1_demo_'+Math.abs(day),language)}];
  }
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

// A package keeps its gratitude prompt in preview, Today and history in every language.
export function gratitudeForCue(cueId: string, language: SupportedLanguage): string {
  const serial = Number(cueId.slice(cueId.lastIndexOf('_') + 1));
  if (cueId.startsWith('cf1_')) return phrase(language,serial%2===0 ? 'reminders_005' : 'reminders_006');
  return serial % 2 === 0 ? copy[language].gratitude : copy[language].thanks;
}
