import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import jsPDF from 'jspdf'

function Report({ user, onLogout }) {
  const { index } = useParams()
  const [result, setResult] = useState(null)
  const [downloading, setDownloading] = useState(false)
  const reportRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    // Load results from localStorage
    const storedResults = localStorage.getItem('predictionResults')
    if (storedResults) {
      const parsedResults = JSON.parse(storedResults)
      const resultIndex = parseInt(index)
      if (resultIndex >= 0 && resultIndex < parsedResults.length) {
        const selectedResult = parsedResults[resultIndex]
        setResult(selectedResult)
      } else {
        navigate('/dashboard')
      }
    } else {
      navigate('/dashboard')
    }
  }, [index, navigate])

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDateShort = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.7) return 'text-green-600'
    if (confidence >= 0.5) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getConfidenceBarColor = (confidence) => {
    if (confidence >= 0.7) return 'bg-green-500'
    if (confidence >= 0.5) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const downloadReport = async () => {
    if (!result || downloading) return

    setDownloading(true)
    try {
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 15
      let yPos = margin

      // Header
      pdf.setFillColor(37, 99, 235) // Blue
      pdf.rect(0, 0, pageWidth, 30, 'F')
      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(20)
      pdf.setFont('helvetica', 'bold')
      pdf.text('Skin Cancer Classification Report', pageWidth / 2, 15, { align: 'center' })
      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'normal')
      pdf.text(`Generated on ${formatDateShort(result.timestamp)}`, pageWidth / 2, 22, { align: 'center' })
      
      yPos = 40
      pdf.setTextColor(0, 0, 0)

      // Patient Information Section
      pdf.setFontSize(14)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(37, 99, 235)
      pdf.text('Patient Information', margin, yPos)
      yPos += 8

      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(0, 0, 0)

      const patientInfo = [
        ['Patient Name:', result.patientData?.patientName || 'N/A'],
        ['Age:', `${result.patientData?.age || 'N/A'} ${result.patientData?.age ? 'years' : ''}`],
        ['Gender:', result.patientData?.gender || 'N/A'],
        ['Email:', result.patientData?.email || 'N/A'],
        ['Phone:', result.patientData?.phone || 'N/A'],
        ['Address:', result.patientData?.address || 'N/A'],
      ]

      patientInfo.forEach(([label, value]) => {
        pdf.setFont('helvetica', 'bold')
        pdf.text(label, margin, yPos)
        pdf.setFont('helvetica', 'normal')
        pdf.text(value, margin + 50, yPos)
        yPos += 6
      })

      if (result.patientData?.medicalHistory) {
        yPos += 2
        pdf.setFont('helvetica', 'bold')
        pdf.text('Medical History:', margin, yPos)
        yPos += 5
        pdf.setFont('helvetica', 'normal')
        const splitHistory = pdf.splitTextToSize(result.patientData.medicalHistory, pageWidth - 2 * margin)
        pdf.text(splitHistory, margin, yPos)
        yPos += splitHistory.length * 5
      }

      yPos += 10

      // Analysis Results Section
      pdf.setFontSize(14)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(37, 99, 235)
      pdf.text('Analysis Results', margin, yPos)
      yPos += 8

      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(0, 0, 0)
      pdf.setFont('helvetica', 'bold')
      pdf.text('Predicted Class:', margin, yPos)
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(12)
      pdf.text(result.prediction.predicted_class_display || result.prediction.predicted_class, margin + 50, yPos)
      yPos += 8

      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'bold')
      pdf.text('Confidence:', margin, yPos)
      pdf.setFont('helvetica', 'normal')
      pdf.text(`${(result.prediction.confidence * 100).toFixed(2)}%`, margin + 50, yPos)
      yPos += 10

      // Grad-CAM Image
      if (result.prediction?.gradcam_image) {
        if (yPos > pageHeight - 80) {
          pdf.addPage()
          yPos = margin
        }

        pdf.setFontSize(14)
        pdf.setFont('helvetica', 'bold')
        pdf.setTextColor(37, 99, 235)
        pdf.text('Grad-CAM Visualization', margin, yPos)
        yPos += 8

        try {
          const imgData = `data:image/png;base64,${result.prediction.gradcam_image}`
          const img = new Image()
          img.src = imgData
          
          await new Promise((resolve) => {
            img.onload = () => {
              const imgWidth = 80 // Smaller width in mm
              const imgHeight = (img.height * imgWidth) / img.width
              
              if (yPos + imgHeight > pageHeight - margin) {
                pdf.addPage()
                yPos = margin
              }
              
              pdf.addImage(imgData, 'PNG', margin, yPos, imgWidth, imgHeight)
              yPos += imgHeight + 5
              
              // Color legend
              pdf.setFontSize(9)
              pdf.setFont('helvetica', 'bold')
              pdf.setTextColor(0, 0, 0)
              pdf.text('Color Guide:', margin, yPos)
              yPos += 5
              
              pdf.setFont('helvetica', 'normal')
              pdf.setFontSize(8)
              const colors = [
                'Blue - Low Attention',
                'Cyan - Moderate-Low',
                'Green - Moderate',
                'Yellow/Orange - High Attention',
                'Red - Very High'
              ]
              
              colors.forEach((color, i) => {
                if (yPos > pageHeight - 10) {
                  pdf.addPage()
                  yPos = margin
                }
                pdf.text(color, margin + (i % 2) * 90, yPos + Math.floor(i / 2) * 5)
              })
              
              resolve()
            }
            img.onerror = resolve
          })
        } catch (error) {
          console.error('Error adding image to PDF:', error)
        }
      }

      // Footer
      const totalPages = pdf.internal.getNumberOfPages()
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i)
        pdf.setFontSize(8)
        pdf.setTextColor(128, 128, 128)
        pdf.text(
          `Page ${i} of ${totalPages}`,
          pageWidth / 2,
          pageHeight - 10,
          { align: 'center' }
        )
      }

      // Save PDF
      const fileName = `Skin_Cancer_Report_${result.patientData?.patientName || 'Patient'}_${new Date().toISOString().split('T')[0]}.pdf`
      pdf.save(fileName)
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Error generating PDF. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  if (!result) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading report...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Medical Report</h1>
              <p className="text-sm text-gray-600">Patient Analysis Report</p>
            </div>
            <div className="flex gap-4">
              <button
                onClick={downloadReport}
                disabled={downloading}
                className="bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold px-6 py-2 rounded-lg hover:from-green-700 hover:to-emerald-700 transform hover:scale-105 transition-all duration-200 shadow-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {downloading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download PDF
                  </>
                )}
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-2 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
              >
                Back to Dashboard
              </button>
              <button
                onClick={onLogout}
                className="px-6 py-2 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8" ref={reportRef}>
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Report Header */}
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-600">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">Skin Cancer Classification Report</h2>
                <p className="text-sm text-gray-600">Generated: {formatDate(result.timestamp)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 mb-1">Confidence Score</p>
                <p className={`text-2xl font-bold ${getConfidenceColor(result.prediction.confidence)}`}>
                  {(result.prediction.confidence * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          {/* Patient Demographics */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">Patient Demographics</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Patient Name</p>
                <p className="text-base font-semibold text-gray-900">{result.patientData?.patientName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Age</p>
                <p className="text-base font-semibold text-gray-900">{result.patientData?.age || 'N/A'} {result.patientData?.age && 'years'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Gender</p>
                <p className="text-base font-semibold text-gray-900 capitalize">{result.patientData?.gender || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Email</p>
                <p className="text-base font-semibold text-gray-900">{result.patientData?.email || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Phone</p>
                <p className="text-base font-semibold text-gray-900">{result.patientData?.phone || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Date of Analysis</p>
                <p className="text-base font-semibold text-gray-900">{formatDateShort(result.timestamp)}</p>
              </div>
            </div>
            {result.patientData?.address && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Address</p>
                <p className="text-base font-semibold text-gray-900">{result.patientData.address}</p>
              </div>
            )}
            {result.patientData?.medicalHistory && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Medical History</p>
                <p className="text-base text-gray-900">{result.patientData.medicalHistory}</p>
              </div>
            )}
          </div>

          {/* Clinical Findings */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">Clinical Findings</h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Diagnosis</p>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-2xl font-bold text-gray-900 mb-1">
                    {result.prediction.predicted_class_display || result.prediction.predicted_class}
                  </p>
                  {result.prediction.predicted_class_display && (
                    <p className="text-sm text-gray-600">({result.prediction.predicted_class})</p>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Confidence Level</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Prediction Confidence</span>
                    <span className={`text-lg font-bold ${getConfidenceColor(result.prediction.confidence)}`}>
                      {(result.prediction.confidence * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full transition-all ${getConfidenceBarColor(result.prediction.confidence)}`}
                      style={{ width: `${result.prediction.confidence * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Grad-CAM Visualization */}
          {result.prediction?.gradcam_image && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">Model Attention Visualization</h3>
              <div className="space-y-4">
                <div className="flex justify-center">
                  <div className="max-w-md w-full">
                    <div className="rounded-lg overflow-hidden border-2 border-gray-300 shadow-sm">
                      <img
                        src={`data:image/png;base64,${result.prediction.gradcam_image}`}
                        alt="Grad-CAM Visualization"
                        className="w-full h-auto object-contain"
                      />
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-xs font-semibold text-gray-700 mb-2">Interpretation</p>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    The heatmap visualization above indicates the regions of the image that the deep learning model 
                    focused on when making its classification decision. Warmer colors (red/orange) represent areas 
                    of higher attention, while cooler colors (blue) indicate lower attention regions.
                  </p>
                </div>
                <div className="grid grid-cols-5 gap-2 pt-2">
                  <div className="text-center">
                    <div className="w-8 h-8 rounded bg-blue-600 mx-auto mb-1 border border-gray-300"></div>
                    <p className="text-xs font-medium text-gray-700">Blue</p>
                    <p className="text-xs text-gray-500">Low</p>
                  </div>
                  <div className="text-center">
                    <div className="w-8 h-8 rounded bg-cyan-500 mx-auto mb-1 border border-gray-300"></div>
                    <p className="text-xs font-medium text-gray-700">Cyan</p>
                    <p className="text-xs text-gray-500">Mod-Low</p>
                  </div>
                  <div className="text-center">
                    <div className="w-8 h-8 rounded bg-green-500 mx-auto mb-1 border border-gray-300"></div>
                    <p className="text-xs font-medium text-gray-700">Green</p>
                    <p className="text-xs text-gray-500">Moderate</p>
                  </div>
                  <div className="text-center">
                    <div className="w-8 h-8 rounded bg-orange-500 mx-auto mb-1 border border-gray-300"></div>
                    <p className="text-xs font-medium text-gray-700">Orange</p>
                    <p className="text-xs text-gray-500">High</p>
                  </div>
                  <div className="text-center">
                    <div className="w-8 h-8 rounded bg-red-600 mx-auto mb-1 border border-gray-300"></div>
                    <p className="text-xs font-medium text-gray-700">Red</p>
                    <p className="text-xs text-gray-500">Very High</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Report
