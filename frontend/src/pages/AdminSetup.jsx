import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'
import toast from 'react-hot-toast'
import './AdminSetup.css'

const AdminSetup = () => {
  const [loading, setLoading] = useState(false)
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm({
    defaultValues: {
      villageName: user?.villageName || '',
      totalRenewableEnergy: '',
      totalHouseholds: '',
      allocationPercentage: 70,
      communityDevices: [
        { name: 'Street Lights', powerConsumption: '', hoursPerDay: 12 },
        { name: 'Water Pump', powerConsumption: '', hoursPerDay: 4 }
      ]
    }
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'communityDevices'
  })

  const watchedDevices = watch('communityDevices')
  const totalRenewableEnergy = watch('totalRenewableEnergy')

  // Calculate energy distribution in real-time
  const calculateEnergyDistribution = () => {
    const totalEnergy = parseFloat(totalRenewableEnergy) || 0
    const totalCommunityConsumption = watchedDevices.reduce((total, device) => {
      const power = parseFloat(device.powerConsumption) || 0
      const hours = parseFloat(device.hoursPerDay) || 0
      return total + (power * hours)
    }, 0)

    const remainingEnergy = totalEnergy - totalCommunityConsumption
    const allocationPercentage = watch('allocationPercentage') || 70
    const totalHouseholds = parseInt(watch('totalHouseholds')) || 0
    
    const householdAllocation = remainingEnergy > 0 ? (remainingEnergy * allocationPercentage / 100) : 0
    const energyPerHousehold = totalHouseholds > 0 ? householdAllocation / totalHouseholds : 0
    const surplusEnergy = remainingEnergy - householdAllocation

    return {
      totalEnergy,
      totalCommunityConsumption,
      remainingEnergy,
      householdAllocation,
      energyPerHousehold: Math.floor(energyPerHousehold),
      surplusEnergy: Math.max(0, surplusEnergy)
    }
  }

  const energyDistribution = calculateEnergyDistribution()

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const response = await api.post('/village/setup', {
        villageName: data.villageName,
        totalRenewableEnergy: parseFloat(data.totalRenewableEnergy),
        totalHouseholds: parseInt(data.totalHouseholds),
        allocationPercentage: parseFloat(data.allocationPercentage),
        communityDevices: data.communityDevices.map(device => ({
          name: device.name,
          powerConsumption: parseFloat(device.powerConsumption),
          hoursPerDay: parseFloat(device.hoursPerDay)
        }))
      })

      // Update user context to reflect setup completion
      updateUser({
        ...user,
        isSetupComplete: true,
        villageName: data.villageName
      })

      toast.success('Village setup completed successfully!')
      navigate('/dashboard')
    } catch (error) {
      console.error('Village setup error:', error)
      toast.error(error.response?.data?.message || 'Failed to setup village')
    } finally {
      setLoading(false)
    }
  }

  const addDevice = () => {
    append({ name: '', powerConsumption: '', hoursPerDay: 8 })
  }

  return (
    <div className="admin-setup-container">
      <div className="admin-setup-content">
        <div className="setup-header">
          <h1 className="setup-title">Village Energy System Setup</h1>
          <p className="setup-subtitle">
            Configure your village's renewable energy distribution system
          </p>
        </div>

        <div className="setup-grid">
          {/* Left Column - Form */}
          <div className="setup-form-section">
            <form onSubmit={handleSubmit(onSubmit)} className="setup-form">
              <div className="form-section">
                <h3 className="section-title">Village Information</h3>
                
                <div className="form-group">
                  <label htmlFor="villageName" className="form-label">Village Name</label>
                  <input
                    id="villageName"
                    type="text"
                    readOnly
                    className="form-input readonly"
                    {...register('villageName')}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="totalRenewableEnergy" className="form-label">
                      Total Renewable Energy Available Today
                    </label>
                    <div className="input-with-unit">
                      <input
                        id="totalRenewableEnergy"
                        type="number"
                        step="0.1"
                        min="1"
                        placeholder="e.g., 50000"
                        className={`form-input ${errors.totalRenewableEnergy ? 'error' : ''}`}
                        {...register('totalRenewableEnergy', {
                          required: 'Total renewable energy is required',
                          min: { value: 1, message: 'Must be at least 1 Wh' }
                        })}
                      />
                      <span className="input-unit">Wh</span>
                    </div>
                    {errors.totalRenewableEnergy && (
                      <p className="form-error">{errors.totalRenewableEnergy.message}</p>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="totalHouseholds" className="form-label">
                      Total Number of Households
                    </label>
                    <input
                      id="totalHouseholds"
                      type="number"
                      min="1"
                      placeholder="e.g., 100"
                      className={`form-input ${errors.totalHouseholds ? 'error' : ''}`}
                      {...register('totalHouseholds', {
                        required: 'Total households is required',
                        min: { value: 1, message: 'Must have at least 1 household' }
                      })}
                    />
                    {errors.totalHouseholds && (
                      <p className="form-error">{errors.totalHouseholds.message}</p>
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="allocationPercentage" className="form-label">
                    Household Allocation Percentage
                  </label>
                  <div className="input-with-unit">
                    <input
                      id="allocationPercentage"
                      type="number"
                      step="0.1"
                      min="10"
                      max="90"
                      className="form-input"
                      {...register('allocationPercentage')}
                    />
                    <span className="input-unit">%</span>
                  </div>
                  <p className="form-help">
                    Percentage of remaining energy (after community devices) allocated to households
                  </p>
                </div>
              </div>

              <div className="form-section">
                <div className="section-header">
                  <h3 className="section-title">Community Devices</h3>
                  <button
                    type="button"
                    onClick={addDevice}
                    className="btn btn-outline btn-sm"
                  >
                    Add Device
                  </button>
                </div>

                <div className="devices-list">
                  {fields.map((field, index) => (
                    <div key={field.id} className="device-item">
                      <div className="device-form-row">
                        <div className="form-group">
                          <label className="form-label">Device Name</label>
                          <input
                            type="text"
                            placeholder="e.g., Street Light"
                            className="form-input"
                            {...register(`communityDevices.${index}.name`, {
                              required: 'Device name is required'
                            })}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Power (Watts)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            placeholder="e.g., 50"
                            className="form-input"
                            {...register(`communityDevices.${index}.powerConsumption`, {
                              required: 'Power consumption is required',
                              min: { value: 0.1, message: 'Must be greater than 0' }
                            })}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Hours/Day</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            max="24"
                            className="form-input"
                            {...register(`communityDevices.${index}.hoursPerDay`, {
                              required: 'Hours per day is required',
                              min: { value: 0.1, message: 'Must be at least 0.1 hours' },
                              max: { value: 24, message: 'Cannot exceed 24 hours' }
                            })}
                          />
                        </div>
                        {fields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            className="btn btn-danger btn-sm"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-full"
              >
                {loading ? 'Setting up village...' : 'Complete Village Setup'}
              </button>
            </form>
          </div>

          {/* Right Column - Preview */}
          <div className="setup-preview-section">
            <div className="preview-card">
              <h3 className="preview-title">Energy Distribution Preview</h3>
              
              <div className="energy-stats">
                <div className="stat-item">
                  <div className="stat-label">Total Available Energy</div>
                  <div className="stat-value">
                    {energyDistribution.totalEnergy.toLocaleString()} Wh
                  </div>
                </div>
                
                <div className="stat-item community">
                  <div className="stat-label">Community Devices Consumption</div>
                  <div className="stat-value">
                    {energyDistribution.totalCommunityConsumption.toLocaleString()} Wh
                  </div>
                </div>
                
                <div className="stat-item household">
                  <div className="stat-label">Total Household Allocation</div>
                  <div className="stat-value">
                    {energyDistribution.householdAllocation.toLocaleString()} Wh
                  </div>
                </div>
                
                <div className="stat-item per-household">
                  <div className="stat-label">Energy per Household</div>
                  <div className="stat-value">
                    {energyDistribution.energyPerHousehold} Wh
                  </div>
                </div>
                
                <div className="stat-item surplus">
                  <div className="stat-label">Surplus Energy</div>
                  <div className="stat-value">
                    {energyDistribution.surplusEnergy.toLocaleString()} Wh
                  </div>
                </div>
              </div>

              {watchedDevices.length > 0 && (
                <div className="devices-preview">
                  <h4 className="devices-title">Community Devices</h4>
                  <div className="devices-list-preview">
                    {watchedDevices.map((device, index) => {
                      const dailyConsumption = (parseFloat(device.powerConsumption) || 0) * (parseFloat(device.hoursPerDay) || 0)
                      return (
                        <div key={index} className="device-preview-item">
                          <span className="device-name">{device.name || 'Unnamed Device'}</span>
                          <span className="device-consumption">{dailyConsumption.toFixed(0)} Wh/day</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminSetup