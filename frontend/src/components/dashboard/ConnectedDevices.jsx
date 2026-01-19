const ConnectedDevices = ({ userType, devices: realDevices, villageName, user }) => {
  // Default device data if no real data provided
  const getDefaultDevices = () => {
    if (userType === 'admin') {
      return [
        { name: 'Street Light Network', icon: '💡', power: 2500, status: 'Active', type: 'Public Infrastructure' },
        { name: 'Water Pump Station', icon: '🚰', power: 3200, status: 'Active', type: 'Utilities' },
        { name: 'Community Center', icon: '🏢', power: 1800, status: 'Active', type: 'Public Building' },
        { name: 'Village School', icon: '🏫', power: 1200, status: 'Active', type: 'Education' }
      ]
    } else {
      return [
        { name: 'Refrigerator', icon: '❄️', power: 150, status: 'Active', type: 'Kitchen Appliance' },
        { name: 'LED Lighting', icon: '💡', power: 45, status: 'Active', type: 'Lighting' },
        { name: 'Television', icon: '📺', power: 120, status: 'Active', type: 'Entertainment' },
        { name: 'Mobile Chargers', icon: '🔌', power: 25, status: 'Active', type: 'Electronics' }
      ]
    }
  }

  // Function to get appropriate icon based on device name/type
  function getDeviceIcon(deviceName) {
    const name = (deviceName || '').toLowerCase()
    if (name.includes('light')) return '💡'
    if (name.includes('refrigerator') || name.includes('fridge')) return '❄️'
    if (name.includes('water') || name.includes('pump')) return '🚰'
    if (name.includes('tv') || name.includes('television')) return '�'
    if (name.includes('ac') || name.includes('air conditioner')) return '❄️'
    if (name.includes('heater')) return '🔥'
    if (name.includes('washing')) return '🧺'
    if (name.includes('charger')) return '🔌'
    if (name.includes('router') || name.includes('wifi')) return '�'
    if (name.includes('school')) return '🏫'
    if (name.includes('hospital') || name.includes('medical')) return '🏥'
    if (name.includes('center') || name.includes('building')) return '🏢'
    if (name.includes('solar')) return '☀️'
    if (name.includes('battery') || name.includes('backup')) return '🔋'
    if (name.includes('tower') || name.includes('communication')) return '📡'
    return '⚡' // Default icon
  }

  // Use real devices if available, otherwise use defaults
  const devicesData = realDevices && realDevices.length > 0 ? realDevices.map(device => ({
    name: device.name || device.deviceName || 'Unknown Device',
    icon: getDeviceIcon(device.name || device.deviceName || device.type),
    power: device.power || device.watts || device.powerRating || 100,
    status: device.status || 'Active',
    type: device.type || device.category || 'General'
  })) : getDefaultDevices()

  const devices = devicesData
  const totalPower = devices.reduce((sum, device) => sum + device.power, 0)
  const activeDevices = devices.filter(device => device.status === 'Active').length

  return (
    <div className="devices-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="section-title">
          🔌 Connected Devices
        </h2>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Power</div>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#3b82f6' }}>
            {totalPower.toLocaleString()} W
          </div>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
            {activeDevices} of {devices.length} active
          </div>
        </div>
      </div>
      
      <div className="devices-grid">
        {devices.map((device, index) => (
          <div key={index} className="device-item">
            <div className="device-icon">
              <span>{device.icon}</span>
            </div>
            <div className="device-info">
              <div className="device-name">{device.name}</div>
              <div className="device-status">● {device.status}</div>
              <div style={{ display: 'flex', alignItems: 'baseline' }}>
                <span className="device-power">{device.power}</span>
                <span className="device-watts">W</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {/* Household Information for household users */}
      {userType === 'household' && user && (
        <div style={{ 
          marginTop: '1.5rem', 
          padding: '1rem', 
          background: 'rgba(34, 197, 94, 0.1)', 
          borderRadius: '0.5rem',
          border: '1px solid rgba(34, 197, 94, 0.2)'
        }}>
          <div style={{ fontSize: '0.875rem', color: '#1f2937', fontWeight: '600', marginBottom: '0.5rem' }}>
            🏠 Household Information
          </div>
          <div style={{ fontSize: '0.8rem', color: '#374151', lineHeight: '1.4' }}>
            <div>📍 Village: <strong>{villageName || user.villageName || 'N/A'}</strong></div>
            <div>🏘️ Household Number: <strong>#{user.householdNumber || 'N/A'}</strong></div>
            <div>⚡ Daily Allocated Energy: <strong>{user.dailyAllocatedEnergy || 'N/A'} kWh</strong></div>
            <div>👨‍👩‍👧‍👦 Resident: <strong>{user.name || 'N/A'}</strong></div>
          </div>
        </div>
      )}
      
      {/* Village Information for admin users */}
      {userType === 'admin' && villageName && (
        <div style={{ 
          marginTop: '1.5rem', 
          padding: '1rem', 
          background: 'rgba(59, 130, 246, 0.1)', 
          borderRadius: '0.5rem',
          border: '1px solid rgba(59, 130, 246, 0.2)'
        }}>
          <div style={{ fontSize: '0.875rem', color: '#1f2937', fontWeight: '600', marginBottom: '0.5rem' }}>
            🏛️ Village Administration
          </div>
          <div style={{ fontSize: '0.8rem', color: '#374151', lineHeight: '1.4' }}>
            <div>📍 Managing Village: <strong>{villageName}</strong></div>
            <div>👤 Administrator: <strong>{user?.name || 'Admin'}</strong></div>
            <div>📧 Contact: <strong>{user?.email || 'N/A'}</strong></div>
            <div>🏘️ Total Households: <strong>{user?.setupData?.totalHouseholds || 'N/A'}</strong></div>
          </div>
        </div>
      )}
      
      <div style={{ 
        marginTop: '1.5rem', 
        padding: '1rem', 
        background: 'rgba(239, 246, 255, 0.8)', 
        borderRadius: '0.5rem',
        border: '1px solid rgba(59, 130, 246, 0.2)'
      }}>
        <div style={{ fontSize: '0.875rem', color: '#1f2937', fontWeight: '500' }}>
          💡 Energy Tip: {userType === 'admin' 
            ? 'Monitor high-consumption devices like water pumps during peak hours to optimize village energy distribution.'
            : 'Consider turning off standby devices when not in use to reduce your energy consumption by up to 10%.'}
        </div>
      </div>
    </div>
  )
}

export default ConnectedDevices