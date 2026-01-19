const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Village = require('../models/Village');
const auth = require('../middleware/auth');

const router = express.Router();

// Debug route to check current state
router.get('/debug', async (req, res) => {
  try {
    const users = await User.find({ role: 'admin' }, 'name email villageName isVillageAdmin role userType');
    const villages = await Village.find({}, 'villageName adminId totalHouseholds registeredHouseholds');
    res.json({
      adminUsers: users,
      villages: villages
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// Helper function to check if email is government domain
const isGovernmentEmail = (email) => {
  const governmentDomains = ['@gov.in', '@nic.in', '@gov.org', '@government.in'];
  return governmentDomains.some(domain => email.toLowerCase().endsWith(domain));
};

// @route   POST /api/auth/register
// @desc    Register a new user with role-based validation
// @access  Public
router.post('/register', [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('userType').isIn(['individual', 'community', 'admin', 'household']).withMessage('Invalid user type'),
  body('villageName').optional().trim().isLength({ min: 2 }).withMessage('Village name must be at least 2 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, userType, villageName } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    let role = userType;
    let isVillageAdmin = false;

    // Role-based validation
    if (userType === 'admin' || (userType === 'community' && isGovernmentEmail(email))) {
      // Admin registration
      if (!isGovernmentEmail(email)) {
        return res.status(400).json({ 
          message: 'Only government officials can register as Village Admin. Please use a government email address ending with @gov.in' 
        });
      }

      if (!villageName) {
        return res.status(400).json({ message: 'Village name is required for admin registration' });
      }

      // Check if village already has an admin
      const existingVillage = await Village.findOne({ 
        villageName: { $regex: new RegExp(`^${villageName.trim()}$`, 'i') }
      });
      console.log('Admin registration - checking village:', villageName.trim());
      console.log('Existing village found:', existingVillage);
      
      if (existingVillage) {
        return res.status(400).json({ 
          message: `Village "${villageName}" already has an admin. Only one admin per village is allowed.` 
        });
      }

      role = 'admin';
      isVillageAdmin = true;

    } else if (userType === 'household') {
      // Household registration
      if (!villageName) {
        return res.status(400).json({ message: 'Village name is required for household registration' });
      }

      // Check if village exists and has admin
      const village = await Village.findOne({ 
        villageName: { $regex: new RegExp(`^${villageName.trim()}$`, 'i') }
      });
      console.log('Household registration - checking village:', villageName.trim());
      console.log('Village found:', village);
      
      if (!village) {
        return res.status(400).json({ 
          message: `Village "${villageName}" not found. Please contact your village admin.` 
        });
      }

      // Check if village has reached household limit
      if (village.registeredHouseholds >= village.totalHouseholds) {
        return res.status(400).json({ 
          message: `Village "${villageName}" has reached its maximum household limit (${village.totalHouseholds} households).` 
        });
      }

      role = 'household';
    }

    // Create new user
    const user = new User({
      name,
      email,
      password,
      userType,
      role,
      villageName: villageName ? villageName.trim() : null,
      isVillageAdmin,
      isSetupComplete: role === 'household' // Household users don't need setup
    });

    await user.save();

    // If registering as household, update village data
    if (role === 'household') {
      const village = await Village.findOne({ villageName: villageName.trim() });
      const householdNumber = village.registeredHouseholds + 1;
      
      // Update user with household number and daily allocated energy
      user.householdNumber = householdNumber;
      user.dailyAllocatedEnergy = village.energyPerHousehold;
      await user.save();

      // Update village with new household
      village.householdUsers.push({
        userId: user._id,
        householdNumber: householdNumber
      });
      village.registeredHouseholds += 1;
      await village.save();
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      message: role === 'admin' ? 
        'Village admin registered successfully. Please complete the village setup.' :
        role === 'household' ?
        `Household registration successful. You are household #${user.householdNumber} in ${villageName}.` :
        'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        role: user.role,
        villageName: user.villageName,
        isVillageAdmin: user.isVillageAdmin,
        householdNumber: user.householdNumber,
        dailyAllocatedEnergy: user.dailyAllocatedEnergy,
        isSetupComplete: user.isSetupComplete
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').exists().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        role: user.role,
        villageName: user.villageName,
        isVillageAdmin: user.isVillageAdmin,
        householdNumber: user.householdNumber,
        dailyAllocatedEnergy: user.dailyAllocatedEnergy,
        isSetupComplete: user.isSetupComplete
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        userType: req.user.userType,
        role: req.user.role,
        villageName: req.user.villageName,
        isVillageAdmin: req.user.isVillageAdmin,
        householdNumber: req.user.householdNumber,
        dailyAllocatedEnergy: req.user.dailyAllocatedEnergy,
        isSetupComplete: req.user.isSetupComplete,
        setupData: req.user.setupData,
        location: req.user.location
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
