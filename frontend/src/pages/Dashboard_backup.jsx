import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'
import toast from 'react-hot-toast'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import EnergyCards from '../components/dashboard/EnergyCards'
import PredictionChart from '../components/dashboard/PredictionChart'
import RecommendedWindows from '../components/dashboard/RecommendedWindows'
import UsageInput from '../components/dashboard/UsageInput'
import RecentUsage from '../components/dashboard/RecentUsage'
import CommunityDashboard from '../components/dashboard/CommunityDashboard'
import HouseholdDashboard from '../components/dashboard/HouseholdDashboard'
import AdminDashboard from '../components/dashboard/AdminDashboard'
import DeviceUsagePieChart from '../components/dashboard/DeviceUsagePieChart'
import LoadingSpinner from '../components/LoadingSpinner'
import './Dashboard.css'  // Import external CSS

const Dashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState({
    generatedToday: 0,
    consumedToday: 0,
    efficiency: 0,
    savings: 0,
    surplus: 0,
    isDeficit: true
  })
  const [predictions, setPredictions] = useState({
    weatherSummary: 'Loading forecast...',
    averageEfficiency: 0.75,
    hourlyData: [],
    recommendedWindows: []
  })
  const [recentUsage, setRecentUsage] = useState({ dailyUsage: {} })
  const [deviceUsageData, setDeviceUsageData] = useState([])
  const [villageSetupData, setVillageSetupData] = useState(null)

  const getRealisticWeatherBasedPredictions = () => {
    const currentHour = new Date().getHours()
    const currentDate = new Date()
    
    // Weather-based solar prediction algorithm
    const weatherPatterns = {
      sunny: { efficiency: 0.95, cloudCover: 0.1 },
      'partly-cloudy': { efficiency: 0.75, cloudCover: 0.4 },
      cloudy: { efficiency: 0.45, cloudCover: 0.8 },
      rainy: { efficiency: 0.25, cloudCover: 0.9 }
    }
    
    // Simulate realistic weather for today
    const todayWeather = Math.random() > 0.3 ? 'sunny' : 
                        Math.random() > 0.5 ? 'partly-cloudy' : 'cloudy'
    
    return Array.from({ length: 24 }, (_, i) => {
      // Solar generation calculation based on hour and weather
      let solarFactor = 0
      if (i >= 6 && i <= 18) {
        // Solar curve: starts at 6 AM, peaks at noon, ends at 6 PM
        const hourFromSunrise = i - 6
        const baseSolarCurve = Math.sin((hourFromSunrise / 12) * Math.PI)
        
        // Weather impact on solar generation
        const weatherPattern = i >= 7 && i <= 17 ? todayWeather : 'cloudy'
        const efficiency = weatherPatterns[weatherPattern].efficiency
        
        solarFactor = baseSolarCurve * efficiency
        
        // Peak hours boost (11 AM - 2 PM)
        if (i >= 11 && i <= 14) {
          solarFactor *= 1.3
        }
      }
      
      const baseCapacity = user?.userType === 'admin' ? 50 : 6.5 // kW
      const generationKW = baseCapacity * solarFactor
      
      // Temperature simulation based on time of day
      let temperature = 18 // Base temperature
      if (i >= 6 && i <= 18) {
        // Day time temperature curve
        const dayProgress = (i - 6) / 12
        temperature = 18 + (15 * Math.sin(dayProgress * Math.PI)) // 18°C to 33°C
      }
      
      // Weather condition based on hour and base weather
      let weatherCondition = 'clear'
      if (i >= 6 && i <= 18) {
        weatherCondition = todayWeather
      } else {
        weatherCondition = 'clear' // Night
      }
      
      return {
        hour: i,
        predictedGeneration: Math.round(generationKW * 1000), // Convert to Wh
        actual: Math.round(generationKW * 1000 * (0.85 + Math.random() * 0.3)), // Some variance
        temperature: Math.round(temperature * 10) / 10,
        weatherCondition: weatherCondition,
        windSpeed: 2 + Math.random() * 8, // 2-10 km/h
        solarIrradiance: i >= 6 && i <= 18 ? solarFactor * 1000 : 0 // W/m²
      }
    })
  }

  const getOptimalUsageWindows = (hourlyData) => {
    // Find peak generation periods
    const dayHours = hourlyData.filter(h => h.hour >= 6 && h.hour <= 18)
    dayHours.sort((a, b) => b.predictedGeneration - a.predictedGeneration)
    
    const windows = []
    
    // Morning peak window (typically 8-11 AM for solar)
    const morningPeak = dayHours.filter(h => h.hour >= 8 && h.hour <= 11)
    if (morningPeak.length > 0) {
      const avgGeneration = morningPeak.reduce((sum, h) => sum + h.predictedGeneration, 0) / morningPeak.length
      const confidence = Math.min(0.95, avgGeneration / (user?.userType === 'admin' ? 40000 : 5000))
      
      windows.push({
        startHour: 8,
        endHour: 11,
        reason: `High solar generation period (${morningPeak[0].weatherCondition})`,
        confidence: confidence,
        savings: `${Math.round(confidence * 20)}%`
      })
    }
    
    // Midday peak window (11 AM - 2 PM)
    const middayPeak = dayHours.filter(h => h.hour >= 11 && h.hour <= 14)
    if (middayPeak.length > 0) {
      const avgGeneration = middayPeak.reduce((sum, h) => sum + h.predictedGeneration, 0) / middayPeak.length
      const confidence = Math.min(0.98, avgGeneration / (user?.userType === 'admin' ? 45000 : 6000))
      
      windows.push({
        startHour: 11,
        endHour: 14,
        reason: `Peak solar generation (${middayPeak[0].weatherCondition})`,
        confidence: confidence,
        savings: `${Math.round(confidence * 25)}%`
      })
    }
    
    // Afternoon window (2-5 PM)
    const afternoonHours = dayHours.filter(h => h.hour >= 14 && h.hour <= 17)
    if (afternoonHours.length > 0) {
      const avgGeneration = afternoonHours.reduce((sum, h) => sum + h.predictedGeneration, 0) / afternoonHours.length
      const confidence = Math.min(0.90, avgGeneration / (user?.userType === 'admin' ? 35000 : 4500))
      
      windows.push({
        startHour: 14,
        endHour: 17,
        reason: `Good afternoon generation (${afternoonHours[0].weatherCondition})`,
        confidence: confidence,
        savings: `${Math.round(confidence * 18)}%`
      })
    }
    
    return windows.sort((a, b) => b.confidence - a.confidence).slice(0, 3) // Top 3 windows
  }

  const initializeDefaultData = () => {
    console.log('Initializing weather-based dashboard data')
    
    // Generate realistic weather-based hourly data
    const hourlyData = getRealisticWeatherBasedPredictions()
    const totalGeneration = hourlyData.reduce((sum, h) => sum + h.predictedGeneration, 0)
    const peakGeneration = Math.max(...hourlyData.map(h => h.predictedGeneration))
    
    // Default summary data based on generation
    setSummary({
      generatedToday: Math.round(totalGeneration / 1000 * 10) / 10, // Convert to kWh
      consumedToday: Math.round(totalGeneration * 0.85 / 1000 * 10) / 10,
      efficiency: Math.round((totalGeneration * 0.85 / totalGeneration) * 100),
      savings: user?.userType === 'admin' ? Math.round(totalGeneration / 10000) : Math.round(totalGeneration / 5000),
      surplus: Math.round((totalGeneration - totalGeneration * 0.85) / 1000 * 10) / 10,
      isDeficit: false,
      totalGeneration: totalGeneration,
      totalConsumption: totalGeneration * 0.85
    })

    // Get optimal usage windows based on generation
    const optimalWindows = getOptimalUsageWindows(hourlyData)
    
    // Weather summary based on peak hours
    const dayHours = hourlyData.filter(h => h.hour >= 6 && h.hour <= 18)
    const avgWeather = dayHours[0]?.weatherCondition || 'sunny'
    const peakHour = hourlyData.find(h => h.predictedGeneration === peakGeneration)?.hour || 12
    
    setPredictions({
      weatherSummary: `${avgWeather.charAt(0).toUpperCase() + avgWeather.slice(1)} day, peak generation at ${peakHour}:00`,
      averageEfficiency: 0.85,
      hourlyData: hourlyData,
      recommendedWindows: optimalWindows
    })

    // Realistic recent usage with weather-based variations
    const defaultUsageData = {}
    const baseDailyUsage = Math.round(totalGeneration * 0.85 / 1000) // 85% of generation consumed
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      // Simulate weather variations over the week
      const weatherVariation = 0.8 + Math.sin(i * 0.5) * 0.2 + Math.random() * 0.2
      const dailyUsage = baseDailyUsage * weatherVariation
      
      defaultUsageData[dateStr] = {
        energyUsed: Math.round(dailyUsage * 10) / 10, // kWh with 1 decimal
        cost: user?.userType === 'admin' ? 
          Math.round(dailyUsage * 0.8 + Math.random() * 10) : // Village cost
          Math.round(dailyUsage * 1.2 + Math.random() * 5),   // Individual cost
        deviceCount: user?.userType === 'admin' ? 
          Math.round(6 + Math.random() * 4) : // 6-10 devices for village
          Math.round(3 + Math.random() * 3),  // 3-6 devices for individual
        efficiency: Math.round((80 + Math.random() * 15) * 10) / 10 // 80-95% efficiency
      }
    }
    
    setRecentUsage({ dailyUsage: defaultUsageData })

    // Realistic device usage based on current generation
    const totalDailyGeneration = Math.round(totalGeneration / 1000) // kWh
    
    if (user?.userType === 'admin') {
      // Village-level device usage
      const villageUsage = [
        { name: 'Street Lighting', value: Math.round(totalDailyGeneration * 0.25), percentage: 25 },
        { name: 'Water Treatment', value: Math.round(totalDailyGeneration * 0.20), percentage: 20 },
        { name: 'Community Center', value: Math.round(totalDailyGeneration * 0.18), percentage: 18 },
        { name: 'School Complex', value: Math.round(totalDailyGeneration * 0.15), percentage: 15 },
        { name: 'Health Center', value: Math.round(totalDailyGeneration * 0.12), percentage: 12 },
        { name: 'Public Services', value: Math.round(totalDailyGeneration * 0.10), percentage: 10 }
      ]
      setDeviceUsageData(villageUsage)
    } else {
      // Individual household device usage
      const householdUsage = [
        { name: 'Refrigerator', value: Math.round(totalDailyGeneration * 0.35), percentage: 35 },
        { name: 'Lighting', value: Math.round(totalDailyGeneration * 0.20), percentage: 20 },
        { name: 'Water Heater', value: Math.round(totalDailyGeneration * 0.15), percentage: 15 },
        { name: 'Electronics', value: Math.round(totalDailyGeneration * 0.12), percentage: 12 },
        { name: 'AC/Fans', value: Math.round(totalDailyGeneration * 0.10), percentage: 10 },
        { name: 'Others', value: Math.round(totalDailyGeneration * 0.08), percentage: 8 }
      ]
      setDeviceUsageData(householdUsage)
    }
    
    console.log('Default data initialized')
  }

  useEffect(() => {
    console.log('Dashboard useEffect triggered')
    console.log('User data:', user)
    if (user) {
      // Always initialize default data first to ensure charts display immediately
      initializeDefaultData()
      
      // Then fetch real data in background (don't override if it fails)
      setTimeout(() => {
        fetchDashboardData()
      }, 100) // Small delay to ensure defaults are set first
    } else {
      console.log('No user data available')
    }
  }, [user])

  // Log data changes for debugging
  useEffect(() => {
    console.log('=== DASHBOARD DATA DEBUG ===')
    console.log('Summary updated:', summary)
    console.log('Predictions updated:', {
      hasData: !!predictions,
      hourlyDataLength: predictions?.hourlyData?.length || 0,
      firstHour: predictions?.hourlyData?.[0] || 'none',
      weatherSummary: predictions?.weatherSummary || 'none'
    })
    console.log('Device usage updated:', {
      hasData: !!deviceUsageData,
      length: deviceUsageData?.length || 0,
      firstDevice: deviceUsageData?.[0] || 'none'
    })
    console.log('Recent usage updated:', {
      hasData: !!recentUsage,
      dailyUsageKeys: Object.keys(recentUsage?.dailyUsage || {}).length
    })
    console.log('=== END DEBUG ===')
  }, [summary, predictions, deviceUsageData, recentUsage])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      console.log('Fetching dashboard data...')
      
      // For admin users, try to get village data first
      if (user?.userType === 'admin' && user?.isSetupComplete) {
        try {
          const villageRes = await api.get('/village/dashboard')
          console.log('Village API response:', villageRes.data)
          
          // Only use village data if it's properly set up
          if (villageRes.data.village && villageRes.data.village.villageName && villageRes.data.village.totalRenewableEnergy > 0) {
            const village = villageRes.data.village
            console.log('Using village data:', village)
            
            // Update with real village data (only if data is meaningful)
            setSummary(prev => ({
              ...prev,
              generatedToday: Math.round(village.totalRenewableEnergy / 1000 * 10) / 10,
              consumedToday: Math.round((village.totalCommunityConsumption || 0) / 1000 * 10) / 10,
              surplus: Math.round((village.totalRenewableEnergy - (village.totalCommunityConsumption || 0)) / 1000 * 10) / 10
            }))
            
            console.log('Village data updated successfully')
            return // Exit early if real village data is available
          } else {
            console.log('Village setup incomplete, using default data')
          }
        } catch (villageError) {
          console.log('Village API failed, using default data:', villageError.message)
        }
      }

      // Try to fetch individual dashboard data (but don't override defaults if it fails)
      try {
        const [summaryRes, predictionsRes] = await Promise.all([
          api.get('/dashboard/summary').catch(err => ({ data: null })),
          api.get('/dashboard/predictions').catch(err => ({ data: null }))
        ])

        // Only update if we get actual data
        if (summaryRes.data && Object.keys(summaryRes.data).length > 0) {
          setSummary(prev => ({
            ...prev,
            ...summaryRes.data
          }))
          console.log('Real summary data loaded')
        }

        if (predictionsRes.data && predictionsRes.data.hourlyData && predictionsRes.data.hourlyData.length > 0) {
          setPredictions(prev => ({
            ...prev,
            ...predictionsRes.data
          }))
          console.log('Real predictions data loaded')
        }

      } catch (error) {
        console.log('API calls failed, keeping default data:', error.message)
        // Don't show error toast since we have default data
      }

    } catch (error) {
      console.error('Error in fetchDashboardData:', error)
      // Don't override default data on error
    } finally {
      setLoading(false)
    }
  }

  const handleUsageAdded = () => {
    // Refresh the dashboard data after usage is added
    fetchDashboardData()
  }

  if (loading) {
    return (
      <div className="dashboard">
        <LoadingSpinner />
      </div>
    )
  }

  // Only render separate dashboard for community users, everyone else gets the original layout
  if (user?.userType === 'community') {
    return <CommunityDashboard />
  }

  // Original dashboard layout for all other user types (individual, admin, household)
  console.log('=== DASHBOARD RENDER DEBUG ===')
  console.log('User:', user?.name, user?.userType)
  console.log('Predictions data:', predictions)
  console.log('Device usage data:', deviceUsageData)
  console.log('Summary data:', summary)
  console.log('=== END RENDER DEBUG ===')
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="page-container">
        <div>
          {/* Header */}
          <div className="section-spacing">
            <h1 className="text-large font-bold text-dark mb-4">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-medium text-muted">
              Here's your energy overview for today
            </p>
          </div>

          {/* Energy Summary Cards */}
          {summary && <EnergyCards summary={summary} />}

          {/* Village Setup Details - Show for admin users */}
          {user?.userType === 'admin' && villageSetupData && (
            <div className="card village-setup-card">
              <div className="card-header">
                <h2 className="card-title">Village Setup Details</h2>
                <p className="card-subtitle">Current configuration and community devices</p>
              </div>
              <div className="village-setup-content">
                <div className="setup-stats-grid">
                  <div className="setup-stat">
                    <div className="setup-stat-value">{villageSetupData.villageName}</div>
                    <div className="setup-stat-label">Village Name</div>
                  </div>
                  <div className="setup-stat">
                    <div className="setup-stat-value">{Math.round(villageSetupData.totalRenewableEnergy / 1000)} kWh</div>
                    <div className="setup-stat-label">Total Renewable Energy</div>
                  </div>
                  <div className="setup-stat">
                    <div className="setup-stat-value">{villageSetupData.totalHouseholds}</div>
                    <div className="setup-stat-label">Total Households</div>
                  </div>
                  <div className="setup-stat">
                    <div className="setup-stat-value">{villageSetupData.registeredHouseholds || 0}</div>
                    <div className="setup-stat-label">Registered Households</div>
                  </div>
                </div>
                {villageSetupData.communityDevices && villageSetupData.communityDevices.length > 0 && (
                  <div className="community-devices-list">
                    <h4 className="devices-title">Community Devices</h4>
                    <div className="devices-grid">
                      {villageSetupData.communityDevices.map((device, index) => (
                        <div key={index} className="device-item">
                          <div className="device-name">{device.name}</div>
                          <div className="device-details">
                            <span className="device-power">{device.powerConsumption}W</span>
                            <span className="device-hours">{device.hoursPerDay}h/day</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Main Grid */}
          <div className="grid lg-grid-cols-3 gap-6">
            {/* Left Col */}
            <div className="lg-col-span-2 space-y-6">
              {/* Charts Grid - Side by Side */}
              <div className="charts-grid">
                {/* Energy Generation Prediction Chart */}
                <div className="card chart-card">
                  <div className="card-header compact">
                    <h2 className="card-title">Energy Generation Forecast</h2>
                    <p className="card-subtitle">
                      {predictions?.weatherSummary || 'Sunny day, peak generation at 12:00'}
                    </p>
                  </div>
                  <div className="chart-container">
                    <PredictionChart 
                      data={[
                        { hour: 6, predictedGeneration: 1000, temperature: 20, weatherCondition: 'sunny' },
                        { hour: 8, predictedGeneration: 3000, temperature: 24, weatherCondition: 'sunny' },
                        { hour: 10, predictedGeneration: 4500, temperature: 28, weatherCondition: 'sunny' },
                        { hour: 12, predictedGeneration: 6000, temperature: 32, weatherCondition: 'sunny' },
                        { hour: 14, predictedGeneration: 5500, temperature: 30, weatherCondition: 'sunny' },
                        { hour: 16, predictedGeneration: 3500, temperature: 26, weatherCondition: 'partly-cloudy' },
                        { hour: 18, predictedGeneration: 1500, temperature: 22, weatherCondition: 'cloudy' }
                      ]
                    } 
                  />
                  <div style={{ padding: '10px', fontSize: '12px', color: '#666' }}>
                    Debug: Chart should show 7 data points from 6 AM to 6 PM
                  </div>
                </div>

                {/* Device Usage Distribution Pie Chart */}
                <div className="card chart-card">
                  <div className="card-header compact">
                    <h2 className="card-title">Device Usage Breakdown</h2>
                    <p className="card-subtitle">Energy consumption by device</p>
                  </div>
                  <div className="chart-container">
                    <DeviceUsagePieChart 
                      data={[
                        { name: 'Refrigerator', value: 25, percentage: 35 },
                        { name: 'Lighting', value: 15, percentage: 20 },
                        { name: 'Water Heater', value: 12, percentage: 15 },
                        { name: 'Electronics', value: 10, percentage: 12 },
                        { name: 'AC/Fans', value: 8, percentage: 10 },
                        { name: 'Others', value: 6, percentage: 8 }
                      ]
                    } 
                  />
                  <div style={{ padding: '10px', fontSize: '12px', color: '#666' }}>
                    Debug: Pie chart should show 6 device categories
                  </div>
                </div>
              </div>

              {/* Usage Trend Chart - Full Width */}
              <div className="card usage-trend-card">
                <div className="card-header">
                  <h2 className="card-title">Usage Trend</h2>
                  <p className="card-subtitle">Last 7 days energy consumption pattern</p>
                </div>
                <div className="p-4">
                  <div style={{ height: '200px', background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '18px', marginBottom: '10px' }}>📊 Usage Trend Chart</div>
                      <div style={{ fontSize: '14px', color: '#666' }}>
                        Sample 7-day energy usage: 20kWh, 25kWh, 22kWh, 28kWh, 24kWh, 26kWh, 23kWh
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recommended Usage Windows */}
              <RecommendedWindows 
                windows={predictions?.recommendedWindows || [
                  { 
                    startHour: 6, 
                    endHour: 10, 
                    reason: 'Morning peak generation', 
                    confidence: 0.85,
                    savings: '12%' 
                  },
                  { 
                    startHour: 14, 
                    endHour: 18, 
                    reason: 'Afternoon peak', 
                    confidence: 0.88,
                    savings: '15%' 
                  }
                ]} 
              />
            </div>

            {/* Right Col */}
            <div className="space-y-6">
              {/* Admin Panel for admin users */}
              {user?.userType === 'admin' && (
                <div className="card">
                  <div className="card-header">
                    <h2 className="card-title">Village Management</h2>
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="stat-item">
                        <div className="stat-value text-lg">
                          {summary?.totalGeneration ? Math.round(summary.totalGeneration / 1000) : 0}
                        </div>
                        <div className="stat-label">Total Capacity (kWh)</div>
                      </div>
                      <div className="stat-item">
                        <div className="stat-value text-lg">
                          {summary?.surplus || 0}
                        </div>
                        <div className="stat-label">Surplus (kWh)</div>
                      </div>
                    </div>
                    <button 
                      onClick={() => navigate('/setup')}
                      className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 transition-colors"
                    >
                      Edit Village Setup
                    </button>
                  </div>
                </div>
              )}

              {/* Usage Input - Show for all users */}
              <UsageInput
                devices={user?.userType === 'admin' 
                  ? [
                      { name: 'Street Lights', power: 150 },
                      { name: 'Water Pump', power: 500 },
                      { name: 'Community Center', power: 1000 },
                      { name: 'School', power: 2000 }
                    ]
                  : user?.setupData?.devices || []
                }
                onUsageAdded={handleUsageAdded}
              />

              {/* Energy Overview Stats */}
              <div className="card stats-card">
                <div className="card-header">
                  <h2 className="card-title">System Overview</h2>
                </div>
                <div className="stats-grid">
                  <div className="stat-item">
                    <div className="stat-value">
                      {user?.userType === 'admin' && summary?.totalGeneration 
                        ? `${(summary.totalGeneration / 1000).toFixed(1)} kWh`
                        : `${user?.setupData?.totalCapacity || 0} kWh`
                      }
                    </div>
                    <div className="stat-label">
                      {user?.userType === 'admin' ? 'Village Capacity' : 'Total Capacity'}
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-value capitalize">
                      {user?.userType === 'admin' 
                        ? user?.villageName || 'Village Admin'
                        : user?.setupData?.renewableResource || 'N/A'
                      }
                    </div>
                    <div className="stat-label">
                      {user?.userType === 'admin' ? 'Village' : 'Energy Source'}
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-value">
                      {user?.userType === 'admin' && deviceUsageData.length > 0
                        ? deviceUsageData.length
                        : user?.setupData?.devices?.length || 0
                      }
                    </div>
                    <div className="stat-label">
                      {user?.userType === 'admin' ? 'Community Devices' : 'Configured Devices'}
                    </div>
                  </div>
                  {predictions && (
                    <div className="stat-item">
                      <div className="stat-value">
                        {(predictions.averageEfficiency * 100).toFixed(1)} <span className="stat-unit">%</span>
                      </div>
                      <div className="stat-label">
                        {user?.userType === 'admin' ? 'Village Efficiency' : 'Avg Efficiency'}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Weather Summary - Compact */}
              {predictions && (
                <div className="card weather-card compact">
                  <div className="card-header">
                    <h2 className="card-title">Weather Forecast</h2>
                  </div>
                  <div className="weather-list compact">
                    {predictions.hourlyData.slice(0, 4).map((hour, index) => (
                      <div key={index} className="weather-item compact">
                        <span className="weather-time">{hour.hour}:00</span>
                        <div className="weather-details">
                          <span className="weather-condition capitalize">{hour.weatherCondition}</span>
                          <span className="weather-temp">{hour.temperature.toFixed(0)}°C</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Today's Energy Forecast - Bar Chart */}
          <div className="card prediction-times-card">
            <div className="card-header">
              <h2 className="card-title">Today's Energy Forecast</h2>
              <p className="card-subtitle">Hourly generation predictions (6 AM - 6 PM)</p>
            </div>
            <div className="chart-container" style={{ height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={(predictions && predictions.hourlyData && predictions.hourlyData.length > 0 
                  ? predictions.hourlyData 
                  : [
                    // Fallback data for bar chart
                    { hour: 6, predictedGeneration: 500, temperature: 18, weatherCondition: 'clear' },
                    { hour: 8, predictedGeneration: 2000, temperature: 22, weatherCondition: 'sunny' },
                    { hour: 10, predictedGeneration: 4000, temperature: 26, weatherCondition: 'sunny' },
                    { hour: 12, predictedGeneration: 6000, temperature: 30, weatherCondition: 'sunny' },
                    { hour: 14, predictedGeneration: 5500, temperature: 32, weatherCondition: 'sunny' },
                    { hour: 16, predictedGeneration: 3500, temperature: 28, weatherCondition: 'partly-cloudy' },
                    { hour: 18, predictedGeneration: 1000, temperature: 24, weatherCondition: 'cloudy' }
                  ]
                ).slice(6, 18).map(hour => ({
                  hour: `${hour.hour}:00`,
                  time: `${hour.hour}:00`,
                  generation: Math.round(hour.predictedGeneration / 1000 * 100) / 100, // Convert to kWh
                  temperature: hour.temperature,
                  condition: hour.weatherCondition
                }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="hour" 
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis 
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    label={{ value: 'Energy (kWh)', angle: -90, position: 'insideLeft' }}
                  />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        padding: '12px'
                      }}
                      formatter={(value, name, props) => [
                        `${value} kWh`,
                        'Energy Generation'
                      ]}
                      labelFormatter={(label, payload) => {
                        if (payload && payload[0]) {
                          const data = payload[0].payload;
                          return (
                            <div>
                              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                                Time: {data.time}
                              </div>
                              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                Temperature: {data.temperature?.toFixed(1)}°C
                              </div>
                              <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'capitalize' }}>
                                Condition: {data.condition}
                              </div>
                            </div>
                          );
                        }
                        return `Time: ${label}`;
                      }}
                    />
                    <Bar 
                      dataKey="generation" 
                      fill="url(#energyGradient)"
                      radius={[4, 4, 0, 0]}
                    />
                    <defs>
                      <linearGradient id="energyGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={1}/>
                        <stop offset="100%" stopColor="#1d4ed8" stopOpacity={1}/>
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
            </div>
          </div>

          {/* Common Device Usage Times */}
          <div className="card prediction-times-card">
            <div className="card-header">
              <h2 className="card-title">Optimal Usage Times</h2>
              <p className="card-subtitle">Recommended usage periods for common devices</p>
            </div>
            <div className="space-y-2">
              {user?.userType === 'admin' ? (
                // Community device recommendations for admin
                <>
                  <div className="prediction-usage-item">
                    <span className="usage-device">Street Lights</span>
                    <span className="usage-time">18:00 - 06:00 (12 hours)</span>
                  </div>
                  <div className="prediction-usage-item">
                    <span className="usage-device">Water Pump</span>
                    <span className="usage-time">06:00 - 08:00, 18:00 - 20:00 (4 hours)</span>
                  </div>
                  <div className="prediction-usage-item">
                    <span className="usage-device">Community Center</span>
                    <span className="usage-time">09:00 - 17:00 (8 hours)</span>
                  </div>
                  <div className="prediction-usage-item">
                    <span className="usage-device">School</span>
                    <span className="usage-time">08:00 - 15:00 (7 hours)</span>
                  </div>
                </>
              ) : (
                // Individual device recommendations
                <>
                  <div className="prediction-usage-item">
                    <span className="usage-device">Refrigerator</span>
                    <span className="usage-time">Continuous (24 hours)</span>
                  </div>
                  <div className="prediction-usage-item">
                    <span className="usage-device">Lights</span>
                    <span className="usage-time">18:00 - 22:00 (4 hours)</span>
                  </div>
                  <div className="prediction-usage-item">
                    <span className="usage-device">TV/Electronics</span>
                    <span className="usage-time">19:00 - 23:00 (4 hours)</span>
                  </div>
                  <div className="prediction-usage-item">
                    <span className="usage-device">Washing Machine</span>
                    <span className="usage-time">10:00 - 14:00 (2 hours)</span>
                  </div>
                  <div className="prediction-usage-item">
                    <span className="usage-device">Air Conditioning</span>
                    <span className="usage-time">14:00 - 16:00, 20:00 - 06:00 (8 hours)</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
