import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useApp } from '../context/AppContext';
import { recordSupply } from '../domain/content/choiceSelection';
import type { SupplyStatus } from '../domain/content/types';
import type { DateOnly } from '../domain/cycle/dateOnly';
import { useTheme } from '../theme/useTheme';

import { AppText } from './AppText';

const responses = ['open', 'enough', 'declined'] as const;
const labels = {
  en: ['Still needed', 'Already enough', 'No help wanted', 'Could not save. Try again.'],
  ru: ['Ещё нужно', 'Запаса хватает', 'Помощь не нужна', 'Не удалось сохранить. Можно повторить.'],
  uk: ['Ще потрібно', 'Запасу вистачає', 'Допомога не потрібна', 'Не вдалося зберегти. Можна повторити.'],
  fr: ['Encore besoin', 'Stock suffisant', 'Aide déclinée', 'Échec de l’enregistrement. Réessayer.'],
  it: [
    'Servono ancora',
    'Scorta sufficiente',
    'Nessun aiuto richiesto',
    'Salvataggio non riuscito. Riprova.',
  ],
  de: [
    'Noch benötigt',
    'Vorrat reicht',
    'Keine Hilfe gewünscht',
    'Speichern fehlgeschlagen. Erneut versuchen.',
  ],
  es: ['Aún hacen falta', 'Hay suficientes', 'No desea ayuda', 'No se pudo guardar. Reintentar.'],
  hi: ['अभी भी ज़रूरत है', 'काफ़ी हैं', 'मदद नहीं चाहिए', 'सेव नहीं हुआ। फिर कोशिश करें।'],
  'zh-Hans': ['仍然需要', '存量充足', '不需要帮忙', '未能保存，请重试。'],
  ms: ['Masih perlu', 'Bekalan mencukupi', 'Tidak mahu bantuan', 'Gagal disimpan. Cuba lagi.'],
  mbf: ['Masih perlu', 'Barang sudah cukup', 'Tak mahu bantuan', 'Tak dapat simpan. Cuba lagi.'],
};
export function SupplyOptions({ date, id, close }: { date: DateOnly; id: string; close(): void }) {
  const { selectionStore, preferences } = useApp();
  const { colors } = useTheme();
  const copy = labels[preferences.language];
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle');
  const save = async (answer: SupplyStatus) => {
    setState('saving');
    try {
      await recordSupply(selectionStore, date, id, answer);
      close();
    } catch {
      setState('error');
    }
  };
  return (
    <View style={{ marginTop: 16 }}>
      {responses.map((answer, i) => (
        <Pressable
          key={answer}
          accessibilityRole="button"
          disabled={state === 'saving'}
          onPress={() => void save(answer)}
          style={{ minHeight: 46, justifyContent: 'center', borderTopWidth: 1, borderColor: colors.border }}
        >
          <AppText style={{ color: colors.primary, fontSize: 16 }}>{copy[i]}</AppText>
        </Pressable>
      ))}
      {state === 'error' && (
        <AppText accessibilityRole="alert" style={{ color: colors.danger }}>
          {copy[3]}
        </AppText>
      )}
    </View>
  );
}
