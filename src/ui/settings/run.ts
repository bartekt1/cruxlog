import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { hideBusy, showBusy } from '../busy';
import { showError } from '../errors';

/**
 * Runs a Settings action with the buttons off; the returned text (if any) is shown in an alert, an error too.
 * `status` shows the busy overlay at once; an action that first asks something calls `showBusy` itself after that.
 */
export type Run = (fn: () => Promise<string | void>, status?: string) => Promise<void>;

/**
 * The runner for a screen with such actions (Settings, the import help): results go to an alert so they are seen even
 * when the button is far down the screen; long work shows a card in the middle of the screen (BusyOverlay, which the
 * screen renders) with what is happening. It goes away before the result.
 */
export function useRunner(): { run: Run; busy: boolean } {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const run: Run = async (fn, status) => {
    setBusy(true);
    if (status) showBusy(status);
    let msg: string | void = undefined;
    let error: unknown = null;
    try {
      msg = await fn();
    } catch (e) {
      error = e;
    } finally {
      hideBusy();
      setBusy(false);
    }
    if (error) showError(error);
    else if (msg) Alert.alert(t('settings.done'), msg);
  };
  return { run, busy };
}
