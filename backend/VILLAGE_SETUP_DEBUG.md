# Village Setup Debugging Guide

## Fixed Issues:
1. ✅ **Allocation Percentage**: Fixed validation range (10-90 instead of 0.1-10)
2. ✅ **Community Device Validation**: Added proper validation for devices
3. ✅ **Error Handling**: Enhanced error messages with detailed information
4. ✅ **Default Values**: Fixed default allocation percentage (70% instead of 1%)

## Testing Steps:

### Step 1: Check Backend Status
```bash
cd backend
npm start
```

### Step 2: Test Admin Authentication
Visit: `http://localhost:3000/api/village/admin-status`
(Must be logged in as admin first)

### Step 3: Test Village Setup with Sample Data
**Method**: POST
**URL**: `http://localhost:3000/api/village/setup`
**Headers**: `Authorization: Bearer YOUR_JWT_TOKEN`
**Body**:
```json
{
  "villageName": "testvillage",
  "totalRenewableEnergy": 50000,
  "totalHouseholds": 20,
  "allocationPercentage": 70,
  "communityDevices": [
    {
      "name": "Street Lights",
      "powerConsumption": 100,
      "hoursPerDay": 12
    },
    {
      "name": "Water Pump", 
      "powerConsumption": 500,
      "hoursPerDay": 4
    }
  ]
}
```

## Common Issues & Solutions:

### Issue 1: "Access denied. Admin privileges required"
**Cause**: User is not registered as admin or missing admin privileges
**Solution**: 
1. Register with government email (@gov.in)
2. Select "Village Admin" as user type
3. Ensure `isVillageAdmin: true` and `role: 'admin'`

### Issue 2: "Village already exists with different admin"
**Cause**: Village name already taken by another admin
**Solution**: Use a different village name

### Issue 3: "Missing required fields"
**Cause**: Form validation failing
**Check**: 
- Village name is not empty
- Total renewable energy > 0
- Total households > 0
- Community devices array exists

### Issue 4: "Device validation failed"
**Cause**: Invalid community device data
**Solution**:
- Each device must have name, powerConsumption, hoursPerDay
- Power consumption must be > 0
- Hours per day must be 1-24

## Debug Commands:

### 1. Check Database State
```bash
cd backend
node -e "
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const admins = await User.find({ role: 'admin' });
  console.log('Admin users:', admins.map(u => ({ name: u.name, email: u.email, villageName: u.villageName, isVillageAdmin: u.isVillageAdmin })));
  process.exit(0);
});
"
```

### 2. Check Village Records
```bash
cd backend
node -e "
const mongoose = require('mongoose');
require('dotenv').config();
const Village = require('./models/Village');
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const villages = await Village.find({});
  console.log('Villages:', villages.map(v => ({ name: v.villageName, admin: v.adminId, households: v.totalHouseholds })));
  process.exit(0);
});
"
```

## If Setup Still Fails:

1. **Check Browser Console**: Look for specific error messages
2. **Check Backend Logs**: Look for detailed error logs in terminal
3. **Test API Directly**: Use Postman/curl to test `/api/village/setup`
4. **Verify Admin Status**: Check `/api/village/admin-status` endpoint
5. **Clear Database**: If testing, clear and recreate admin user

## Next Steps After Successful Setup:
1. ✅ Admin can access village dashboard
2. ✅ Household users can register with village name
3. ✅ Energy calculations work correctly
4. ✅ All role-based features function properly