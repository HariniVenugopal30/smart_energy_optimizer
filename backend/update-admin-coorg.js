const mongoose = require('mongoose')
const User = require('./models/User')

async function updateAdminWithCoorgData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // Update the existing admin user with your real Coorg data
    const user = await User.findOne({ email: 'admin@gov.in' })
    
    if (!user) {
      console.log('❌ Admin user not found')
      return
    }
    
    console.log('✅ Found admin user:', user.email)
    
    // Your real setup data from Coorg
    const realSetupData = {
      renewableResource: 'solar',
      totalCapacity: 6000000, // 6MW as per your data
      villageName: 'coorg',
      totalHouseholds: 150,
      dailyEnergyAvailable: 6000000, // 6MWh per day
      allocationPercentage: 10, // Max allowed is 10%
      communityDevices: [
        {
          name: 'Street Lights',
          power: 100, // As per your village data
          count: 1,
          hoursPerDay: 12
        },
        {
          name: 'Water Pump',
          power: 200, // As per your village data  
          count: 1,
          hoursPerDay: 4
        }
      ],
      devices: []
    }
    
    console.log('Updating with your real Coorg data:')
    console.log(JSON.stringify(realSetupData, null, 2))
    
    // Update the user
    user.setupData = realSetupData
    user.villageName = 'coorg'
    user.isSetupComplete = true
    
    await user.save()
    
    console.log('✅ Updated admin user with Coorg data!')
    
    // Verify
    const updatedUser = await User.findOne({ email: 'admin@gov.in' })
    console.log('\n✅ Verification:')
    console.log('Village Name:', updatedUser.setupData.villageName)
    console.log('Total Capacity:', updatedUser.setupData.totalCapacity + 'W')
    console.log('Community Devices:', updatedUser.setupData.communityDevices.length)
    console.log('Households:', updatedUser.setupData.totalHouseholds)
    
    updatedUser.setupData.communityDevices.forEach((device, index) => {
      console.log(`  ${index + 1}. ${device.name}: ${device.power}W (${device.hoursPerDay}h/day)`)
    })
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

updateAdminWithCoorgData()