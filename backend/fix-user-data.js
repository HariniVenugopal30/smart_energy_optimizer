const mongoose = require('mongoose')
const User = require('./models/User')

async function fixUserSetupData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // Find the current user (thamini@gov.in)
    const user = await User.findOne({ email: 'thamini@gov.in' })
    
    if (!user) {
      console.log('❌ User thamini@gov.in not found')
      return
    }
    
    console.log('✅ Found user:', user.email)
    console.log('Current setupData:', JSON.stringify(user.setupData, null, 2))
    
    // Get the village data from the villages collection
    const db = mongoose.connection.db
    const villagesCollection = db.collection('villages')
    const coorgVillage = await villagesCollection.findOne({ villageName: 'coorg' })
    
    if (!coorgVillage) {
      console.log('❌ Coorg village not found')
      return
    }
    
    console.log('✅ Found Coorg village data')
    console.log('Village data:', JSON.stringify(coorgVillage, null, 2))
    
    // Convert village data to User setupData format
    const newSetupData = {
      renewableResource: 'solar', // Default to solar
      totalCapacity: coorgVillage.totalRenewableEnergy, // 6000000W
      villageName: coorgVillage.villageName, // 'coorg'
      totalHouseholds: coorgVillage.totalHouseholds, // 150
      dailyEnergyAvailable: coorgVillage.totalRenewableEnergy, // Use total renewable energy
      allocationPercentage: coorgVillage.allocationPercentage, // 25
      communityDevices: coorgVillage.communityDevices.map(device => ({
        name: device.name,
        power: device.powerConsumption,
        count: 1,
        hoursPerDay: device.hoursPerDay
      })),
      devices: [] // Individual devices (empty for admin)
    }
    
    console.log('New setupData to save:')
    console.log(JSON.stringify(newSetupData, null, 2))
    
    // Update the user's setupData
    user.setupData = newSetupData
    user.villageName = 'coorg'
    user.isSetupComplete = true
    
    await user.save()
    
    console.log('✅ Updated user setupData successfully!')
    
    // Verify the update
    const updatedUser = await User.findOne({ email: 'thamini@gov.in' })
    console.log('✅ Verification - Updated setupData:')
    console.log('- Village Name:', updatedUser.setupData?.villageName)
    console.log('- Total Capacity:', updatedUser.setupData?.totalCapacity)
    console.log('- Community Devices:', updatedUser.setupData?.communityDevices?.length)
    console.log('- Setup Complete:', updatedUser.isSetupComplete)
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

fixUserSetupData()