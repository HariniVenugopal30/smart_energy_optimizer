const mongoose = require('mongoose')
const User = require('./models/User')

async function testRealUserLogin() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer')
    console.log('Connected to energy_optimizer database')
    
    // Find your real admin user
    const user = await User.findOne({ email: 'thamini@gov.in' })
    
    if (!user) {
      console.log('❌ User thamini@gov.in not found')
      return
    }
    
    console.log('✅ Found user:', user.email)
    console.log('Type:', user.userType)
    console.log('Village:', user.villageName)
    console.log('Setup Complete:', user.isSetupComplete)
    console.log('Has password:', !!user.password)
    
    // Test common passwords
    const passwords = ['admin123', 'password', '123456', 'admin', 'thamini', 'coorg']
    
    console.log('\nTesting passwords...')
    for (const pwd of passwords) {
      try {
        const isMatch = await user.comparePassword(pwd)
        if (isMatch) {
          console.log(`✅ Password found: ${pwd}`)
          return
        }
      } catch (error) {
        // Continue testing
      }
    }
    
    console.log('❌ None of the common passwords worked')
    console.log('You may need to reset the password or remember what you used during signup')
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

testRealUserLogin()