// Fix case sensitivity issues for village names
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Village = require('./models/Village');

async function fixCaseSensitivity() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/energy_optimizer');
    console.log('✅ Connected to MongoDB');

    // Find all villages and standardize names to lowercase
    const villages = await Village.find({});
    console.log(`Found ${villages.length} villages`);

    for (const village of villages) {
      const standardizedName = village.villageName.toLowerCase().trim();
      if (village.villageName !== standardizedName) {
        console.log(`Updating village name from "${village.villageName}" to "${standardizedName}"`);
        village.villageName = standardizedName;
        await village.save();
      }
    }

    // Find all users and standardize village names
    const users = await User.find({ villageName: { $exists: true, $ne: null } });
    console.log(`Found ${users.length} users with village names`);

    for (const user of users) {
      if (user.villageName) {
        const standardizedName = user.villageName.toLowerCase().trim();
        if (user.villageName !== standardizedName) {
          console.log(`Updating user ${user.email} village name from "${user.villageName}" to "${standardizedName}"`);
          user.villageName = standardizedName;
          await user.save();
        }
      }
    }

    await mongoose.disconnect();
    console.log('✅ Case sensitivity fix completed');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixCaseSensitivity();