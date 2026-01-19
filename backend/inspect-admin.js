const mongoose = require('mongoose')
const User = require('./models/User')

async function inspectAdminUser() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    const adminUser = await User.findOne({ email: 'admin@gov.in' })
    
    if (adminUser) {
      console.log('Admin user found:')
      console.log('Raw user object:', JSON.stringify(adminUser.toObject(), null, 2))
      
      // Test comparePassword method
      const testPasswords = ['admin123', 'Admin123', 'ADMIN123', '']
      for (const pwd of testPasswords) {
        const match = await adminUser.comparePassword(pwd)
        console.log(`Password '${pwd}': ${match ? '✅' : '❌'}`)
      }
    } else {
      console.log('No admin user found')
    }
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

inspectAdminUser()