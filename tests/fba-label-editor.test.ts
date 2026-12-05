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
      labels: {
        odd: { text: label, fontSize: 10, x: 50, y: 80 },
        even: { text: label, fontSize: 10, x: 50, y: 80 },
      },
      pageSelection: selection,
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
    labels: {
      odd: { text: 'Made in China', fontSize: 10, x: 50, y: 80 },
      even: { text: 'Made in China', fontSize: 10, x: 50, y: 80 },
    },
    pageSelection: 'even',
  });
  const exported = await PDFDocument.load(result);
  assert.equal(exported.getPageCount(), 1);
  assert.equal(pageContent(exported, 0), '');
});

test('odd and even pages use independent text, font sizes and positions on every page size', async () => {
  const source = await PDFDocument.create();
  for (const height of [200, 400, 300, 500, 250]) source.addPage([300, height]);
  const bytes = await source.save();
  const labels = {
    odd: { text: 'Odd label', fontSize: 10, x: 20, y: 40 },
    even: { text: 'Even label', fontSize: 20, x: 90, y: 120 },
  };
  const result = await addFbaLabelText(bytes.slice().buffer as ArrayBuffer, { labels, pageSelection: 'all' });
  const exported = await PDFDocument.load(result);
  assert.equal(exported.getPageCount(), 5);
  for (let index = 0; index < 5; index++) {
    const content = pageContent(exported, index);
    const expected = labels[index % 2 === 0 ? 'odd' : 'even'];
    const other = labels[index % 2 === 0 ? 'even' : 'odd'];
    assert.ok(content.includes(`<${Buffer.from(expected.text).toString('hex').toUpperCase()}> Tj`));
    assert.ok(!content.includes(`<${Buffer.from(other.text).toString('hex').toUpperCase()}> Tj`));
    const y = exported.getPage(index).getHeight() - expected.y - expected.fontSize * 0.88;
    const matrix = content.match(/1 0 0 1 ([\d.]+) ([\d.]+) Tm/);
    assert.ok(matrix, 'Text placement matrix exists');
    assert.equal(Number(matrix[1]), expected.x);
    assert.ok(Math.abs(Number(matrix[2]) - y) < 0.001, 'Placement uses this page height and its parity setting');
    assert.match(content, new RegExp(`/${StandardFonts.HelveticaBold}-\\d+ ${expected.fontSize} Tf`));
  }
});

test('clearing one parity label leaves those pages unchanged', async () => {
  const source = await PDFDocument.create();
  source.addPage([300, 200]);
  source.addPage([300, 200]);
  const bytes = await source.save();
  const exported = await PDFDocument.load(await addFbaLabelText(bytes.slice().buffer as ArrayBuffer, {
    labels: {
      odd: { text: '', fontSize: 10, x: 10, y: 20 },
      even: { text: 'Even only', fontSize: 10, x: 80, y: 100 },
    },
    pageSelection: 'all',
  }));
  assert.equal(pageContent(exported, 0), '');
  assert.ok(pageContent(exported, 1).includes(Buffer.from('Even only').toString('hex').toUpperCase()));
});
