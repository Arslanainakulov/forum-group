import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";

type TemplateValues = {
  number: string;
  clientName: string;
  iin: string;
  phone: string;
  email: string;
  address: string;
  amount: string;
  firstPayment: string;
  secondPayment: string;
  thirdPayment: string;
};

function drawFit(
  page: PDFPage,
  font: PDFFont,
  text: string,
  options: { x: number; top: number; width: number; size: number; color?: ReturnType<typeof rgb> },
) {
  if (!text) return;
  let size = options.size;
  while (size > 4.5 && font.widthOfTextAtSize(text, size) > options.width) size -= 0.25;
  page.drawText(text, {
    x: options.x,
    y: page.getHeight() - options.top - size,
    size,
    font,
    color: options.color ?? rgb(0.08, 0.07, 0.055),
  });
}

export async function fillParticipantTemplate(templatePdf: Buffer, values: TemplateValues): Promise<Buffer> {
  const document = await PDFDocument.load(templatePdf, { updateMetadata: false });
  if (document.getPageCount() !== 10) throw new Error("Шаблон договора должен содержать 10 страниц");
  document.registerFontkit(fontkit);
  const fontBytes = await readFile(path.join(process.cwd(), "server/reports/fonts/Manrope-Regular.ttf"));
  const font = await document.embedFont(fontBytes, { subset: true });
  const pages = document.getPages();

  const cover = pages[0];
  const coverText = rgb(0.88, 0.84, 0.72);
  drawFit(cover, font, `№ ${values.number}`, { x: 45, top: 321, width: 130, size: 8, color: coverText });
  drawFit(cover, font, values.clientName, { x: 307, top: 586, width: 198, size: 10, color: coverText });
  drawFit(cover, font, values.iin, { x: 275, top: 604, width: 132, size: 7, color: coverText });

  const payment = pages[3];
  drawFit(payment, font, values.amount, { x: 70, top: 140, width: 105, size: 20 });
  drawFit(payment, font, values.amount, { x: 282, top: 182, width: 116, size: 7 });
  drawFit(payment, font, values.firstPayment, { x: 70, top: 215, width: 58, size: 7 });
  drawFit(payment, font, values.secondPayment, { x: 70, top: 230, width: 58, size: 7 });
  drawFit(payment, font, values.thirdPayment, { x: 70, top: 245, width: 58, size: 7 });
  drawFit(payment, font, values.firstPayment, { x: 446, top: 262, width: 72, size: 7 });
  drawFit(payment, font, values.amount, { x: 475, top: 279, width: 67, size: 7 });

  const contacts = pages[8];
  drawFit(contacts, font, values.phone, { x: 320, top: 131, width: 69, size: 7 });
  drawFit(contacts, font, values.email, { x: 420, top: 131, width: 70, size: 6 });

  const requisites = pages[9];
  drawFit(requisites, font, values.clientName, { x: 335, top: 462, width: 205, size: 7 });
  drawFit(requisites, font, values.iin, { x: 326, top: 473, width: 130, size: 7 });
  drawFit(requisites, font, values.address, { x: 333, top: 484, width: 207, size: 6 });
  drawFit(requisites, font, values.phone, { x: 383, top: 495, width: 72, size: 6 });
  drawFit(requisites, font, values.email, { x: 490, top: 495, width: 50, size: 5 });

  return Buffer.from(await document.save({ useObjectStreams: false }));
}
