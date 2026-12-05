import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export type PageSelection = 'all' | 'odd' | 'even';
export type PageParity = Exclude<PageSelection, 'all'>;
// Coordinates are in PDF points, measured from the top-left of each page.
export type LabelSettings = { text: string; fontSize: number; x: number; y: number };
export type PageLabels = Record<PageParity, LabelSettings>;

// Page numbers follow the PDF viewer: the first page is page 1.
export function isLabelPage(pageNumber: number, selection: PageSelection): boolean {
  return selection === 'all' || pageNumber % 2 === (selection === 'odd' ? 1 : 0);
}

export async function addFbaLabelText(
  source: ArrayBuffer,
  options: { labels: PageLabels; pageSelection: PageSelection },
) {
  const pdfDoc = await PDFDocument.load(source);
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  pdfDoc.getPages().forEach((page, index) => {
    if (!isLabelPage(index + 1, options.pageSelection)) return;
    const label = options.labels[index % 2 === 0 ? 'odd' : 'even'];
    if (!label.text) return;

    page.drawText(label.text, {
      x: label.x,
      y: page.getHeight() - label.y - label.fontSize * 0.88,
      size: label.fontSize,
      font,
      color: rgb(0, 0, 0),
    });
  });

  return pdfDoc.save();
}
