// Test script to debug the ennur village issue
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Village = require('./models/Village');

async function debugEnnurIssue() {
  try {
    console.log('Attempting to connect to MongoDB...');
    console.log('MongoDB URI:', process.env.MONGODB_URI);
    
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/energy_optimizer');
    console.log('✅ Connected to MongoDB successfully');

    // Check if collections exist
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('\n=== COLLECTIONS ===');
    collections.forEach(col => console.log(col.name));

    // Check all admin users
    console.log('\n=== ADMIN USERS ===');
    const adminUsers = await User.find({ role: 'admin' });
    console.log(`Found ${adminUsers.length} admin users:`);
    adminUsers.forEach(user => {
      console.log(`- Name: ${user.name}, Email: ${user.email}, Village: ${user.villageName}, IsAdmin: ${user.isVillageAdmin}`);
    });

    // Check all users
    console.log('\n=== ALL USERS ===');
    const allUsers = await User.find({});
    console.log(`Found ${allUsers.length} total users:`);
    allUsers.forEach(user => {
      console.log(`- Name: ${user.name}, Email: ${user.email}, Role: ${user.role}, Village: ${user.villageName}`);
    });

    // Check all villages
    console.log('\n=== VILLAGES ===');
    const villages = await Village.find({});
    console.log(`Found ${villages.length} villages:`);
    villages.forEach(village => {
      console.log(`- Village: ${village.villageName}, Admin: ${village.adminId}, Households: ${village.registeredHouseholds}/${village.totalHouseholds}`);
    });

    await mongoose.disconnect();
    console.log('\n✅ Debugging complete');
  } catch (error) {
    console.error('❌ Debug error:', error);
    process.exit(1);
  }
}

debugEnnurIssue();