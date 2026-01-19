const mongoose = require('mongoose')
const User = require('./models/User')

async function createFreshAdmin() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // Delete existing admin user
    await User.deleteOne({ email: 'admin@gov.in' })
    console.log('Deleted existing admin user')
    
    // Create new admin user with minimal required fields
    const adminUser = new User({
      name: 'Admin User',
      email: 'admin@gov.in',
      password: 'admin123',
      userType: 'admin',
      role: 'admin'
    })
    
    await adminUser.save()
    console.log('✅ Created fresh admin user')
    
    // Test login
    const testUser = await User.findOne({ email: 'admin@gov.in' })
    const isMatch = await testUser.comparePassword('admin123')
    console.log('Password test result:', isMatch ? '✅ Success' : '❌ Failed')
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

createFreshAdmin()