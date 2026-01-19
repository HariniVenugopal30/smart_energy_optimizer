const mongoose = require('mongoose');

async function checkDatabaseStatus() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    console.log('🔍 Checking database collections...');
    
    // List all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Available collections:', collections.map(c => c.name));
    
    // Check each collection
    const User = require('./models/User');
    const Village = require('./models/Village');
    const Usage = require('./models/Usage');
    
    const userCount = await User.countDocuments();
    const villageCount = await Village.countDocuments();
    const usageCount = await Usage.countDocuments();
    
    console.log('\n📊 Collection status:');
    console.log('Users:', userCount);
    console.log('Villages:', villageCount);
    console.log('Usage logs:', usageCount);
    
    if (userCount > 0) {
      console.log('\n👥 Existing users:');
      const users = await User.find({}, 'name email userType villageName isSetupComplete');
      users.forEach(user => {
        console.log(`- ${user.email} (${user.userType}) - ${user.villageName} - Setup: ${user.isSetupComplete}`);
      });
    }
    
    if (villageCount > 0) {
      console.log('\n🏘️ Existing villages:');
      const villages = await Village.find({}, 'villageName totalRenewableEnergy totalHouseholds');
      villages.forEach(village => {
        console.log(`- ${village.villageName}: ${village.totalRenewableEnergy}W, ${village.totalHouseholds} households`);
      });
    }
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await mongoose.disconnect();
  }
}

checkDatabaseStatus();