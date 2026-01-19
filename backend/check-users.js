const mongoose = require('mongoose');
const User = require('./models/User');

const checkUsers = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer');
    console.log('Connected to MongoDB');

    const users = await User.find({}, 'name email userType role isSetupComplete');
    console.log('All users:', JSON.stringify(users, null, 2));

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

checkUsers();