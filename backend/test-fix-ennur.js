// Comprehensive test and fix script for ennur village
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Village = require('./models/Village');

async function testAndFixEnnur() {
  try {
    console.log('🔧 Starting comprehensive test and fix for ennur village...\n');
    
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/energy_optimizer');
    console.log('✅ Connected to MongoDB\n');

    // Step 1: Check current state
    console.log('📊 CURRENT STATE CHECK:');
    const allUsers = await User.find({});
    const allVillages = await Village.find({});
    console.log(`- Total users: ${allUsers.length}`);
    console.log(`- Total villages: ${allVillages.length}\n`);

    // Step 2: Find ennur-related data
    console.log('🔍 SEARCHING FOR ENNUR DATA:');
    const ennurUsers = await User.find({ 
      villageName: { $regex: /ennur/i }
    });
    const ennurVillage = await Village.findOne({ 
      villageName: { $regex: /ennur/i }
    });

    console.log(`- Ennur users found: ${ennurUsers.length}`);
    ennurUsers.forEach(user => {
      console.log(`  * ${user.name} (${user.email}) - Role: ${user.role}, Village: "${user.villageName}"`);
    });

    console.log(`- Ennur village found: ${ennurVillage ? 'YES' : 'NO'}`);
    if (ennurVillage) {
      console.log(`  * Village: "${ennurVillage.villageName}", Households: ${ennurVillage.registeredHouseholds}/${ennurVillage.totalHouseholds}`);
    }

    // Step 3: Fix issues
    console.log('\n🔧 APPLYING FIXES:');

    // Fix 1: Ensure ennur admin exists
    let adminUser = ennurUsers.find(user => user.role === 'admin');
    if (!adminUser) {
      console.log('⚠️  No admin user found for ennur. You need to create one first.');
      console.log('   Please run the registration process with:');
      console.log('   - Email: admin@gov.in (or any @gov.in email)');
      console.log('   - Role: Village Admin');
      console.log('   - Village Name: ennur');
      await mongoose.disconnect();
      return;
    }

    console.log(`✅ Admin user found: ${adminUser.name} (${adminUser.email})`);

    // Fix 2: Ensure village exists
    if (!ennurVillage) {
      console.log('🏗️  Creating village record for ennur...');
      const newVillage = new Village({
        villageName: 'ennur',
        adminId: adminUser._id,
        totalRenewableEnergy: 50000, // 50kWh
        totalHouseholds: 20,
        communityDevices: [
          {
            name: 'Street Lights',
            powerConsumption: 100,
            hoursPerDay: 12
          },
          {
            name: 'Water Pump',
            powerConsumption: 500,
            hoursPerDay: 4
          }
        ],
        allocationPercentage: 70,
        registeredHouseholds: 0,
        householdUsers: []
      });

      await newVillage.save();
      console.log('✅ Village "ennur" created successfully!');

      // Mark admin as setup complete
      adminUser.isSetupComplete = true;
      await adminUser.save();
      console.log('✅ Admin user marked as setup complete');
    } else {
      console.log('✅ Village record already exists');
    }

    // Fix 3: Standardize all names to lowercase
    console.log('🔄 Standardizing village names...');
    await User.updateMany(
      { villageName: { $regex: /ennur/i } },
      { $set: { villageName: 'ennur' } }
    );
    await Village.updateMany(
      { villageName: { $regex: /ennur/i } },
      { $set: { villageName: 'ennur' } }
    );
    console.log('✅ Village names standardized to lowercase');

    // Step 4: Test registration flow
    console.log('\n🧪 TESTING REGISTRATION FLOW:');
    
    // Test admin login
    const testAdminLogin = await User.findOne({ 
      role: 'admin', 
      villageName: 'ennur' 
    });
    console.log(`✅ Admin can be found: ${testAdminLogin ? 'YES' : 'NO'}`);

    // Test village lookup for household registration
    const testVillageLookup = await Village.findOne({ 
      villageName: { $regex: /^ennur$/i }
    });
    console.log(`✅ Village can be found for household registration: ${testVillageLookup ? 'YES' : 'NO'}`);

    // Check household capacity
    if (testVillageLookup) {
      const availableSlots = testVillageLookup.totalHouseholds - testVillageLookup.registeredHouseholds;
      console.log(`✅ Available household slots: ${availableSlots}/${testVillageLookup.totalHouseholds}`);
    }

    await mongoose.disconnect();
    console.log('\n🎉 Test and fix completed successfully!');
    console.log('\n📋 NEXT STEPS:');
    console.log('1. Try logging in as the admin user');
    console.log('2. Complete village setup if not done');
    console.log('3. Register household users with village name "ennur"');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testAndFixEnnur();