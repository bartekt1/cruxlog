import { strFromU8, unzipSync } from 'fflate';
import { planFromFiles } from '../src/domain/importPlan';
import { importTemplateXlsx, REQUIRED_COLUMNS, TEMPLATE_COLUMNS, templateTable, type TemplateLabels } from '../src/domain/importTemplate';

const labels: TemplateLabels = {
  sheet: 'Drogi', helpSheet: 'Jak wypełnić', helpHead: ['Kolumna', 'Obowiązkowa', 'Co wpisać', 'Przykład'], yes: 'tak', no: 'nie',
  describe: Object.fromEntries(TEMPLATE_COLUMNS.map((c) => [c, `opis ${c}`])) as TemplateLabels['describe'],
};

// What a spreadsheet writes when the sheet is saved as CSV.
const asCsv = (table: (string | number | null)[][], sep: string, decimal = '.') =>
  table.map((row) => row.map((v) => {
    const s = v == null ? '' : typeof v === 'number' ? String(v).replace('.', decimal) : v;
    return s.includes(sep) || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(sep)).join('\r\n');

describe('import template', () => {
  it.each(['pl', 'en'] as const)('imports as it is once saved as CSV (%s)', (lang) => {
    for (const [sep, decimal] of [[';', ','], [',', '.']]) {
      const plan = planFromFiles({ 'wzor.csv': asCsv(templateTable(lang), sep, decimal) });
      expect(plan.errors).toEqual([]);
      expect(plan.crags).toHaveLength(1);
      expect(plan.crags[0]).toMatchObject({ lat: 49.7444, lng: 21.7833 });
      expect(plan.routes).toHaveLength(2);
      expect(plan.routes[0]).toMatchObject({ lengthM: 18, bolts: 6, year: 2019 });
    }
  });

  it('puts the required columns first', () => {
    expect(TEMPLATE_COLUMNS.slice(0, REQUIRED_COLUMNS.length)).toEqual(REQUIRED_COLUMNS);
  });

  it('writes two sheets: the template with coloured headers and the help', () => {
    const files = unzipSync(importTemplateXlsx('pl', labels));
    expect(strFromU8(files['xl/workbook.xml'])).toContain('<sheet name="Drogi" sheetId="1" r:id="rId1"/><sheet name="Jak wypełnić" sheetId="2" r:id="rId2"/>');
    const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
    expect(sheet).toContain('<c r="A1" s="2" t="inlineStr"><is><t xml:space="preserve">Region</t></is></c>');
    expect(sheet).toContain('<c r="F1" s="3" t="inlineStr"><is><t xml:space="preserve">Sektor</t></is></c>');
    expect(sheet).toContain('<c r="J2"><v>18</v></c>');
    const help = strFromU8(files['xl/worksheets/sheet2.xml']);
    expect(help).toContain('opis gradeSystem');
    expect(help).toContain('<row r="22">');
    expect(strFromU8(files['xl/_rels/workbook.xml.rels'])).toContain('Target="worksheets/sheet2.xml"');
  });
});
