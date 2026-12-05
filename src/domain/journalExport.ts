import { sheetName, xlsxFile, type Cell } from './xlsx';
import { feltGrade, formatGrade, routeGrade, type AscentStyle, type GradeSystem, type RouteType } from './grades';

// The logbook as an Excel file (.xlsx, src/domain/xlsx.ts). A CSV did not do: Sheets on Android read Polish letters in the
// wrong encoding.

/** One ascent with everything the export writes. */
export type JournalExportRow = {
  date: string; style: AscentStyle; attempts: number; rating: number | null; felt_grade_index: number | null;
  notes: string; weather: string; partner_name: string | null;
  route_name: string; type: RouteType; grade_index: number; grade_label: string; grade_system: GradeSystem;
  sector_name: string; crag_name: string; region_name: string | null;
};

/** The columns, in file order. */
export const JOURNAL_COLUMNS = ['date', 'route', 'grade', 'felt', 'type', 'crag', 'sector', 'region', 'style', 'attempts', 'rating', 'partner', 'weather', 'notes'] as const;
export type JournalColumn = (typeof JOURNAL_COLUMNS)[number];

/** The column titles and the words the export needs, already translated. */
export type JournalLabels = {
  columns: Record<JournalColumn, string>;
  styles: Record<AscentStyle, string>;
  types: Record<RouteType, string>;
  sheet: string;
};

/** The table: a header row, then one row per ascent in the given order. Numbers stay numbers. */
export function journalTable(rows: JournalExportRow[], system: GradeSystem, labels: JournalLabels): Cell[][] {
  const head = JOURNAL_COLUMNS.map((k) => labels.columns[k]);
  return [head, ...rows.map((r) => {
    const felt = feltGrade(r.felt_grade_index, r.grade_index);
    return [
      r.date, r.route_name, routeGrade(r, system), felt == null ? '' : formatGrade(felt, system, r.type), labels.types[r.type] ?? r.type,
      r.crag_name, r.sector_name, r.region_name ?? '', labels.styles[r.style] ?? r.style, r.attempts, r.rating,
      r.partner_name ?? '', r.weather, r.notes,
    ];
  })];
}

const WIDTHS: Record<JournalColumn, number> = {
  date: 11, route: 26, grade: 9, felt: 9, type: 11, crag: 20, sector: 18, region: 18, style: 8, attempts: 9, rating: 7, partner: 14, weather: 16, notes: 40,
};

/** The logbook as the bytes of an .xlsx file with one sheet. */
export function journalXlsx(rows: JournalExportRow[], system: GradeSystem, labels: JournalLabels): Uint8Array {
  return xlsxFile([{
    name: sheetName(labels.sheet, 'Sheet1'), rows: journalTable(rows, system, labels),
    widths: JOURNAL_COLUMNS.map((k) => WIDTHS[k]), freezeHeader: true,
  }]);
}

export { columnName, xmlText } from './xlsx';
