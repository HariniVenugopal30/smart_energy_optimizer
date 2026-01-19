const mongoose = require('mongoose');

async function clearDatabase() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy_optimizer');
    
    console.log('🧹 Clearing database...');
    
    // Drop all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Found collections:', collections.map(c => c.name));
    
    for (const collection of collections) {
      await mongoose.connection.db.dropCollection(collection.name);
      console.log(`Dropped collection: ${collection.name}`);
    }
    
    console.log('✅ Database cleared successfully');
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await mongoose.disconnect();
  }
}

clearDatabase();