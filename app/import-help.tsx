import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { importTemplateXlsx, REQUIRED_COLUMNS, TEMPLATE_COLUMNS, TEMPLATE_EXAMPLES, TEMPLATE_HEADERS, type TemplateColumn } from '../src/domain/importTemplate';
import { XLSX_MIME } from '../src/domain/xlsx';
import { hideBusy } from '../src/ui/busy';
import { BusyOverlay } from '../src/ui/BusyOverlay';
import { F } from '../src/ui/fonts';
import { Button } from '../src/ui/kit';
import { useCsvImport } from '../src/ui/settings/csvImport';
import { useRunner } from '../src/ui/settings/run';
import { Text } from '../src/ui/Text';
import { useTheme } from '../src/ui/theme';

/** How to prepare a list of crags and routes in a spreadsheet, the template to send to oneself, and the import itself. */
export default function ImportHelp() {
  const { t, i18n } = useTranslation();
  const th = useTheme();
  const { run, busy } = useRunner();
  const doCsv = useCsvImport(run);
  const lang = i18n.language === 'pl' ? 'pl' : 'en';
  const head = TEMPLATE_HEADERS[lang];
  const example = TEMPLATE_EXAMPLES[lang][0];
  const optional = TEMPLATE_COLUMNS.filter((c) => !REQUIRED_COLUMNS.includes(c));

  const sendTemplate = () => run(async () => {
    const bytes = importTemplateXlsx(lang, {
      sheet: t('importHelp.sheet'), helpSheet: t('importHelp.helpSheet'),
      helpHead: [t('importHelp.helpColumn'), t('importHelp.helpRequired'), t('importHelp.helpWhat'), t('importHelp.helpExample')],
      yes: t('importHelp.yes'), no: t('importHelp.no'),
      describe: Object.fromEntries(TEMPLATE_COLUMNS.map((c) => [c, t(`importHelp.cols.${c}`)])) as Record<TemplateColumn, string>,
    });
    const file = new File(Paths.cache, `${t('importHelp.file')}.xlsx`);
    if (file.exists) file.delete();
    file.create();
    file.write(bytes);
    hideBusy(); // the share sheet comes next
    await Sharing.shareAsync(file.uri, { mimeType: XLSX_MIME, dialogTitle: t('importHelp.send') });
  }, t('busy.preparingFile'));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ backgroundColor: th.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <Para>{t('importHelp.intro')}</Para>
        <View style={{ marginTop: 14, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: th.line, backgroundColor: th.surface }}>
          <Para muted>{t('importHelp.sendHint')}</Para>
          <Button label={t('importHelp.send')} onPress={sendTemplate} disabled={busy} />
        </View>

        <Heading>{t('importHelp.requiredTitle')}</Heading>
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: th.line, backgroundColor: th.surface }}>
          {REQUIRED_COLUMNS.map((c, i) => (
            <View key={c} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderTopWidth: i ? 1 : 0, borderColor: th.line }}>
              <Text style={{ color: th.ink, fontFamily: F.semi, fontSize: 15 }}>{head[c]}</Text>
              <Text style={{ color: th.muted, fontSize: 15, flexShrink: 1, textAlign: 'right' }}>{String(example[c] ?? '')}</Text>
            </View>
          ))}
        </View>
        <Para>{t('importHelp.oneRow')}</Para>
        <Para>{t('importHelp.grades')}</Para>

        <Heading>{t('importHelp.optionalTitle')}</Heading>
        <Para muted>{t('importHelp.optionalHint')}</Para>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {optional.map((c) => (
            <Text key={c} style={{ color: th.ink, fontSize: 13, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: th.line, backgroundColor: th.surface }}>{head[c]}</Text>
          ))}
        </View>
        <Para muted>{t('importHelp.latLng')}</Para>

        <Heading>{t('importHelp.saveTitle')}</Heading>
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: th.line, backgroundColor: th.surface, paddingHorizontal: 12 }}>
          <Text style={{ color: th.ink, fontSize: 15, lineHeight: 21, paddingVertical: 10 }}>{t('importHelp.saveExcel')}</Text>
          <Text style={{ color: th.ink, fontSize: 15, lineHeight: 21, paddingVertical: 10, borderTopWidth: 1, borderColor: th.line }}>{t('importHelp.saveSheets')}</Text>
        </View>
        <Para muted>{t('importHelp.move')}</Para>

        <Heading>{t('importHelp.loadTitle')}</Heading>
        <Para>{t('importHelp.loadHint')}</Para>
        <Button label={t('importHelp.pick')} onPress={doCsv} disabled={busy} />
      </ScrollView>
      <BusyOverlay />
    </View>
  );
}

function Heading({ children }: { children: ReactNode }) {
  const th = useTheme();
  return <Text accessibilityRole="header" style={{ color: th.accent, fontFamily: F.display, fontSize: 21, textTransform: 'uppercase', marginTop: 22, marginBottom: 6 }}>{children}</Text>;
}

function Para({ children, muted }: { children: ReactNode; muted?: boolean }) {
  const th = useTheme();
  return <Text style={{ color: muted ? th.muted : th.ink, fontSize: muted ? 14 : 15, lineHeight: muted ? 20 : 22, marginTop: 6 }}>{children}</Text>;
}
