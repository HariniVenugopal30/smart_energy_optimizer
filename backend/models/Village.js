const mongoose = require('mongoose');

const villageSchema = new mongoose.Schema({
  villageName: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  totalRenewableEnergy: {
    type: Number, // Total renewable energy available today (Wh)
    required: true,
    min: 0
  },
  totalHouseholds: {
    type: Number,
    required: true,
    min: 1
  },
  communityDevices: [{
    name: {
      type: String,
      required: true
    },
    powerConsumption: {
      type: Number, // in Watts
      required: true,
      min: 0
    },
    hoursPerDay: {
      type: Number,
      default: 8,
      min: 0.1,
      max: 24
    },
    dailyConsumption: {
      type: Number // Calculated: powerConsumption * hoursPerDay
    }
  }],
  allocationPercentage: {
    type: Number,
    default: 70, // Default 70% to households
    min: 10,
    max: 90
  },
  totalCommunityConsumption: {
    type: Number,
    default: 0
  },
  energyPerHousehold: {
    type: Number,
    default: 0
  },
  surplusEnergy: {
    type: Number,
    default: 0
  },
  registeredHouseholds: {
    type: Number,
    default: 0
  },
  householdUsers: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    householdNumber: Number,
    registeredAt: {
      type: Date,
      default: Date.now
    }
  }],
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Calculate energy distribution before saving
villageSchema.pre('save', function(next) {
  // Calculate total community consumption
  this.totalCommunityConsumption = this.communityDevices.reduce((total, device) => {
    device.dailyConsumption = device.powerConsumption * device.hoursPerDay;
    return total + device.dailyConsumption;
  }, 0);

  // Calculate remaining energy after community consumption
  const remainingEnergy = this.totalRenewableEnergy - this.totalCommunityConsumption;
  
  if (remainingEnergy > 0) {
    // Calculate energy per household based on allocation percentage
    // allocationPercentage is already in percentage form (e.g., 70 for 70%)
    const totalHouseholdAllocation = remainingEnergy * (this.allocationPercentage / 100);
    this.energyPerHousehold = Math.floor(totalHouseholdAllocation / this.totalHouseholds);
    
    // Calculate surplus
    const actualHouseholdConsumption = this.energyPerHousehold * this.totalHouseholds;
    this.surplusEnergy = remainingEnergy - actualHouseholdConsumption;
  } else {
    this.energyPerHousehold = 0;
    this.surplusEnergy = 0;
  }

  this.lastUpdated = new Date();
  next();
});

module.exports = mongoose.model('Village', villageSchema);