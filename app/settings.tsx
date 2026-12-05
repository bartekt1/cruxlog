import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { ROUTE_SYSTEMS } from '../src/domain/grades';
import type { Lang } from '../src/domain/settings';
import i18n from '../src/i18n';
import { BusyOverlay } from '../src/ui/BusyOverlay';
import { FoldSection } from '../src/ui/Fold';
import { Chip, ChipRow, Label } from '../src/ui/kit';
import { NavRow } from '../src/ui/NavRow';
import { BackupSection } from '../src/ui/settings/BackupSection';
import { ImportSection } from '../src/ui/settings/ImportSection';
import { ProposalSection } from '../src/ui/settings/ProposalSection';
import { UpdateSection } from '../src/ui/settings/UpdateSection';
import { useRunner } from '../src/ui/settings/run';
import { useSettings } from '../src/ui/settingsStore';
import { useTheme } from '../src/ui/theme';

export default function Settings() {
  const { t } = useTranslation();
  const th = useTheme();
  const s = useSettings();
  const { run, busy } = useRunner();
  const router = useRouter();
  // The guide's "Set up backup" opens Settings with the backup section open.
  const { open } = useLocalSearchParams<{ open?: string }>();

  const setLanguage = (lang: Lang) => {
    s.setLanguage(lang);
    i18n.changeLanguage(lang);
  };

  return (
    <ScrollView style={{ backgroundColor: th.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
      <NavRow title={t('welcome.open')} subtitle={t('welcome.openHint')} onPress={() => router.push('/welcome')} />
      <FoldSection title={t('settings.sectionLook')}
        summary={[i18n.language === 'pl' ? 'Polski' : 'English', t(`settings.themes.${s.themeMode}`), s.routeSystem.toUpperCase()].join(' · ')}>
      <Label>{t('settings.language')}</Label>
      <ChipRow>
        <Chip label="Polski" on={i18n.language === 'pl'} onPress={() => setLanguage('pl')} />
        <Chip label="English" on={i18n.language === 'en'} onPress={() => setLanguage('en')} />
      </ChipRow>
      <Label>{t('settings.theme')}</Label>
      <ChipRow>
        {(['system', 'light', 'dark'] as const).map((m) => <Chip key={m} label={t(`settings.themes.${m}`)} on={s.themeMode === m} onPress={() => s.setThemeMode(m)} />)}
      </ChipRow>
      <Label>{t('settings.routeGrades')}</Label>
      <ChipRow>
        {ROUTE_SYSTEMS.map((x) => <Chip key={x} label={x.toUpperCase()} on={s.routeSystem === x} onPress={() => s.setRouteSystem(x)} />)}
      </ChipRow>
      </FoldSection>
      <ImportSection run={run} busy={busy} />
      <ProposalSection run={run} busy={busy} />
      <BackupSection run={run} busy={busy} open={open === 'backup'} />
      <UpdateSection run={run} busy={busy} />
      <BusyOverlay />
    </ScrollView>
  );
}
