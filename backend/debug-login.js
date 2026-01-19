const mongoose = require('mongoose')
const User = require('./models/User')

async function debugAdminLogin() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    const email = 'admin@gov.in'
    const password = 'admin123'
    
    console.log(`Attempting login for: ${email}`)
    console.log(`With password: ${password}`)
    
    // Find user by email
    const user = await User.findOne({ email })
    
    if (!user) {
      console.log('❌ User not found')
      return
    }
    
    console.log('✅ User found:')
    console.log('- ID:', user._id)
    console.log('- Name:', user.name)
    console.log('- Email:', user.email)
    console.log('- UserType:', user.userType)
    console.log('- Role:', user.role)
    console.log('- Has password:', !!user.password)
    
    // Check password
    console.log('\nTesting password comparison...')
    const isMatch = await user.comparePassword(password)
    console.log(`Password match result: ${isMatch ? '✅ SUCCESS' : '❌ FAILED'}`)
    
    if (isMatch) {
      console.log('\n🎉 Login would be successful!')
    } else {
      console.log('\n💥 Login would fail - password mismatch')
    }
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

debugAdminLogin()