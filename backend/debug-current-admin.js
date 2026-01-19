const mongoose = require('mongoose')
const User = require('./models/User')

async function checkCurrentAdminData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    const admin = await User.findOne({ email: 'admin@gov.in' })
    
    if (admin) {
      console.log('=== ADMIN USER FOUND ===')
      console.log('Email:', admin.email)
      console.log('Setup Complete:', admin.isSetupComplete)
      console.log('Full setupData:', JSON.stringify(admin.setupData, null, 2))
      
      console.log('\n=== SETUP DATA ANALYSIS ===')
      console.log('Has setupData:', !!admin.setupData)
      console.log('Total Capacity:', admin.setupData?.totalCapacity)
      console.log('Village Name:', admin.setupData?.villageName)
      console.log('Individual devices count:', admin.setupData?.devices?.length || 0)
      console.log('Community devices count:', admin.setupData?.communityDevices?.length || 0)
      
      if (admin.setupData?.communityDevices?.length > 0) {
        console.log('\n=== COMMUNITY DEVICES ===')
        admin.setupData.communityDevices.forEach((device, index) => {
          console.log(`${index + 1}. ${device.name}: ${device.power}W`)
        })
      }
    } else {
      console.log('❌ No admin user found')
    }
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

checkCurrentAdminData()