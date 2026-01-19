const mongoose = require('mongoose')
const User = require('./models/User')

async function checkLoginCredentials() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // Check all users and test their passwords
    const users = await User.find({})
    console.log('=== ALL USERS ===')
    
    for (const user of users) {
      console.log(`\nEmail: ${user.email}`)
      console.log(`Type: ${user.userType}`)
      console.log(`Village: ${user.villageName || user.setupData?.villageName || 'none'}`)
      
      // Test common passwords
      const passwords = ['admin123', 'password', '123456', 'admin']
      for (const pwd of passwords) {
        try {
          const isMatch = await user.comparePassword(pwd)
          if (isMatch) {
            console.log(`✅ Password: ${pwd}`)
            break
          }
        } catch (error) {
          console.log(`❌ Error testing password ${pwd}:`, error.message)
        }
      }
    }
    
    console.log('\n=== VILLAGE DATA ===')
    // Check villages collection
    const db = mongoose.connection.db
    const villagesCollection = db.collection('villages')
    const villages = await villagesCollection.find({}).toArray()
    
    console.log(`Found ${villages.length} villages:`)
    villages.forEach(village => {
      console.log(`- ${village.villageName}: ${village.totalHouseholds} households, ${village.communityDevices?.length || 0} devices`)
    })
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

checkLoginCredentials()