const mongoose = require('mongoose');

const householdUsageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  villageId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Village',
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return today;
    }
  },
  allocatedEnergy: {
    type: Number, // Energy allocated for the day (Wh)
    required: true
  },
  usageEntries: [{
    deviceName: {
      type: String,
      required: true
    },
    hoursUsed: {
      type: Number,
      required: true,
      min: 0.1
    },
    powerRating: {
      type: Number, // Device power in Watts
      required: true,
      min: 0
    },
    energyConsumed: {
      type: Number // Calculated: powerRating * hoursUsed
    },
    recordedAt: {
      type: Date,
      default: Date.now
    }
  }],
  totalEnergyConsumed: {
    type: Number,
    default: 0
  },
  remainingEnergy: {
    type: Number,
    default: 0
  },
  isOverConsumption: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Calculate total consumption before saving
householdUsageSchema.pre('save', function(next) {
  this.totalEnergyConsumed = this.usageEntries.reduce((total, entry) => {
    entry.energyConsumed = entry.powerRating * entry.hoursUsed;
    return total + entry.energyConsumed;
  }, 0);

  this.remainingEnergy = this.allocatedEnergy - this.totalEnergyConsumed;
  this.isOverConsumption = this.totalEnergyConsumed > this.allocatedEnergy;

  next();
});

// Compound index for efficient queries
householdUsageSchema.index({ userId: 1, date: 1 }, { unique: true });
householdUsageSchema.index({ villageId: 1, date: 1 });

module.exports = mongoose.model('HouseholdUsage', householdUsageSchema);