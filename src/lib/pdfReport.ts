import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ReporteData {
  cursoNombre: string;
  cursoCodigo: string;
  docenteNombre: string;
  fechaGeneracion: string;
  rendimiento: Array<{ estudiante: string; codigo: string; entregadas: number; total: number; promedio: string; asistencia: string }>;
  maquinas: Array<{ codigo: string; estado: string; ultimaSesion: string; observaciones: string }>;
}

/** Generate a PDF report and return both Blob and filename. */
export function generarReportePDF(data: ReporteData): { blob: Blob; filename: string } {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(99, 71, 220);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Reporte de Curso - Laboratorios', 14, 12);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Ingenieria de Sistemas e Informatica', 14, 19);

  doc.setTextColor(40, 40, 40);
  doc.setFontSize(11);
  doc.text(`Curso: ${data.cursoNombre} (${data.cursoCodigo})`, 14, 38);
  doc.text(`Docente: ${data.docenteNombre}`, 14, 45);
  doc.text(`Generado: ${data.fechaGeneracion}`, 14, 52);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('Rendimiento de Estudiantes', 14, 64);

  autoTable(doc, {
    startY: 68,
    head: [['Estudiante', 'Codigo', 'Entregadas', 'Promedio', 'Asistencia']],
    body: data.rendimiento.map(r => [r.estudiante, r.codigo, `${r.entregadas}/${r.total}`, r.promedio, r.asistencia]),
    headStyles: { fillColor: [99, 71, 220] },
    styles: { fontSize: 9 },
  });

  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY ?? 80;

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('Estado de Maquinas (ultima sesion registrada)', 14, finalY + 12);

  autoTable(doc, {
    startY: finalY + 16,
    head: [['Maquina', 'Estado', 'Ultima sesion', 'Observaciones']],
    body: data.maquinas.map(m => [m.codigo, m.estado, m.ultimaSesion, m.observaciones]),
    headStyles: { fillColor: [16, 185, 129] },
    styles: { fontSize: 9 },
  });

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`Pagina ${i} de ${pageCount}`, pageW - 14, doc.internal.pageSize.getHeight() - 8, { align: 'right' });
  }

  const blob = doc.output('blob');
  const safeName = data.cursoCodigo.replace(/[^a-zA-Z0-9-]/g, '_');
  const filename = `reporte_${safeName}_${Date.now()}.pdf`;
  return { blob, filename };
}
