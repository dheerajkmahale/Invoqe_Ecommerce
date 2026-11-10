const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const { connectDB } = require('../config/db');

dotenv.config();

/**
 * Seed initial administrator account securely from environment variables
 */
const seedAdmin = async () => {
  try {
    await connectDB();

    const adminName = process.env.ADMIN_NAME || 'Invoqe Administrator';
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@invoqe.com').toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@Invoqe2026!';

    // Check if an admin account already exists
    let admin = await User.findOne({ email: adminEmail });

    if (admin) {
      if (admin.role !== 'admin') {
        admin.role = 'admin';
        await admin.save();
        console.log(`[Seed Admin] Existing user ${adminEmail} promoted to administrator.`);
      } else {
        console.log(`[Seed Admin] Administrator account already exists: ${adminEmail}`);
      }
    } else {
      admin = await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        phone: '+91 9876543210',
        address: {
          street: 'Invoqe HQ, Tech Park',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560100',
          country: 'India',
        },
      });

      console.log(`[Seed Admin] Initial administrator successfully created!`);
      console.log(`[Seed Admin] Email: ${admin.email} (Role: ${admin.role})`);
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`[Seed Admin Error]: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();

