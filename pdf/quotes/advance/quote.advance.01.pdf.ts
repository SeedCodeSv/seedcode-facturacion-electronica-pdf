import jsPDF from "jspdf";
import { advanceHeaderDoc, secondHeader } from "../utils";
import autoTable from "jspdf-autotable";
import { QuoteAdvance } from "../../../interfaces/quote.advance.01";
import {
  convertCurrencyFormat,
  formatCurrency,
  returnBoldText,
  writeBoldLabel,
} from "../../utils";

export const generateQuoteAdvance01 = async (
  quote: QuoteAdvance,
  logo: Uint8Array | string = "",
) => {
  const doc = new jsPDF({
    compress: true,
  });

  await secondHeader(quote, doc);

  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } })
    .lastAutoTable.finalY;

  const footerHeight = 50;
  const tablePages = new Map<number, number>();
  const startY = 38;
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
    formatCurrency(quote.montoDescu, 4),
    formatCurrency(quote.noGravado, 4),
    formatCurrency(quote.ventaNoSuj, 4),
    formatCurrency(quote.ventaExenta, 4),
    formatCurrency(quote.ventaGravada, 4),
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
    head: [
      [
        "CANTIDAD",
        "DESCRIPCION",
        "PRECIO UNITARIO",
        "DESCUENTO POR ITEM",
        "OTROS MONTOS NO AFECTOS",
        "VENTAS NO SUJETAS",
        "VENTAS EXENTAS",
        "VENTAS GRAVADAS",
      ],
    ],
    showHead: "everyPage",
    rowPageBreak: "avoid",
    body: data,
    // AutoTable reserves this space only after the final product.
    showFoot: "lastPage",
    foot: [[{
      content: "",
      colSpan: 8,
      styles: { minCellHeight: footerHeight, cellPadding: 0 },
    }]],
    didDrawPage: ({ doc, table }) => {
      tablePages.set(
        doc.getCurrentPageInfo().pageNumber,
        table.head[0].cells[0].y,
      );
    },
    columnStyles: {
      0: { cellWidth: 15, halign: "center", cellPadding: 2 },
      1: { cellWidth: "auto", cellPadding: 2 },
      2: {
        cellWidth: 20,
        cellPadding: 2,
      },
      3: {
        cellWidth: 20,
        cellPadding: 2,
      },
      4: {
        cellWidth: 20,
        cellPadding: 2,
      },
      5: {
        cellWidth: 20,
        cellPadding: 2,
      },
      6: {
        cellWidth: 20,
        cellPadding: 2,
      },
      7: {
        cellWidth: 20,
        cellPadding: 2,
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
    await advanceHeaderDoc(quote, doc, logo);

    const tableTop = tablePages.get(i);
    if (tableTop === undefined) continue;

    // Keep the same frame height even when the last page has few products.
    const pageBottom = doc.internal.pageSize.getHeight() - 5;
    const footerTop = pageBottom - footerHeight;
    const tableBottom = i === pageCount ? footerTop : pageBottom;
    const right = doc.internal.pageSize.getWidth() - 5;

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.1);

    for (const x of [20, 85, 105, 125, 145, 165, 185]) {
      doc.line(x, tableTop, x, tableBottom);
    }

    doc.roundedRect(5, tableTop, right - 5, pageBottom - tableTop, 2, 2, "S");

    if (i === pageCount) {
      doc.line(5, footerTop, right, footerTop);
      doc.line(5, footerTop + 7, right, footerTop + 7);
      footerDocument(quote, doc, footerTop);
      doc.line(125, footerTop + 7, 125, pageBottom);
    }
  }

  return doc.output("arraybuffer");
};

export const footerDocument = (
  quote: QuoteAdvance,
  doc: jsPDF,
  rectMargin: number,
) => {
  doc.setFontSize(7);
  doc.text(
    convertCurrencyFormat(Number(quote.totalPagar).toString()),
    10,
    rectMargin + 4,
  );

  doc.text("SUMA DE VENTAS:", 120, rectMargin + 4);
  doc.text(`$${" "} ${" "} ${quote.totalNoSuj}`, 150, rectMargin + 4);
  doc.text(`$${" "} ${" "} ${quote.totalExenta}`, 170, rectMargin + 4);
  doc.text(`$${" "} ${" "} ${quote.totalGravada}`, 190, rectMargin + 4);

  writeBoldLabel(
    doc,
    "Observaciones: ",
    quote.observaciones,
    10,
    rectMargin + 13,
    250,
  );

  doc.setFontSize(8);
  returnBoldText(doc, "Firma: _______________________", 10, rectMargin + 45);

  doc.setFontSize(6);

  doc.text("Suma Total de Operaciones:", 127, rectMargin + 10);
  doc.text(
    "Monto global Desc., Rebajas y otros a ventas no sujetas: ",
    127,
    rectMargin + 13,
  );
  doc.text(
    "Monto global Desc., Rebajas y otros a ventas exentas:",
    127,
    rectMargin + 16,
  );
  doc.text(
    "Monto global Desc., Rebajas y otros a ventas gravadas:",
    127,
    rectMargin + 19,
  );
  doc.text("Total IVA: ", 127, rectMargin + 22);
  doc.text("Sub-Total: ", 127, rectMargin + 25);
  doc.text("IVA Percibido: ", 127, rectMargin + 28);
  doc.text("IVA Retenido: ", 127, rectMargin + 31);
  doc.text("Retención Renta: ", 127, rectMargin + 34);
  doc.text("Monto Total de la Operación: ", 127, rectMargin + 37);
  doc.text("Total no Gravado: ", 127, rectMargin + 40);
  doc.text("Total Otros montos no afectos: ", 127, rectMargin + 43);
  doc.text("Total a Pagar: ", 127, rectMargin + 46);

  for (let i = 0; i < 13; i++) {
    doc.text("$", 185, rectMargin + i * 3 + 10);
  }

  const totals = [
    (
      Number(quote.totalNoSuj) +
      Number(quote.totalExenta) +
      Number(quote.totalGravada)
    ).toFixed(2),
    quote.descuNoSuj.toFixed(2),
    quote.descuExenta.toFixed(2),
    quote.descuGravada.toFixed(2),
    quote.totalIva.toFixed(2),
    quote.subTotal.toFixed(2),
    quote.ivaPerci1.toFixed(2),
    quote.ivaRete1.toFixed(2),
    quote.reteRenta.toFixed(2),
    quote.montoTotalOperacion.toFixed(2),
    quote.totalNoGravado.toFixed(2),
    "0.00",
    quote.totalPagar.toFixed(2),
  ];

  totals.forEach((total, index) => {
    doc.text(total, 202.5, rectMargin + index * 3 + 10, {
      align: "right",
    });
  });
};
