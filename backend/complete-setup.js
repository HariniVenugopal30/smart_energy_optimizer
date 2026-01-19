const mongoose = require('mongoose');
const User = require('./models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/energy-optimizer', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function completeAdminSetup() {
  try {
    console.log('Completing admin setup with sample data...');
    
    // Find the admin user
    const adminUser = await User.findOne({ email: 'admin@gov.in' });
    
    if (!adminUser) {
      console.log('Admin user not found!');
      return;
    }

    // Update with complete setup data
    const setupData = {
      renewableResource: 'solar',
      totalCapacity: 50000, // 50kW system
      villageName: 'Green Valley Village',
      totalHouseholds: 120,
      dailyEnergyAvailable: 200000, // 200kWh per day
      allocationPercentage: 1,
      communityDevices: [
        { 
          name: 'Street Light Network', 
          deviceName: 'Street Light Network',
          power: 2500, 
          watts: 2500,
          powerRating: 2500,
          type: 'Lighting',
          category: 'Public Infrastructure',
          status: 'Active'
        },
        { 
          name: 'Water Pump Station', 
          deviceName: 'Water Pump Station',
          power: 3200, 
          watts: 3200,
          powerRating: 3200,
          type: 'Utilities',
          category: 'Water Management',
          status: 'Active'
        },
        { 
          name: 'Community Center', 
          deviceName: 'Community Center',
          power: 1800, 
          watts: 1800,
          powerRating: 1800,
          type: 'Building',
          category: 'Public Building',
          status: 'Active'
        },
        { 
          name: 'Village School', 
          deviceName: 'Village School',
          power: 1200, 
          watts: 1200,
          powerRating: 1200,
          type: 'Education',
          category: 'Educational',
          status: 'Active'
        },
        { 
          name: 'Medical Center', 
          deviceName: 'Medical Center',
          power: 900, 
          watts: 900,
          powerRating: 900,
          type: 'Healthcare',
          category: 'Medical',
          status: 'Active'
        },
        { 
          name: 'Emergency Backup System', 
          deviceName: 'Emergency Backup System',
          power: 500, 
          watts: 500,
          powerRating: 500,
          type: 'Emergency',
          category: 'Backup Power',
          status: 'Standby'
        }
      ],
      devices: [] // For admin, we use communityDevices
    };

    const updateResult = await User.findByIdAndUpdate(
      adminUser._id,
      {
        setupData: setupData,
        isSetupComplete: true,
        villageName: 'Green Valley Village'
      },
      { new: true }
    );

    console.log('✅ Admin setup completed successfully!');
    console.log('Village Name:', updateResult.setupData.villageName);
    console.log('Resource Type:', updateResult.setupData.renewableResource);
    console.log('Total Capacity:', updateResult.setupData.totalCapacity + 'W');
    console.log('Community Devices:', updateResult.setupData.communityDevices.length);
    console.log('Setup Complete:', updateResult.isSetupComplete);
    
    console.log('\n📋 Devices Added:');
    updateResult.setupData.communityDevices.forEach(device => {
      console.log(`- ${device.name}: ${device.power}W (${device.type})`);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    mongoose.connection.close();
  }
}

completeAdminSetup();