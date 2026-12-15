
/**
 * Export Utilities for Analytics & Reports
 * Supports downloading tables as Excel/CSV & PDF Reports
 */

export function exportToCSV(filename, data, headers) {
  if (!data || !data.length) {
    alert('No data available to export.')
    return
  }

  // Generate CSV Header
  const headerKeys = headers ? Object.keys(headers) : Object.keys(data[0])
  const headerLabels = headers ? Object.values(headers) : headerKeys

  let csvContent = 'data:text/csv;charset=utf-8,'
  csvContent += headerLabels.join(',') + '\r\n'

  // Generate CSV Rows
  data.forEach((row) => {
    const rowValues = headerKeys.map((key) => {
      let val = row[key] ?? ''
      // Escape commas and quotes
      val = String(val).replace(/"/g, '""')
      if (String(val).includes(',') || String(val).includes('\n')) {
        val = `"${val}"`
      }
      return val
    })
    csvContent += rowValues.join(',') + '\r\n'
  })

  // Trigger Download
  const encodedUri = encodeURI(csvContent)
  const link = document.createElement('a')
  link.setAttribute('href', encodedUri)
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function exportToPDF(reportTitle, summaryMetrics, tableHeaders, tableData) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  const dateStr = new Date().toLocaleDateString('en-US', { dateStyle: 'full' })

  let metricsHTML = ''
  if (summaryMetrics && Object.keys(summaryMetrics).length > 0) {
    metricsHTML = `
      <div style="display: flex; gap: 15px; margin-bottom: 20px; flex-wrap: wrap;">
        ${Object.entries(summaryMetrics).map(([key, val]) => `
          <div style="flex: 1; min-width: 150px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 12px; border-radius: 8px;">
            <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">${key.replace(/_/g, ' ')}</div>
            <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 4px;">${val}</div>
          </div>
        `).join('')}
      </div>
    `
  }

  let tableHTML = ''
  if (tableData && tableData.length > 0) {
    const keys = tableHeaders ? Object.keys(tableHeaders) : Object.keys(tableData[0])
    const labels = tableHeaders ? Object.values(tableHeaders) : keys

    tableHTML = `
      <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px;">
        <thead>
          <tr style="background: #0f172a; color: #ffffff;">
            ${labels.map(l => `<th style="padding: 8px; text-align: left;">${l}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${tableData.map((row, idx) => `
            <tr style="background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; border-bottom: 1px solid #e2e8f0;">
              ${keys.map(k => `<td style="padding: 8px;">${row[k] ?? '—'}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${reportTitle} — ${APP_NAME}</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #0f172a; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
          .title { font-size: 22px; font-weight: 800; color: #0f172a; }
          .subtitle { font-size: 12px; color: #64748b; }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">🏥 ${APP_NAME}</div>
            <div style="font-size: 14px; font-weight: 700; color: #2563eb; margin-top: 4px;">${reportTitle}</div>
          </div>
          <div class="subtitle" style="text-align: right;">
            <div>Generated: ${dateStr}</div>
            <div>Confidential Medical Report</div>
          </div>
        </div>
        ${metricsHTML}
        ${tableHTML}
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
    </html>
  `)
  printWindow.document.close()
}
