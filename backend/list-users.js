const mongoose = require('mongoose')
const User = require('./models/User')

async function listAllUsers() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    const users = await User.find({})
    console.log('=== ALL USERS ===')
    users.forEach(user => {
      console.log(`Email: ${user.email}`)
      console.log(`ID: ${user._id}`)
      console.log(`Type: ${user.userType}`)
      console.log(`Setup Complete: ${user.isSetupComplete}`)
      console.log(`Village Name: ${user.villageName || 'none'}`)
      console.log(`Village in setupData: ${user.setupData?.villageName || 'none'}`)
      console.log('---')
    })
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

listAllUsers()