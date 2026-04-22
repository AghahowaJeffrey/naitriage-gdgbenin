import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { TriageResponse } from "./types";

export const generateTriagePDF = (result: TriageResponse) => {
  const doc = new jsPDF();
  const timestamp = new Date().toLocaleString();
  const ref = `NT-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

  // Header
  doc.setFillColor(5, 150, 105); // emerald-600
  doc.rect(0, 0, 210, 40, "F");
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.text("NiaTriage Medical Report", 20, 20);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Reference: ${ref}`, 20, 30);
  doc.text(`Generated: ${timestamp}`, 140, 30);

  let currentY = 55;

  // 1. Assessment Summary
  doc.setTextColor(30, 41, 59); // slate-800
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("1. Assessment Summary", 20, currentY);
  currentY += 10;
  
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(`Severity Level:`, 20, currentY);
  
  const severity = result.severity.toUpperCase();
  if (severity === 'EMERGENCY' || severity === 'HIGH') {
    doc.setTextColor(185, 28, 28); // red-700
  } else if (severity === 'MODERATE') {
    doc.setTextColor(161, 98, 7); // yellow-700
  } else {
    doc.setTextColor(5, 150, 105); // emerald-700
  }
  doc.setFont("helvetica", "bold");
  doc.text(severity, 55, currentY);
  currentY += 10;
  
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "normal");
  doc.text(`Recommended Action:`, 20, currentY);
  currentY += 6;
  
  doc.setFont("helvetica", "bold");
  const splitAction = doc.splitTextToSize(result.recommendedAction, 170);
  doc.text(splitAction, 20, currentY);
  currentY += (splitAction.length * 6) + 5;

  // 1.5. Follow-up Questions
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.setDrawColor(209, 250, 229); // emerald-100
  const questionsCount = result.followUpQuestions.length;
  const rectHeight = 10 + (questionsCount * 8);
  doc.roundedRect(20, currentY, 170, rectHeight, 2, 2, "FD");
  
  doc.setTextColor(6, 78, 59); // emerald-900
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Follow-up Clarifications", 25, currentY + 7);
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  result.followUpQuestions.forEach((q, i) => {
    const splitQ = doc.splitTextToSize(`${i + 1}. ${q}`, 160);
    doc.text(splitQ, 30, currentY + 14 + (i * 8));
  });
  
  currentY += rectHeight + 10;

  // 2. Clinical Findings (Tables)
  autoTable(doc, {
    startY: currentY,
    head: [['Identified Symptoms']],
    body: result.extractedSymptoms.map(s => [s]),
    headStyles: { fillColor: [71, 85, 105] }, // slate-600
    theme: 'striped',
    margin: { left: 20, right: 20 }
  });

  currentY = (doc as any).lastAutoTable.finalY + 10;

  autoTable(doc, {
    startY: currentY,
    head: [['Possible Condition', 'Likelihood', 'Clinical Explanation']],
    body: result.possibleConditions.map(c => [c.condition, c.likelihood, c.explanation]),
    headStyles: { fillColor: [5, 150, 105] }, // emerald-600
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 40 },
      1: { cellWidth: 30 },
      2: { cellWidth: 100 }
    },
    margin: { left: 20, right: 20 }
  });

  currentY = (doc as any).lastAutoTable.finalY + 15;

  // 3. Medications
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Supportive Medications & Care", 20, currentY);
  currentY += 8;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  result.medications.forEach((med) => {
    const lines = doc.splitTextToSize(`• ${med}`, 170);
    doc.text(lines, 25, currentY);
    currentY += (lines.length * 5);
  });

  currentY += 10;

  // 4. Red Flags
  doc.setTextColor(185, 28, 28); // red-700
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("CRITICAL RED FLAGS (SEEK IMMEDIATE HELP)", 20, currentY);
  currentY += 8;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  result.redFlags.forEach((flag) => {
    const lines = doc.splitTextToSize(`• ${flag}`, 170);
    doc.text(lines, 25, currentY);
    currentY += (lines.length * 5);
  });

  // Footer / Disclaimer
  const pageHeight = doc.internal.pageSize.height;
  doc.setTextColor(100, 116, 139); // slate-500
  doc.setFontSize(8);
  const splitDisclaimer = doc.splitTextToSize(`Disclaimer: ${result.disclaimer}`, 170);
  doc.text(splitDisclaimer, 20, pageHeight - 25);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("NiaTriage AI • Nigeria Community Health Initiative", 60, pageHeight - 10);

  doc.save(`NiaTriage_Report_${new Date().toISOString().split('T')[0]}.pdf`);
};

