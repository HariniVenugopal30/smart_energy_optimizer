const mongoose = require('mongoose');
const User = require('./models/User');
const Village = require('./models/Village');

const createTestData = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer');
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ userType: 'admin' });
    if (existingAdmin) {
      console.log('Admin already exists:', existingAdmin.email);
      const village = await Village.findOne({ villageName: existingAdmin.villageName });
      console.log('Village:', village);
      process.exit(0);
      return;
    }

    // Create a test admin user
    const adminUser = new User({
      name: 'Test Admin',
      email: 'admin@gov.in',
      password: 'password123',
      userType: 'admin',
      role: 'admin',
      villageName: 'Test Village',
      isVillageAdmin: true,
      isSetupComplete: false
    });

    await adminUser.save();
    console.log('Created admin user:', adminUser.email);

    // Create a village
    const village = new Village({
      villageName: 'Test Village',
      adminId: adminUser._id,
      totalRenewableEnergy: 50000,
      totalHouseholds: 100,
      registeredHouseholds: 0,
      dailyEnergyAvailable: 50000,
      energyPerHousehold: 500,
      householdUsers: []
    });

    await village.save();
    console.log('Created village:', village.villageName);

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

createTestData();