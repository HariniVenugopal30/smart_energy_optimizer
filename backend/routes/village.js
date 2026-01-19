const express = require('express');
const { body, validationResult } = require('express-validator');
const Village = require('../models/Village');
const User = require('../models/User');
const HouseholdUsage = require('../models/HouseholdUsage');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/village/debug
// @desc    Debug route to list all villages (temporary)
// @access  Public (for debugging)
router.get('/debug', async (req, res) => {
  try {
    const villages = await Village.find({}, 'villageName adminId registeredHouseholds totalHouseholds');
    const users = await User.find({ role: 'admin' }, 'name email villageName isVillageAdmin');
    res.json({
      villages,
      adminUsers: users
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// @route   GET /api/village/admin-status
// @desc    Check current user's admin status
// @access  Private
router.get('/admin-status', auth, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        userType: req.user.userType,
        villageName: req.user.villageName,
        isVillageAdmin: req.user.isVillageAdmin,
        isSetupComplete: req.user.isSetupComplete
      },
      isAdmin: req.user.isVillageAdmin && req.user.role === 'admin',
      canSetupVillage: req.user.isVillageAdmin && req.user.role === 'admin'
    });
  } catch (error) {
    console.error('Admin status check error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Middleware to check if user is village admin
const requireAdmin = async (req, res, next) => {
  try {
    if (!req.user.isVillageAdmin || req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   POST /api/village/setup
// @desc    Setup village by admin
// @access  Private (Admin only)
router.post('/setup', [
  auth,
  requireAdmin,
  body('villageName').trim().isLength({ min: 2 }).withMessage('Village name must be at least 2 characters'),
  body('totalRenewableEnergy').isNumeric({ min: 1 }).withMessage('Total renewable energy must be a positive number'),
  body('totalHouseholds').isInt({ min: 1 }).withMessage('Total households must be at least 1'),
  body('communityDevices').isArray().withMessage('Community devices must be an array'),
  body('allocationPercentage').optional().isFloat({ min: 10, max: 100 }).withMessage('Allocation percentage must be between 10 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { villageName, totalRenewableEnergy, totalHouseholds, communityDevices, allocationPercentage } = req.body;

    console.log('Village setup request:', {
      villageName: villageName?.trim(),
      totalRenewableEnergy,
      totalHouseholds,
      communityDevices,
      allocationPercentage,
      adminId: req.user._id,
      userVillageName: req.user.villageName,
      userRole: req.user.role,
      userIsVillageAdmin: req.user.isVillageAdmin
    });

    // Validate required fields
    if (!villageName || !totalRenewableEnergy || !totalHouseholds) {
      return res.status(400).json({ 
        message: 'Missing required fields',
        missing: {
          villageName: !villageName,
          totalRenewableEnergy: !totalRenewableEnergy,
          totalHouseholds: !totalHouseholds
        }
      });
    }

    // Check if village already exists
    const existingVillage = await Village.findOne({ 
      villageName: { $regex: new RegExp(`^${villageName.trim()}$`, 'i') }
    });
    console.log('Existing village found:', existingVillage);
    
    if (existingVillage && existingVillage.adminId.toString() !== req.user._id.toString()) {
      return res.status(400).json({ message: 'Village already exists with different admin' });
    }

    // Validate community devices
    if (!Array.isArray(communityDevices)) {
      return res.status(400).json({ message: 'Community devices must be an array' });
    }

    const validatedDevices = communityDevices.map((device, index) => {
      if (!device.name || !device.powerConsumption || !device.hoursPerDay) {
        throw new Error(`Device ${index + 1} is missing required fields (name, powerConsumption, hoursPerDay)`);
      }
      
      const powerConsumption = parseFloat(device.powerConsumption);
      const hoursPerDay = parseFloat(device.hoursPerDay);
      
      if (isNaN(powerConsumption) || powerConsumption <= 0) {
        throw new Error(`Device "${device.name}" has invalid power consumption`);
      }
      
      if (isNaN(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) {
        throw new Error(`Device "${device.name}" has invalid hours per day (must be 1-24)`);
      }

      return {
        name: device.name.trim(),
        powerConsumption,
        hoursPerDay
      };
    });

    let village;
    if (existingVillage) {
      // Update existing village
      village = existingVillage;
      village.totalRenewableEnergy = totalRenewableEnergy;
      village.totalHouseholds = totalHouseholds;
      village.communityDevices = validatedDevices;
      village.allocationPercentage = allocationPercentage || 70;
    } else {
      // Create new village
      village = new Village({
        villageName: villageName.trim(),
        adminId: req.user._id,
        totalRenewableEnergy,
        totalHouseholds,
        communityDevices: validatedDevices,
        allocationPercentage: allocationPercentage || 70
      });
    }

    await village.save();

    // Update user setup status and setupData
    req.user.villageName = villageName.trim();
    req.user.isSetupComplete = true;
    
    // Also save the setup data to user for Dashboard compatibility
    req.user.setupData = {
      renewableResource: 'solar', // Default to solar
      totalCapacity: totalRenewableEnergy, // Use totalRenewableEnergy as totalCapacity
      devices: [], // Admin doesn't have individual devices
      villageName: villageName.trim(),
      totalHouseholds,
      dailyEnergyAvailable: totalRenewableEnergy,
      allocationPercentage: Math.min(allocationPercentage || 70, 10), // Limit to user model max
      communityDevices: validatedDevices.map(device => ({
        name: device.name,
        power: device.powerConsumption, // Map powerConsumption to power for consistency
        powerRating: device.powerConsumption, // Keep both for compatibility
        hoursPerDay: device.hoursPerDay,
        count: 1
      }))
    };
    
    await req.user.save();

    // Update all household users with new energy allocation
    await User.updateMany(
      { villageName: villageName.trim(), role: 'household' },
      { dailyAllocatedEnergy: village.energyPerHousehold }
    );

    res.json({
      message: 'Village setup completed successfully',
      village: {
        villageName: village.villageName,
        totalRenewableEnergy: village.totalRenewableEnergy,
        totalHouseholds: village.totalHouseholds,
        communityDevices: village.communityDevices,
        totalCommunityConsumption: village.totalCommunityConsumption,
        energyPerHousehold: village.energyPerHousehold,
        surplusEnergy: village.surplusEnergy,
        registeredHouseholds: village.registeredHouseholds
      }
    });
  } catch (error) {
    console.error('Village setup error:', error);
    console.error('Error stack:', error.stack);
    
    // Send more detailed error information
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: validationErrors,
        details: error.message 
      });
    }
    
    res.status(500).json({ 
      message: 'Server error during village setup',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/village/dashboard
// @desc    Get village dashboard data for admin
// @access  Private (Admin only)
router.get('/dashboard', auth, requireAdmin, async (req, res) => {
  try {
    const village = await Village.findOne({ adminId: req.user._id })
      .populate('householdUsers.userId', 'name email householdNumber dailyAllocatedEnergy');

    if (!village) {
      return res.status(404).json({ message: 'Village not found. Please complete setup first.' });
    }

    // Get today's usage data
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayUsage = await HouseholdUsage.find({
      villageId: village._id,
      date: today
    }).populate('userId', 'name householdNumber');

    // Calculate usage statistics
    const totalHouseholdConsumption = todayUsage.reduce((sum, usage) => sum + usage.totalEnergyConsumed, 0);
    const averageHouseholdConsumption = todayUsage.length > 0 ? totalHouseholdConsumption / todayUsage.length : 0;

    // Prepare pie chart data
    const pieChartData = [
      {
        name: 'Community Devices',
        value: village.totalCommunityConsumption,
        percentage: Math.round((village.totalCommunityConsumption / village.totalRenewableEnergy) * 100)
      },
      {
        name: 'Household Allocation',
        value: village.energyPerHousehold * village.totalHouseholds,
        percentage: Math.round(((village.energyPerHousehold * village.totalHouseholds) / village.totalRenewableEnergy) * 100)
      }
    ];

    if (village.surplusEnergy > 0) {
      pieChartData.push({
        name: 'Surplus Energy',
        value: village.surplusEnergy,
        percentage: Math.round((village.surplusEnergy / village.totalRenewableEnergy) * 100)
      });
    }

    res.json({
      village: {
        villageName: village.villageName,
        totalRenewableEnergy: village.totalRenewableEnergy,
        totalHouseholds: village.totalHouseholds,
        registeredHouseholds: village.registeredHouseholds,
        energyPerHousehold: village.energyPerHousehold,
        surplusEnergy: village.surplusEnergy,
        totalCommunityConsumption: village.totalCommunityConsumption,
        communityDevices: village.communityDevices
      },
      energyDistribution: pieChartData,
      communityDevices: village.communityDevices,
      todayUsage: {
        totalHouseholdConsumption,
        averageHouseholdConsumption,
        householdUsageDetails: todayUsage
      },
      householdUsers: village.householdUsers
    });
  } catch (error) {
    console.error('Village dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/village/report
// @desc    Generate daily allocation report
// @access  Private (Admin only)
router.get('/report', auth, requireAdmin, async (req, res) => {
  try {
    const { date } = req.query;
    const reportDate = date ? new Date(date) : new Date();
    reportDate.setHours(0, 0, 0, 0);

    const village = await Village.findOne({ adminId: req.user._id });
    if (!village) {
      return res.status(404).json({ message: 'Village not found' });
    }

    const usageData = await HouseholdUsage.find({
      villageId: village._id,
      date: reportDate
    }).populate('userId', 'name householdNumber');

    const reportData = {
      date: reportDate.toISOString().split('T')[0],
      villageName: village.villageName,
      totalRenewableEnergy: village.totalRenewableEnergy,
      communityDevices: village.communityDevices.map(device => ({
        name: device.name,
        consumption: device.dailyConsumption,
        unit: 'Wh'
      })),
      totalCommunityConsumption: village.totalCommunityConsumption,
      households: {
        total: village.totalHouseholds,
        registered: village.registeredHouseholds,
        energyPerHousehold: village.energyPerHousehold,
        totalAllocation: village.energyPerHousehold * village.totalHouseholds
      },
      surplusEnergy: village.surplusEnergy,
      actualUsage: usageData.map(usage => ({
        householdNumber: usage.userId.householdNumber,
        householdName: usage.userId.name,
        allocated: usage.allocatedEnergy,
        consumed: usage.totalEnergyConsumed,
        remaining: usage.remainingEnergy,
        devices: usage.usageEntries
      }))
    };

    res.json(reportData);
  } catch (error) {
    console.error('Village report error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;