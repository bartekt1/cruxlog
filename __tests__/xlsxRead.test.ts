/// <reference types="node" />
import { strToU8, zipSync } from 'fflate';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { detectFormat } from '../src/domain/flatImport';
import { planFromFiles } from '../src/domain/importPlan';
import { importTemplateXlsx, TEMPLATE_COLUMNS, type TemplateLabels } from '../src/domain/importTemplate';
import { columnIndex, readXlsx, rowsToCsv, UnreadableSpreadsheetError, xlsxToCsv, xmlDecode } from '../src/domain/xlsxRead';

const labels: TemplateLabels = {
  sheet: 'Drogi', helpSheet: 'Jak wypełnić', helpHead: ['Kolumna', 'Obowiązkowa', 'Co wpisać', 'Przykład'], yes: 'tak', no: 'nie',
  describe: Object.fromEntries(TEMPLATE_COLUMNS.map((c) => [c, `opis ${c}`])) as TemplateLabels['describe'],
};
const isList = (csv: string) => detectFormat(csv) === 'routes';

// A small file the way Excel writes it: shared strings (one in rich-text runs), a namespace prefix, a cell without a
// reference, an empty row, numbers with float noise and the help sheet first.
function excelLike(): Uint8Array {
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const shared = ['Region', 'Rejon', 'Skała', 'Nazwa', 'Wycena', 'Lat', 'Lng', 'Mój region', 'Kamienie', 'Krowia', 'Rysa "Główna" & co', 'VI.1', 'Pomoc'];
  return zipSync({
    'xl/workbook.xml': strToU8(`${xml}<x:workbook xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="r"><x:sheets>`
      + '<x:sheet name="Pomoc" sheetId="2" r:id="rId9"/><x:sheet name="Drogi &amp; skały" sheetId="1" r:id="rId3"/></x:sheets></x:workbook>'),
    'xl/_rels/workbook.xml.rels': strToU8(`${xml}<Relationships><Relationship Id="rId3" Type="ws" Target="worksheets/sheet1.xml"/>`
      + '<Relationship Id="rId9" Type="ws" Target="/xl/worksheets/help.xml"/></Relationships>'),
    'xl/sharedStrings.xml': strToU8(`${xml}<x:sst>${shared.map((s, i) => (i === 10
      ? '<x:si><x:r><x:rPr><x:b/></x:rPr><x:t>Rysa </x:t></x:r><x:r><x:t xml:space="preserve">&quot;Główna&quot; &amp; co</x:t></x:r></x:si>'
      : `<x:si><x:t>${s}</x:t></x:si>`)).join('')}</x:sst>`),
    'xl/worksheets/sheet1.xml': strToU8(`${xml}<x:worksheet><x:sheetData>`
      + '<x:row r="1"><x:c r="A1" t="s"><x:v>0</x:v></x:c><x:c r="B1" t="s"><x:v>1</x:v></x:c><x:c t="s"><x:v>2</x:v></x:c>'
      + '<x:c r="D1" t="s"><x:v>3</x:v></x:c><x:c r="E1" t="s"><x:v>4</x:v></x:c><x:c r="G1" t="s"><x:v>5</x:v></x:c><x:c r="H1" t="s"><x:v>6</x:v></x:c></x:row>'
      + '<x:row r="2"/>'
      + '<x:row r="3"><x:c r="A3" t="s"><x:v>7</x:v></x:c><x:c r="B3" t="s"><x:v>8</x:v></x:c><x:c r="C3" t="s"><x:v>9</x:v></x:c>'
      + '<x:c r="D3" t="s"><x:v>10</x:v></x:c><x:c r="E3" t="s"><x:v>11</x:v></x:c><x:c r="F3" s="1"/>'
      + '<x:c r="G3"><x:v>49.744399999999999</x:v></x:c><x:c r="H3"><x:v>21.7833</x:v></x:c></x:row>'
      + '</x:sheetData></x:worksheet>'),
    'xl/worksheets/help.xml': strToU8(`${xml}<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>12</v></c></row></sheetData></worksheet>`),
  });
}

describe('reading .xlsx', () => {
  it('decodes XML text and Excel escapes', () => {
    expect(xmlDecode('a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos; &#261; &#x142; x_x000D_y')).toBe('a & b <c> "d" \'e\' ą ł x\ry');
  });
  it('turns cell references into column numbers', () => {
    expect(['A1', 'Z9', 'AA10', 'ab2'].map(columnIndex)).toEqual([0, 25, 26, 27]);
  });
  it('reads the app\'s own template and it imports as it is', () => {
    const sheets = readXlsx(importTemplateXlsx('pl', labels));
    expect(sheets.map((s) => s.name)).toEqual(['Drogi', 'Jak wypełnić']);
    expect(sheets[0].rows[1].slice(0, 5)).toEqual(['Przykładowy region', 'Przykładowy rejon', 'Skała Pierwsza', 'Rysa przy drzewie', 'VI.1']);
    const plan = planFromFiles({ 'wzor.xlsx': xlsxToCsv(importTemplateXlsx('pl', labels), isList) });
    expect(plan.errors).toEqual([]);
    expect([plan.crags.length, plan.routes.length]).toEqual([1, 2]);
  });
  it('reads a file saved by LibreOffice (shared strings)', () => {
    const csv = xlsxToCsv(readFileSync(join(__dirname, 'fixtures', 'wzor-libreoffice.xlsx')), isList);
    const plan = planFromFiles({ 'wzor.xlsx': csv });
    expect(plan.errors).toEqual([]);
    expect(plan.crags[0]).toMatchObject({ name: 'Skała Pierwsza', lat: 49.7444, lng: 21.7833 });
    expect(plan.routes.map((r) => [r.name, r.gradeLabel, r.lengthM])).toEqual([['Rysa przy drzewie', 'VI.1', 18], ['Okap', '7a', 15]]);
  });
  it('reads a file the way Excel writes it and picks the sheet with the route list', () => {
    const csv = xlsxToCsv(excelLike(), isList);
    expect(csv).toBe('Region;Rejon;Skała;Nazwa;Wycena;;Lat;Lng\nMój region;Kamienie;Krowia;"Rysa ""Główna"" & co";VI.1;;49.744399999999999;21.7833');
    const plan = planFromFiles({ 'drogi.xlsx': csv });
    expect(plan.errors).toEqual([]);
    expect(plan.routes[0].name).toBe('Rysa "Główna" & co');
    expect(plan.crags[0].lat).toBeCloseTo(49.7444, 6);
  });
  it('quotes CSV values that need it and drops empty rows', () => {
    expect(rowsToCsv([['a', 'b;c'], [], ['', ' '], ['x\ny']])).toBe('a;"b;c"\n"x\ny";');
  });
  it('refuses what is not an .xlsx', () => {
    expect(() => readXlsx(strToU8('just text'))).toThrow(UnreadableSpreadsheetError);
    expect(() => readXlsx(zipSync({ 'content.xml': strToU8('<office:document/>') }))).toThrow(UnreadableSpreadsheetError);
  });
});
