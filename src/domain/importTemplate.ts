// The template for the user's own crags and routes: an Excel file with the columns of the import (src/domain/flatImport.ts,
// docs/IMPORT.md), two made-up example rows and a second sheet that explains each column. The user fills it in, saves it as
// CSV and imports it. The column names are the import's own, in the app's language, so a filled-in file imports as it is.
import type { Lang } from './settings';
import { XLSX_STYLE, xlsxFile, type Cell } from './xlsx';

export const TEMPLATE_COLUMNS = [
  'region', 'area', 'crag', 'name', 'grade',
  'sector', 'group', 'type', 'gradeSystem', 'length', 'bolts', 'author', 'year', 'description',
  'lat', 'lng', 'approx', 'cragDescription', 'approach', 'cragId', 'routeId',
] as const;
export type TemplateColumn = (typeof TEMPLATE_COLUMNS)[number];

/** The columns every row must have. */
export const REQUIRED_COLUMNS: readonly TemplateColumn[] = ['region', 'area', 'crag', 'name', 'grade'];

/** Header names the import knows (any case; Polish letters optional). */
export const TEMPLATE_HEADERS: Record<Lang, Record<TemplateColumn, string>> = {
  pl: {
    region: 'Region', area: 'Rejon', crag: 'Skała', name: 'Nazwa', grade: 'Wycena', sector: 'Sektor', group: 'Grupa', type: 'Typ',
    gradeSystem: 'Skala_wycen', length: 'Długość', bolts: 'Przeloty', author: 'Autor', year: 'Rok', description: 'Opis',
    lat: 'Lat', lng: 'Lng', approx: 'Przybliżone', cragDescription: 'Opis_skały', approach: 'Dojście', cragId: 'ID_skały', routeId: 'ID_drogi',
  },
  en: {
    region: 'Region', area: 'Area', crag: 'Crag', name: 'Name', grade: 'Grade', sector: 'Sector', group: 'Group', type: 'Type',
    gradeSystem: 'Grade_system', length: 'Length_m', bolts: 'Bolts', author: 'Author', year: 'Year', description: 'Description',
    lat: 'Lat', lng: 'Lng', approx: 'Approx', cragDescription: 'Crag_description', approach: 'Approach', cragId: 'Crag_id', routeId: 'Route_id',
  },
};

/** Made-up example rows (not real crags, so importing them by mistake is easy to spot and undo). */
export const TEMPLATE_EXAMPLES: Record<Lang, Partial<Record<TemplateColumn, Cell>>[]> = {
  pl: [
    {
      region: 'Przykładowy region', area: 'Przykładowy rejon', crag: 'Skała Pierwsza', name: 'Rysa przy drzewie', grade: 'VI.1',
      sector: 'Ściana zachodnia', type: 'droga', gradeSystem: 'kr', length: 18, bolts: 6, author: 'Jan Kowalski', year: 2019,
      description: 'Rysą do ringu, dalej płytą', lat: 49.7444, lng: 21.7833, cragDescription: 'Lita ściana przy szlaku', approach: '10 min od parkingu',
    },
    { region: 'Przykładowy region', area: 'Przykładowy rejon', crag: 'Skała Pierwsza', name: 'Okap', grade: '7a', sector: 'Ściana zachodnia', gradeSystem: 'fr', length: 15, bolts: 5 },
  ],
  en: [
    {
      region: 'Example region', area: 'Example area', crag: 'First Crag', name: 'Crack by the tree', grade: '6b',
      sector: 'West face', type: 'route', gradeSystem: 'fr', length: 18, bolts: 6, author: 'Jane Smith', year: 2019,
      description: 'Up the crack to the ring, then the slab', lat: 49.7444, lng: 21.7833, cragDescription: 'Solid wall by the trail', approach: '10 min from the car park',
    },
    { region: 'Example region', area: 'Example area', crag: 'First Crag', name: 'Roof', grade: 'VI+', sector: 'West face', gradeSystem: 'uiaa', length: 15, bolts: 5 },
  ],
};

/** The translated words of the file. */
export type TemplateLabels = {
  sheet: string;
  helpSheet: string;
  /** Column, required, what goes in, example. */
  helpHead: [string, string, string, string];
  yes: string;
  no: string;
  describe: Record<TemplateColumn, string>;
};

const WIDTH: Partial<Record<TemplateColumn, number>> = {
  region: 20, area: 20, crag: 18, name: 24, grade: 9, sector: 18, group: 16, description: 30, cragDescription: 28, approach: 22,
};

/** The template sheet: the header, then the example rows. */
export function templateTable(lang: Lang): Cell[][] {
  return [
    TEMPLATE_COLUMNS.map((c) => TEMPLATE_HEADERS[lang][c]),
    ...TEMPLATE_EXAMPLES[lang].map((row) => TEMPLATE_COLUMNS.map((c) => row[c] ?? null)),
  ];
}

/** The template as the bytes of an .xlsx file: the sheet to fill in, then one that explains the columns. */
export function importTemplateXlsx(lang: Lang, labels: TemplateLabels): Uint8Array {
  const first = TEMPLATE_EXAMPLES[lang][0];
  return xlsxFile([
    {
      name: labels.sheet, rows: templateTable(lang), freezeHeader: true,
      widths: TEMPLATE_COLUMNS.map((c) => WIDTH[c] ?? 12),
      headStyles: TEMPLATE_COLUMNS.map((c) => (REQUIRED_COLUMNS.includes(c) ? XLSX_STYLE.headRequired : XLSX_STYLE.headOptional)),
    },
    {
      name: labels.helpSheet, widths: [18, 13, 60, 24], bodyStyle: XLSX_STYLE.wrap,
      rows: [
        labels.helpHead,
        ...TEMPLATE_COLUMNS.map((c) => [TEMPLATE_HEADERS[lang][c], REQUIRED_COLUMNS.includes(c) ? labels.yes : labels.no, labels.describe[c], first[c] ?? null]),
      ],
    },
  ]);
}
