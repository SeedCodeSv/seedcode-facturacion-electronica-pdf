import jsPDF from "jspdf";
import { headerDoc, secondHeader } from "../utils";
import autoTable from "jspdf-autotable";
import {
  convertCurrencyFormat,
  formatCurrency,
  returnBoldText,
} from "../../utils";
import { writeBoldLabel } from "../../utils";
import { QuoteNormal } from "../../../interfaces/quote.normal";

export const generateQuoteNormal = async (
  quote: QuoteNormal,
  logo: Uint8Array | string = "",
) => {
  const doc = new jsPDF({
    compress: true,
  });

  await secondHeader(quote, doc);

  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } })
    .lastAutoTable.finalY;

  const footerHeight = 30;
  const tablePages = new Map<number, number>();
  const startY = 28;
  const marginX = 5;
  const marginY = 5;
  const tableWidth = doc.internal.pageSize.width - marginX * 2;
  const tableHeight = finalY - startY + marginY * 2;
  const radius = 3;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.1);
  doc.roundedRect(
    marginX,
    startY - marginY,
    tableWidth,
    tableHeight,
    radius,
    radius,
    "S",
  );

  const data = quote.quotationDetails.map((quote) => [
    quote.cantidadItem,
    quote.description,
    String(quote.precioUni),
    quote.total,
  ]);

  autoTable(doc, {
    theme: "plain",
    startY: finalY + 10,
    margin: {
      right: 5,
      left: 5,
      bottom: 5,
      top: 35,
    },
    head: [["CANTIDAD", "DESCRIPCION", "PRECIO UNITARIO", "TOTAL"]],
    showHead: "everyPage",
    rowPageBreak: "avoid",
    body: data,
    // AutoTable reserves this space only after the final product.
    showFoot: "lastPage",
    foot: [[{
      content: "",
      colSpan: 4,
      styles: { minCellHeight: footerHeight, cellPadding: 0 },
    }]],
    didDrawPage: ({ doc, table }) => {
      tablePages.set(
        doc.getCurrentPageInfo().pageNumber,
        table.head[0].cells[0].y,
      );
    },
    columnStyles: {
      0: { cellWidth: 15, halign: "center" },
      1: { cellWidth: "auto" },
      2: {
        cellWidth: 25,
        halign: "center",
      },
      3: {
        cellWidth: 25,
        halign: "center",
      },
    },
    headStyles: {
      textColor: [0, 0, 0],
      fontStyle: "bold",
      halign: "center",
      fontSize: 5,
      fillColor: "#ced4da",
      cellPadding: 2,
      minCellHeight: 8,
      valign: "middle",
    },
    bodyStyles: {
      fontSize: 7,
      cellPadding: 1,
    },
    didDrawCell: (data) => {
      if (data.section === "body") {
        const { x, y, width, height } = data.cell;
        const doc = data.doc;

        doc.setDrawColor("#6c757d");
        doc.setLineWidth(0.1);

        const dashLength = 1;
        const gapLength = 1;
        let drawn = 0;

        while (drawn < width) {
          const startX = x + drawn;
          const endX = Math.min(x + drawn + dashLength, x + width);
          doc.line(startX, y + height, endX, y + height);
          drawn += dashLength + gapLength;
        }
      }
    },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    await headerDoc(quote, doc, logo);

    const tableTop = tablePages.get(i);
    if (tableTop === undefined) continue;

    // Keep the same frame height even when the last page has few products.
    const pageBottom = doc.internal.pageSize.getHeight() - 5;
    const footerTop = pageBottom - footerHeight;
    const tableBottom = i === pageCount ? footerTop : pageBottom;
    const right = doc.internal.pageSize.getWidth() - 5;

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.1);

    for (const x of [20, 155, 180]) {
      doc.line(x, tableTop, x, tableBottom);
    }

    doc.roundedRect(5, tableTop, right - 5, pageBottom - tableTop, 2, 2, "S");

    if (i === pageCount) {
      doc.line(5, footerTop, right, footerTop);
      doc.line(5, footerTop + 7, right, footerTop + 7);
      footerDocument(quote, doc, footerTop);
    }
  }

  return doc.output("arraybuffer");
};

export const footerDocument = (
  quote: QuoteNormal,
  doc: jsPDF,
  rectMargin: number,
) => {
  doc.setFontSize(7);
  doc.text(
    convertCurrencyFormat(Number(quote.totalPagar).toString()),
    10,
    rectMargin + 4,
  );

  writeBoldLabel(
    doc,
    "Observaciones: ",
    quote.observaciones,
    10,
    rectMargin + 13,
    250,
  );
  doc.setFontSize(9);
  returnBoldText(
    doc,
    "Total: " + formatCurrency(Number(quote.totalPagar)),
    10,
    rectMargin + 20,
  );

  doc.setFontSize(8);
  returnBoldText(doc, "Firma: _______________________", 150, rectMargin + 25);
};
