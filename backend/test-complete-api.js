const mongoose = require('mongoose');
const User = require('./models/User');
const jwt = require('jsonwebtoken');
const axios = require('axios');

async function testDashboardAPI() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    // Get user and create token
    const user = await User.findOne({ email: 'thamini@gov.in' });
    const token = jwt.sign({ userId: user._id }, 'your_super_secret_jwt_key_here');
    
    console.log('Testing /api/dashboard/summary endpoint...');
    
    // Test dashboard endpoint
    const response = await axios.get('http://localhost:3000/api/dashboard/summary', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Dashboard API Response:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('');
    console.log('📊 Key metrics:');
    console.log('Generated today:', response.data.generatedToday, 'kWh');
    console.log('Consumed today:', response.data.consumedToday, 'kWh');
    console.log('Logged usage:', response.data.loggedUsageToday, 'kWh');
    console.log('Surplus:', response.data.surplus, 'kWh');
    console.log('Is using real data:', response.data.isRealData);
    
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

testDashboardAPI();