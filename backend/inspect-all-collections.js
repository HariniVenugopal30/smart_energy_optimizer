const mongoose = require('mongoose')

async function inspectAllCollections() {
  try {
    await mongoose.connect('mongodb://localhost:27017/energy-optimizer')
    console.log('Connected to MongoDB')
    
    const db = mongoose.connection.db
    
    // List all collections
    const collections = await db.listCollections().toArray()
    console.log('=== ALL COLLECTIONS ===')
    
    for (const collection of collections) {
      console.log(`\n--- Collection: ${collection.name} ---`)
      const coll = db.collection(collection.name)
      const count = await coll.countDocuments()
      console.log(`Document count: ${count}`)
      
      if (count > 0 && count <= 10) {
        const docs = await coll.find({}).toArray()
        docs.forEach((doc, index) => {
          console.log(`Document ${index + 1}:`)
          console.log(JSON.stringify(doc, null, 2))
        })
      } else if (count > 10) {
        const sample = await coll.find({}).limit(2).toArray()
        console.log('Sample documents (first 2):')
        sample.forEach((doc, index) => {
          console.log(`Document ${index + 1}:`)
          console.log(JSON.stringify(doc, null, 2))
        })
      }
    }
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    mongoose.disconnect()
  }
}

inspectAllCollections()