const axios = require('axios')

async function simpleLoginTest() {
  try {
    console.log('Simple login test...')
    
    const response = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'admin@gov.in',
      password: 'admin123'
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    console.log('Success!')
    console.log('Response:', response.data)
    
  } catch (error) {
    console.log('Error occurred')
    if (error.code === 'ECONNREFUSED') {
      console.log('❌ Cannot connect to server - is it running on port 3000?')
    } else if (error.response) {
      console.log('❌ Server responded with error:')
      console.log('Status:', error.response.status)
      console.log('Data:', error.response.data)
    } else {
      console.log('❌ Network error:', error.message)
    }
  }
}

simpleLoginTest()