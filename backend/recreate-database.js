const mongoose = require('mongoose');
const User = require('./models/User');
const Village = require('./models/Village');
const Usage = require('./models/Usage');

async function recreateAllData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    console.log('🔄 Starting database recreation...');
    
    // 1. Create admin user for Coorg village (thamini@gov.in)
    console.log('\n👤 Creating admin user for Coorg...');
    const coorgAdmin = new User({
      name: 'Thamini',
      email: 'thamini@gov.in',
      password: 'password123', // Will be hashed by pre-save middleware
      userType: 'admin',
      role: 'admin',
      villageName: 'coorg',
      isVillageAdmin: true,
      isSetupComplete: true,
      setupData: {
        renewableResource: 'solar',
        totalCapacity: 600000, // 600kW
        devices: [],
        villageName: 'coorg',
        totalHouseholds: 100,
        dailyEnergyAvailable: 600000,
        allocationPercentage: 10,
        communityDevices: [
          {
            name: 'Street Lights',
            power: 200,
            powerRating: 200,
            hoursPerDay: 12,
            count: 1
          },
          {
            name: 'Water Pump',
            power: 500,
            powerRating: 500,
            hoursPerDay: 4,
            count: 1
          }
        ]
      }
    });
    await coorgAdmin.save();
    console.log('✅ Coorg admin created:', coorgAdmin.email);
    
    // 2. Create village for Coorg
    console.log('\n🏘️ Creating Coorg village...');
    const coorgVillage = new Village({
      villageName: 'coorg',
      adminId: coorgAdmin._id,
      totalRenewableEnergy: 600000,
      totalHouseholds: 100,
      allocationPercentage: 10,
      communityDevices: [
        {
          name: 'Street Lights',
          powerConsumption: 200,
          hoursPerDay: 12
        },
        {
          name: 'Water Pump',
          powerConsumption: 500,
          hoursPerDay: 4
        }
      ]
    });
    await coorgVillage.save();
    console.log('✅ Coorg village created');
    
    // 3. Create admin user for Kunnur village (jan@gov.in)
    console.log('\n👤 Creating admin user for Kunnur...');
    const kunnurAdmin = new User({
      name: 'Jan',
      email: 'jan@gov.in',
      password: 'password123', // Will be hashed by pre-save middleware
      userType: 'admin',
      role: 'admin',
      villageName: 'kunnur',
      isVillageAdmin: true,
      isSetupComplete: true,
      setupData: {
        renewableResource: 'solar',
        totalCapacity: 700000, // 700kW
        devices: [],
        villageName: 'kunnur',
        totalHouseholds: 125,
        dailyEnergyAvailable: 700000,
        allocationPercentage: 10,
        communityDevices: [
          {
            name: 'Street Lights',
            power: 200,
            powerRating: 200,
            hoursPerDay: 12,
            count: 1
          },
          {
            name: 'Water Pump',
            power: 200,
            powerRating: 200,
            hoursPerDay: 4,
            count: 1
          }
        ]
      }
    });
    await kunnurAdmin.save();
    console.log('✅ Kunnur admin created:', kunnurAdmin.email);
    
    // 4. Create village for Kunnur
    console.log('\n🏘️ Creating Kunnur village...');
    const kunnurVillage = new Village({
      villageName: 'kunnur',
      adminId: kunnurAdmin._id,
      totalRenewableEnergy: 700000,
      totalHouseholds: 125,
      allocationPercentage: 10,
      communityDevices: [
        {
          name: 'Street Lights',
          powerConsumption: 200,
          hoursPerDay: 12
        },
        {
          name: 'Water Pump',
          powerConsumption: 200,
          hoursPerDay: 4
        }
      ]
    });
    await kunnurVillage.save();
    console.log('✅ Kunnur village created');
    
    // 5. Create sample household users
    console.log('\n👨‍👩‍👧‍👦 Creating sample household users...');
    
    // Household for Coorg
    const coorgHousehold = new User({
      name: 'Ravi Kumar',
      email: 'ravi@example.com',
      password: 'password123',
      userType: 'household',
      role: 'household',
      villageName: 'coorg',
      householdNumber: 1,
      dailyAllocatedEnergy: coorgVillage.energyPerHousehold,
      isSetupComplete: true
    });
    await coorgHousehold.save();
    
    // Update village with household
    coorgVillage.householdUsers.push({
      userId: coorgHousehold._id,
      householdNumber: 1
    });
    coorgVillage.registeredHouseholds = 1;
    await coorgVillage.save();
    
    // Household for Kunnur
    const kunnurHousehold = new User({
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: 'password123',
      userType: 'household',
      role: 'household',
      villageName: 'kunnur',
      householdNumber: 1,
      dailyAllocatedEnergy: kunnurVillage.energyPerHousehold,
      isSetupComplete: true
    });
    await kunnurHousehold.save();
    
    // Update village with household
    kunnurVillage.householdUsers.push({
      userId: kunnurHousehold._id,
      householdNumber: 1
    });
    kunnurVillage.registeredHouseholds = 1;
    await kunnurVillage.save();
    
    console.log('✅ Household users created');
    
    // 6. Create sample usage logs
    console.log('\n📊 Creating sample usage logs...');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Usage log for Coorg admin
    const coorgUsage = new Usage({
      userId: coorgAdmin._id,
      device: {
        name: 'Community Hall AC',
        power: 1500
      },
      duration: 3,
      energyUsedWh: 1500 * 3, // 4.5 kWh
      startTime: new Date(today.getTime() + 10 * 60 * 60 * 1000), // 10 AM today
      endTime: new Date(today.getTime() + 13 * 60 * 60 * 1000) // 1 PM today
    });
    await coorgUsage.save();
    
    // Usage log for Kunnur admin
    const kunnurUsage = new Usage({
      userId: kunnurAdmin._id,
      device: {
        name: 'Street Light Maintenance',
        power: 500
      },
      duration: 2,
      energyUsedWh: 500 * 2, // 1 kWh
      startTime: new Date(today.getTime() + 14 * 60 * 60 * 1000), // 2 PM today
      endTime: new Date(today.getTime() + 16 * 60 * 60 * 1000) // 4 PM today
    });
    await kunnurUsage.save();
    
    console.log('✅ Sample usage logs created');
    
    // 7. Summary
    console.log('\n🎉 Database recreation completed!');
    console.log('\n📊 Final summary:');
    console.log('👤 Users created: 4');
    console.log('  - thamini@gov.in (Coorg Admin)');
    console.log('  - jan@gov.in (Kunnur Admin)');
    console.log('  - ravi@example.com (Coorg Household)');
    console.log('  - priya@example.com (Kunnur Household)');
    console.log('🏘️ Villages created: 2');
    console.log('  - Coorg: 600kW solar, 100 households');
    console.log('  - Kunnur: 700kW solar, 125 households');
    console.log('📈 Usage logs: 2 sample entries');
    
    console.log('\n🔑 Login credentials:');
    console.log('Admin users: password123');
    console.log('Household users: password123');
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
    await mongoose.disconnect();
  }
}

recreateAllData();