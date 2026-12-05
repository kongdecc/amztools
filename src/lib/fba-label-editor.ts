import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export type PageSelection = 'all' | 'odd' | 'even';

// Page numbers follow the PDF viewer: the first page is page 1.
export function isLabelPage(pageNumber: number, selection: PageSelection): boolean {
  return selection === 'all' || pageNumber % 2 === (selection === 'odd' ? 1 : 0);
}

export async function addFbaLabelText(
  source: ArrayBuffer,
  options: { text: string; fontSize: number; x: number; y: number; pageSelection: PageSelection },
) {
  const pdfDoc = await PDFDocument.load(source);
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  pdfDoc.getPages().forEach((page, index) => {
    if (!isLabelPage(index + 1, options.pageSelection)) return;

    page.drawText(options.text, {
      x: options.x,
      y: options.y,
      size: options.fontSize,
      font,
      color: rgb(0, 0, 0),
    });
  });

  return pdfDoc.save();
}
