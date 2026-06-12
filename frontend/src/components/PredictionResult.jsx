function PredictionResult({ prediction, originalImage }) {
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-3xl font-bold text-gray-800">Prediction Results</h2>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${getConfidenceBarColor(prediction.confidence)}`}></div>
          <span className="text-sm text-gray-600">Analysis Complete</span>
        </div>
      </div>

      {/* Image Comparison: Original vs Grad-CAM */}
      {prediction.gradcam_image && originalImage && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Visualization Analysis</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-600 mb-2 text-center">Original Image</h4>
              <div className="rounded-lg overflow-hidden border-2 border-gray-200">
                <img
                  src={originalImage}
                  alt="Original"
                  className="w-full h-auto object-contain"
                />
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-600 mb-2 text-center">Grad-CAM Enhanced</h4>
              <div className="rounded-lg overflow-hidden border-2 border-gray-200">
                <img
                  src={`data:image/png;base64,${prediction.gradcam_image}`}
                  alt="Grad-CAM Visualization"
                  className="w-full h-auto object-contain"
                />
              </div>
            </div>
          </div>
          
          {/* Color Specifications */}
          <div className="mt-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
            <h4 className="text-sm font-semibold text-gray-800 mb-3">Grad-CAM Color Specifications</h4>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 mb-2 border-2 border-gray-300"></div>
                <p className="text-xs font-medium text-gray-700">Blue</p>
                <p className="text-xs text-gray-600 text-center">Low Attention</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-cyan-400 to-cyan-500 mb-2 border-2 border-gray-300"></div>
                <p className="text-xs font-medium text-gray-700">Cyan</p>
                <p className="text-xs text-gray-600 text-center">Moderate-Low</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-400 to-green-500 mb-2 border-2 border-gray-300"></div>
                <p className="text-xs font-medium text-gray-700">Green</p>
                <p className="text-xs text-gray-600 text-center">Moderate</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-yellow-400 to-orange-500 mb-2 border-2 border-gray-300"></div>
                <p className="text-xs font-medium text-gray-700">Yellow/Orange</p>
                <p className="text-xs text-gray-600 text-center">High Attention</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-red-500 to-red-600 mb-2 border-2 border-gray-300"></div>
                <p className="text-xs font-medium text-gray-700">Red</p>
                <p className="text-xs text-gray-600 text-center">Very High</p>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-3 text-center">
              The heatmap shows regions the model focused on for classification. Warmer colors (red/orange) indicate areas of highest importance.
            </p>
          </div>
        </div>
      )}

      {/* Main Prediction */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border-2 border-blue-200">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xl font-semibold text-gray-800">
            Predicted Class
          </h3>
          <span className={`text-2xl font-bold ${getConfidenceColor(prediction.confidence)}`}>
            {(prediction.confidence * 100).toFixed(2)}%
          </span>
        </div>
        <p className="text-3xl font-bold text-gray-900">
          {prediction.predicted_class_display || prediction.predicted_class}
        </p>
        {prediction.predicted_class_display && (
          <p className="text-sm text-gray-600 mt-1">
            ({prediction.predicted_class})
          </p>
        )}
        <div className="mt-4">
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${getConfidenceBarColor(prediction.confidence)}`}
              style={{ width: `${prediction.confidence * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

    </div>
  )
}

export default PredictionResult

