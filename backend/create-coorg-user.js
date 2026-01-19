const mongoose = require('mongoose')
const { ObjectId } = require('mongodb')
const User = require('./models/User')

async function createUserWithCoorgData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // Get the coorg village data
    const db = mongoose.connection.db
    const villagesCollection = db.collection('villages')
    const coorgVillage = await villagesCollection.findOne({ villageName: 'coorg' })
    
    if (!coorgVillage) {
      console.log('❌ Coorg village not found')
      return
    }
    
    console.log('✅ Found Coorg village data')
    
    // Create or update user with the specific ID that the API is looking for
    const userId = new ObjectId('68e36332c48e1c0488f1f69f')
    
    // Delete any existing user with conflicting email first
    await User.deleteOne({ email: 'admin@coorg.gov.in' })
    
    // Convert village data to User setupData format
    const setupData = {
      renewableResource: 'solar',
      totalCapacity: coorgVillage.totalRenewableEnergy, // 6000000W (6MW)
      villageName: coorgVillage.villageName, // 'coorg'
      totalHouseholds: coorgVillage.totalHouseholds, // 150
      dailyEnergyAvailable: coorgVillage.totalRenewableEnergy, // 6000000Wh
      allocationPercentage: coorgVillage.allocationPercentage, // 25
      communityDevices: coorgVillage.communityDevices.map(device => ({
        name: device.name,
        power: device.powerConsumption,
        count: 1,
        hoursPerDay: device.hoursPerDay
      })),
      devices: [] // Individual devices (empty for admin)
    }
    
    console.log('Creating user with setupData:')
    console.log(JSON.stringify(setupData, null, 2))
    
    // Create the user with the specific ID
    const newUser = new User({
      _id: userId,
      name: 'Coorg Admin',
      email: 'admin@coorg.gov.in',
      password: 'admin123', // Will be hashed by pre-save middleware
      userType: 'admin',
      role: 'admin',
      villageName: 'coorg',
      isVillageAdmin: true,
      isSetupComplete: true,
      setupData: setupData
    })
    
    await newUser.save()
    
    console.log('✅ Created user successfully!')
    console.log('Email: admin@coorg.gov.in')
    console.log('Password: admin123')
    console.log('Village: coorg')
    console.log('Setup Complete: true')
    console.log('Community Devices:', setupData.communityDevices.length)
    
    // Verify
    const savedUser = await User.findById(userId)
    console.log('\n✅ Verification:')
    console.log('Village Name:', savedUser.setupData?.villageName)
    console.log('Total Capacity:', savedUser.setupData?.totalCapacity)
    console.log('Community Devices Count:', savedUser.setupData?.communityDevices?.length)
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

createUserWithCoorgData()