const express = require('express');
const { body, validationResult } = require('express-validator');
const HouseholdUsage = require('../models/HouseholdUsage');
const Village = require('../models/Village');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Middleware to check if user is household
const requireHousehold = async (req, res, next) => {
  try {
    if (req.user.role !== 'household') {
      return res.status(403).json({ message: 'Access denied. Household privileges required.' });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/household/dashboard
// @desc    Get household dashboard data
// @access  Private (Household only)
router.get('/dashboard', auth, requireHousehold, async (req, res) => {
  try {
    const village = await Village.findOne({ villageName: req.user.villageName });
    if (!village) {
      return res.status(404).json({ message: 'Village not found' });
    }

    // Get today's usage
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let todayUsage = await HouseholdUsage.findOne({
      userId: req.user._id,
      date: today
    });

    // Create today's usage record if doesn't exist
    if (!todayUsage) {
      todayUsage = new HouseholdUsage({
        userId: req.user._id,
        villageId: village._id,
        date: today,
        allocatedEnergy: req.user.dailyAllocatedEnergy,
        usageEntries: []
      });
      await todayUsage.save();
    }

    // Get village transparency data
    const villageTransparency = {
      villageName: village.villageName,
      totalRenewableEnergy: village.totalRenewableEnergy,
      communityDevices: village.communityDevices.map(device => ({
        name: device.name,
        dailyConsumption: device.dailyConsumption
      })),
      totalCommunityConsumption: village.totalCommunityConsumption,
      totalHouseholds: village.totalHouseholds,
      energyPerHousehold: village.energyPerHousehold,
      surplusEnergy: village.surplusEnergy
    };

    // Get last 7 days usage for trend
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const weeklyUsage = await HouseholdUsage.find({
      userId: req.user._id,
      date: { $gte: sevenDaysAgo, $lte: today }
    }).sort({ date: 1 });

    res.json({
      household: {
        name: req.user.name,
        householdNumber: req.user.householdNumber,
        dailyAllocatedEnergy: req.user.dailyAllocatedEnergy,
        villageName: req.user.villageName
      },
      todayUsage: {
        allocated: todayUsage.allocatedEnergy,
        consumed: todayUsage.totalEnergyConsumed,
        remaining: todayUsage.remainingEnergy,
        isOverConsumption: todayUsage.isOverConsumption,
        usageEntries: todayUsage.usageEntries
      },
      villageTransparency,
      weeklyTrend: weeklyUsage.map(usage => ({
        date: usage.date.toISOString().split('T')[0],
        allocated: usage.allocatedEnergy,
        consumed: usage.totalEnergyConsumed,
        remaining: usage.remainingEnergy
      }))
    });
  } catch (error) {
    console.error('Household dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/household/usage
// @desc    Log household energy usage
// @access  Private (Household only)
router.post('/usage', [
  auth,
  requireHousehold,
  body('deviceName').trim().isLength({ min: 1 }).withMessage('Device name is required'),
  body('hoursUsed').isFloat({ min: 0.1 }).withMessage('Hours used must be at least 0.1'),
  body('powerRating').isFloat({ min: 1 }).withMessage('Power rating must be at least 1 watt')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { deviceName, hoursUsed, powerRating } = req.body;

    const village = await Village.findOne({ villageName: req.user.villageName });
    if (!village) {
      return res.status(404).json({ message: 'Village not found' });
    }

    // Get or create today's usage record
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let todayUsage = await HouseholdUsage.findOne({
      userId: req.user._id,
      date: today
    });

    if (!todayUsage) {
      todayUsage = new HouseholdUsage({
        userId: req.user._id,
        villageId: village._id,
        date: today,
        allocatedEnergy: req.user.dailyAllocatedEnergy,
        usageEntries: []
      });
    }

    // Add new usage entry
    const energyConsumed = powerRating * hoursUsed;
    todayUsage.usageEntries.push({
      deviceName,
      hoursUsed,
      powerRating,
      energyConsumed
    });

    await todayUsage.save();

    res.json({
      message: 'Usage logged successfully',
      todayUsage: {
        allocated: todayUsage.allocatedEnergy,
        consumed: todayUsage.totalEnergyConsumed,
        remaining: todayUsage.remainingEnergy,
        isOverConsumption: todayUsage.isOverConsumption,
        usageEntries: todayUsage.usageEntries
      }
    });
  } catch (error) {
    console.error('Household usage logging error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/household/report
// @desc    Get household usage report
// @access  Private (Household only)
router.get('/report', auth, requireHousehold, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default 30 days ago
    const end = endDate ? new Date(endDate) : new Date();
    
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    const usageHistory = await HouseholdUsage.find({
      userId: req.user._id,
      date: { $gte: start, $lte: end }
    }).sort({ date: 1 });

    const reportData = {
      household: {
        name: req.user.name,
        householdNumber: req.user.householdNumber,
        villageName: req.user.villageName
      },
      reportPeriod: {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      },
      summary: {
        totalDays: usageHistory.length,
        totalAllocated: usageHistory.reduce((sum, usage) => sum + usage.allocatedEnergy, 0),
        totalConsumed: usageHistory.reduce((sum, usage) => sum + usage.totalEnergyConsumed, 0),
        totalRemaining: usageHistory.reduce((sum, usage) => sum + usage.remainingEnergy, 0),
        overConsumptionDays: usageHistory.filter(usage => usage.isOverConsumption).length
      },
      dailyUsage: usageHistory.map(usage => ({
        date: usage.date.toISOString().split('T')[0],
        allocated: usage.allocatedEnergy,
        consumed: usage.totalEnergyConsumed,
        remaining: usage.remainingEnergy,
        isOverConsumption: usage.isOverConsumption,
        devices: usage.usageEntries.map(entry => ({
          device: entry.deviceName,
          hours: entry.hoursUsed,
          power: entry.powerRating,
          energy: entry.energyConsumed
        }))
      }))
    };

    res.json(reportData);
  } catch (error) {
    console.error('Household report error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/household/usage/:entryId
// @desc    Delete a usage entry from today's record
// @access  Private (Household only)
router.delete('/usage/:entryId', auth, requireHousehold, async (req, res) => {
  try {
    const { entryId } = req.params;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayUsage = await HouseholdUsage.findOne({
      userId: req.user._id,
      date: today
    });

    if (!todayUsage) {
      return res.status(404).json({ message: 'No usage record found for today' });
    }

    // Remove the entry
    todayUsage.usageEntries = todayUsage.usageEntries.filter(
      entry => entry._id.toString() !== entryId
    );

    await todayUsage.save();

    res.json({
      message: 'Usage entry deleted successfully',
      todayUsage: {
        allocated: todayUsage.allocatedEnergy,
        consumed: todayUsage.totalEnergyConsumed,
        remaining: todayUsage.remainingEnergy,
        isOverConsumption: todayUsage.isOverConsumption,
        usageEntries: todayUsage.usageEntries
      }
    });
  } catch (error) {
    console.error('Delete usage entry error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;