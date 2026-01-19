const mongoose = require('mongoose')
const { ObjectId } = require('mongodb')
const User = require('./models/User')

async function findUserById() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // This is the ID from the API logs
    const userId = new ObjectId('68e36332c48e1c0488f1f69f')
    console.log('Looking for user with ID:', userId)
    
    const user = await User.findById(userId)
    
    if (user) {
      console.log('✅ User found:')
      console.log(`Email: ${user.email}`)
      console.log(`Type: ${user.userType}`)
      console.log(`Setup Complete: ${user.isSetupComplete}`)
      console.log(`Village Name: ${user.villageName || 'none'}`)
      console.log(`Setup Data:`, JSON.stringify(user.setupData, null, 2))
    } else {
      console.log('❌ User not found with this ID')
    }
    
    // Also check the villages collection for the coorg village
    const db = mongoose.connection.db
    const villagesCollection = db.collection('villages')
    const coorgVillage = await villagesCollection.findOne({ villageName: 'coorg' })
    
    if (coorgVillage) {
      console.log('\n✅ Coorg village found:')
      console.log(`Admin ID: ${coorgVillage.adminId}`)
      console.log(`Total Renewable Energy: ${coorgVillage.totalRenewableEnergy}`)
      console.log(`Community Devices: ${coorgVillage.communityDevices?.length}`)
      if (coorgVillage.communityDevices) {
        coorgVillage.communityDevices.forEach((device, index) => {
          console.log(`  ${index + 1}. ${device.name}: ${device.powerConsumption}W (${device.hoursPerDay}h/day)`)
        })
      }
    }
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

findUserById()