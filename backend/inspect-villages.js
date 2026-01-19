const mongoose = require('mongoose')

async function inspectVillagesCollection() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    const db = mongoose.connection.db
    const villagesCollection = db.collection('villages')
    
    // Get all villages
    const villages = await villagesCollection.find({}).toArray()
    
    console.log('=== ALL VILLAGES ===')
    console.log(`Found ${villages.length} villages`)
    
    villages.forEach((village, index) => {
      console.log(`\n--- Village ${index + 1} ---`)
      console.log('Full document:', JSON.stringify(village, null, 2))
    })
    
    // Also check for case-sensitive search
    const coorgExact = await villagesCollection.findOne({ villageName: 'coorg' })
    const coorgInsensitive = await villagesCollection.findOne({ villageName: /coorg/i })
    
    console.log('\n=== COORG SEARCH RESULTS ===')
    console.log('Exact match (coorg):', !!coorgExact)
    console.log('Case insensitive:', !!coorgInsensitive)
    
    if (coorgInsensitive) {
      console.log('Found with case insensitive search:')
      console.log('Village name field:', coorgInsensitive.villageName)
    }
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

inspectVillagesCollection()