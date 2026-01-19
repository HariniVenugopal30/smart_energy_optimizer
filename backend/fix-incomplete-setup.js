const mongoose = require('mongoose');
const User = require('./models/User');
const Village = require('./models/Village');

async function fixIncompleteSetup() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    // Find the user with incomplete setup
    const user = await User.findOne({ email: 'jan@gov.in' });
    
    if (!user) {
      console.log('User not found');
      return;
    }
    
    console.log('Current setup data:', user.setupData);
    
    // Find the village data
    const village = await Village.findOne({ 
      villageName: { $regex: new RegExp(`^${user.villageName}$`, 'i') }
    });
    
    if (!village) {
      console.log('Village not found');
      return;
    }
    
    console.log('Village found:', village.villageName);
    console.log('Village devices:', village.communityDevices);
    
    // Update user's setupData with complete information
    user.setupData = {
      renewableResource: 'solar',
      totalCapacity: village.totalRenewableEnergy,
      devices: [],
      villageName: village.villageName,
      totalHouseholds: village.totalHouseholds,
      dailyEnergyAvailable: village.totalRenewableEnergy,
      allocationPercentage: Math.min(village.allocationPercentage, 10), // Limit to max allowed
      communityDevices: village.communityDevices.map(device => ({
        name: device.name,
        power: device.powerConsumption,
        powerRating: device.powerConsumption,
        hoursPerDay: device.hoursPerDay,
        count: 1
      }))
    };
    
    await user.save();
    
    console.log('✅ Setup data fixed!');
    console.log('New setup data:', user.setupData);
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await mongoose.disconnect();
  }
}

fixIncompleteSetup();