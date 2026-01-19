const axios = require('axios')

async function testAuthenticatedSetupAPI() {
  try {
    console.log('Testing authenticated login and setup API...')
    
    // First, login to get the token
    console.log('Attempting login with admin@gov.in...')
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'admin@gov.in',
      password: 'admin123'
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    console.log('✅ Login successful')
    console.log('User:', loginResponse.data.user.email, '- Type:', loginResponse.data.user.userType)
    console.log('Token received:', !!loginResponse.data.token)
    
    const token = loginResponse.data.token
    
    // Now, call the setup API with the token
    console.log('\nCalling setup API...')
    const setupResponse = await axios.get('http://localhost:3000/api/setup', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    })
    
    console.log('✅ Setup API successful')
    console.log('Setup data:', JSON.stringify(setupResponse.data, null, 2))
    
    // Check the validation logic
    const data = setupResponse.data
    const hasValidSetup = data.setupData && data.isSetupComplete && (
      (data.setupData.devices && data.setupData.devices.length > 0) ||
      (data.setupData.communityDevices && data.setupData.communityDevices.length > 0) ||
      (data.setupData.totalCapacity && data.setupData.totalCapacity > 0)
    )
    
    console.log('\n--- Validation Results ---')
    console.log('Has setupData:', !!data.setupData)
    console.log('Is setup complete:', data.isSetupComplete)
    console.log('Total capacity:', data.setupData?.totalCapacity)
    console.log('Community devices count:', data.setupData?.communityDevices?.length || 0)
    console.log('Should use real data:', hasValidSetup)
    
  } catch (error) {
    console.error('❌ Error details:')
    console.error('Status:', error.response?.status)
    console.error('Status Text:', error.response?.statusText)
    console.error('Data:', error.response?.data)
    console.error('Message:', error.message)
  }
}

testAuthenticatedSetupAPI()