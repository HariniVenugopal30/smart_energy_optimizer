const mongoose = require('mongoose')
const User = require('./models/User')
const bcrypt = require('bcryptjs')

async function createOrUpdateAdmin() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    // Check if admin user exists
    let adminUser = await User.findOne({ email: 'admin@gov.in' })
    
    if (adminUser) {
      console.log('Admin user exists, updating password...')
      // Update password - let the model middleware handle hashing
      adminUser.password = 'admin123'
      await adminUser.save()
      console.log('✅ Admin password updated to: admin123')
    } else {
      console.log('Creating new admin user...')
      
      adminUser = new User({
        name: 'Admin User',
        email: 'admin@gov.in',
        password: 'admin123', // Let model middleware handle hashing
        userType: 'admin',
        role: 'admin',
        isSetupComplete: true,
        setupData: {
          renewableResource: 'solar',
          totalCapacity: 50000,
          villageName: 'Green Valley Village',
          totalHouseholds: 120,
          dailyEnergyAvailable: 200000,
          allocationPercentage: 1,
          communityDevices: [
            { 
              name: 'Street Light Network', 
              deviceName: 'Street Light Network',
              power: 2500, 
              watts: 2500,
              powerRating: 2500,
              type: 'Lighting',
              category: 'Public Infrastructure',
              status: 'Active'
            },
            { 
              name: 'Water Pump Station', 
              deviceName: 'Water Pump Station',
              power: 3200, 
              watts: 3200,
              powerRating: 3200,
              type: 'Water Management',
              category: 'Public Infrastructure',
              status: 'Active'
            },
            { 
              name: 'Community Center', 
              deviceName: 'Community Center',
              power: 1800, 
              watts: 1800,
              powerRating: 1800,
              type: 'Building',
              category: 'Community',
              status: 'Active'
            },
            { 
              name: 'Village School', 
              deviceName: 'Village School',
              power: 1200, 
              watts: 1200,
              powerRating: 1200,
              type: 'Education',
              category: 'Public Service',
              status: 'Active'
            },
            { 
              name: 'Medical Center', 
              deviceName: 'Medical Center',
              power: 900, 
              watts: 900,
              powerRating: 900,
              type: 'Healthcare',
              category: 'Public Service',
              status: 'Active'
            },
            { 
              name: 'Emergency Backup System', 
              deviceName: 'Emergency Backup System',
              power: 500, 
              watts: 500,
              powerRating: 500,
              type: 'Emergency',
              category: 'Safety',
              status: 'Active'
            }
          ]
        }
      })
      
      await adminUser.save()
      console.log('✅ Admin user created with password: admin123')
    }
    
    // Verify login using the model's comparePassword method
    const testPassword = 'admin123'
    const isMatch = await adminUser.comparePassword(testPassword)
    console.log(`Password verification: ${isMatch ? '✅ Success' : '❌ Failed'}`)
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

createOrUpdateAdmin()