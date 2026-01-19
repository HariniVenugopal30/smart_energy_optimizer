const axios = require('axios')

async function testDashboardAPI() {
  try {
    // First login to get the token
    console.log('🔑 Logging in...')
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'thamini@gov.in',
      password: 'thamini'
    })
    
    const token = loginResponse.data.token
    console.log('✅ Login successful')
    
    // Test dashboard summary API
    console.log('\n📊 Testing dashboard summary...')
    const dashboardResponse = await axios.get('http://localhost:3000/api/dashboard/summary', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    console.log('=== DASHBOARD RESPONSE ===')
    console.log(JSON.stringify(dashboardResponse.data, null, 2))
    
    // Test setup API
    console.log('\n⚙️ Testing setup data...')
    const setupResponse = await axios.get('http://localhost:3000/api/setup', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    console.log('=== SETUP RESPONSE ===')
    console.log('Setup Complete:', setupResponse.data.isSetupComplete)
    console.log('User Type:', setupResponse.data.userType)
    console.log('Village Name:', setupResponse.data.setupData?.villageName)
    console.log('Total Capacity:', setupResponse.data.setupData?.totalCapacity, 'W')
    console.log('Community Devices:', setupResponse.data.setupData?.communityDevices?.length || 0)
    
  } catch (error) {
    console.error('❌ Error details:')
    if (error.response) {
      console.error('Status:', error.response.status)
      console.error('Data:', error.response.data)
    } else if (error.request) {
      console.error('No response received:', error.request)
    } else {
      console.error('Error message:', error.message)
    }
    console.error('Full error:', error)
  }
}

testDashboardAPI()