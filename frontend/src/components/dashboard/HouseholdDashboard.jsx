import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { api } from '../../services/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '../LoadingSpinner'
import './HouseholdDashboard.css'

const HouseholdDashboard = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [householdData, setHouseholdData] = useState(null)
  const [villageInfo, setVillageInfo] = useState(null)
  const [todayUsage, setTodayUsage] = useState(0)
  const [devices, setDevices] = useState([])
  const [usageHistory, setUsageHistory] = useState([])

  useEffect(() => {
    fetchHouseholdData()
  }, [])

  const fetchHouseholdData = async () => {
    setLoading(true)
    try {
      const [householdRes, villageRes, usageRes] = await Promise.all([
        api.get('/household/dashboard'),
        api.get('/village/info'),
        api.get('/household/usage-history?days=7')
      ])

      setHouseholdData(householdRes.data)
      setVillageInfo(villageRes.data)
      setUsageHistory(usageRes.data.history || [])
      
      // Calculate today's usage
      const today = new Date().toISOString().split('T')[0]
      const todayRecord = usageRes.data.history?.find(record => 
        record.date.split('T')[0] === today
      )
      setTodayUsage(todayRecord?.totalUsage || 0)
      
      // Get devices from village or default
      setDevices(villageRes.data.village?.communityDevices || [])
    } catch (error) {
      console.error('Error fetching household data:', error)
      toast.error('Failed to load household data')
    } finally {
      setLoading(false)
    }
  }

  const handleUsageSubmit = async (usageData) => {
    try {
      await api.post('/household/usage', usageData)
      toast.success('Usage logged successfully!')
      fetchHouseholdData() // Refresh data
    } catch (error) {
      console.error('Error logging usage:', error)
      toast.error(error.response?.data?.message || 'Failed to log usage')
    }
  }

  if (loading) {
    return <LoadingSpinner text="Loading household dashboard..." />
  }

  if (!householdData) {
    return (
      <div className="error-container">
        <h2>Unable to load household data</h2>
        <p>Please contact your village administrator.</p>
      </div>
    )
  }

  const allocationPercentage = householdData.dailyAllocation > 0 
    ? Math.round((todayUsage / householdData.dailyAllocation) * 100)
    : 0

  const isOverConsumption = todayUsage > householdData.dailyAllocation

  return (
    <div className="household-dashboard">
      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-content">
            <h1 className="dashboard-title">
              Welcome, {user?.name}!
            </h1>
            <p className="dashboard-subtitle">
              {villageInfo?.village?.name} Village Energy System
            </p>
          </div>
          <div className="village-status">
            <span className="status-label">Village Energy Status:</span>
            <span className={`status-badge ${villageInfo?.village?.totalSurplus > 0 ? 'positive' : 'warning'}`}>
              {villageInfo?.village?.totalSurplus > 0 ? 'Surplus Available' : 'Limited Energy'}
            </span>
          </div>
        </div>

        {/* Energy Allocation Cards */}
        <div className="energy-cards-grid">
          <div className="energy-card allocation">
            <div className="card-icon">🏠</div>
            <div className="card-content">
              <h3 className="card-title">Daily Allocation</h3>
              <div className="card-value">
                {householdData.dailyAllocation.toFixed(2)} <span className="unit">kWh</span>
              </div>
              <p className="card-subtitle">Your household's daily energy allowance</p>
            </div>
          </div>

          <div className={`energy-card usage ${isOverConsumption ? 'over-limit' : ''}`}>
            <div className="card-icon">{isOverConsumption ? '⚠️' : '⚡'}</div>
            <div className="card-content">
              <h3 className="card-title">Today's Usage</h3>
              <div className="card-value">
                {todayUsage.toFixed(2)} <span className="unit">kWh</span>
              </div>
              <p className="card-subtitle">
                {isOverConsumption ? 'Over allocation limit!' : `${allocationPercentage}% of allocation used`}
              </p>
            </div>
          </div>

          <div className="energy-card remaining">
            <div className="card-icon">🔋</div>
            <div className="card-content">
              <h3 className="card-title">Remaining Today</h3>
              <div className="card-value">
                {Math.max(0, householdData.dailyAllocation - todayUsage).toFixed(2)} <span className="unit">kWh</span>
              </div>
              <p className="card-subtitle">Energy available for today</p>
            </div>
          </div>

          <div className="energy-card village">
            <div className="card-icon">🌍</div>
            <div className="card-content">
              <h3 className="card-title">Village Surplus</h3>
              <div className="card-value">
                {villageInfo?.village?.totalSurplus?.toFixed(2) || '0.00'} <span className="unit">kWh</span>
              </div>
              <p className="card-subtitle">Community surplus energy</p>
            </div>
          </div>
        </div>

        {/* Usage Progress Bar */}
        <div className="usage-progress-section">
          <div className="progress-header">
            <h3>Daily Usage Progress</h3>
            <span className={`progress-percentage ${isOverConsumption ? 'over-limit' : ''}`}>
              {allocationPercentage}%
            </span>
          </div>
          <div className="progress-bar-container">
            <div 
              className={`progress-bar ${isOverConsumption ? 'over-limit' : ''}`}
              style={{ width: `${Math.min(100, allocationPercentage)}%` }}
            ></div>
            {isOverConsumption && (
              <div 
                className="progress-bar over-bar"
                style={{ width: `${Math.min(100, allocationPercentage - 100)}%` }}
              ></div>
            )}
          </div>
          <div className="progress-labels">
            <span>0 kWh</span>
            <span>{householdData.dailyAllocation.toFixed(1)} kWh</span>
          </div>
        </div>

        {/* Usage Input Form */}
        <div className="usage-input-section">
          <div className="section-header">
            <h3>Log Energy Usage</h3>
            <p>Record your energy consumption for today</p>
          </div>
          <UsageInputForm devices={devices} onSubmit={handleUsageSubmit} />
        </div>

        {/* Usage History */}
        <div className="usage-history-section">
          <div className="section-header">
            <h3>Usage History</h3>
            <p>Your energy consumption over the last 7 days</p>
          </div>
          <div className="usage-history-grid">
            {usageHistory.map((record, index) => {
              const date = new Date(record.date)
              const isToday = date.toDateString() === new Date().toDateString()
              const wasOverLimit = record.totalUsage > householdData.dailyAllocation
              
              return (
                <div key={index} className={`usage-history-item ${isToday ? 'today' : ''} ${wasOverLimit ? 'over-limit' : ''}`}>
                  <div className="history-date">
                    <span className="day">{date.toLocaleDateString('en', { weekday: 'short' })}</span>
                    <span className="date">{date.getDate()}</span>
                  </div>
                  <div className="history-usage">
                    <span className="usage-value">{record.totalUsage.toFixed(2)} kWh</span>
                    <span className="usage-status">
                      {wasOverLimit ? 'Over limit' : 'Within limit'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Village Information */}
        <div className="village-info-section">
          <div className="section-header">
            <h3>Village Information</h3>
          </div>
          <div className="village-info-grid">
            <div className="info-item">
              <span className="info-label">Total Households</span>
              <span className="info-value">{villageInfo?.village?.numberOfHouseholds || 0}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Total Capacity</span>
              <span className="info-value">{villageInfo?.village?.totalCapacity || 0} kWh</span>
            </div>
            <div className="info-item">
              <span className="info-label">Community Devices</span>
              <span className="info-value">{villageInfo?.village?.communityDevices?.length || 0}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Admin Contact</span>
              <span className="info-value">{villageInfo?.admin?.name || 'N/A'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Usage Input Form Component
const UsageInputForm = ({ devices, onSubmit }) => {
  const [selectedDevice, setSelectedDevice] = useState('')
  const [duration, setDuration] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedDevice || !duration) {
      toast.error('Please fill in all fields')
      return
    }

    setLoading(true)
    try {
      const device = devices.find(d => d.name === selectedDevice)
      const energyUsed = (device.powerRating * parseFloat(duration)) / 1000 // Convert to kWh
      
      await onSubmit({
        deviceName: selectedDevice,
        duration: parseFloat(duration),
        energyUsed
      })
      
      setSelectedDevice('')
      setDuration('')
    } catch (error) {
      console.error('Error submitting usage:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="usage-input-form">
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="device" className="form-label">Device</label>
          <select
            id="device"
            value={selectedDevice}
            onChange={(e) => setSelectedDevice(e.target.value)}
            className="form-select"
            required
          >
            <option value="">Select a device</option>
            {devices.map((device) => (
              <option key={device.name} value={device.name}>
                {device.name} ({device.powerRating}W)
              </option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="duration" className="form-label">Duration (hours)</label>
          <input
            id="duration"
            type="number"
            step="0.1"
            min="0.1"
            max="24"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="form-input"
            placeholder="e.g., 2.5"
            required
          />
        </div>
        
        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? 'Logging...' : 'Log Usage'}
        </button>
      </div>
    </form>
  )
}

export default HouseholdDashboard