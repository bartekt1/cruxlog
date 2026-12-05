import { strFromU8, unzipSync } from 'fflate';

// Reads the user's spreadsheet (.xlsx from Excel, Google Sheets or LibreOffice) into rows of text, so a list of crags and
// routes imports straight from the file, without saving it as CSV first. Only cell values are read (no formulas, dates
// or formatting); the result goes through the same checks as a CSV (src/domain/importPlan.ts).

/** A file that is not an .xlsx we can read (e.g. an old .xls or an .ods); the user is told to save it as .xlsx or CSV. */
export class UnreadableSpreadsheetError extends Error {
  constructor() { super('Unreadable spreadsheet'); }
}

/** Text from XML: entities and Excel's _xHHHH_ escapes decoded. */
export function xmlDecode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/_x([0-9a-f]{4})_/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
}

/** The text of all <t> elements inside (a shared string can be split into runs of different looks). */
const texts = (xml: string) => [...xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((m) => xmlDecode(m[1])).join('');

/** The column number of a cell reference: "A1" → 0, "AB7" → 27. */
export function columnIndex(ref: string): number {
  const letters = /^[A-Z]+/i.exec(ref)?.[0].toUpperCase() ?? '';
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** An attribute's value in a tag's text. */
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

function sheetRows(xml: string, shared: string[]): string[][] {
  const rows: string[][] = [];
  for (const row of xml.matchAll(/<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
    const r = Number(attr(row[1], 'r')) || rows.length + 1;
    const cells: string[] = [];
    let next = 0;
    for (const c of (row[2] ?? '').matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
      const ref = attr(c[1], 'r');
      const col = ref ? columnIndex(ref) : next;
      next = col + 1;
      const body = c[2] ?? '';
      const type = attr(c[1], 't');
      const v = /<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/.exec(body)?.[1];
      let value = '';
      if (type === 's') value = shared[Number(v)] ?? '';
      else if (type === 'inlineStr') value = texts(body);
      else if (type === 'b') value = v === '1' ? 'TRUE' : v === '0' ? 'FALSE' : '';
      else if (v != null) value = xmlDecode(v);
      cells[col] = value;
    }
    rows[r - 1] = Array.from(cells, (x) => x ?? '');
  }
  return Array.from(rows, (x) => x ?? []);
}

/** The sheets of an .xlsx file in workbook order, each as rows of cell text (empty cells as ''). */
export function readXlsx(bytes: Uint8Array): { name: string; rows: string[][] }[] {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new UnreadableSpreadsheetError();
  }
  const text = (path: string) => (files[path] ? strFromU8(files[path]) : null);
  const workbook = text('xl/workbook.xml');
  if (!workbook) throw new UnreadableSpreadsheetError();
  const shared = [...(text('xl/sharedStrings.xml') ?? '').matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => texts(m[1]));
  // Sheet ids point to files through the workbook's relationships.
  const targets = new Map<string, string>();
  for (const m of (text('xl/_rels/workbook.xml.rels') ?? '').matchAll(/<Relationship\b[^>]*>/g)) {
    const id = attr(m[0], 'Id');
    const target = attr(m[0], 'Target');
    if (id && target) targets.set(id, target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`);
  }
  const sheets: { name: string; rows: string[][] }[] = [];
  for (const m of workbook.matchAll(/<(?:\w+:)?sheet\b[^>]*>/g)) {
    const id = attr(m[0], 'r:id');
    const xml = id ? text(targets.get(id) ?? '') : null;
    if (xml) sheets.push({ name: xmlDecode(attr(m[0], 'name') ?? ''), rows: sheetRows(xml, shared) });
  }
  if (!sheets.length) throw new UnreadableSpreadsheetError();
  return sheets;
}

/** Rows as CSV text (semicolons, quoted where needed), for the import's CSV reader. */
export function rowsToCsv(rows: string[][]): string {
  const width = Math.max(0, ...rows.map((r) => r.length));
  return rows
    .map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ''))
    .filter((r) => r.some((v) => v.trim()))
    .map((r) => r.map((v) => (/[;"\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(';'))
    .join('\n');
}

/**
 * The sheet to import from an .xlsx, as CSV text: the first sheet whose header row `isList` recognises (the template's
 * route sheet comes before its help sheet), else the first sheet.
 */
export function xlsxToCsv(bytes: Uint8Array, isList: (csv: string) => boolean): string {
  const sheets = readXlsx(bytes).map((s) => rowsToCsv(s.rows));
  return sheets.find(isList) ?? sheets[0];
}
