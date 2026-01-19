const mongoose = require('mongoose')
const User = require('./models/User')

async function checkCorrectDatabase() {
  try {
    // Use the correct database with underscore
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer')
    console.log('Connected to energy_optimizer database')
    
    console.log('=== CHECKING USERS ===')
    const users = await User.find({})
    console.log(`Found ${users.length} users:`)
    
    users.forEach(user => {
      console.log(`\n- Email: ${user.email}`)
      console.log(`  Type: ${user.userType}`)
      console.log(`  Setup Complete: ${user.isSetupComplete}`)
      console.log(`  Village: ${user.villageName || user.setupData?.villageName || 'none'}`)
      if (user.setupData) {
        console.log(`  Total Capacity: ${user.setupData.totalCapacity || 'none'}`)
        console.log(`  Community Devices: ${user.setupData.communityDevices?.length || 0}`)
      }
    })
    
    console.log('\n=== CHECKING VILLAGES ===')
    const db = mongoose.connection.db
    const villagesCollection = db.collection('villages')
    const villages = await villagesCollection.find({}).toArray()
    
    console.log(`Found ${villages.length} villages:`)
    villages.forEach(village => {
      console.log(`\n- Village: ${village.villageName}`)
      console.log(`  Admin: ${village.adminEmail || village.adminId}`)
      console.log(`  Energy: ${village.totalRenewableEnergy || village.totalCapacity}W`)
      console.log(`  Households: ${village.totalHouseholds}`)
      console.log(`  Devices: ${village.communityDevices?.length || 0}`)
    })
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

checkCorrectDatabase()