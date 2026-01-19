const mongoose = require('mongoose')
const User = require('./models/User')
const bcrypt = require('bcryptjs')

async function testAdminLogin() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    const adminUser = await User.findOne({ email: 'admin@gov.in' })
    
    if (adminUser) {
      console.log('Admin user found')
      console.log('Email:', adminUser.email)
      console.log('Password hash exists:', !!adminUser.password)
      
      // Try common passwords using the model's comparePassword method
      const commonPasswords = ['admin', 'admin123', 'password', '123456', 'admin@123']
      
      for (const pwd of commonPasswords) {
        const isMatch = await adminUser.comparePassword(pwd)
        if (isMatch) {
          console.log(`✅ Password found: ${pwd}`)
          break
        } else {
          console.log(`❌ Password '${pwd}' doesn't match`)
        }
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

testAdminLogin()