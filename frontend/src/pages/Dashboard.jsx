import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

function Dashboard({ user, onLogout }) {
  const [results, setResults] = useState([])
  const [filteredResults, setFilteredResults] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    // Load results from localStorage
    const storedResults = localStorage.getItem('predictionResults')
    if (storedResults) {
      const parsedResults = JSON.parse(storedResults)
      setResults(parsedResults)
      setFilteredResults(parsedResults)
    }
  }, [])

  useEffect(() => {
    // Filter results based on search query (patient name only)
    if (searchQuery.trim() === '') {
      setFilteredResults(results)
    } else {
      const query = searchQuery.toLowerCase()
      const filtered = results.filter((result) => {
        const patientName = result.patientData?.patientName?.toLowerCase() || ''
        return patientName.includes(query)
      })
      setFilteredResults(filtered)
    }
  }, [searchQuery, results])

  const handleNewAnalysis = () => {
    navigate('/analyze')
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.7) return 'text-green-600 bg-green-50'
    if (confidence >= 0.5) return 'text-yellow-600 bg-yellow-50'
    return 'text-red-600 bg-red-50'
  }

  const getConfidenceBadgeColor = (confidence) => {
    if (confidence >= 0.7) return 'bg-green-500'
    if (confidence >= 0.5) return 'bg-yellow-500'
    return 'bg-red-500'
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
                onClick={handleNewAnalysis}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold px-6 py-2 rounded-lg hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 shadow-lg"
              >
                New Analysis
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
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Analysis Dashboard</h2>
              <p className="text-gray-600">View all patient analysis results</p>
            </div>
          
            {/* Search Bar */}
            {results.length > 0 && (
              <div className="relative w-full md:w-96">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="Search by patient name..."
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Search Results Info */}
        {results.length > 0 && searchQuery && (
          <div className="mb-4 text-sm text-gray-600">
            Showing {filteredResults.length} of {results.length} result{filteredResults.length !== 1 ? 's' : ''}
            {searchQuery && (
              <span> for "<span className="font-semibold">{searchQuery}</span>"</span>
            )}
          </div>
        )}

        {results.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Analysis Results Yet</h3>
            <p className="text-gray-600 mb-6">Start by analyzing a skin lesion image</p>
            <button
              onClick={handleNewAnalysis}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold px-8 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 shadow-lg"
            >
              Start New Analysis
            </button>
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Results Found</h3>
            <p className="text-gray-600 mb-6">Try adjusting your search query</p>
            <button
              onClick={() => setSearchQuery('')}
              className="px-6 py-2 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredResults.map((result, filteredIndex) => {
              // Find the original index in the results array
              const originalIndex = results.findIndex(r => 
                r.timestamp === result.timestamp && 
                r.patientData?.patientName === result.patientData?.patientName
              )
              return (
                <div
                  key={originalIndex}
                  className="bg-white rounded-2xl shadow-xl p-6 hover:shadow-2xl transition-all duration-200 border border-gray-100"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-800 mb-1">
                        {result.patientData?.patientName || 'Unknown Patient'}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {result.patientData?.age && `${result.patientData.age} years`}
                        {result.patientData?.gender && ` • ${result.patientData.gender}`}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getConfidenceColor(result.prediction.confidence)}`}>
                      {(result.prediction.confidence * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-1">Prediction</p>
                    <p className="text-xl font-bold text-gray-800">
                      {result.prediction.predicted_class_display || result.prediction.predicted_class}
                    </p>
                  </div>

                  <div className="mb-4">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${getConfidenceBadgeColor(result.prediction.confidence)}`}
                        style={{ width: `${result.prediction.confidence * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500">
                        {formatDate(result.timestamp)}
                      </p>
                      {result.patientData?.email && (
                        <p className="text-xs text-gray-500 mt-1">
                          {result.patientData.email}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => navigate(`/report/${originalIndex}`)}
                      className="bg-blue-600 text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-all"
                    >
                      View Report
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
