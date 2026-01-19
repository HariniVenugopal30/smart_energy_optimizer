const mongoose = require('mongoose');
const User = require('./models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/energy-optimizer', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function checkCurrentSetupData() {
  try {
    console.log('🔍 Checking current setup data in database...');
    
    // Find all users with any setup data
    const allUsers = await User.find({}).select('email userType villageName setupData isSetupComplete');
    
    console.log(`📊 Found ${allUsers.length} users:`);
    
    allUsers.forEach((user, index) => {
      console.log(`\n--- User ${index + 1}: ${user.email} ---`);
      console.log('🔹 Type:', user.userType);
      console.log('🔹 Village Name:', user.villageName);
      console.log('🔹 Setup Complete:', user.isSetupComplete);
      
      if (user.setupData) {
        console.log('🔹 Setup Data exists:', true);
        console.log('🔹 Village in Setup:', user.setupData.villageName);
        console.log('🔹 Resource Type:', user.setupData.renewableResource);
        console.log('🔹 Total Capacity:', user.setupData.totalCapacity);
        
        if (user.setupData.devices) {
          console.log('🔹 Individual Devices:', user.setupData.devices.length);
          user.setupData.devices.forEach(device => {
            console.log(`   - ${device.name || device.deviceName}: ${device.power || device.watts}W`);
          });
        }
        
        if (user.setupData.communityDevices) {
          console.log('🔹 Community Devices:', user.setupData.communityDevices.length);
          user.setupData.communityDevices.forEach(device => {
            console.log(`   - ${device.name || device.deviceName}: ${device.power || device.watts}W`);
          });
        }
      } else {
        console.log('🔹 Setup Data exists:', false);
      }
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    mongoose.connection.close();
  }
}

checkCurrentSetupData();