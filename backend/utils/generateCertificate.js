const PDFDocument = require("pdfkit");

function generateCertificate({ studentName, courseName, courseId, studentId }) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 45 });
      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => {
        // Return a readable stream-like PDF document to the controller.
        // The controller pipes the original document, so resolve it on end.
      });
      doc.on("error", reject);

      doc.lineWidth(5).rect(25, 25, 790, 545).stroke("#1d4ed8");
      doc.fontSize(34).fillColor("#1e3a8a").text("CERTIFICATE OF COMPLETION", 50, 105, {
        align: "center",
        width: 740
      });
      doc.moveDown(1.5);
      doc.fontSize(17).fillColor("#333333").text("This certificate is proudly presented to", { align: "center" });
      doc.moveDown(0.8);
      doc.fontSize(30).fillColor("#111827").text(studentName, { align: "center" });
      doc.moveDown(0.8);
      doc.fontSize(17).fillColor("#333333").text("for successfully completing the course", { align: "center" });
      doc.moveDown(0.5);
      doc.fontSize(25).fillColor("#1d4ed8").text(courseName, { align: "center" });
      doc.moveDown(1.8);
      doc.fontSize(11).fillColor("#555555").text(`Certificate ID: ${courseId}-${studentId}`, { align: "center" });
      doc.fontSize(11).text(`Completion date: ${new Date().toLocaleDateString("en-IN")}`, { align: "center" });
      doc.end();

      // PDFKit documents are streams. Return the stream immediately after construction.
      resolve(doc);
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = { generateCertificate };
