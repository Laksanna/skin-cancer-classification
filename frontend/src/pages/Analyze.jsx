import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import ImageUpload from '../components/ImageUpload'
import PredictionResult from '../components/PredictionResult'
import LoadingSpinner from '../components/LoadingSpinner'
import PatientDataForm from '../components/PatientDataForm'

const API_URL = 'http://localhost:8000'

function Analyze({ user, onLogout }) {
  const [step, setStep] = useState(1) // 1: Patient Data, 2: Image Upload, 3: Results
  const [patientData, setPatientData] = useState(null)
  const [selectedImage, setSelectedImage] = useState(null)
  const [originalImageUrl, setOriginalImageUrl] = useState(null)
  const [prediction, setPrediction] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  const handlePatientDataSubmit = (data) => {
    setPatientData(data)
    setStep(2)
  }

  const handleImageSelect = (file) => {
    setSelectedImage(file)
    setOriginalImageUrl(URL.createObjectURL(file))
    setPrediction(null)
    setError(null)
  }

  const handlePredict = async () => {
    if (!selectedImage) {
      setError('Please select an image first')
      return
    }

    setLoading(true)
    setError(null)
    setPrediction(null)

    try {
      const formData = new FormData()
      formData.append('file', selectedImage)

      const response = await axios.post(`${API_URL}/predict`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      const result = {
        prediction: response.data,
        patientData: patientData,
        timestamp: new Date().toISOString(),
        imageName: selectedImage.name
      }

      setPrediction(response.data)
      
      // Save to localStorage
      const existingResults = JSON.parse(localStorage.getItem('predictionResults') || '[]')
      existingResults.unshift(result)
      localStorage.setItem('predictionResults', JSON.stringify(existingResults))
      
      setStep(3)
    } catch (err) {
      setError(
        err.response?.data?.detail || 
        'Failed to get prediction. Please ensure the backend server is running.'
      )
      console.error('Prediction error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setStep(1)
    setPatientData(null)
    setSelectedImage(null)
    setPrediction(null)
    setError(null)
  }

  const handleBackToDashboard = () => {
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Skin Cancer Classification</h1>
              <p className="text-sm text-gray-600">Welcome, {user}</p>
            </div>
            <div className="flex gap-4">
              <button
                onClick={handleBackToDashboard}
                className="px-6 py-2 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
              >
                Dashboard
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

      <div className="container mx-auto px-4 py-8">
        {/* Progress Steps */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="flex items-center justify-center">
            <div className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                1
              </div>
              <div className={`w-24 h-1 ${step >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
            </div>
            <div className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                2
              </div>
              <div className={`w-24 h-1 ${step >= 3 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
            </div>
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${step >= 3 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
              3
            </div>
          </div>
          <div className="flex justify-between mt-2 text-sm">
            <span className={step >= 1 ? 'text-blue-600 font-semibold' : 'text-gray-500'}>Patient Data</span>
            <span className={step >= 2 ? 'text-blue-600 font-semibold' : 'text-gray-500'}>Upload Image</span>
            <span className={step >= 3 ? 'text-blue-600 font-semibold' : 'text-gray-500'}>Results</span>
          </div>
        </div>

        {/* Step 1: Patient Data */}
        {step === 1 && (
          <div className="max-w-4xl mx-auto">
            <PatientDataForm onSubmit={handlePatientDataSubmit} />
          </div>
        )}

        {/* Step 2: Image Upload */}
        {step === 2 && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
              <div className="mb-6">
                <button
                  onClick={() => setStep(1)}
                  className="text-blue-600 hover:text-blue-700 font-medium mb-4 flex items-center"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Back to Patient Data
                </button>
                <h2 className="text-2xl font-bold text-gray-800">Upload Skin Lesion Image</h2>
              </div>
              <ImageUpload
                selectedImage={selectedImage}
                onImageSelect={handleImageSelect}
                onReset={() => setSelectedImage(null)}
              />
            </div>

            {selectedImage && (
              <div className="text-center mb-8">
                <button
                  onClick={handlePredict}
                  disabled={loading}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold py-4 px-8 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {loading ? 'Analyzing...' : 'Analyze Image'}
                </button>
              </div>
            )}

            {loading && (
              <div className="flex justify-center mb-8">
                <LoadingSpinner />
              </div>
            )}

            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg mb-8">
                <p className="font-semibold">Error</p>
                <p>{error}</p>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Results */}
        {step === 3 && prediction && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
              <div className="mb-6">
                <button
                  onClick={handleBackToDashboard}
                  className="text-blue-600 hover:text-blue-700 font-medium mb-4 flex items-center"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  Back to Dashboard
                </button>
              </div>
              <PredictionResult prediction={prediction} originalImage={originalImageUrl} />
            </div>

            <div className="text-center">
              <button
                onClick={handleReset}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold py-3 px-8 rounded-lg hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 shadow-lg mr-4"
              >
                New Analysis
              </button>
              <button
                onClick={handleBackToDashboard}
                className="px-8 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
              >
                View Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Analyze

