const mongoose = require('mongoose');
const User = require('./models/User');
const Usage = require('./models/Usage');

async function testConsumption() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    // Get the admin user
    const user = await User.findOne({ email: 'thamini@gov.in' });
    console.log('👤 User:', user.email, user.villageName);
    
    if (!user.setupData) {
      console.log('❌ No setup data found');
      return;
    }
    
    const setupData = user.setupData;
    console.log('⚡ Setup - Total Capacity:', setupData.totalCapacity, 'W');
    console.log('🏠 Community Devices:', setupData.communityDevices.length);
    
    // Calculate base community consumption
    let baseCommunityConsumption = 0;
    setupData.communityDevices.forEach(device => {
      console.log('📱 Device:', device.name, '- Power:', device.power, 'W');
      const dailyHours = device.hoursPerDay || 8;
      const deviceConsumption = (device.power * dailyHours) / 1000;
      baseCommunityConsumption += deviceConsumption;
      console.log('  💡 Daily consumption:', deviceConsumption, 'kWh');
    });
    
    console.log('📊 Base community consumption:', baseCommunityConsumption, 'kWh');
    
    // Calculate generation
    const totalCapacityKw = setupData.totalCapacity / 1000;
    const generatedToday = totalCapacityKw * 5.5; // 5.5 hours of good sunlight
    console.log('🌞 Generated today:', generatedToday, 'kWh');
    
    // Get today's usage logs
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const usageLogs = await Usage.find({
      userId: user._id,
      startTime: { $gte: today, $lt: tomorrow }
    });
    
    console.log('📝 Usage logs today:', usageLogs.length);
    
    let loggedConsumption = 0;
    usageLogs.forEach(log => {
      const energyKwh = log.energyUsedWh / 1000;
      console.log('🔌 Log:', log.deviceName, log.powerRating + 'W', log.duration + 'h', '=', energyKwh + 'kWh');
      loggedConsumption += energyKwh;
    });
    
    console.log('📈 Logged consumption:', loggedConsumption, 'kWh');
    const totalConsumption = baseCommunityConsumption + loggedConsumption;
    console.log('📊 Total consumption should be:', totalConsumption, 'kWh');
    console.log('🏠 Surplus:', generatedToday - totalConsumption, 'kWh');
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await mongoose.disconnect();
  }
}

testConsumption();