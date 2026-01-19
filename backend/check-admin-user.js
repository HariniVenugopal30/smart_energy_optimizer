const mongoose = require('mongoose')
const User = require('./models/User')

async function checkAdminUser() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    const adminUser = await User.findOne({ userType: 'admin' })
    
    if (adminUser) {
      console.log('Found admin user:')
      console.log('Email:', adminUser.email)
      console.log('User Type:', adminUser.userType)
      console.log('Is Setup Complete:', adminUser.isSetupComplete)
      console.log('Village Name:', adminUser.setupData?.villageName)
      console.log('Total Capacity:', adminUser.setupData?.totalCapacity)
      console.log('Community Devices:', adminUser.setupData?.communityDevices?.length || 0)
    } else {
      console.log('No admin user found')
    }
    
    // Also check for household users
    const householdUsers = await User.find({ userType: 'household' })
    console.log(`\nFound ${householdUsers.length} household users:`)
    householdUsers.forEach(user => {
      console.log(`- ${user.email} (village: ${user.villageName})`)
    })
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

checkAdminUser()