import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const PredictionChart = ({ predictions, userType }) => {
  // Handle case where predictions or hourlyData might be undefined
  if (!predictions || !predictions.hourlyData || !Array.isArray(predictions.hourlyData)) {
    return (
      <div className="weather-card">
        <h2 style={{fontSize: '1.5rem', fontWeight: '700', color: '#1f2937', marginBottom: '1rem'}}>
          🌤️ Weather & Energy Predictions
        </h2>
        <div className="text-center py-8 text-gray-500">
          Loading prediction data...
        </div>
      </div>
    )
  }

  const chartData = predictions.hourlyData.map(hour => ({
    hour: `${hour.hour}:00`,
    generation: Math.round(hour.predictedGeneration / 1000 * 100) / 100, // Convert to kWh
    temperature: hour.temperature,
    condition: hour.weatherCondition
  }))

  // Get current weather data
  const currentHour = new Date().getHours()
  const currentWeather = predictions.hourlyData[currentHour] || predictions.hourlyData[0]

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-white p-3 border rounded-lg shadow-lg backdrop-blur-sm">
          <p className="font-medium">{label}</p>
          <p className="text-blue-600">
            Generation: {data.generation} kWh
          </p>
          <p className="text-gray-600">
            Temperature: {data.temperature.toFixed(1)}°C
          </p>
          <p className="text-gray-600 capitalize">
            Condition: {data.condition}
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="weather-card">
      <h2 style={{fontSize: '1.5rem', fontWeight: '700', color: '#1f2937', marginBottom: '1rem'}}>
        🌤️ Weather & Energy Predictions
      </h2>
      
      <p style={{fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem'}}>
        {predictions.weatherSummary}
      </p>

      {/* Current Weather Info */}
      <div className="weather-info">
        <div className="weather-item">
          <div style={{fontSize: '2rem', marginBottom: '0.5rem'}}>🌡️</div>
          <div style={{fontSize: '1.5rem', fontWeight: '700', color: '#1f2937'}}>
            {currentWeather.temperature.toFixed(1)}°C
          </div>
          <div style={{fontSize: '0.875rem', color: '#6b7280'}}>Temperature</div>
        </div>
        
        <div className="weather-item">
          <div style={{fontSize: '2rem', marginBottom: '0.5rem'}}>
            {currentWeather.weatherCondition === 'sunny' ? '☀️' : 
             currentWeather.weatherCondition === 'partly-cloudy' ? '⛅' : 
             currentWeather.weatherCondition === 'cloudy' ? '☁️' : '🌤️'}
          </div>
          <div style={{fontSize: '1.125rem', fontWeight: '600', color: '#1f2937', textTransform: 'capitalize'}}>
            {currentWeather.weatherCondition || 'Clear'}
          </div>
          <div style={{fontSize: '0.875rem', color: '#6b7280'}}>Condition</div>
        </div>
        
        <div className="weather-item">
          <div style={{fontSize: '2rem', marginBottom: '0.5rem'}}>⚡</div>
          <div style={{fontSize: '1.5rem', fontWeight: '700', color: '#059669'}}>
            {predictions.averageEfficiency ? Math.round(predictions.averageEfficiency * 100) : 85}%
          </div>
          <div style={{fontSize: '0.875rem', color: '#6b7280'}}>Efficiency</div>
        </div>
      </div>

      {/* Recommendations with Timing */}
      {predictions.recommendedWindows && predictions.recommendedWindows.length > 0 && (
        <div className="recommendations-section">
          <h3 style={{fontSize: '1.25rem', fontWeight: '600', color: '#1f2937', marginBottom: '1rem'}}>
            💡 Recommended Energy Windows
          </h3>
          <div style={{display: 'grid', gap: '0.75rem'}}>
            {predictions.recommendedWindows.map((window, index) => (
              <div key={index} className="recommendation-item">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <div>
                    <div style={{fontSize: '1rem', fontWeight: '600', color: '#1f2937'}}>
                      🕐 {window.startHour}:00 - {window.endHour}:00
                    </div>
                    <div style={{fontSize: '0.875rem', color: '#6b7280', marginTop: '0.25rem'}}>
                      {window.reason}
                    </div>
                  </div>
                  <div style={{textAlign: 'right'}}>
                    <div style={{fontSize: '0.875rem', fontWeight: '600', color: '#059669'}}>
                      {window.savings} savings
                    </div>
                    <div style={{fontSize: '0.75rem', color: '#6b7280'}}>
                      {Math.round((window.confidence || 0.8) * 100)}% confidence
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts Container */}
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginTop: '2rem'}}>
        {/* Energy Generation Prediction Line Chart */}
        <div>
          <h3 style={{fontSize: '1.125rem', fontWeight: '600', color: '#1f2937', marginBottom: '1rem'}}>
            24-Hour Energy Generation Forecast
          </h3>
          <div style={{height: '250px'}}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="hour" 
                  stroke="#6b7280"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  stroke="#6b7280"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: 'kWh', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line 
                  type="monotone" 
                  dataKey="generation" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Temperature Bar Chart */}
        <div>
          <h3 style={{fontSize: '1.125rem', fontWeight: '600', color: '#1f2937', marginBottom: '1rem'}}>
            24-Hour Temperature Forecast
          </h3>
          <div style={{height: '250px'}}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="hour" 
                  stroke="#6b7280"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  stroke="#6b7280"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: '°C', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload
                      return (
                        <div className="bg-white p-3 border rounded-lg shadow-lg backdrop-blur-sm">
                          <p className="font-medium">{label}</p>
                          <p className="text-orange-600">
                            Temperature: {data.temperature.toFixed(1)}°C
                          </p>
                          <p className="text-gray-600 capitalize">
                            Condition: {data.condition}
                          </p>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Bar 
                  dataKey="temperature" 
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PredictionChart
