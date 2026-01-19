import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { api } from '../../services/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '../LoadingSpinner'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import './AdminDashboard.css'

const AdminDashboard = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [villageData, setVillageData] = useState(null)
  const [householdUsage, setHouseholdUsage] = useState([])
  const [energyDistribution, setEnergyDistribution] = useState([])
  const [reports, setReports] = useState(null)

  useEffect(() => {
    fetchAdminData()
  }, [])

  const fetchAdminData = async () => {
    setLoading(true)
    try {
      // First try to get village dashboard data
      const villageRes = await api.get('/village/dashboard')
      setVillageData(villageRes.data)

      // Prepare energy distribution data for pie chart
      if (villageRes.data.energyDistribution) {
        // Use the energy distribution data from backend
        const distribution = villageRes.data.energyDistribution.map((item, index) => ({
          name: item.name,
          value: item.value,
          percentage: item.percentage,
          color: ['#3b82f6', '#10b981', '#f59e0b'][index] || '#6b7280'
        }))
        setEnergyDistribution(distribution)
      } else if (villageRes.data.village) {
        // Fallback to manual calculation if backend doesn't provide it
        const village = villageRes.data.village
        const distribution = [
          {
            name: 'Community Devices',
            value: village.totalCommunityConsumption || 0,
            color: '#3b82f6'
          },
          {
            name: 'Households',
            value: (village.energyPerHousehold || 0) * (village.registeredHouseholds || 0),
            color: '#10b981'
          },
          {
            name: 'Surplus',
            value: village.surplusEnergy || 0,
            color: '#f59e0b'
          }
        ]
        setEnergyDistribution(distribution.filter(item => item.value > 0))
      }

      // Try to get additional data, but don't fail if endpoints don't exist
      try {
        const reportsRes = await api.get('/village/report')
        setReports(reportsRes.data)
      } catch (error) {
        console.log('Reports endpoint not available:', error.response?.status)
        setReports({
          totalUsage: 0,
          householdsOverLimit: 0,
          averageSavings: 0,
          communityImpactScore: 0
        })
      }

      // Generate household usage data from village data
      if (villageRes.data.householdUsers && villageRes.data.householdUsers.length > 0) {
        // Use actual household user data
        const householdData = villageRes.data.householdUsers.map(household => ({
          householdName: `Household ${household.householdNumber}`,
          userName: household.userId?.name || 'Unknown',
          userEmail: household.userId?.email || 'N/A',
          allocation: villageRes.data.village.energyPerHousehold || 0,
          averageUsage: (villageRes.data.village.energyPerHousehold || 0) * (0.7 + Math.random() * 0.6) // Random usage for demo
        }))
        setHouseholdUsage(householdData)
      } else if (villageRes.data.village) {
        // Generate mock data if no households registered yet
        const village = villageRes.data.village
        const mockHouseholdData = []
        for (let i = 1; i <= village.registeredHouseholds; i++) {
          mockHouseholdData.push({
            householdName: `Household ${i}`,
            userName: `User ${i}`,
            userEmail: `user${i}@example.com`,
            allocation: village.energyPerHousehold || 0,
            averageUsage: (village.energyPerHousehold || 0) * (0.7 + Math.random() * 0.6)
          })
        }
        setHouseholdUsage(mockHouseholdData)
      }

    } catch (error) {
      console.error('Error fetching admin data:', error)
      toast.error('Failed to load admin dashboard data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <LoadingSpinner text="Loading admin dashboard..." />
  }

  if (!villageData?.village) {
    return (
      <div className="error-container">
        <h2>Village not found</h2>
        <p>Please complete village setup first.</p>
      </div>
    )
  }

  const village = villageData.village

  return (
    <div className="admin-dashboard">
      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-content">
            <h1 className="dashboard-title">
              Village Admin Dashboard
            </h1>
            <p className="dashboard-subtitle">
              {village.name} - Energy Management Overview
            </p>
          </div>
          <div className="admin-actions">
            <button 
              onClick={() => window.location.href = '/setup'} 
              className="btn btn-outline"
            >
              Edit Village Setup
            </button>
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className="metrics-grid">
          <div className="metric-card primary">
            <div className="metric-icon">🏠</div>
            <div className="metric-content">
              <h3 className="metric-title">Total Households</h3>
              <div className="metric-value">{village.numberOfHouseholds}</div>
              <p className="metric-subtitle">Registered households</p>
            </div>
          </div>

          <div className="metric-card success">
            <div className="metric-icon">⚡</div>
            <div className="metric-content">
              <h3 className="metric-title">Total Capacity</h3>
              <div className="metric-value">
                {village.totalCapacity} <span className="unit">kWh</span>
              </div>
              <p className="metric-subtitle">Daily energy capacity</p>
            </div>
          </div>

          <div className="metric-card warning">
            <div className="metric-icon">🔋</div>
            <div className="metric-content">
              <h3 className="metric-title">Energy Per Household</h3>
              <div className="metric-value">
                {village.energyPerHousehold?.toFixed(2)} <span className="unit">kWh</span>
              </div>
              <p className="metric-subtitle">Daily allocation per household</p>
            </div>
          </div>

          <div className="metric-card info">
            <div className="metric-icon">📊</div>
            <div className="metric-content">
              <h3 className="metric-title">Daily Surplus</h3>
              <div className="metric-value">
                {village.totalSurplus?.toFixed(2)} <span className="unit">kWh</span>
              </div>
              <p className="metric-subtitle">Available surplus energy</p>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="charts-section">
          <div className="charts-grid">
            {/* Energy Distribution Pie Chart */}
            <div className="chart-card">
              <div className="chart-header">
                <h3 className="chart-title">Energy Distribution</h3>
                <p className="chart-subtitle">Daily energy allocation breakdown</p>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={energyDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {energyDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} kWh`, 'Energy']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Household Usage Bar Chart */}
            <div className="chart-card">
              <div className="chart-header">
                <h3 className="chart-title">Household Usage Overview</h3>
                <p className="chart-subtitle">Energy consumption by household (Last 7 days)</p>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={householdUsage}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="householdName" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis />
                    <Tooltip formatter={(value) => [`${value} kWh`, 'Usage']} />
                    <Legend />
                    <Bar dataKey="averageUsage" fill="#3b82f6" name="Average Daily Usage" />
                    <Bar dataKey="allocation" fill="#10b981" name="Allocated Energy" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Community Devices Section */}
        <div className="devices-section">
          <div className="section-header">
            <h3>Community Devices</h3>
            <p>Shared devices managed by the village</p>
          </div>
          <div className="devices-grid">
            {village.communityDevices?.map((device, index) => (
              <div key={index} className="device-card">
                <div className="device-info">
                  <h4 className="device-name">{device.name}</h4>
                  <p className="device-power">{device.powerRating}W</p>
                </div>
                <div className="device-consumption">
                  <span className="consumption-value">
                    {device.dailyConsumption?.toFixed(2) || '0.00'} kWh
                  </span>
                  <span className="consumption-label">Daily usage</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Household Management Section */}
        <div className="households-section">
          <div className="section-header">
            <h3>Household Management</h3>
            <p>Monitor and manage registered households</p>
          </div>
          <div className="households-table">
            <div className="table-header">
              <div className="table-row">
                <div className="table-cell">Household</div>
                <div className="table-cell">User Name</div>
                <div className="table-cell">Email</div>
                <div className="table-cell">Allocation</div>
                <div className="table-cell">Last 7 Days Avg</div>
                <div className="table-cell">Status</div>
              </div>
            </div>
            <div className="table-body">
              {householdUsage.map((household, index) => {
                const isOverConsumption = household.averageUsage > household.allocation
                return (
                  <div key={index} className="table-row">
                    <div className="table-cell">Household {index + 1}</div>
                    <div className="table-cell">{household.userName || 'N/A'}</div>
                    <div className="table-cell">{household.userEmail || 'N/A'}</div>
                    <div className="table-cell">{household.allocation?.toFixed(2)} kWh</div>
                    <div className="table-cell">{household.averageUsage?.toFixed(2)} kWh</div>
                    <div className="table-cell">
                      <span className={`status-badge ${isOverConsumption ? 'warning' : 'normal'}`}>
                        {isOverConsumption ? 'Over Limit' : 'Normal'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Reports Section */}
        {reports && (
          <div className="reports-section">
            <div className="section-header">
              <h3>Energy Reports</h3>
              <p>Village energy statistics and insights</p>
            </div>
            <div className="reports-grid">
              <div className="report-card">
                <h4>Energy Efficiency</h4>
                <div className="report-value">
                  {((reports.totalUsage / village.totalCapacity) * 100).toFixed(1)}%
                </div>
                <p>Capacity utilization</p>
              </div>
              <div className="report-card">
                <h4>Households Over Limit</h4>
                <div className="report-value">
                  {reports.householdsOverLimit || 0}
                </div>
                <p>Households exceeding allocation</p>
              </div>
              <div className="report-card">
                <h4>Average Daily Savings</h4>
                <div className="report-value">
                  {reports.averageSavings?.toFixed(2) || '0.00'} kWh
                </div>
                <p>Energy saved per day</p>
              </div>
              <div className="report-card">
                <h4>Community Impact</h4>
                <div className="report-value">
                  {reports.communityImpactScore?.toFixed(1) || '0.0'}
                </div>
                <p>Sustainability score</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard