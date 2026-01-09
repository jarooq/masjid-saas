import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'

interface ExportColumn {
  header: string
  key: string
  width?: number
}

interface ExportOptions {
  title: string
  subtitle?: string
  filename: string
  columns: ExportColumn[]
  data: Record<string, any>[]
  orientation?: 'portrait' | 'landscape'
  masjidName?: string
}

// Color palette - Emerald theme
const colors = {
  primary: [5, 150, 105] as [number, number, number],      // emerald-600
  primaryDark: [4, 120, 87] as [number, number, number],   // emerald-700
  primaryLight: [16, 185, 129] as [number, number, number], // emerald-500
  accent: [209, 250, 229] as [number, number, number],     // emerald-100
  dark: [31, 41, 55] as [number, number, number],          // gray-800
  medium: [107, 114, 128] as [number, number, number],     // gray-500
  light: [243, 244, 246] as [number, number, number],      // gray-100
  white: [255, 255, 255] as [number, number, number],
  gold: [234, 179, 8] as [number, number, number],         // yellow-500
}

// Format date for display
const formatDate = (date: string | Date | null | undefined): string => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// Format date with full month
const formatDateFull = (date: Date): string => {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

// Format currency
const formatCurrency = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined) return '-'
  return `LKR ${amount.toLocaleString()}`
}

// Load image as base64 for PDF
const loadImageAsBase64 = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(img, 0, 0)
        resolve(canvas.toDataURL('image/png'))
      } else {
        reject(new Error('Failed to get canvas context'))
      }
    }
    img.onerror = reject
    img.src = url
  })
}

// Draw decorative corner elements
const drawCornerDecorations = (doc: jsPDF, pageWidth: number, pageHeight: number) => {
  const cornerSize = 15
  const margin = 8

  doc.setDrawColor(...colors.primaryLight)
  doc.setLineWidth(0.8)

  // Top-left corner
  doc.line(margin, margin + cornerSize, margin, margin)
  doc.line(margin, margin, margin + cornerSize, margin)

  // Top-right corner
  doc.line(pageWidth - margin - cornerSize, margin, pageWidth - margin, margin)
  doc.line(pageWidth - margin, margin, pageWidth - margin, margin + cornerSize)

  // Bottom-left corner
  doc.line(margin, pageHeight - margin - cornerSize, margin, pageHeight - margin)
  doc.line(margin, pageHeight - margin, margin + cornerSize, pageHeight - margin)

  // Bottom-right corner
  doc.line(pageWidth - margin - cornerSize, pageHeight - margin, pageWidth - margin, pageHeight - margin)
  doc.line(pageWidth - margin, pageHeight - margin - cornerSize, pageWidth - margin, pageHeight - margin)
}

// Draw page border
const drawPageBorder = (doc: jsPDF, pageWidth: number, pageHeight: number) => {
  doc.setDrawColor(...colors.light)
  doc.setLineWidth(0.3)
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20)
}

// Generate PDF report with beautiful design
export const generatePDF = async (options: ExportOptions): Promise<void> => {
  const { title, subtitle, filename, columns, data, orientation = 'portrait', masjidName } = options

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  let logoBase64: string | null = null

  // Try to load logo
  try {
    logoBase64 = await loadImageAsBase64('/Logo.png')
  } catch (error) {
    console.warn('Could not load logo, continuing without it')
  }

  // ============================================
  // COVER PAGE
  // ============================================

  // Background gradient effect (using rectangles)
  doc.setFillColor(...colors.primary)
  doc.rect(0, 0, pageWidth, 85, 'F')

  // Decorative wave pattern
  doc.setFillColor(...colors.primaryDark)
  doc.ellipse(pageWidth / 2, 85, pageWidth, 30, 'F')

  doc.setFillColor(...colors.white)
  doc.ellipse(pageWidth / 2, 88, pageWidth, 30, 'F')

  // Corner decorations on cover
  drawCornerDecorations(doc, pageWidth, pageHeight)

  // Logo on cover page
  if (logoBase64) {
    const logoSize = 45
    const logoX = (pageWidth - logoSize) / 2
    doc.addImage(logoBase64, 'PNG', logoX, 25, logoSize, logoSize)
  }

  // Organization name
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.white)
  doc.text('GERSL', pageWidth / 2, logoBase64 ? 78 : 50, { align: 'center' })

  // Main title area
  let coverY = 120

  // Report title with decorative line
  doc.setDrawColor(...colors.primary)
  doc.setLineWidth(1)
  doc.line(pageWidth / 2 - 40, coverY - 5, pageWidth / 2 + 40, coverY - 5)

  doc.setFontSize(28)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.dark)
  doc.text(title, pageWidth / 2, coverY + 5, { align: 'center' })

  doc.setDrawColor(...colors.primary)
  doc.line(pageWidth / 2 - 40, coverY + 12, pageWidth / 2 + 40, coverY + 12)

  coverY += 30

  // Subtitle
  if (subtitle) {
    doc.setFontSize(14)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...colors.medium)
    doc.text(subtitle, pageWidth / 2, coverY, { align: 'center' })
    coverY += 15
  }

  // Masjid name in a styled box
  if (masjidName) {
    coverY += 10
    const boxWidth = 120
    const boxX = (pageWidth - boxWidth) / 2

    doc.setFillColor(...colors.accent)
    doc.roundedRect(boxX, coverY - 6, boxWidth, 16, 3, 3, 'F')

    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.primaryDark)
    doc.text(masjidName, pageWidth / 2, coverY + 4, { align: 'center' })
    coverY += 25
  }

  // Statistics summary box
  coverY = 200
  const statsBoxWidth = 160
  const statsBoxX = (pageWidth - statsBoxWidth) / 2

  doc.setFillColor(...colors.light)
  doc.roundedRect(statsBoxX, coverY, statsBoxWidth, 35, 4, 4, 'F')

  doc.setDrawColor(...colors.primary)
  doc.setLineWidth(0.5)
  doc.roundedRect(statsBoxX, coverY, statsBoxWidth, 35, 4, 4, 'S')

  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...colors.medium)
  doc.text('Report Summary', pageWidth / 2, coverY + 8, { align: 'center' })

  doc.setFontSize(24)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.primary)
  doc.text(data.length.toString(), pageWidth / 2, coverY + 22, { align: 'center' })

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...colors.medium)
  doc.text('Total Records', pageWidth / 2, coverY + 30, { align: 'center' })

  // Generated date at bottom
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...colors.medium)
  doc.text(`Generated on ${formatDateFull(new Date())}`, pageWidth / 2, pageHeight - 30, { align: 'center' })

  // Footer branding
  doc.setFontSize(8)
  doc.setTextColor(...colors.primaryLight)
  doc.text('GERSL - Masjid Database Management System', pageWidth / 2, pageHeight - 20, { align: 'center' })

  // ============================================
  // DATA PAGES
  // ============================================

  doc.addPage()

  // Table data preparation
  const tableHeaders = columns.map((col) => col.header)
  const tableData = data.map((row) =>
    columns.map((col) => {
      const value = row[col.key]
      if (value === null || value === undefined) return '-'
      if (typeof value === 'boolean') return value ? 'Yes' : 'No'
      if (col.key.toLowerCase().includes('date')) return formatDate(value)
      if (col.key.toLowerCase().includes('income') || col.key.toLowerCase().includes('amount')) {
        return formatCurrency(Number(value))
      }
      return String(value)
    })
  )

  // Add row numbers
  const numberedHeaders = ['#', ...tableHeaders]
  const numberedData = tableData.map((row, index) => [(index + 1).toString(), ...row])

  // Calculate available table width
  const tableMargin = 10
  const availableWidth = pageWidth - (tableMargin * 2)

  autoTable(doc, {
    head: [numberedHeaders],
    body: numberedData,
    startY: 25,
    margin: { left: tableMargin, right: tableMargin, top: 25, bottom: 25 },
    tableWidth: availableWidth, // Force table to use full available width
    styles: {
      fontSize: 8,
      cellPadding: 3,
      lineColor: [229, 231, 235],
      lineWidth: 0.1,
      overflow: 'linebreak', // Wrap text instead of truncating
    },
    headStyles: {
      fillColor: colors.primary,
      textColor: colors.white,
      fontStyle: 'bold',
      fontSize: 8,
      cellPadding: 4,
      halign: 'center',
    },
    bodyStyles: {
      textColor: colors.dark,
    },
    alternateRowStyles: {
      fillColor: [249, 250, 251], // gray-50
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' }, // Row number column - minimal width
      // All other columns will auto-size to fill remaining space
    },
    didDrawPage: () => {
      const currentPageNum = doc.getNumberOfPages()

      // Draw page border
      drawPageBorder(doc, pageWidth, pageHeight)

      // Header on each page
      doc.setFillColor(...colors.primary)
      doc.rect(0, 0, pageWidth, 18, 'F')

      // Logo in header (small)
      if (logoBase64) {
        doc.addImage(logoBase64, 'PNG', 12, 3, 12, 12)
      }

      // Title in header
      doc.setFontSize(10)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...colors.white)
      doc.text(title, logoBase64 ? 28 : 12, 11, { align: 'left' })

      // Masjid name in header
      if (masjidName) {
        doc.setFontSize(8)
        doc.setFont('helvetica', 'normal')
        doc.text(masjidName, pageWidth - 12, 11, { align: 'right' })
      }

      // Footer
      doc.setFillColor(...colors.light)
      doc.rect(0, pageHeight - 15, pageWidth, 15, 'F')

      // Footer line
      doc.setDrawColor(...colors.primary)
      doc.setLineWidth(0.5)
      doc.line(0, pageHeight - 15, pageWidth, pageHeight - 15)

      // Page number
      doc.setFontSize(9)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...colors.primary)
      doc.text(
        `Page ${currentPageNum - 1}`,
        pageWidth / 2,
        pageHeight - 6,
        { align: 'center' }
      )

      // Footer branding
      doc.setFontSize(7)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...colors.medium)
      doc.text('GERSL - Masjid Database Management System', 12, pageHeight - 6)

      // Date in footer
      doc.text(formatDate(new Date()), pageWidth - 12, pageHeight - 6, { align: 'right' })
    },
  })

  // ============================================
  // SUMMARY PAGE
  // ============================================

  doc.addPage()
  drawPageBorder(doc, pageWidth, pageHeight)
  drawCornerDecorations(doc, pageWidth, pageHeight)

  let summaryY = 40

  // Summary title
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.dark)
  doc.text('Report Summary', pageWidth / 2, summaryY, { align: 'center' })

  // Decorative line
  doc.setDrawColor(...colors.primary)
  doc.setLineWidth(1)
  doc.line(pageWidth / 2 - 30, summaryY + 5, pageWidth / 2 + 30, summaryY + 5)

  summaryY += 30

  // Summary cards
  const cardWidth = 70
  const cardHeight = 45
  const cardGap = 15
  const cardsPerRow = 2
  const startX = (pageWidth - (cardWidth * cardsPerRow + cardGap * (cardsPerRow - 1))) / 2

  const summaryStats = [
    { label: 'Total Records', value: data.length.toString(), icon: 'records' },
    { label: 'Columns', value: columns.length.toString(), icon: 'columns' },
    { label: 'Report Type', value: title.replace(' Report', ''), icon: 'type' },
    { label: 'Generated', value: formatDate(new Date()), icon: 'date' },
  ]

  summaryStats.forEach((stat, index) => {
    const row = Math.floor(index / cardsPerRow)
    const col = index % cardsPerRow
    const x = startX + col * (cardWidth + cardGap)
    const y = summaryY + row * (cardHeight + cardGap)

    // Card background
    doc.setFillColor(...colors.light)
    doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'F')

    // Card accent line
    doc.setFillColor(...colors.primary)
    doc.rect(x, y, 4, cardHeight, 'F')

    // Card value
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.primary)
    doc.text(stat.value, x + cardWidth / 2 + 2, y + 20, { align: 'center' })

    // Card label
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...colors.medium)
    doc.text(stat.label, x + cardWidth / 2 + 2, y + 32, { align: 'center' })
  })

  summaryY += cardHeight * 2 + cardGap * 2 + 20

  // Data source info
  if (masjidName) {
    doc.setFillColor(...colors.accent)
    doc.roundedRect(30, summaryY, pageWidth - 60, 25, 4, 4, 'F')

    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...colors.medium)
    doc.text('Data Source:', 40, summaryY + 10)

    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.primaryDark)
    doc.text(masjidName, 40, summaryY + 18)
  }

  // Footer note
  doc.setFontSize(8)
  doc.setFont('helvetica', 'italic')
  doc.setTextColor(...colors.medium)
  doc.text(
    'This report was automatically generated by the GERSL Masjid Database Management System.',
    pageWidth / 2,
    pageHeight - 35,
    { align: 'center' }
  )
  doc.text(
    'For any queries, please contact your system administrator.',
    pageWidth / 2,
    pageHeight - 28,
    { align: 'center' }
  )

  // Final footer
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.primary)
  doc.text('GERSL - Masjid Database Management System', pageWidth / 2, pageHeight - 15, { align: 'center' })

  doc.save(`${filename}.pdf`)
}

// Generate Excel report
export const generateExcel = (options: ExportOptions): void => {
  const { title, filename, columns, data } = options

  // Prepare data with headers
  const worksheetData = [
    [title],
    [`Generated on: ${formatDate(new Date())}`],
    [],
    columns.map((col) => col.header),
    ...data.map((row) =>
      columns.map((col) => {
        const value = row[col.key]
        if (value === null || value === undefined) return ''
        if (typeof value === 'boolean') return value ? 'Yes' : 'No'
        return value
      })
    ),
  ]

  // Create workbook and worksheet
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet(worksheetData)

  // Set column widths
  ws['!cols'] = columns.map((col) => ({ wch: col.width || 15 }))

  // Merge title cells
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: columns.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: columns.length - 1 } },
  ]

  XLSX.utils.book_append_sheet(wb, ws, 'Report')

  // Generate buffer and save
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  saveAs(blob, `${filename}.xlsx`)
}

// Predefined column configurations for different report types
export const reportColumns = {
  families: [
    { header: 'Head Name', key: 'headName', width: 25 },
    { header: 'NIC', key: 'headNIC', width: 15 },
    { header: 'Phone', key: 'headPhone', width: 15 },
    { header: 'Address', key: 'addressLine1', width: 30 },
    { header: 'City', key: 'city', width: 15 },
    { header: 'Monthly Income', key: 'monthlyIncome', width: 15 },
    { header: 'Zakat Eligible', key: 'isZakatEligible', width: 12 },
    { header: 'Members', key: 'memberCount', width: 10 },
  ],
  zakatFamilies: [
    { header: 'Head Name', key: 'headName', width: 25 },
    { header: 'NIC', key: 'headNIC', width: 15 },
    { header: 'Phone', key: 'headPhone', width: 15 },
    { header: 'Address', key: 'addressLine1', width: 25 },
    { header: 'Category', key: 'zakatCategory', width: 15 },
    { header: 'Monthly Income', key: 'monthlyIncome', width: 15 },
    { header: 'Members', key: 'memberCount', width: 10 },
    { header: 'Notes', key: 'zakatNotes', width: 25 },
  ],
  orphans: [
    { header: 'Name', key: 'fullName', width: 25 },
    { header: 'Age', key: 'age', width: 8 },
    { header: 'Gender', key: 'gender', width: 10 },
    { header: 'Family Head', key: 'familyHead', width: 25 },
    { header: 'Address', key: 'address', width: 30 },
    { header: 'Currently Studying', key: 'currentlyStudying', width: 15 },
    { header: 'School', key: 'schoolName', width: 20 },
  ],
  disabled: [
    { header: 'Name', key: 'fullName', width: 25 },
    { header: 'Age', key: 'age', width: 8 },
    { header: 'Gender', key: 'gender', width: 10 },
    { header: 'Disability Type', key: 'disabilityType', width: 20 },
    { header: 'Family Head', key: 'familyHead', width: 25 },
    { header: 'Address', key: 'address', width: 30 },
    { header: 'Employed', key: 'isEmployed', width: 10 },
  ],
  widows: [
    { header: 'Name', key: 'fullName', width: 25 },
    { header: 'Age', key: 'age', width: 8 },
    { header: 'Family Head', key: 'familyHead', width: 25 },
    { header: 'Address', key: 'address', width: 30 },
    { header: 'Phone', key: 'phone', width: 15 },
    { header: 'Employed', key: 'isEmployed', width: 10 },
    { header: 'Health Conditions', key: 'healthConditions', width: 25 },
  ],
  elderly: [
    { header: 'Name', key: 'fullName', width: 25 },
    { header: 'Age', key: 'age', width: 8 },
    { header: 'Gender', key: 'gender', width: 10 },
    { header: 'Family Head', key: 'familyHead', width: 25 },
    { header: 'Address', key: 'address', width: 30 },
    { header: 'Health Conditions', key: 'healthConditions', width: 25 },
    { header: 'Chronic Illness', key: 'hasChronicIllness', width: 12 },
  ],
}
