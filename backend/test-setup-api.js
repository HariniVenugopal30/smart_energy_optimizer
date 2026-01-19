const axios = require('axios')

async function testSetupAPI() {
  try {
    console.log('Testing /api/setup endpoint...')
    
    // Test without token first
    const response = await axios.get('http://localhost:3000/api/setup')
    console.log('Response status:', response.status)
    console.log('Response data:', JSON.stringify(response.data, null, 2))
    
    // Check specific fields
    console.log('\n--- Data Analysis ---')
    console.log('Has setupData:', !!response.data.setupData)
    console.log('Is setup complete:', response.data.isSetupComplete)
    console.log('Setup data keys:', response.data.setupData ? Object.keys(response.data.setupData) : 'none')
    
    if (response.data.setupData) {
      console.log('Total capacity:', response.data.setupData.totalCapacity)
      console.log('Village name:', response.data.setupData.villageName)
      console.log('Renewable resource:', response.data.setupData.renewableResource)
      console.log('Community devices count:', response.data.setupData.communityDevices?.length || 0)
      console.log('Household devices count:', response.data.setupData.devices?.length || 0)
      
      if (response.data.setupData.communityDevices) {
        console.log('\nCommunity devices:')
        response.data.setupData.communityDevices.forEach((device, index) => {
          console.log(`  ${index + 1}. ${device.name}: ${device.power}W`)
        })
      }
    }
    
  } catch (error) {
    console.error('Error testing setup API:', error.response?.data || error.message)
  }
}

testSetupAPI()