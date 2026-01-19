const mongoose = require('mongoose');
const User = require('./models/User');

async function checkUserData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    // Get the admin user
    const user = await User.findOne({ email: 'thamini@gov.in' });
    console.log('👤 User data:', JSON.stringify(user, null, 2));
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await mongoose.disconnect();
  }
}

checkUserData();