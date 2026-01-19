import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'

const DebugPage = () => {
  const { user, loading: authLoading } = useAuth()
  const [setupData, setSetupData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const testSetupAPI = async () => {
    setLoading(true)
    setError(null)
    try {
      console.log('Testing setup API for user:', user)
      
      let response
      if (user?.userType === 'household') {
        console.log('Fetching village setup for:', user?.villageName)
        response = await api.get(`/setup/village/${user?.villageName || 'default'}`)
      } else {
        console.log('Fetching own setup data')
        response = await api.get('/setup')
      }
      
      console.log('Setup API response:', response.data)
      setSetupData(response.data)
    } catch (err) {
      console.error('Setup API error:', err)
      setError(err.response?.data?.message || err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      testSetupAPI()
    }
  }, [user])

  if (authLoading) {
    return <div>Loading auth...</div>
  }

  if (!user) {
    return <div>Not logged in</div>
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>Debug Dashboard Data</h1>
      
      <div style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ccc', borderRadius: '5px' }}>
        <h2>User Info</h2>
        <pre>{JSON.stringify(user, null, 2)}</pre>
      </div>

      <div style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ccc', borderRadius: '5px' }}>
        <h2>Setup Data</h2>
        <button onClick={testSetupAPI} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh Setup Data'}
        </button>
        
        {error && (
          <div style={{ color: 'red', marginTop: '10px' }}>
            <strong>Error:</strong> {error}
          </div>
        )}
        
        {setupData && (
          <div style={{ marginTop: '10px' }}>
            <pre>{JSON.stringify(setupData, null, 2)}</pre>
          </div>
        )}
      </div>

      <div style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ccc', borderRadius: '5px' }}>
        <h2>Analysis</h2>
        {setupData && (
          <div>
            <p><strong>Has setupData:</strong> {String(!!setupData.setupData)}</p>
            <p><strong>Is setup complete:</strong> {String(setupData.isSetupComplete)}</p>
            <p><strong>Total capacity:</strong> {setupData.setupData?.totalCapacity || 'N/A'}</p>
            <p><strong>Village name:</strong> {setupData.setupData?.villageName || 'N/A'}</p>
            <p><strong>Community devices count:</strong> {setupData.setupData?.communityDevices?.length || 0}</p>
            <p><strong>Household devices count:</strong> {setupData.setupData?.devices?.length || 0}</p>
            
            <h3>Validation Check</h3>
            <p>Would use real data: {String(
              setupData.setupData && setupData.isSetupComplete && (
                (setupData.setupData.devices && setupData.setupData.devices.length > 0) ||
                (setupData.setupData.communityDevices && setupData.setupData.communityDevices.length > 0) ||
                (setupData.setupData.totalCapacity && setupData.setupData.totalCapacity > 0)
              )
            )}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default DebugPage