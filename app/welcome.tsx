import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { TEMPLATE_HEADERS, REQUIRED_COLUMNS } from '../src/domain/importTemplate';
import { F } from '../src/ui/fonts';
import { Button, GradeBadge, HIT } from '../src/ui/kit';
import { CtaButton } from '../src/ui/rows';
import { useSettings } from '../src/ui/settingsStore';
import { Text } from '../src/ui/Text';
import { useTheme, type Theme } from '../src/ui/theme';

// The first-start guide: six slides on where crags come from (packs, your own, a spreadsheet), logging an ascent and the
// backup. Shown once on a phone with no crags and no ascents (app/(tabs)/index.tsx), and again from Settings.

const SLIDES = ['hello', 'packs', 'own', 'excel', 'log', 'backup'] as const;
type Slide = (typeof SLIDES)[number];

export default function Welcome() {
  const { t } = useTranslation();
  const th = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const setWelcomeShown = useSettings((s) => s.setWelcomeShown);
  const [page, setPage] = useState(0);
  // Each slide is as tall as the space under the dots, so its buttons sit at the bottom.
  const [height, setHeight] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);

  // Seen once is enough: it does not come back by itself, even if the app is closed on a slide.
  useEffect(() => { setWelcomeShown(); }, [setWelcomeShown]);

  const goTo = (i: number) => {
    setPage(i);
    scroller.current?.scrollTo({ x: i * width, animated: true });
  };
  const next = () => goTo(Math.min(page + 1, SLIDES.length - 1));
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / width));

  const actions: Record<Slide, ReactNode> = {
    hello: <CtaButton label={t('welcome.next')} onPress={next} />,
    packs: <>
      <CtaButton label={t('welcome.packsButton')} onPress={() => router.push('/packs')} />
      <LaterButton label={t('welcome.later')} onPress={next} />
    </>,
    own: <CtaButton label={t('welcome.next')} onPress={next} />,
    excel: <>
      <Button label={t('importHelp.open')} variant="plain" onPress={() => router.push('/import-help')} />
      <CtaButton label={t('welcome.next')} onPress={next} style={{ marginTop: 10 }} />
    </>,
    log: <CtaButton label={t('welcome.next')} onPress={next} />,
    backup: <>
      <Button label={t('welcome.backupButton')} variant="plain" onPress={() => router.replace('/settings?open=backup')} />
      <CtaButton label={t('welcome.start')} onPress={close} style={{ marginTop: 10 }} />
    </>,
  };

  const last = page === SLIDES.length - 1;
  return (
    <View style={{ flex: 1, backgroundColor: th.bg, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, minHeight: 52 }}>
        <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={t('welcome.step', { n: page + 1, total: SLIDES.length })}>
          {SLIDES.map((s, i) => (
            <View key={s} style={{ width: i === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === page ? th.accent : th.line }} />
          ))}
        </View>
        {last ? null : (
          <Pressable onPress={close} hitSlop={HIT} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
            <Text style={{ color: th.muted, fontFamily: F.semi, fontSize: 15 }}>{t('welcome.skip')}</Text>
          </Pressable>
        )}
      </View>
      <ScrollView ref={scroller} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScrollEnd}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {SLIDES.map((s) => (
          <ScrollView key={s} style={{ width, height: height || undefined }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20 }}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              style={{ height: 210, borderRadius: 16, borderWidth: 1, borderColor: th.line, backgroundColor: th.surface, overflow: 'hidden' }}>
              <Picture slide={s} />
            </View>
            <Text accessibilityRole="header" style={{ color: th.ink, fontFamily: F.display, fontSize: 34, lineHeight: 36, textTransform: 'uppercase', marginTop: 20 }}>
              {t(`welcome.titles.${s}`)}
            </Text>
            <Text style={{ color: th.ink, fontSize: 17, lineHeight: 25, marginTop: 10 }}>{t(`welcome.bodies.${s}`)}</Text>
            <View style={{ flex: 1, minHeight: 20 }} />
            {actions[s]}
          </ScrollView>
        ))}
      </ScrollView>
    </View>
  );
}

function LaterButton({ label, onPress }: { label: string; onPress: () => void }) {
  const th = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 }}>
      <Text style={{ color: th.accent, fontFamily: F.semi, fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
}

// Example data in the pictures: names of places, the same in every language.
const PACKS = [{ name: 'Kamieniec', crags: 12, routes: 140, got: true }, { name: 'Strzelnica', crags: 8, routes: 95, got: false }, { name: 'Peklo', crags: 6, routes: 70, got: false }];
const SHEET_ROWS = [['Czarnorzeki', 'Kamieniec', 'Krowia', 'Rysa', 'VI.1'], ['Czarnorzeki', 'Kamieniec', 'Krowia', 'Filar', 'V+']];
const LOGGED = [{ grade: 'VI+', name: 'Samsara', style: 'rp' }, { grade: 'V', name: 'Muchozol', style: 'os' }] as const;

/** The drawing at the top of a slide: chalk lines or a small piece of the screen it talks about. */
function Picture({ slide }: { slide: Slide }) {
  const th = useTheme();
  const { t, i18n } = useTranslation();
  const card = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, backgroundColor: th.bg, borderWidth: 1, borderColor: th.line, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10 };
  switch (slide) {
    case 'hello':
      return <Center><Rock th={th} /></Center>;
    case 'packs':
      return (
        <View style={{ flex: 1, justifyContent: 'center', gap: 8, padding: 16 }}>
          {PACKS.map((p) => (
            <View key={p.name} style={card}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: th.ink, fontFamily: F.semi, fontSize: 14 }}>{p.name}</Text>
                <Text style={{ color: th.muted, fontSize: 12 }}>{t('welcome.packCounts', { crags: p.crags, routes: p.routes })}</Text>
              </View>
              {p.got
                ? <Text style={{ color: th.muted, fontFamily: F.semi, fontSize: 12 }}>{t('welcome.packGot')}</Text>
                : <Text style={{ color: th.onAccent, backgroundColor: th.accent, fontFamily: F.bold, fontSize: 12, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, overflow: 'hidden' }}>{t('packs.get')}</Text>}
            </View>
          ))}
        </View>
      );
    case 'own':
      return (
        <View style={{ flex: 1, justifyContent: 'center', gap: 10, padding: 16 }}>
          <Text style={{ color: th.muted, fontFamily: F.semi, fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase' }}>{t('welcome.ownField')}</Text>
          <View style={card}><Text style={{ color: th.muted, fontSize: 14 }}>{t('welcome.ownSearch')}</Text></View>
          <View style={{ ...card, backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: th.accent }}>
            <Ionicons name="add-circle" size={22} color={th.accent} />
            <Text style={{ color: th.accent, fontFamily: F.semi, fontSize: 14, flex: 1 }}>{t('welcome.ownAdd')}</Text>
          </View>
        </View>
      );
    case 'excel': {
      const head = TEMPLATE_HEADERS[i18n.language === 'pl' ? 'pl' : 'en'];
      const cell = { flex: 1, paddingVertical: 6, paddingHorizontal: 4, fontSize: 11 };
      return (
        <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
          <View style={{ borderWidth: 1, borderColor: th.outline, borderRadius: 6, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', backgroundColor: th.badge }}>
              {REQUIRED_COLUMNS.map((c) => <Text key={c} numberOfLines={1} style={{ ...cell, color: th.onBadge, fontFamily: F.semi }}>{head[c]}</Text>)}
            </View>
            {SHEET_ROWS.map((row) => (
              <View key={row[3]} style={{ flexDirection: 'row', backgroundColor: th.bg, borderTopWidth: 1, borderColor: th.line }}>
                {row.map((v, i) => <Text key={i} numberOfLines={1} style={{ ...cell, color: th.ink, fontFamily: i === 4 ? F.semi : F.body }}>{v}</Text>)}
              </View>
            ))}
          </View>
          <Text style={{ color: th.muted, fontSize: 12, textAlign: 'center', marginTop: 10 }}>{t('welcome.excelCaption')}</Text>
        </View>
      );
    }
    case 'log':
      return (
        <View style={{ flex: 1, gap: 8, padding: 16 }}>
          {LOGGED.map((r) => (
            <View key={r.name} style={card}>
              <GradeBadge text={r.grade} size="sm" />
              <Text style={{ color: th.ink, fontFamily: F.semi, fontSize: 14, flex: 1 }}>{r.name}</Text>
              <Text style={{ color: th.muted, fontSize: 12 }}>{t(`styles.${r.style}`)}</Text>
            </View>
          ))}
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: th.cta, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="add" size={36} color={th.onCta} />
            </View>
          </View>
        </View>
      );
    case 'backup':
      return <Center><BackupDrawing th={th} /></Center>;
  }
}

function Center({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

function Rock({ th }: { th: Theme }) {
  return (
    <Svg width={240} height={180} viewBox="0 0 220 170">
      <G fill="none" stroke={th.contour} strokeWidth={1.5}>
        <Path d="M0 40 C 60 10, 140 70, 220 25" />
        <Path d="M0 70 C 60 40, 140 100, 220 55" />
      </G>
      <Path d="M20 150 L70 70 L95 100 L125 45 L190 150 Z" fill={th.ink} />
      <Path d="M98 150 C 104 125, 112 112, 116 96" fill="none" stroke={th.accent} strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" />
    </Svg>
  );
}

function BackupDrawing({ th }: { th: Theme }) {
  return (
    <Svg width={240} height={175} viewBox="0 0 220 160">
      <Rect x={30} y={30} width={56} height={100} rx={10} fill="none" stroke={th.ink} strokeWidth={3} />
      <Rect x={40} y={44} width={36} height={66} rx={3} fill={th.soft} />
      <Path d="M96 80 H128" stroke={th.accent} strokeWidth={3} strokeDasharray="4 5" strokeLinecap="round" />
      <Path d="M122 72 L132 80 L122 88" fill="none" stroke={th.accent} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M140 56 H164 L172 64 H196 V120 H140 Z" fill={th.ink} />
      <Path d="M156 92 L165 101 L182 82" fill="none" stroke={th.bg} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
