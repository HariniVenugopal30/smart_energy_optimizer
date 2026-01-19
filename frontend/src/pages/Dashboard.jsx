import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'
import toast from 'react-hot-toast'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line, Bar, Pie } from 'react-chartjs-2'
import EnergyCards from '../components/dashboard/EnergyCards'
import PredictionChart from '../components/dashboard/PredictionChart'
import ConnectedDevices from '../components/dashboard/ConnectedDevices'
import UsageInput from '../components/dashboard/UsageInput'
import LoadingSpinner from '../components/LoadingSpinner'
import './DashboardStyles.css'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
)

const Dashboard = () => {
  const { user, loading: authLoading } = useAuth()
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
  
  const [recentUsage, setRecentUsage] = useState({
    dailyUsage: {},
    weeklyUsage: {},
    monthlyUsage: {}
  })
  
  const [predictions, setPredictions] = useState({
    hourlyData: [],
    nextDayForecast: {
      generation: 0,
      consumption: 0,
      savings: 0
    },
    recommendedWindows: []
  })
  
  const [connectedDevices, setConnectedDevices] = useState([])
  const [realSetupData, setRealSetupData] = useState(null)
  const [forceRealData, setForceRealData] = useState(false)

  // Force real data for admin users or when explicitly requested
  useEffect(() => {
    if (user?.userType === 'admin') {
      setForceRealData(true)
    }
  }, [user])

  // Fetch real setup data for village
  const fetchRealSetupData = async () => {
    if (!user?.villageName && !forceRealData) return null
    
    try {
      let response
      
      if (user?.userType === 'admin') {
        // Admin users: get their own setup data
        response = await api.get('/setup')
      } else {
        // Household users: get village-wide setup data
        response = await api.get(`/setup/village/${user?.villageName || 'default'}`)
      }
      
      console.log('📊 Real setup data fetched:', response.data)
      
      // Extract setupData from the response (both admin and village endpoints return setupData wrapped)
      const setupData = response.data.setupData || response.data
      
      if (setupData && setupData.totalCapacity > 0) {
        setRealSetupData(setupData)
        return setupData
      }
      
      return null
    } catch (error) {
      console.log('⚠️ Could not fetch real setup data:', error.message)
      return null
    }
  }

  // Fetch dashboard data from API
  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/summary')
      console.log('📊 Dashboard API response:', response.data)
      
      const data = response.data
      setSummary({
        generatedToday: data.generatedToday || 0,
        consumedToday: data.consumedToday || 0,
        efficiency: data.efficiency || 0,
        savings: Math.round((data.surplus || 0) * 5), // $5 per kWh savings
        surplus: data.surplus || 0,
        isDeficit: data.isDeficit || false
      })
      
      console.log('✅ Dashboard updated with real consumption including logged usage')
      
    } catch (error) {
      console.log('⚠️ Dashboard API not available, using calculated data:', error.message)
    }
  }

  // Initialize default data when real data isn't available
  const initializeDefaultData = async () => {
    console.log('🔄 Initializing dashboard data...')
    
    // Try to get real setup data first
    const realData = await fetchRealSetupData()
    
    if (realData && (forceRealData || user?.userType === 'admin')) {
      console.log('✅ Using real setup data for calculations')
      await generateDataFromRealSetup(realData)
      // Also fetch any real dashboard data from API
      await fetchDashboardData()
    } else {
      console.log('📊 Using default calculated data')
      generateDefaultData()
    }
  }

  // Generate data based on real setup
  const generateDataFromRealSetup = async (setupData) => {
    const {
      totalCapacity,
      villageName,
      resourceType,
      communityDevices = []
    } = setupData

    console.log(`🏘️ Generating data for ${villageName} - ${totalCapacity}W ${resourceType} system`)

    // Calculate realistic daily generation (assuming 5.5 peak sun hours)
    const peakSunHours = 5.5
    const systemEfficiency = 0.85 // 85% system efficiency
    const dailyGeneration = Math.round((totalCapacity * peakSunHours * systemEfficiency) / 1000) // Convert to kWh

    // Calculate community device consumption
    let baseCommunityConsumption = 0
    communityDevices.forEach(device => {
      const devicePower = device.powerRating || device.power || 0 // Handle both property names
      const dailyHours = 8 // Assume 8 hours daily operation
      baseCommunityConsumption += (devicePower * dailyHours) / 1000 // Convert to kWh
    })

    console.log(`⚡ Daily generation: ${dailyGeneration} kWh`)
    console.log(`🏠 Base community consumption: ${baseCommunityConsumption} kWh`)

    const currentHour = new Date().getHours()
    const surplus = Math.max(0, dailyGeneration - baseCommunityConsumption)

    setSummary({
      generatedToday: dailyGeneration,
      consumedToday: baseCommunityConsumption,
      efficiency: Math.round((dailyGeneration / (totalCapacity / 1000)) * 100) / 100,
      savings: Math.round(surplus * 5), // $5 per kWh savings
      surplus: surplus,
      isDeficit: surplus <= 0
    })

    // Generate realistic usage data
    const dailyUsage = {}
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      dailyUsage[dateStr] = baseCommunityConsumption + (Math.random() * 2 - 1) // ±1 kWh variation
    }

    setRecentUsage({
      dailyUsage,
      weeklyUsage: { thisWeek: baseCommunityConsumption * 7 },
      monthlyUsage: { thisMonth: baseCommunityConsumption * 30 }
    })

    // Generate hourly prediction data
    const hourlyData = Array.from({ length: 24 }, (_, i) => {
      let generationFactor = 0
      if (i >= 6 && i <= 18) {
        const sunIntensity = Math.sin(((i - 6) / 12) * Math.PI)
        generationFactor = sunIntensity * 0.9 // Peak at noon
      }
      
      return {
        hour: i,
        predictedGeneration: Math.round(totalCapacity * generationFactor / 1000), // Convert to kW
        actual: Math.round((totalCapacity * generationFactor / 1000) * 0.95), // 95% efficiency
        temperature: i >= 6 && i <= 18 ? 25 + (5 * Math.sin((i - 12) * Math.PI / 12)) : 20,
        weatherCondition: i >= 7 && i <= 17 ? 'sunny' : 'clear'
      }
    })

    setPredictions({
      hourlyData,
      nextDayForecast: {
        generation: dailyGeneration,
        consumption: baseCommunityConsumption,
        savings: Math.round(surplus * 5)
      },
      recommendedWindows: [
        { 
          startHour: 8, 
          endHour: 11, 
          reason: 'Morning peak generation', 
          confidence: 0.85,
          savings: '12%' 
        },
        { 
          startHour: 11, 
          endHour: 14, 
          reason: 'Peak solar generation', 
          confidence: 0.95,
          savings: '20%' 
        },
        { 
          startHour: 14, 
          endHour: 17, 
          reason: 'Afternoon peak', 
          confidence: 0.88,
          savings: '15%' 
        }
      ],
      weatherSummary: `Village Energy Management Active - Current Weather: Sunny, 28°C - Optimal generation conditions in ${villageName}`,
    })

    // Set connected devices based on real community devices
    const deviceList = communityDevices.map((device, index) => ({
      id: index + 1,
      name: device.name || `Device ${index + 1}`, // Changed from 'device' to 'name'
      status: 'Connected',
      powerUsage: `${device.powerRating || device.power || 0}W`,
      power: device.powerRating || device.power || 0,
      efficiency: Math.round(85 + Math.random() * 10) + '%',
      lastUpdate: 'Just now'
    }))

    // Add some default devices if none exist
    if (deviceList.length === 0) {
      deviceList.push(
        {
          id: 1,
          name: 'Solar Inverter', // Changed from 'device' to 'name'
          status: 'Connected',
          powerUsage: '2.5kW',
          power: 2500,
          efficiency: '94%',
          lastUpdate: 'Just now'
        },
        {
          id: 2,
          name: 'Energy Monitor', // Changed from 'device' to 'name'
          status: 'Connected',
          powerUsage: '15W',
          power: 15,
          efficiency: '99%',
          lastUpdate: '1 min ago'
        }
      )
    }

    setConnectedDevices(deviceList)
  }

  // Generate default data
  const generateDefaultData = () => {
    const currentHour = new Date().getHours()
    const baseGeneration = user?.userType === 'admin' ? 350 : 45
    const baseConsumption = user?.userType === 'admin' ? 15 : 8

    setSummary({
      generatedToday: baseGeneration,
      consumedToday: baseConsumption,
      efficiency: 0.89,
      savings: Math.round((baseGeneration - baseConsumption) * 5),
      surplus: baseGeneration - baseConsumption,
      isDeficit: false
    })

    // Generate sample usage data
    const dailyUsage = {}
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      dailyUsage[dateStr] = baseConsumption + (Math.random() * 4 - 2)
    }

    setRecentUsage({
      dailyUsage,
      weeklyUsage: { thisWeek: baseConsumption * 7 },
      monthlyUsage: { thisMonth: baseConsumption * 30 }
    })

    // Generate hourly predictions
    const hourlyData = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      predictedGeneration: i >= 6 && i <= 18 ? Math.round(15 + 10 * Math.sin((i - 12) * Math.PI / 6)) : 0,
      actual: i >= 6 && i <= 18 ? Math.round(14 + 9 * Math.sin((i - 12) * Math.PI / 6)) : 0,
      temperature: 20 + Math.random() * 10,
      weatherCondition: 'sunny'
    }))

    setPredictions({
      hourlyData,
      nextDayForecast: {
        generation: baseGeneration,
        consumption: baseConsumption,
        savings: Math.round((baseGeneration - baseConsumption) * 5)
      },
      recommendedWindows: [
        { startHour: 9, endHour: 12, reason: 'Peak generation', confidence: 0.9, savings: '15%' },
        { startHour: 13, endHour: 16, reason: 'High efficiency', confidence: 0.85, savings: '12%' }
      ],
      weatherSummary: user?.userType === 'admin' 
        ? `Village Energy Management Active - Current Weather: Sunny, 28°C - Optimal generation conditions in ${user?.villageName || 'your village'}` 
        : `Personal Energy System - Weather: Sunny, 28°C - Great conditions for energy generation in ${user?.villageName || 'your village'}`,
    })

    setConnectedDevices([
      {
        id: 1,
        name: 'Solar Panel Array', // Changed from 'device' to 'name'
        status: 'Connected',
        powerUsage: user?.userType === 'admin' ? '250kW' : '5.2kW',
        power: user?.userType === 'admin' ? 250000 : 5200,
        efficiency: '93%',
        lastUpdate: 'Just now'
      },
      {
        id: 2,
        name: 'Battery Storage', // Changed from 'device' to 'name'
        status: 'Connected',
        powerUsage: user?.userType === 'admin' ? '50kW' : '3.8kW',
        power: user?.userType === 'admin' ? 50000 : 3800,
        efficiency: '89%',
        lastUpdate: '2 min ago'
      },
      {
        id: 3,
        name: 'Smart Inverter', // Changed from 'device' to 'name'
        status: 'Connected',
        powerUsage: '2.1kW',
        power: 2100,
        efficiency: '96%',
        lastUpdate: 'Just now'
      }
    ])
  }

  // Handle usage added callback
  const handleUsageAdded = async () => {
    console.log('📊 Usage added - refreshing dashboard data')
    try {
      // Fetch updated dashboard data from API
      await fetchDashboardData()
      
      // Refresh real setup data to get updated consumption
      if (user?.userType === 'admin') {
        // For admin users, re-initialize with updated real data
        await fetchRealSetupData()
      } else {
        // For household users, refresh default data
        setTimeout(() => {
          initializeDefaultData()
        }, 1000)
      }
      
      toast.success('Usage logged successfully!')
    } catch (error) {
      console.error('Error refreshing dashboard after usage:', error)
      // Fallback to current behavior
      setTimeout(() => {
        initializeDefaultData()
      }, 1000)
    }
  }

  // Initialize data on component mount
  useEffect(() => {
    if (!authLoading && user) {
      initializeDefaultData().finally(() => setLoading(false))
    }
  }, [user, authLoading])

  // Chart data preparation
  const chartData = {
    labels: Object.keys(recentUsage.dailyUsage || {}).slice(-7),
    datasets: [
      {
        label: 'Energy Generated (kWh)',
        data: Object.values(recentUsage.dailyUsage || {}).slice(-7).map(() => 
          Math.random() * 50 + (user?.userType === 'admin' ? 100 : 10)
        ),
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        fill: true,
      },
      {
        label: 'Energy Consumed (kWh)',
        data: Object.values(recentUsage.dailyUsage || {}),
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        fill: true,
      }
    ]
  }

  const pieData = {
    labels: ['Generated', 'Consumed', 'Stored'],
    datasets: [
      {
        data: [summary.generatedToday, summary.consumedToday, summary.surplus],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(59, 130, 246, 0.8)'
        ],
        borderColor: [
          'rgb(34, 197, 94)',
          'rgb(239, 68, 68)',
          'rgb(59, 130, 246)'
        ],
        borderWidth: 2
      }
    ]
  }

  if (authLoading || loading) {
    return <LoadingSpinner />
  }

  if (!user) {
    navigate('/login')
    return null
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="dashboard-title-section">
          <h1 className="dashboard-title">
            {user?.userType === 'admin' ? 'Village Energy Management' : 'Energy Dashboard'}
          </h1>
          <p className="dashboard-subtitle">
            {user?.userType === 'admin' 
              ? `Monitor and manage village-wide energy resources for ${user?.villageName || 'your village'}`
              : `View your village energy status and AI-powered recommendations for ${user?.villageName || 'your village'}`}
          </p>
        </div>
        
        {user?.userType === 'admin' && realSetupData && (
          <div className="dashboard-actions">
            <button 
              className="btn-secondary edit-setup-btn"
              onClick={() => navigate('/setup')}
            >
              Edit Setup
            </button>
          </div>
        )}
      </div>

      <EnergyCards summary={summary} />

      {/* Charts in horizontal layout */}
      <div className="charts-container">
        <div className="chart-container">
          <h3>Energy Trends (7 Days)</h3>
          <Line data={chartData} options={{
            responsive: true,
            plugins: {
              legend: {
                position: 'top'
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                title: {
                  display: true,
                  text: 'Energy (kWh)'
                }
              }
            }
          }} />
        </div>

        <div className="chart-container">
          <h3>Today's Distribution</h3>
          <Pie data={pieData} options={{
            responsive: true,
            plugins: {
              legend: {
                position: 'bottom'
              }
            }
          }} />
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="sidebar-section">
          {user?.userType === 'admin' && (
            <div className="usage-input-section">
              <UsageInput 
                devices={realSetupData?.communityDevices || []} 
                onUsageAdded={handleUsageAdded} 
              />
            </div>
          )}
          
          <ConnectedDevices 
            devices={connectedDevices} 
            userType={user?.userType}
            villageName={user?.villageName}
            user={user}
          />
          
          <PredictionChart 
            predictions={predictions} 
            summary={summary}
          />
        </div>
      </div>
    </div>
  )
}

export default Dashboard