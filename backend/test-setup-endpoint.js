const mongoose = require('mongoose');
const User = require('./models/User');
const jwt = require('jsonwebtoken');
const axios = require('axios');

async function testSetupEndpoint() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    // Get user and create token
    const user = await User.findOne({ email: 'thamini@gov.in' });
    const token = jwt.sign({ userId: user._id }, 'your_super_secret_jwt_key_here');
    
    console.log('Testing /api/setup endpoint...');
    
    // Test setup endpoint
    const response = await axios.get('http://localhost:3000/api/setup', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Setup API Response:');
    console.log(JSON.stringify(response.data, null, 2));
    
    // Test the setupData extraction
    const setupData = response.data.setupData || response.data;
    console.log('\n📊 Extracted setupData:');
    console.log('Total Capacity:', setupData.totalCapacity);
    console.log('Village Name:', setupData.villageName);
    console.log('Community Devices:', setupData.communityDevices.length);
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    await mongoose.disconnect();
  }
}

testSetupEndpoint();