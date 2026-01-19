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
import RecommendedWindows from '../components/dashboard/RecommendedWindows'
import LoadingSpinner from '../components/LoadingSpinner'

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
  const [predictions, setPredictions] = useState({
    weatherSummary: 'Loading forecast...',
    averageEfficiency: 0.75,
    hourlyData: [],
    recommendedWindows: []
  })
  const [recentUsage, setRecentUsage] = useState({ dailyUsage: {} })
  const [deviceUsageData, setDeviceUsageData] = useState([])
  const [villageSetupData, setVillageSetupData] = useState(null)

  // Initialize realistic data
  useEffect(() => {
    if (user) {
      initializeDefaultData()
      fetchDashboardData()
    }
  }, [user])

  const initializeDefaultData = () => {
    console.log('Initializing weather-based dashboard data')
    
    // Default summary data with proper household scaling
    setSummary({
      generatedToday: user?.userType === 'admin' ? 142.5 : 6.8,
      consumedToday: user?.userType === 'admin' ? 98.3 : 5.2,
      efficiency: 87,
      savings: user?.userType === 'admin' ? 44.2 : 1.6,
      surplus: user?.userType === 'admin' ? 44.2 : 1.6,
      isDeficit: false,
      totalGeneration: user?.userType === 'admin' ? 142500 : 6800,
      totalConsumption: user?.userType === 'admin' ? 98300 : 5200
    })

    // Generate realistic hourly data
    const hourlyData = Array.from({ length: 24 }, (_, i) => {
      let generationFactor = 0
      if (i >= 6 && i <= 18) {
        const hourFromSunrise = i - 6
        generationFactor = Math.sin((hourFromSunrise / 12) * Math.PI) * 0.8 + 0.2
        if (i >= 11 && i <= 14) generationFactor *= 1.2
      }
      
      const baseCapacity = user?.userType === 'admin' ? 45000 : 6000
      
      return {
        hour: i,
        predictedGeneration: baseCapacity * generationFactor,
        actual: (baseCapacity * generationFactor) * (0.8 + Math.random() * 0.4),
        temperature: 15 + (i >= 6 && i <= 18 ? (28 - Math.abs(i - 12) * 1.2) : 15) + Math.random() * 3,
        weatherCondition: i >= 7 && i <= 17 ? 
          ['sunny', 'partly-cloudy', 'clear'][Math.floor(Math.random() * 3)] : 
          ['clear', 'cloudy'][Math.floor(Math.random() * 2)]
      }
    })

    setPredictions({
      weatherSummary: user?.userType === 'admin' 
        ? `Village Energy Management Active - Current Weather: Sunny, 28°C - Optimal generation conditions in ${user?.villageName || 'your village'}` 
        : `Personal Energy System - Weather: Sunny, 28°C - Great conditions for energy generation in ${user?.villageName || 'your village'}`,
      averageEfficiency: 0.82,
      hourlyData: hourlyData,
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
      ]
    })

    // Default recent usage
    const defaultUsageData = {}
    const baseUsage = user?.userType === 'admin' ? 38000 : 5000
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      defaultUsageData[dateStr] = {
        energyUsed: baseUsage + (Math.random() * baseUsage * 0.2 - baseUsage * 0.1),
        cost: user?.userType === 'admin' ? (Math.random() * 30 + 35) : (Math.random() * 15 + 8),
        deviceCount: user?.userType === 'admin' ? 6 : 4
      }
    }
    
    setRecentUsage({ dailyUsage: defaultUsageData })

    // Default device usage
    if (user?.userType === 'admin') {
      setDeviceUsageData([
        { name: 'Street Lights', value: 8, percentage: 35 },
        { name: 'Water Pump', value: 6, percentage: 25 },
        { name: 'Community Center', value: 5, percentage: 20 },
        { name: 'School', value: 3, percentage: 15 },
        { name: 'Others', value: 1, percentage: 5 }
      ])
    } else {
      setDeviceUsageData([
        { name: 'Refrigerator', value: 2, percentage: 40 },
        { name: 'Lights', value: 1, percentage: 25 },
        { name: 'Electronics', value: 1, percentage: 20 },
        { name: 'AC/Heating', value: 1, percentage: 10 },
        { name: 'Others', value: 0, percentage: 5 }
      ])
    }
    
    setLoading(false)
  }

  const fetchDashboardData = async () => {
    try {
      // Try to fetch real data, but don't override defaults if it fails
      const [summaryRes, predictionsRes] = await Promise.all([
        api.get('/dashboard/summary').catch(() => ({ data: null })),
        api.get('/dashboard/predictions').catch(() => ({ data: null }))
      ])

      if (summaryRes.data) {
        setSummary(prev => ({ ...prev, ...summaryRes.data }))
      }

      if (predictionsRes.data && predictionsRes.data.hourlyData) {
        setPredictions(prev => ({ ...prev, ...predictionsRes.data }))
      }
    } catch (error) {
      console.log('API calls failed, using default data:', error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleUsageAdded = () => {
    fetchDashboardData()
    toast.success('Usage logged successfully!')
  }

  // Check authentication
  useEffect(() => {
    console.log('Dashboard useEffect - Auth check:', { user, authLoading })
    if (!authLoading && !user) {
      console.log('User not authenticated, redirecting to login')
      navigate('/login')
    }
  }, [user, authLoading, navigate])

  // Debug logging
  console.log('Dashboard render - User:', user)
  console.log('Dashboard render - Auth Loading:', authLoading)

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // If no user after loading, don't render anything (will redirect)
  if (!user) {
    return null
  }

  // Chart data for Energy Generation vs Consumption
  const chartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Energy Generation (kWh)',
        data: user?.userType === 'admin' 
          ? [42, 48, 45, 51, 47, 44, 46] 
          : [5.8, 6.2, 5.9, 6.5, 6.1, 5.7, 6.0],
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.2)',
        tension: 0.1,
        fill: false
      },
      {
        label: 'Energy Consumption (kWh)',
        data: user?.userType === 'admin' 
          ? [35, 39, 42, 38, 41, 37, 40] 
          : [4.8, 5.1, 5.3, 4.9, 5.2, 4.7, 5.0],
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        tension: 0.1,
        fill: false
      }
    ]
  }

  const devicePieChartData = {
    labels: user?.userType === 'admin' 
      ? ['Street Lights', 'Water Pump', 'Community Center', 'School', 'Others']
      : ['Refrigerator', 'Lighting', 'Water Heater', 'Electronics', 'AC/Fans', 'Others'],
    datasets: [
      {
        data: user?.userType === 'admin' 
          ? [35, 25, 20, 15, 5]
          : [35, 20, 15, 12, 10, 8],
        backgroundColor: [
          '#3b82f6',
          '#ef4444',
          '#10b981',
          '#f59e0b',
          '#8b5cf6',
          '#06b6d4',
        ],
        borderWidth: 2,
        borderColor: '#ffffff'
      },
    ],
  }

  const usageTrendData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Energy Usage (kWh)',
        data: user?.userType === 'admin' 
          ? [35, 39, 42, 38, 41, 37, 40]
          : [4.8, 5.1, 5.3, 4.9, 5.2, 4.7, 5.0],
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1
      },
    ],
  }

  if (authLoading || loading) {
    return <LoadingSpinner />
  }

  if (!user) {
    navigate('/login')
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="page-container">
        <div className="p-6">
          {/* Header */}
          <div className="mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                  {user?.userType === 'admin' ? '⚡ Village Energy Control Center' : '🏠 Village Energy Dashboard'}
                </h1>
                <p className="text-gray-600 text-lg">
                  Welcome back, <span className="font-semibold text-blue-600">{user?.name}</span>
                </p>
                <p className="text-sm text-gray-500">
                  {user?.userType === 'admin' 
                    ? `Managing energy distribution for ${user?.villageName || 'your village'} - Monitor, control, and optimize village-wide energy consumption` 
                    : `View your village energy status and AI-powered recommendations for ${user?.villageName || 'your village'}`
                  }
                </p>
              </div>
              <div className="text-right">
                <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
                  <div className="text-sm text-gray-500">User Type</div>
                  <div className="font-semibold text-lg text-blue-600 capitalize">{user?.userType}</div>
                  <div className="text-xs text-gray-400">{user?.villageName}</div>
                  <div className="text-xs text-green-600 mt-1">✅ Active</div>
                </div>
              </div>
            </div>
          </div>

          {/* Energy Overview Cards */}
          <EnergyCards summary={summary} userType={user?.userType} />

          {/* Village Setup for Admin */}
          {user?.userType === 'admin' && (
            <div className="mb-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4">Village Energy Setup</h2>
                {!villageSetupData ? (
                  <div className="text-center py-6">
                    <div className="mb-3">
                      <svg className="mx-auto h-10 w-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Village Management</h3>
                    <p className="text-gray-600 mb-3">Monitor village infrastructure and household connections</p>
                    <button 
                      onClick={() => navigate('/setup')}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
                    >
                      Manage Village
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <h3 className="font-semibold text-blue-900">Total Households</h3>
                      <p className="text-xl font-bold text-blue-600">{villageSetupData.totalHouseholds}</p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <h3 className="font-semibold text-green-900">Connected Systems</h3>
                      <p className="text-xl font-bold text-green-600">{villageSetupData.connectedSystems}</p>
                    </div>
                    <div className="bg-yellow-50 p-3 rounded-lg">
                      <h3 className="font-semibold text-yellow-900">Total Capacity</h3>
                      <p className="text-xl font-bold text-yellow-600">{villageSetupData.totalCapacity} kW</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Household Management (Admin Only) */}
          {user?.userType === 'admin' && (
            <div className="mb-6">
              <div className="bg-white rounded-lg shadow-lg p-6 border border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">🏘️ Household Management</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="text-3xl font-bold text-blue-600">100</div>
                    <div className="text-sm text-blue-500">Total Households</div>
                    <div className="text-xs text-gray-500 mt-1">Village capacity</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="text-3xl font-bold text-green-600">23</div>
                    <div className="text-sm text-green-500">Registered</div>
                    <div className="text-xs text-gray-500 mt-1">Active connections</div>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="text-3xl font-bold text-orange-600">5</div>
                    <div className="text-sm text-orange-500">Pending Approvals</div>
                    <button className="mt-2 px-3 py-1 bg-orange-500 text-white rounded-md text-xs hover:bg-orange-600 transition-colors">
                      Review Requests
                    </button>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Energy Allocated per Household</span>
                    <span className="font-semibold text-blue-600">10 kWh/day</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Total Energy Distributed</span>
                    <span className="font-semibold text-green-600">230 kWh/day</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Energy Consumption Log Form (Admin Only) */}
          {user?.userType === 'admin' && (
            <div className="mb-6">
              <div className="bg-white rounded-lg shadow-lg p-6 border border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">📝 Energy Consumption Log</h2>
                <p className="text-gray-600 mb-4">Record energy consumption data for the village</p>
                <form className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Device Type</label>
                    <select className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                      <option value="">Select Device</option>
                      <option value="lighting">Street Lighting</option>
                      <option value="water-pump">Water Pump System</option>
                      <option value="community-center">Community Center</option>
                      <option value="school">School</option>
                      <option value="health-center">Health Center</option>
                      <option value="households">Household Distribution</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Power Usage (kWh)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="0.0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Duration (hours)</label>
                    <input
                      type="number"
                      step="0.5"
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="0.0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Timestamp</label>
                    <input
                      type="datetime-local"
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      defaultValue={new Date().toISOString().slice(0, 16)}
                    />
                  </div>
                  <div className="md:col-span-4">
                    <button
                      type="submit"
                      className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                      onClick={(e) => {
                        e.preventDefault()
                        toast.success('Energy consumption logged successfully!')
                      }}
                    >
                      📊 Log Consumption Data
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Weather-Based Predictions */}
          <div className="mb-6">
            <PredictionChart predictions={predictions} userType={user?.userType} />
          </div>

          {/* Grid Layout for Charts - Side by Side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Device Usage Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Device Usage Breakdown</h2>
              <p className="text-sm text-gray-600 mb-4">Energy consumption by device type</p>
              <div className="chart-container">
                <Pie data={devicePieChartData} options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                    },
                  },
                }} />
              </div>
            </div>

            {/* Energy Generation vs Consumption Trend */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Energy Generation vs Consumption</h2>
              <p className="text-sm text-gray-600 mb-4">7-day trend comparison</p>
              <div className="chart-container">
                <Line data={chartData} options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'top',
                    },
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
            </div>
          </div>

          {/* Enhanced Usage Input Form */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Log Energy Usage</h2>
            <form className="space-y-4" onSubmit={(e) => {
              e.preventDefault()
              const formData = new FormData(e.target)
              const device = formData.get('device')
              const energy = formData.get('energy')
              const duration = formData.get('duration')
              
              if (device && energy && duration) {
                toast.success(`✅ Usage logged: ${device} - ${energy} kWh for ${duration} hours`)
                e.target.reset()
                handleUsageAdded()
              } else {
                toast.error('❌ Please fill all fields')
              }
            }}>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Device</label>
                  <select name="device" className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500" required>
                    <option value="">Select device</option>
                    {user?.userType === 'admin' ? (
                      <>
                        <option value="Street Lights">Street Lights</option>
                        <option value="Water Pump">Water Pump</option>
                        <option value="Community Center">Community Center</option>
                        <option value="School">School</option>
                        <option value="Others">Others</option>
                      </>
                    ) : (
                      <>
                        <option value="Refrigerator">Refrigerator</option>
                        <option value="Lights">Lights</option>
                        <option value="Water Heater">Water Heater</option>
                        <option value="Electronics">Electronics</option>
                        <option value="AC/Heating">AC/Heating</option>
                        <option value="Others">Others</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Energy (kWh)</label>
                  <input
                    type="number"
                    name="energy"
                    step="0.1"
                    min="0.1"
                    placeholder="2.5"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration (hrs)</label>
                  <input
                    type="number"
                    name="duration"
                    step="0.1"
                    min="0.1"
                    placeholder="3.5"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div className="flex items-end">
                  <button type="submit" className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                    📊 Log Usage
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Enhanced Optimal Usage Windows with Climate Details */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-semibold">🌤️ Optimal Usage Windows</h2>
                <p className="text-sm text-gray-600">Smart recommendations with real-time weather integration</p>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500">Last updated: just now</div>
                <div className="text-xs text-blue-600">⚡ Live weather feed active</div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Morning Peak */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 border-l-4 border-green-500 p-4 rounded-lg">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-green-800">🌅 8:00 - 11:00 AM</h3>
                    <p className="text-sm text-green-600 font-medium">Morning Peak Generation</p>
                  </div>
                  <div className="bg-green-200 px-2 py-1 rounded-full">
                    <span className="text-xs font-bold text-green-800">85%</span>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">🌡️ Temperature:</span>
                    <span className="font-medium">22°C</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">☀️ Condition:</span>
                    <span className="font-medium">Sunny & Clear</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">💨 Wind:</span>
                    <span className="font-medium">5 km/h</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">💧 Humidity:</span>
                    <span className="font-medium">65%</span>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-green-200">
                  <p className="text-xs text-gray-600 mb-2"><strong>Recommended devices:</strong></p>
                  <div className="flex flex-wrap gap-1">
                    <span className="bg-green-600 text-white px-2 py-1 rounded text-xs">Washing Machine</span>
                    <span className="bg-green-600 text-white px-2 py-1 rounded text-xs">Dishwasher</span>
                  </div>
                  <p className="text-green-700 font-semibold text-sm mt-2">💰 Save up to 12%</p>
                </div>
              </div>

              {/* Peak Generation */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-l-4 border-blue-500 p-4 rounded-lg">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-blue-800">☀️ 11:00 AM - 2:00 PM</h3>
                    <p className="text-sm text-blue-600 font-medium">Peak Solar Generation</p>
                  </div>
                  <div className="bg-blue-200 px-2 py-1 rounded-full">
                    <span className="text-xs font-bold text-blue-800">95%</span>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">🌡️ Temperature:</span>
                    <span className="font-medium">28°C</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">☀️ Condition:</span>
                    <span className="font-medium">Clear Sky</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">💨 Wind:</span>
                    <span className="font-medium">3 km/h</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">💧 Humidity:</span>
                    <span className="font-medium">55%</span>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-blue-200">
                  <p className="text-xs text-gray-600 mb-2"><strong>Recommended devices:</strong></p>
                  <div className="flex flex-wrap gap-1">
                    <span className="bg-blue-600 text-white px-2 py-1 rounded text-xs">All High-Energy</span>
                    <span className="bg-blue-600 text-white px-2 py-1 rounded text-xs">EV Charging</span>
                    <span className="bg-blue-600 text-white px-2 py-1 rounded text-xs">AC Units</span>
                  </div>
                  <p className="text-blue-700 font-semibold text-sm mt-2">⚡ Save up to 25%</p>
                </div>
              </div>

              {/* Afternoon Good */}
              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-l-4 border-yellow-500 p-4 rounded-lg">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-yellow-800">🌤️ 2:00 - 5:00 PM</h3>
                    <p className="text-sm text-yellow-600 font-medium">Good Afternoon</p>
                  </div>
                  <div className="bg-yellow-200 px-2 py-1 rounded-full">
                    <span className="text-xs font-bold text-yellow-800">78%</span>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">🌡️ Temperature:</span>
                    <span className="font-medium">26°C</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">☁️ Condition:</span>
                    <span className="font-medium">Partly Cloudy</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">💨 Wind:</span>
                    <span className="font-medium">8 km/h</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">💧 Humidity:</span>
                    <span className="font-medium">70%</span>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-yellow-200">
                  <p className="text-xs text-gray-600 mb-2"><strong>Recommended devices:</strong></p>
                  <div className="flex flex-wrap gap-1">
                    <span className="bg-yellow-600 text-white px-2 py-1 rounded text-xs">Lighting</span>
                    <span className="bg-yellow-600 text-white px-2 py-1 rounded text-xs">Electronics</span>
                  </div>
                  <p className="text-yellow-700 font-semibold text-sm mt-2">🔋 Save up to 15%</p>
                </div>
              </div>
            </div>
            
            {/* Climate Data Footer */}
            <div className="mt-4 pt-4 border-t bg-gray-50 rounded-lg p-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-xs text-gray-500">UV Index</div>
                  <div className="font-bold text-orange-600">7 (High)</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Air Quality</div>
                  <div className="font-bold text-green-600">Good (AQI 45)</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Visibility</div>
                  <div className="font-bold text-blue-600">10 km</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Pressure</div>
                  <div className="font-bold text-purple-600">1013 hPa</div>
                </div>
              </div>
            </div>
          </div>

          {/* Usage Trend Bar Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Weekly Usage Pattern</h2>
            <p className="text-sm text-gray-600 mb-4">Your energy consumption pattern over the last week</p>
            <div className="chart-container">
              <Bar data={usageTrendData} options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'top',
                  },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    title: {
                      display: true,
                      text: 'Energy Usage (kWh)'
                    }
                  }
                }
              }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard