// Manual village creation script for ennur
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Village = require('./models/Village');

async function createEnnurVillage() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/energy_optimizer');
    console.log('✅ Connected to MongoDB');

    // Find the admin user for ennur
    const adminUser = await User.findOne({ 
      role: 'admin',
      villageName: { $regex: /ennur/i }
    });

    if (!adminUser) {
      console.log('❌ No admin user found for ennur village');
      console.log('Creating admin user...');
      
      // You'll need to replace these with actual values
      const newAdmin = new User({
        name: 'Ennur Admin',
        email: 'admin@gov.in', // Replace with actual government email
        password: 'password123', // Replace with actual password
        userType: 'admin',
        role: 'admin',
        villageName: 'ennur',
        isVillageAdmin: true,
        isSetupComplete: false
      });
      
      await newAdmin.save();
      console.log('✅ Admin user created for ennur');
      return;
    }

    console.log(`✅ Found admin user: ${adminUser.name} (${adminUser.email})`);

    // Check if village already exists
    const existingVillage = await Village.findOne({ 
      villageName: { $regex: /^ennur$/i }
    });

    if (existingVillage) {
      console.log('✅ Village "ennur" already exists');
      console.log(`Village details: ${existingVillage.totalHouseholds} households, ${existingVillage.totalRenewableEnergy}Wh capacity`);
      return;
    }

    // Create the village
    const village = new Village({
      villageName: 'ennur',
      adminId: adminUser._id,
      totalRenewableEnergy: 50000, // 50kWh default - you can change this
      totalHouseholds: 20, // 20 households default - you can change this
      communityDevices: [
        {
          name: 'Street Lights',
          powerConsumption: 100, // 100W
          hoursPerDay: 12
        },
        {
          name: 'Water Pump',
          powerConsumption: 500, // 500W
          hoursPerDay: 4
        }
      ],
      allocationPercentage: 70, // 70% to households, 30% buffer
      registeredHouseholds: 0,
      householdUsers: []
    });

    await village.save();
    console.log('✅ Village "ennur" created successfully!');

    // Update admin user as setup complete
    adminUser.isSetupComplete = true;
    await adminUser.save();
    console.log('✅ Admin user marked as setup complete');

    await mongoose.disconnect();
    console.log('✅ Script completed successfully');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createEnnurVillage();