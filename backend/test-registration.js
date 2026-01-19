const axios = require('axios');

async function testRegistration() {
  try {
    console.log('Testing admin registration...');
    
    const testData = {
      name: "Test Admin",
      email: "testadmin@gov.in",
      password: "password123",
      userType: "admin",
      villageName: "testvillage"
    };
    
    const response = await axios.post('http://localhost:3000/api/auth/register', testData);
    
    console.log('✅ Registration successful:');
    console.log(JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    console.error('❌ Registration failed:');
    console.error('Status:', error.response?.status);
    console.error('Error:', error.response?.data);
    console.error('Full error:', error.message);
  }
}

testRegistration();