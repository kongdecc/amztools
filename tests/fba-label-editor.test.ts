import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodePDFRawStream, PDFArray, PDFDocument, PDFRawStream, StandardFonts } from 'pdf-lib';
import { addFbaLabelText } from '../src/lib/fba-label-editor';

function pageContent(doc: PDFDocument, index: number): string {
  const contents = doc.getPage(index).node.Contents();
  const streams = contents instanceof PDFArray ? contents.asArray() : contents ? [contents] : [];
  return streams.map(ref => {
    const stream = doc.context.lookup(ref, PDFRawStream);
    return Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
  }).join('\n');
}

for (const [selection, selectedPages] of [
  ['all', [1, 2, 3, 4, 5]],
  ['odd', [1, 3, 5]],
  ['even', [2, 4]],
] as const) {
  test(`PDF export adds text to ${selection} pages and preserves every original page`, async () => {
    const source = await PDFDocument.create();
    const font = await source.embedFont(StandardFonts.Helvetica);
    for (let page = 1; page <= 5; page++) {
      source.addPage([300, 200]).drawText(`Original page ${page}`, { font, x: 10, y: 150 });
    }
    const sourceBytes = await source.save();
    const original = await PDFDocument.load(sourceBytes);
    const label = 'Made in China';
    const input = sourceBytes.slice();
    const result = await addFbaLabelText(input.buffer as ArrayBuffer, {
      text: label, fontSize: 10, x: 50, y: 100, pageSelection: selection,
    });
    const exported = await PDFDocument.load(result);

    assert.equal(exported.getPageCount(), 5);
    for (let index = 0; index < 5; index++) {
      const content = pageContent(exported, index);
      assert.ok(content.includes(pageContent(original, index)), `Original content on page ${index + 1}`);
      assert.equal(
        content.includes(`<${Buffer.from(label).toString('hex').toUpperCase()}> Tj`),
        (selectedPages as readonly number[]).includes(index + 1),
        `Label on page ${index + 1}`,
      );
      assert.deepEqual(exported.getPage(index).getSize(), { width: 300, height: 200 });
    }
    // Reusing the uploaded bytes must not accumulate labels across downloads.
    assert.deepEqual(input, sourceBytes);
  });
}

test('a one-page PDF has no even page to label', async () => {
  const source = await PDFDocument.create();
  source.addPage([300, 200]);
  const bytes = await source.save();
  const result = await addFbaLabelText(bytes.slice().buffer as ArrayBuffer, {
    text: 'Made in China', fontSize: 10, x: 50, y: 100, pageSelection: 'even',
  });
  const exported = await PDFDocument.load(result);
  assert.equal(exported.getPageCount(), 1);
  assert.equal(pageContent(exported, 0), '');
});
