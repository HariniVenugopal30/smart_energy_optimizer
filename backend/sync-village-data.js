const mongoose = require('mongoose')
const User = require('./models/User')

async function syncUserDataToVillages() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // Find the admin user with setup data
    const adminUser = await User.findOne({ 
      email: 'admin@gov.in',
      userType: 'admin',
      isSetupComplete: true 
    })
    
    if (!adminUser || !adminUser.setupData) {
      console.log('❌ No admin user with setup data found')
      return
    }
    
    console.log('✅ Found admin user:', adminUser.email)
    console.log('Setup data:', JSON.stringify(adminUser.setupData, null, 2))
    
    // Access villages collection directly (since model might have issues)
    const db = mongoose.connection.db
    const villagesCollection = db.collection('villages')
    
    // Check if village already exists
    const existingVillage = await villagesCollection.findOne({ 
      villageName: adminUser.setupData.villageName 
    })
    
    if (existingVillage) {
      console.log('Village already exists, updating...')
      await villagesCollection.deleteOne({ villageName: adminUser.setupData.villageName })
    }
    
    // Create village document from user setup data
    const villageData = {
      villageName: adminUser.setupData.villageName,
      adminId: adminUser._id,
      adminEmail: adminUser.email,
      totalRenewableEnergy: adminUser.setupData.totalCapacity || adminUser.setupData.dailyEnergyAvailable,
      totalHouseholds: adminUser.setupData.totalHouseholds,
      communityDevices: adminUser.setupData.communityDevices.map(device => ({
        name: device.name,
        powerConsumption: device.power,
        hoursPerDay: device.hoursPerDay || 1,
        dailyConsumption: device.power * (device.hoursPerDay || 1)
      })),
      allocationPercentage: adminUser.setupData.allocationPercentage || 1,
      registeredHouseholds: 0,
      householdUsers: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      lastUpdated: new Date()
    }
    
    // Calculate totals
    villageData.totalCommunityConsumption = villageData.communityDevices.reduce((total, device) => {
      return total + device.dailyConsumption
    }, 0)
    
    const energyForHouseholds = (villageData.totalRenewableEnergy * villageData.allocationPercentage) / 100
    villageData.energyPerHousehold = energyForHouseholds / villageData.totalHouseholds
    villageData.surplusEnergy = villageData.totalRenewableEnergy - villageData.totalCommunityConsumption - energyForHouseholds
    
    console.log('Creating village with data:')
    console.log(JSON.stringify(villageData, null, 2))
    
    // Insert the village
    const result = await villagesCollection.insertOne(villageData)
    
    console.log('✅ Village created successfully!')
    console.log('Village ID:', result.insertedId)
    
    // Verify
    const savedVillage = await villagesCollection.findOne({ _id: result.insertedId })
    console.log('\n✅ Verification:')
    console.log(`- Village: ${savedVillage.villageName}`)
    console.log(`- Admin: ${savedVillage.adminEmail}`)
    console.log(`- Total Energy: ${savedVillage.totalRenewableEnergy}W`)
    console.log(`- Households: ${savedVillage.totalHouseholds}`)
    console.log(`- Community Devices: ${savedVillage.communityDevices.length}`)
    savedVillage.communityDevices.forEach((device, index) => {
      console.log(`  ${index + 1}. ${device.name}: ${device.powerConsumption}W (${device.hoursPerDay}h)`)
    })
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

syncUserDataToVillages()