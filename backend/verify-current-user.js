const mongoose = require('mongoose')
const User = require('./models/User')

async function verifyCurrentUser() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer')
    console.log('Connected to energy_optimizer database')
    
    // Check the user you're actually logged in as
    const user = await User.findOne({ email: 'thamini@gov.in' })
    
    if (!user) {
      console.log('❌ User not found')
      return
    }
    
    console.log('=== USER VERIFICATION ===')
    console.log('Email:', user.email)
    console.log('Type:', user.userType)
    console.log('Setup Complete:', user.isSetupComplete)
    console.log('Village Name:', user.villageName)
    
    console.log('\n=== SETUP DATA ===')
    console.log('Setup Data exists:', !!user.setupData)
    if (user.setupData) {
      console.log('Total Capacity:', user.setupData.totalCapacity)
      console.log('Village Name in Setup:', user.setupData.villageName)
      console.log('Individual Devices:', user.setupData.devices?.length || 0)
      console.log('Community Devices:', user.setupData.communityDevices?.length || 0)
      
      if (user.setupData.communityDevices && user.setupData.communityDevices.length > 0) {
        console.log('\nCommunity Devices:')
        user.setupData.communityDevices.forEach((device, index) => {
          console.log(`  ${index + 1}. ${device.name}: ${device.power}W`)
        })
      }
      
      console.log('\n=== VALIDATION TEST ===')
      const hasDevices = user.setupData.devices && user.setupData.devices.length > 0
      const hasCommunityDevices = user.setupData.communityDevices && user.setupData.communityDevices.length > 0
      const hasCapacity = user.setupData.totalCapacity && user.setupData.totalCapacity > 0
      
      console.log('- Has devices:', hasDevices)
      console.log('- Has community devices:', hasCommunityDevices)
      console.log('- Has capacity:', hasCapacity)
      console.log('- isSetupComplete:', user.isSetupComplete)
      console.log('- Should use real data:', user.setupData && user.isSetupComplete && (hasDevices || hasCommunityDevices || hasCapacity))
    }
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

verifyCurrentUser()