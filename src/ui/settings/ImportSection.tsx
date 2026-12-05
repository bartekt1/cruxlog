import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { importedUsage, removeImported } from '../../db/repo';
import { ask } from '../confirm';
import { FoldSection, MoreText } from '../Fold';
import { Button, Label, LinkButton } from '../kit';
import { Text } from '../Text';
import { useTheme } from '../theme';
import { showBusy } from '../busy';
import { useCsvImport } from './csvImport';
import type { Run } from './run';

/** Settings › crags and routes: packs, the user's own crags and routes, importing CSV files (route lists or crag positions) and removing imported ones. */
export function ImportSection({ run, busy }: { run: Run; busy: boolean }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const { t } = useTranslation();
  const th = useTheme();

  const doCsv = useCsvImport(run);

  const doRemoveImported = () => run(async () => {
    const n = await importedUsage(db);
    if (!n.routes && !n.crags) return t('settings.removeImportedNone');
    const ok = await ask(t('settings.removeImportedTitle'), t('settings.removeImportedConfirm', n), t('common.delete'), t('common.cancel'));
    if (!ok) return;
    showBusy(t('busy.removing'));
    await removeImported(db);
    return t('settings.removeImportedDone', n);
  });

  return (
    <FoldSection title={t('settings.sectionCrags')} summary={t('settings.sectionCragsSummary')}>
      <Label>{t('packs.title')}</Label>
      <Text style={{ color: th.muted }}>{t('packs.settingsHelp')}</Text>
      <Button label={t('packs.open')} onPress={() => router.push('/packs')} disabled={busy} />
      <Label>{t('mine.title')}</Label>
      <Text style={{ color: th.muted }}>{t('mine.rowHint')}</Text>
      <Button label={t('mine.open')} variant="plain" onPress={() => router.push('/mine')} disabled={busy} />
      <Label>{t('settings.csv')}</Label>
      <MoreText short={t('settings.csvShort')} long={t('settings.csvHelp')} />
      <LinkButton label={t('importHelp.open')} onPress={() => router.push('/import-help')} />
      <Button label={t('settings.csv')} variant="plain" onPress={doCsv} disabled={busy} />
      <View style={{ marginTop: 8 }}><MoreText short={t('settings.removeImportedShort')} long={t('settings.removeImportedHelp')} /></View>
      <Button label={t('settings.removeImported')} onPress={doRemoveImported} disabled={busy} variant="plain" />
    </FoldSection>
  );
}
