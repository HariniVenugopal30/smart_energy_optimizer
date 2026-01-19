const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('./models/User');
const axios = require('axios');

async function testDashboardAPI() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    // Get user and create token
    const user = await User.findOne({ email: 'thamini@gov.in' });
    console.log('Found user:', user.email);
    
    const token = jwt.sign({ userId: user._id }, 'your-secret-key');
    console.log('Generated token');
    
    // Test dashboard API
    const response = await axios.get('http://localhost:3000/api/dashboard/summary', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('📊 Dashboard API Response:');
    console.log(JSON.stringify(response.data, null, 2));
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    await mongoose.disconnect();
  }
}

testDashboardAPI();