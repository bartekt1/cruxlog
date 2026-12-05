import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useSQLiteContext } from 'expo-sqlite';
import { useTranslation } from 'react-i18next';
import { applyCragPositions, applyImport } from '../../db/repo';
import { AppError } from '../../domain/errors';
import { detectFormat, parsePositionsCsv } from '../../domain/flatImport';
import { MissingColumnsError, planFromFiles, SpreadsheetFileError, UnknownFileError } from '../../domain/importPlan';
import { showBusy } from '../busy';
import { ask } from '../confirm';
import type { Run } from './run';

/**
 * Picks CSV files and imports them: route lists (docs/IMPORT.md) or a file of crag positions only. Asks before writing.
 * Used in Settings › crags and routes and on the import help screen.
 */
export function useCsvImport(run: Run): () => Promise<void> {
  const db = useSQLiteContext();
  const { t } = useTranslation();

  return () => run(async () => {
    // Some Android file managers report CSV files as Excel or plain binary, so accept those too. Excel files themselves can
    // be picked as well, so the user is told to save them as CSV instead of seeing them greyed out.
    const res = await DocumentPicker.getDocumentAsync({
      type: ['text/*', 'text/csv', 'text/comma-separated-values', 'application/csv', 'application/vnd.ms-excel', 'application/octet-stream',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.oasis.opendocument.spreadsheet'],
      multiple: true, copyToCacheDirectory: true,
    });
    if (res.canceled) return;
    const texts: Record<string, string> = {};
    for (const a of res.assets) texts[a.name.toLowerCase()] = await new File(a.uri).text();
    const only = Object.values(texts);
    if (only.length === 1 && detectFormat(only[0]) === 'positions') return importPositions(only[0]);
    let plan;
    try {
      plan = planFromFiles(texts);
    } catch (e) {
      if (e instanceof SpreadsheetFileError) throw new AppError('importHelp.isExcel', { file: e.file });
      if (e instanceof UnknownFileError) throw new AppError('settings.csvUnknown', { file: e.file });
      if (e instanceof MissingColumnsError) throw new AppError('settings.csvMissingColumns', { file: e.file, columns: e.columns.join(', ') });
      throw e;
    }
    if (plan.errors.length) {
      const first = plan.errors.slice(0, 8).map((e) => `${e.file}, ${t('settings.csvLine', { line: e.line })}: ${e.message}`).join('\n');
      throw new AppError('settings.csvErrorList', { count: plan.errors.length, list: first });
    }
    const ok = await ask(
      t('settings.csvConfirmTitle'),
      t('settings.csvConfirm', { crags: plan.crags.length, routes: plan.routes.length }),
      t('settings.csvConfirmYes'), t('common.cancel'),
    );
    if (!ok) return;
    showBusy(t('busy.importing'));
    const done = await applyImport(db, plan);
    return t('settings.csvDone', done) + (done.taken ? `\n\n${t('settings.csvTaken', { count: done.taken })}` : '');
  });

  // A file with crag positions only (crag or key, lat, lng): fills in the map pins of crags already in the app.
  async function importPositions(text: string) {
    const rows = parsePositionsCsv(text);
    if (!rows.length) throw new AppError('settings.positionsNone');
    const approx = rows.filter((r) => r.approx).length;
    const ok = await ask(t('settings.csvConfirmTitle'),
      t('settings.positionsConfirm', { count: rows.length }) + (approx ? `\n\n${t('settings.positionsApprox', { count: approx })}` : ''),
      t('settings.csvConfirmYes'), t('common.cancel'));
    if (!ok) return;
    showBusy(t('busy.importing'));
    const { updated, kept, unmatched } = await applyCragPositions(db, rows);
    const names = unmatched.slice(0, 8).map((r) => r.name || r.key).join(', ');
    return t('settings.positionsDone', { count: updated })
      + (kept ? `\n\n${t('settings.positionsKept', { count: kept })}` : '')
      + (unmatched.length ? `\n\n${t('settings.positionsUnmatched', { count: unmatched.length, names })}` : '');
  }
}
