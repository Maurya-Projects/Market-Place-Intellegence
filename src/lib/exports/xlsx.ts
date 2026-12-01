import ExcelJS from 'exceljs';

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    if ('text' in value && typeof value.text === 'string') return value.text;
    if ('result' in value && value.result !== undefined) return String(value.result);
    if ('richText' in value && Array.isArray(value.richText)) {
      return value.richText.map((r) => r.text).join('');
    }
    if (value instanceof Date) return value.toISOString();
  }
  return String(value).trim();
}

/**
 * Generates an Excel (.xlsx) buffer for a tabular export with clean header styling.
 */
export async function buildXlsxBuffer(
  sheetName: string,
  rows: Array<Record<string, string | number | boolean | null | undefined>>
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'MarketPulse AI';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName.slice(0, 31) || 'Export');
  if (rows.length > 0) {
    const headers = Object.keys(rows[0]);
    sheet.columns = headers.map((header) => ({
      header,
      key: header,
      width: Math.min(42, Math.max(14, header.length + 4)),
    }));
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true };
    for (const row of rows) {
      sheet.addRow(row);
    }
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Parses the first worksheet of an uploaded .xlsx buffer into key-value row objects.
 */
export async function parseXlsxRows(buffer: Buffer | ArrayBuffer): Promise<Array<Record<string, string>>> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as any);

  const worksheet = workbook.worksheets[0];
  if (!worksheet || worksheet.rowCount < 2) return [];

  const headerRow = worksheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber] = cellToString(cell.value);
  });

  const rows: Array<Record<string, string>> = [];
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj: Record<string, string> = {};
    let hasAnyValue = false;
    headers.forEach((h, colIdx) => {
      if (!h) return;
      const val = cellToString(row.getCell(colIdx).value);
      if (val !== '') hasAnyValue = true;
      obj[h] = val;
    });
    if (hasAnyValue) rows.push(obj);
  });

  return rows;
}
