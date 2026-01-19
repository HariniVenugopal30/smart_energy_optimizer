const mongoose = require('mongoose')
const User = require('./models/User')

async function checkAllCollections() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // Check all collections in the database
    const collections = await mongoose.connection.db.listCollections().toArray()
    console.log('=== ALL COLLECTIONS ===')
    collections.forEach(collection => {
      console.log(`- ${collection.name}`)
    })
    
    // Check if there's a Village collection
    try {
      const Village = mongoose.model('Village')
      const villages = await Village.find({})
      console.log('\n=== VILLAGE COLLECTION ===')
      villages.forEach(village => {
        console.log(`Village: ${village.villageName}`)
        console.log(`Admin ID: ${village.adminId}`)
        console.log(`Renewable Energy: ${village.totalRenewableEnergy}`)
        console.log(`Households: ${village.totalHouseholds}`)
        console.log(`Community Devices: ${village.communityDevices?.length || 0}`)
        if (village.communityDevices) {
          village.communityDevices.forEach((device, index) => {
            console.log(`  ${index + 1}. ${device.name}: ${device.powerConsumption}W`)
          })
        }
        console.log('---')
      })
    } catch (error) {
      console.log('No Village model/collection found')
    }
    
    // Check users
    const users = await User.find({})
    console.log('\n=== USERS ===')
    users.forEach(user => {
      console.log(`${user.email} (${user.userType}) - Setup Complete: ${user.isSetupComplete}`)
      if (user.setupData?.villageName) {
        console.log(`  Village in setupData: ${user.setupData.villageName}`)
      }
      if (user.villageName) {
        console.log(`  Village in user: ${user.villageName}`)
      }
    })
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

checkAllCollections()