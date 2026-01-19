const mongoose = require('mongoose');
const User = require('./models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/energy-optimizer', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function checkSetupData() {
  try {
    console.log('Checking setup data in database...');
    
    // Find all users with any data
    const allUsers = await User.find({}).select('email userType villageName setupData isSetupComplete');
    
    console.log('Total users:', allUsers.length);
    
    allUsers.forEach(user => {
      console.log('\n--- User:', user.email, '---');
      console.log('Type:', user.userType);
      console.log('Village Name (direct):', user.villageName);
      console.log('Setup Complete:', user.isSetupComplete);
      console.log('Setup Data exists:', !!user.setupData);
      
      if (user.setupData) {
        console.log('Setup Data:', JSON.stringify(user.setupData, null, 2));
      }
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    mongoose.connection.close();
  }
}

checkSetupData();