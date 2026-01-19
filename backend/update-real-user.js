const mongoose = require('mongoose')
const User = require('./models/User')

async function updateUserPassword() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer')
    console.log('Connected to energy_optimizer database')
    
    // Find and update your user
    const user = await User.findOne({ email: 'thamini@gov.in' })
    
    if (!user) {
      console.log('❌ User not found')
      return
    }
    
    console.log('✅ Found user:', user.email)
    
    // Get village data
    const db = mongoose.connection.db
    const villagesCollection = db.collection('villages')
    const village = await villagesCollection.findOne({ villageName: 'coorg' })
    
    if (!village) {
      console.log('❌ Coorg village not found')
      return
    }
    
    console.log('✅ Found village data:', village.villageName)
    
    // Update user with village data and new password
    user.password = 'admin123' // This will be hashed by the pre-save middleware
    user.setupData = {
      renewableResource: 'solar',
      totalCapacity: village.totalRenewableEnergy,
      villageName: village.villageName,
      totalHouseholds: village.totalHouseholds,
      dailyEnergyAvailable: village.totalRenewableEnergy,
      allocationPercentage: Math.min(village.allocationPercentage || 1, 10), // Cap at 10%
      communityDevices: village.communityDevices.map(device => ({
        name: device.name,
        power: device.powerConsumption,
        count: 1,
        hoursPerDay: device.hoursPerDay || 1
      })),
      devices: []
    }
    
    await user.save()
    
    console.log('✅ Updated user successfully!')
    console.log('New password: admin123')
    console.log('Setup data synced from village')
    
    // Test the new password
    const updatedUser = await User.findOne({ email: 'thamini@gov.in' })
    const isMatch = await updatedUser.comparePassword('admin123')
    console.log('Password test result:', isMatch ? '✅ Success' : '❌ Failed')
    
    console.log('\nUser setup data:')
    console.log('- Village:', updatedUser.setupData.villageName)
    console.log('- Capacity:', updatedUser.setupData.totalCapacity + 'W')
    console.log('- Households:', updatedUser.setupData.totalHouseholds)
    console.log('- Community Devices:', updatedUser.setupData.communityDevices.length)
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

updateUserPassword()