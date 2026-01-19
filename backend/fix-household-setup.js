const mongoose = require('mongoose');
const User = require('./models/User');

const updateHouseholdUsers = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/energy-optimizer');
    console.log('Connected to MongoDB');

    // Update all household users to have isSetupComplete: true
    const result = await User.updateMany(
      { role: 'household', isSetupComplete: false },
      { isSetupComplete: true }
    );

    console.log(`Updated ${result.modifiedCount} household users`);
    console.log('All household users now have isSetupComplete: true');

    // Show updated users
    const householdUsers = await User.find({ role: 'household' }, 'name email isSetupComplete');
    console.log('Household users:', householdUsers);

    process.exit(0);
  } catch (error) {
    console.error('Error updating household users:', error);
    process.exit(1);
  }
};

updateHouseholdUsers();