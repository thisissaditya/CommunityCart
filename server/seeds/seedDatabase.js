import mongoose from 'mongoose';
import '../config/env.js';
import User from '../models/User.js';
import Store from '../models/Store.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Complaint from '../models/Complaint.js';
import EmergencyContact from '../models/EmergencyContact.js';
import CommunityEvent from '../models/CommunityEvent.js';
import {
  initialStores,
  initialProducts,
  initialOrders,
  initialComplaints,
  initialEmergencyContacts,
  initialCommunityEvents,
} from './seedData.js';
import bcrypt from 'bcryptjs';

const seedDatabase = async () => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/communitycart';
    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB connected successfully!');

    await Promise.all([
      User.deleteMany(),
      Store.deleteMany(),
      Product.deleteMany(),
      Order.deleteMany(),
      Complaint.deleteMany(),
      EmergencyContact.deleteMany(),
      CommunityEvent.deleteMany(),
    ]);
    console.log('🧹 Cleared existing collections');

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    await User.insertMany([
      {
        name: 'Aditya Rakesh',
        email: 'aditya@example.com',
        password: hashedPassword,
        role: 'citizen',
        phone: '9876543210',
        village: 'Rampur Panchayat',
      },
      {
        name: 'Ramesh Sharma (Mess Owner)',
        email: 'ramesh@sharmadhaba.com',
        password: hashedPassword,
        role: 'vendor',
        phone: '9871122334',
        village: 'Rampur Panchayat',
        storeName: 'Sharma Ji Ka Mess & Dhaba',
        storeCategory: 'food',
      },
      {
        name: 'Aditya Raj',
        email: 'aditya.raj@apnadhaba.com',
        password: hashedPassword,
        role: 'vendor',
        phone: '9876511223',
        village: 'Rampur Panchayat',
        storeName: 'Apna Dhaba & Tandoor Corner',
        storeCategory: 'food',
      },
      {
        name: 'Dr. Alok Verma (Chemist)',
        email: 'alok@janaushadhi.org',
        password: hashedPassword,
        role: 'vendor',
        phone: '9833344556',
        village: 'Rampur Panchayat',
        storeName: 'Jan Aushadhi & Gramin Medical Store',
        storeCategory: 'pharmacy',
      },
      {
        name: 'Mukhiya Ji (Sarpanch)',
        email: 'admin@rampurpanchayat.gov.in',
        password: hashedPassword,
        role: 'admin',
        approvalStatus: 'approved',
        isSarpanch: true,
        phone: '9412356789',
        village: 'Rampur Panchayat',
      },
    ]);
    console.log('👤 Created demo users (with store assignments)');

    const storeIdMap = {};
    for (const store of initialStores) {
      const { id, ...storeData } = store;
      const newStore = await Store.create(storeData);
      storeIdMap[id] = newStore._id;
    }

    const mappedProducts = initialProducts.map((product) => {
      const { id, storeId, ...productData } = product;
      return {
        ...productData,
        storeId: storeIdMap[storeId] || null,
      };
    });
    await Product.insertMany(mappedProducts);

    const mappedOrders = initialOrders.map((order) => {
      const { id, storeId, ...orderData } = order;
      return {
        ...orderData,
        storeId: storeIdMap[storeId] ? String(storeIdMap[storeId]) : storeId,
      };
    });
    await Order.insertMany(mappedOrders);

    const complaintsWithoutId = initialComplaints.map(({ id, ...rest }) => rest);
    await Complaint.insertMany(complaintsWithoutId);

    const contactsWithoutId = initialEmergencyContacts.map(({ id, ...rest }) => rest);
    await EmergencyContact.insertMany(contactsWithoutId);

    const eventsWithoutId = initialCommunityEvents.map(({ id, ...rest }) => rest);
    await CommunityEvent.insertMany(eventsWithoutId);

    console.log('🌱 Seeded Stores, Products, Orders, Complaints, Emergency Contacts, and Events');
    console.log('🎉 Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
