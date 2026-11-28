# CommunityCart — Project Implementation Plan & Technical Architecture 🌾🛒

> **Course**: EPICS Project (Fall Semester 2026)  
> **Repository**: [https://github.com/thisissaditya/CommunityCart.git](https://github.com/thisissaditya/CommunityCart.git)  
> **Status**: **Phase 3 Complete (60% Milestone)** | Ready for Free OTP & Phase 4  
> **Target Audience**: Project Collaborator, Evaluators & Technical Reviewers  

---

## 📑 Table of Contents
1. [Executive Summary & Project Scope](#1-executive-summary--project-scope)
2. [Monorepo Architecture & Resilient Dual-Mode Database](#2-monorepo-architecture--resilient-dual-mode-database)
3. [Current Milestone Review (Phases 1, 2, and 3 — 60% Completion)](#3-current-milestone-review-phases-1-2-and-3--60-completion)
4. [Free OTP Verification Architecture & Step-by-Step Blueprint](#4-free-otp-verification-architecture--step-by-step-blueprint)
   - 4.1 [The Real-World Challenge: Indian SMS & TRAI DLT](#41-the-real-world-challenge-indian-sms--trai-dlt)
   - 4.2 [The Zero-Cost Multi-Channel Architecture](#42-the-zero-cost-multi-channel-architecture)
   - 4.3 [Channel A: 100% Free Email OTP via Nodemailer & Gmail](#43-channel-a-100-free-email-otp-via-nodemailer--gmail)
   - 4.4 [Channel B: Free Mobile Phone SMS (Firebase, Twilio & Rural Simulator)](#44-channel-b-free-mobile-phone-sms-firebase-twilio--rural-simulator)
   - 4.5 [Database Schema (`OtpToken.js` with 5-Minute TTL Index)](#45-database-schema-otptokenjs-with-5-minute-ttl-index)
   - 4.6 [Backend Endpoints & Controller Implementation](#46-backend-endpoints--controller-implementation)
   - 4.7 [Frontend UI Component: 6-Box Auto-Advancing OTP Input](#47-frontend-ui-component-6-box-auto-advancing-otp-input)
   - 4.8 [Collaborator Step-by-Step Setup Guide](#48-collaborator-step-by-step-setup-guide)
5. [Upcoming Roadmap (Phase 4 & Phase 5)](#5-upcoming-roadmap-phase-4--phase-5)
6. [Collaborator Quickstart & Local Execution](#6-collaborator-quickstart--local-execution)

---

## 1. Executive Summary & Project Scope

Rural and semi-urban communities across India face significant friction in accessing essential commerce, healthcare, and transparent civic administration. Local village shopkeepers (kirana store owners, dhaba mess cooks, rural pharmacists) are excluded from modern online aggregation platforms due to excessive commission fees and complex interfaces. At the same time, village residents face immense delays in resolving civic infrastructure breakdowns (such as ruptured water pipelines, burnt electrical transformers, or road potholes) due to manual, unaccountable paper grievance mechanisms.

**CommunityCart** is a unified digital ecosystem built specifically to solve these challenges with high accessibility, zero downtime, and robust mobile-first interfaces.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   COMMUNITYCART CORE CAPABILITIES                      │
├──────────────────┬──────────────────┬──────────────────┬───────────────┤
│ 🍲 Gramin Food   │ 🥦 Village Kirana│ 💊 Jan Aushadhi  │ 📢 Panchayat  │
│    & Desi Dhaba  │    & Produce     │    & Pharmacy    │    Samadhan   │
├──────────────────┼──────────────────┼──────────────────┼───────────────┤
│ 🩺 Health Camps  │ 🚨 24/7 SOS      │ 📊 Shop & Admin  │ 📱 Rural SMS  │
│    & Blood Drives│    Hotline       │    Management    │    Alerts     │
└──────────────────┴──────────────────┴──────────────────┴───────────────┘
```

---

## 2. Monorepo Architecture & Resilient Dual-Mode Database

CommunityCart is organized as a clean MERN monorepo:

```
CommunityCart/
├── client/                     # React 18 + Vite Frontend Application
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/          # AuthModal, Multi-role switcher, Profile card
│   │   │   ├── common/        # SmsNotificationToast, Status badges
│   │   │   ├── complaints/    # Panchayat Samadhan Desk & ExpandableTicketCard
│   │   │   ├── dashboard/     # ManagementDashboard, Active Orders Pipeline
│   │   │   ├── emergency/     # 24/7 SOS Hotline modal & Quick dialing
│   │   │   ├── events/        # Community Outreach, Health Camps & Blood Drives
│   │   │   ├── layout/        # Navbar with Village Selector, Footer
│   │   │   ├── marketplace/   # HeroSection with Live Search, CartDrawer, Cards
│   │   │   └── orders/        # OrdersView with 5-Stage Live Tracking Stepper
│   │   ├── context/           # AppContext.jsx (Cart, User, Orders, Offline state)
│   │   ├── services/          # api.js (Axios/fetch client with backend endpoints)
│   │   └── styles/            # design-tokens.css, global.css (Tailwind CSS v3)
│   ├── package.json
│   └── vite.config.js
├── server/                     # Node.js + Express.js REST API
│   ├── config/                # db.js (MongoDB Atlas connection), cloudinary.js
│   ├── controllers/           # authController, orderController, storeController...
│   ├── models/                # Mongoose Models: User, Store, Product, Order...
│   ├── routes/                # Express API Route definitions (/api/...)
│   ├── seeds/                 # seedData.js, seedDatabase.js
│   ├── .env                   # Port, MongoDB URI, Cloudinary, JWT secrets
│   └── server.js              # Express Entrypoint & Middleware Pipeline
├── package.json               # Root monorepo orchestrator (npm run dev)
├── README.md                  # Main project documentation & completion tracker
├── STATUS_REPORT.md           # Concise sprint status report
└── IMPLEMENTATION_PLAN.md     # This comprehensive implementation guide
```

### 🛡️ The Resilient Dual-Mode Engine Architecture
A signature architectural innovation of CommunityCart is its **Zero-Downtime Dual-Mode Engine**:
- **Production Cloud Mode**: When connected to MongoDB Atlas, controllers perform full Mongoose queries, persist state, and execute relational population.
- **Resilient In-Memory Fallback**: If the server runs in an isolated network sandbox, an offline classroom, or if Atlas credentials fail, controllers seamlessly fall back to an in-memory seed cache (`storesCache`, `productsCache`, `ordersCache`, `complaintsCache`, `demoUsers`). 
- **Result**: Zero crash failovers, zero broken pages, and 100% demo uptime on localhost.

---

## 3. Current Milestone Review (Phases 1, 2, and 3 — 60% Completion)

### 🏗️ Phase 1: Foundation & Core Design (10%)
- **Custom Design Tokens**: Agricultural and rural motifs: Saffron Orange (`#EA580C`), Verdant Emerald (`#059669`), and Deep Slate (`#0F172A`).
- **Universal Navigation**: Sticky header with multi-village selector (*Rampur Panchayat*, *Bhopalpur*, *Shivgarh*), 24/7 SOS alert strip, and role indicator.
- **Marketplace Hub**: Swiggy-inspired service categories, store cards, and product listings with INR pricing.
- **Cart & COD Drawer**: Full bill breakdown, village landmark delivery field, Cash-on-Delivery / UPI toggle, and order submission.
- **Multi-Role Authentication**: Switching between **Citizen**, **Shop Owner / Vendor**, and **Panchayat Admin**.

### ☁️ Phase 2: Cloud, Media & Persistence (30%)
- **MongoDB Atlas Synchronization**: Full cloud Mongoose models with auto-mapping for seamless ID translation.
- **Cloudinary Prescription Upload**: Secure file upload backend endpoints with `multer` and `multer-storage-cloudinary`, featuring an animated drag-and-drop UI with strict checkout prescription validation for pharmacy orders.
- **LocalStorage Persistence**: React Context automatically retains cart contents and active session data across page reloads.

### 🚚 Phase 3: Operations, Logistics & Dhaba Data (60% — Current Status)
- **Authentic Indian Dhaba & Local Eatery Dataset**:
  - *Sharma Ji Ka Mess & Dhaba*: Pure Desi Ghee Vaishno Meals, Dal Makhani, Paneer Thalis.
  - *Apna Dhaba & Tandoor Corner*: Highway Tandoor Specials, Tandoori Rotis, Paneer Butter Masala.
  - *Chaudhary Sweets & Chaat Bhandar*: Halwai Breakfast, Desi Ghee Jalebis, Khasta Samosas, Kulhad Chai.
  - *Royal Rajputana Dhaba*: Traditional Dal Baati Churma, Missi Roti, Buttermilk.
  - *Gupta Kirana & Provisions*: Stone-ground Chakki Atta, Pure Mustard Oil, Basmati Rice.
  - *Kishan Organic Farm Fresh*: Morning-plucked organic greens, seasonal farm vegetables.
  - *Jan Aushadhi Medical Store*: Generic subsidized pharmaceuticals, first-aid, ORS.
- **Full Order Lifecycle & Live Tracking Stepper**:
  - End-to-end Mongoose `Order` model with status history and simulated SMS timestamps.
  - **"My Orders & Deliveries"** interface featuring an animated 5-step progress stepper:
    $$\text{Order Placed} \longrightarrow \text{Accepted} \longrightarrow \text{Cooking / Packing} \longrightarrow \text{Out for Delivery} \longrightarrow \text{Delivered}$$
  - Interactive simulator allows evaluators to step through order statuses in real-time.
- **Vendor Active Orders Pipeline**: Kanban-style operational dashboard in `ManagementDashboard.jsx` for vendors to accept orders, cook/pack, and dispatch riders.
- **Dhaba Menu Bulk Importer**: 1-click regional menu presets (*Dhaba Curries*, *Tandoor Breads*, *Halwai Sweets*, *Village Kirana*) + CSV spreadsheet importer.
- **Simulated Rural SMS Gateway (`SmsNotificationToast.jsx`)**: Emulates real-time cellular alerts over BSNL/Jio rural networks upon order placement, rider dispatch, delivery, and grievance status updates.
- **Panchayat Samadhan Desk (ग्राम समाधान मंच) & Expandable Ticket Cards**:
  - Integrated Framer Motion `motion.div layout` with `ExpandableTicketCard.jsx`.
  - **Compact View**: Ticket ID, category, status pill, title, affected families count, location, and date.
  - **Animated Expanded View**: Incident Audit Report, 4-stage resolution pipeline audit (`Logged` ➔ `Review` ➔ `Inspection` ➔ `Completed`), lineman audio voice note player, geotagged GPS proof photos, and direct officer escalation hotlines.
- **Smart Debounced Search Suggestions**: Integrated `/api/stores/search/suggestions` backend endpoint and auto-suggest dropdown for rapid dish, grocery, and store discovery.

---

## 4. Free OTP Verification Architecture & Step-by-Step Blueprint

This section provides the complete technical explanation and implementation blueprint for setting up **100% Free OTP Verification** for both mobile numbers and email addresses on localhost.

### 4.1 The Real-World Challenge: Indian SMS & TRAI DLT
In commercial production in India, sending transactional SMS to mobile numbers requires:
1. **TRAI DLT Registration**: Regulatory compliance via telecom portals (Vilpower, PingConnect, Airtel DLT) requiring a registered commercial company entity (Entity ID).
2. **Template Whitelisting**: Every single SMS string (e.g., `"Your OTP for CommunityCart is 123456"`) must be approved in advance.
3. **Paid Gateways**: Gateways like Twilio, Fast2SMS, MSG91, or AWS SNS charge ₹0.15 to ₹0.30 per SMS in India and block unapproved template traffic.

For student projects, academic evaluations, hackathons, and localhost testing, paying fees and undergoing government DLT registration is unnecessary. We can achieve a production-grade verification experience at **₹0 cost**.

---

### 4.2 The Zero-Cost Multi-Channel Architecture

We implement a dual-verification strategy:

```
                            ┌────────────────────────────────────────────────────────┐
                            │                 Citizen / Vendor Auth                  │
                            │             (Enter Email or Phone Number)              │
                            └───────────────────────────┬────────────────────────────┘
                                                        │
                                   Is identifier an Email or Phone?
                                                        │
                           ┌────────────────────────────┴───────────────────────────┐
                           ▼                                                        ▼
                 [ EMAIL ADDRESS ]                                         [ MOBILE NUMBER ]
                           │                                                        │
          ┌────────────────┴───────────────┐                       ┌────────────────┴───────────────┐
          │  Nodemailer + Gmail App Pass   │                       │  Three Free Options:           │
          │  • 100% Free                   │                       │  1. Rural SMS Toast Simulator  │
          │  • 500 emails/day              │                       │     (Zero network dependency)  │
          │  • Real inbox delivery         │                       │  2. Firebase Phone Auth Free   │
          │  • Beautiful HTML template     │                       │     (10 SMS/day + Test numbers)│
          └────────────────┬───────────────┘                       │  3. Twilio Trial ($15 credit)  │
                           │                                       └────────────────┬───────────────┘
                           ▼                                                        ▼
                    Secure 6-Digit OTP Generated & Encrypted in MongoDB (5-Min TTL Index)
                                                        │
                                                        ▼
                                ┌────────────────────────────────────────┐
                                │   Client Enters 6-Digit Code in Modal  │
                                │      (Auto-advancing input boxes)      │
                                └───────────────────────┬────────────────┘
                                                        │
                                                        ▼
                                       POST /api/auth/verify-otp
                                 (Validates bcrypt hash & expiration)
                                                        │
                                                        ▼
                                  Account Marked `isVerified: true`
                                     JWT Issued ➔ Session Logged In
```

---

### 4.3 Channel A: 100% Free Email OTP via Nodemailer & Gmail

#### How It Works:
Google provides free SMTP access (`smtp.gmail.com`) for all standard Gmail accounts. By creating a 16-character **Google App Password**, your backend server can securely send real emails without revealing your primary Gmail password and without paying for SendGrid or AWS SES.

- **Cost**: ₹0 / Free.
- **Limit**: Up to 500 emails per 24-hour period (far more than needed for development and testing).
- **Deliverability**: Delivered straight to primary inboxes with zero spam flagging.

#### Implementation in Node.js:

1. **Install Nodemailer in `server/`**:
   ```bash
   cd server
   npm install nodemailer
   ```

2. **Generate Gmail App Password**:
   - Go to [Google Account Security](https://myaccount.google.com/security).
   - Ensure **2-Step Verification** is turned ON.
   - Search for **"App Passwords"** (or visit `https://myaccount.google.com/apppasswords`).
   - Create an app named `"CommunityCart Dev"`.
   - Copy the 16-letter password (e.g., `abcd efgh ijkl mnop`).

3. **Add to `server/.env`**:
   ```env
   EMAIL_SERVICE=gmail
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=abcdefghijklmnop
   ```

4. **Nodemailer Transporter Service (`server/services/emailService.js`)**:
   ```javascript
   import nodemailer from 'nodemailer';

   const transporter = nodemailer.createTransport({
     service: 'gmail',
     auth: {
       user: process.env.EMAIL_USER,
       pass: process.env.EMAIL_PASS,
     },
   });

   export const sendOtpEmail = async (recipientEmail, otpCode, recipientName = 'Citizen') => {
     // If credentials aren't configured yet, log to console gracefully
     if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
       console.log(`\x1b[33m[DEV EMAIL SIMULATOR]\x1b[0m OTP for ${recipientEmail}: ${otpCode}`);
       return { success: true, simulated: true };
     }

     const mailOptions = {
       from: `"CommunityCart Gramin Desk" <${process.env.EMAIL_USER}>`,
       to: recipientEmail,
       subject: `🔐 ${otpCode} is your CommunityCart Verification Code`,
       html: `
         <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
           <div style="text-align: center; margin-bottom: 20px;">
             <h2 style="color: #ea580c; margin: 0; font-size: 24px;">CommunityCart 🌾🛒</h2>
             <p style="color: #64748b; font-size: 13px; margin-top: 4px;">Panchayat & Rural Commerce Portal</p>
           </div>
           <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #f1f5f9;">
             <p style="font-size: 14px; color: #334155; margin-bottom: 12px;">Namaste <strong>${recipientName}</strong>,</p>
             <p style="font-size: 13px; color: #64748b; margin-bottom: 16px;">Use the one-time verification code below to complete your registration or login:</p>
             <div style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #ea580c; background: #fff; padding: 12px 24px; display: inline-block; border-radius: 8px; border: 1px dashed #cbd5e1;">
               ${otpCode}
             </div>
             <p style="font-size: 11px; color: #94a3b8; margin-top: 14px;">This code will expire in <strong>5 minutes</strong>. Do not share it with anyone.</p>
           </div>
           <div style="text-align: center; margin-top: 20px; font-size: 11px; color: #94a3b8;">
             Empowering Village Commerce & Civic Governance • EPICS Project 2026
           </div>
         </div>
       `,
     };

     return await transporter.sendMail(mailOptions);
   };
   ```

---

### 4.4 Channel B: Free Mobile Phone SMS (Firebase, Twilio & Rural Simulator)

For verifying mobile phone numbers without paying telecom fees, we support three seamless approaches:

#### Approach 1: The Localhost Rural SMS Simulator (Recommended & Zero Setup)
- **Concept**: Fits the rural theme perfectly. When a citizen registers with a mobile number (e.g., `+91 98765 43210`), the server logs the SMS dispatch to the terminal, and the client displays an authentic mobile alert using `SmsNotificationToast.jsx`:
  > **[BSNL / Jio Rural Cell Alert]**  
  > *"OTP 849201 for CommunityCart login. Valid for 5 mins."*  
  > `[Copy OTP & Auto-fill]`
- **Why this is unbeatable for student grading & academic demos**:
  - Requires zero internet connection to third-party SMS APIs.
  - Zero risk of failed SMS delivery due to carrier network drops or DLT filtering.
  - Evaluators can test any phone number they wish and immediately see and enter the code.

#### Approach 2: Firebase Phone Authentication (Google Free Tier)
- **Concept**: Firebase Auth includes a phone provider that sends real SMS to phones.
- **Free Quota**: 10 free SMS verifications per day on the free Spark plan.
- **Unlimited Test Phone Numbers**: Firebase allows adding up to 10 permanent test phone numbers in the console (e.g., `+91 99999 88888` with fixed code `123456`) that cost ₹0, send 0 SMS, and verify instantly every time.
- **Setup**:
  1. Create a free project in [Firebase Console](https://console.firebase.google.com/).
  2. Enable **Authentication** ➔ **Sign-in method** ➔ **Phone**.
  3. Add test phone numbers with pre-assigned OTPs.

#### Approach 3: Twilio Free Trial
- **Free Credit**: Twilio offers ~$15 in trial credits upon email registration.
- **Limitation**: Can only send SMS to developer-verified phone numbers. Perfect for the two teammates collaborating on the project.

---

### 4.5 Database Schema (`OtpToken.js` with 5-Minute TTL Index)

To prevent replay attacks and ensure security, we store a hashed representation of the OTP in MongoDB with a native Time-To-Live (TTL) index that automatically deletes expired records after 300 seconds (5 minutes).

Create `server/models/OtpToken.js`:

```javascript
import mongoose from 'mongoose';

const otpTokenSchema = new mongoose.Schema(
  {
    identifier: {
      type: String, // email or normalized phone (+91...)
      required: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      max: 3, // Rate limit: maximum 3 incorrect attempts before lockout
    },
    channel: {
      type: String,
      enum: ['email', 'sms'],
      default: 'email',
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 300, // MongoDB TTL index: automatically deletes document after 5 minutes!
    },
  },
  { timestamps: true }
);

const OtpToken = mongoose.model('OtpToken', otpTokenSchema);
export default OtpToken;
```

---

### 4.6 Backend Endpoints & Controller Implementation

Add two dedicated endpoints to `server/routes/authRoutes.js`:
- `POST /api/auth/send-otp`
- `POST /api/auth/verify-otp`

#### Implementation in `server/controllers/authController.js`:

```javascript
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import OtpToken from '../models/OtpToken.js';
import User from '../models/User.js';
import { sendOtpEmail } from '../services/emailService.js';
import { getDBStatus } from '../config/db.js';

// In-memory fallback OTP storage for offline/sandbox mode
const inMemoryOtpStore = new Map();

/**
 * 1. Generate & Send 6-Digit OTP
 */
export const sendOtp = async (req, res) => {
  try {
    const { identifier, name } = req.body; // email or 10-digit phone number

    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Please provide an email or phone number' });
    }

    const cleanIdentifier = identifier.trim().toLowerCase();
    const isEmail = cleanIdentifier.includes('@');

    // Generate secure 6-digit numeric OTP (e.g. 583921)
    const rawOtp = crypto.randomInt(100000, 999999).toString();
    const salt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(rawOtp, salt);

    if (getDBStatus()) {
      // Clear any prior active OTPs for this user
      await OtpToken.deleteMany({ identifier: cleanIdentifier });

      // Save new OTP with 5-minute TTL
      await OtpToken.create({
        identifier: cleanIdentifier,
        otpHash,
        channel: isEmail ? 'email' : 'sms',
      });
    } else {
      // In-memory fallback
      inMemoryOtpStore.set(cleanIdentifier, {
        rawOtp, // for instant localhost testing
        otpHash,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0,
      });
    }

    // Dispatch OTP via appropriate channel
    if (isEmail) {
      await sendOtpEmail(cleanIdentifier, rawOtp, name || 'Citizen');
    } else {
      // Log for terminal inspection and return simulated metadata
      console.log(`\x1b[32m[RURAL SMS DISPATCH]\x1b[0m Mobile: ${cleanIdentifier} | OTP: \x1b[1m${rawOtp}\x1b[0m`);
    }

    return res.status(200).json({
      success: true,
      message: `Verification code sent to ${isEmail ? cleanIdentifier : 'mobile phone ending in ' + cleanIdentifier.slice(-4)}`,
      channel: isEmail ? 'email' : 'sms',
      // In development mode, echo the raw code so localhost evaluators can test immediately without setting up SMTP
      devOtp: process.env.NODE_ENV !== 'production' ? rawOtp : undefined,
    });
  } catch (error) {
    console.error('Error in sendOtp:', error);
    return res.status(500).json({ success: false, message: 'Failed to send OTP. Please try again.' });
  }
};

/**
 * 2. Verify 6-Digit OTP & Issue JWT Session
 */
export const verifyOtp = async (req, res) => {
  try {
    const { identifier, otp, role = 'citizen', name, village, storeName, storeCategory } = req.body;

    if (!identifier || !otp) {
      return res.status(400).json({ success: false, message: 'Identifier and OTP code are required' });
    }

    const cleanIdentifier = identifier.trim().toLowerCase();
    let isMatched = false;

    if (getDBStatus()) {
      const record = await OtpToken.findOne({ identifier: cleanIdentifier });
      if (!record) {
        return res.status(400).json({ success: false, message: 'OTP has expired or was not requested. Please resend.' });
      }

      if (record.attempts >= 3) {
        await OtpToken.deleteOne({ _id: record._id });
        return res.status(429).json({ success: false, message: 'Too many incorrect attempts. Please request a new OTP.' });
      }

      isMatched = await bcrypt.compare(otp.trim(), record.otpHash);
      if (!isMatched) {
        record.attempts += 1;
        await record.save();
        return res.status(400).json({ success: false, message: `Incorrect OTP. ${3 - record.attempts} attempts remaining.` });
      }

      // Successful verification: delete OTP record
      await OtpToken.deleteOne({ _id: record._id });

      // Find or create verified user
      let user = await User.findOne({ 
        $or: [{ email: cleanIdentifier }, { phone: cleanIdentifier }] 
      });

      if (!user) {
        user = await User.create({
          name: name || cleanIdentifier.split('@')[0],
          email: cleanIdentifier.includes('@') ? cleanIdentifier : `${cleanIdentifier}@ruralphone.communitycart.in`,
          phone: cleanIdentifier.includes('@') ? '9876543210' : cleanIdentifier,
          role,
          village: village || 'Rampur Panchayat',
          storeName: storeName || null,
          storeCategory: storeCategory || null,
          isVerified: true,
        });
      } else {
        user.isVerified = true;
        await user.save();
      }

      const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });

      return res.status(200).json({
        success: true,
        message: 'Mobile/Email verified successfully!',
        token,
        user,
      });
    }

    // In-Memory Fallback Verification
    const memRecord = inMemoryOtpStore.get(cleanIdentifier);
    if (!memRecord || Date.now() > memRecord.expiresAt) {
      return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new code.' });
    }

    isMatched = (otp.trim() === memRecord.rawOtp) || (await bcrypt.compare(otp.trim(), memRecord.otpHash));
    if (!isMatched) {
      return res.status(400).json({ success: false, message: 'Invalid OTP code.' });
    }

    inMemoryOtpStore.delete(cleanIdentifier);

    const verifiedUser = {
      id: `user-${Date.now()}`,
      name: name || cleanIdentifier.split('@')[0],
      email: cleanIdentifier.includes('@') ? cleanIdentifier : `${cleanIdentifier}@phone.local`,
      phone: cleanIdentifier.includes('@') ? '9876543210' : cleanIdentifier,
      role,
      village: village || 'Rampur Panchayat',
      storeName: storeName || null,
      isVerified: true,
    };

    const token = jwt.sign({ id: verifiedUser.id, role: verifiedUser.role, name: verifiedUser.name }, JWT_SECRET, { expiresIn: '7d' });

    return res.status(200).json({
      success: true,
      message: 'Verified successfully (In-Memory Sandbox Mode)',
      token,
      user: verifiedUser,
    });
  } catch (error) {
    console.error('Error in verifyOtp:', error);
    return res.status(500).json({ success: false, message: 'Server error verifying OTP' });
  }
};
```

---

### 4.7 Frontend UI Component: 6-Box Auto-Advancing OTP Input

In modern consumer apps, users expect 6 discrete digit boxes with auto-focus advancing, backspace deletion, paste parsing, and a 60-second cooldown timer for resending.

Create `client/src/components/auth/OtpInput.jsx`:

```jsx
import React, { useRef, useState, useEffect } from 'react';

export default function OtpInput({ length = 6, onComplete, isSubmitting }) {
  const [digits, setDigits] = useState(new Array(length).fill(''));
  const inputRefs = useRef([]);

  useEffect(() => {
    // Auto-focus first input on mount
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const handleChange = (e, index) => {
    const val = e.target.value.replace(/[^0-9]/g, '');
    if (!val) return;

    const newDigits = [...digits];
    // Handle paste of full 6-digit code
    if (val.length > 1) {
      const pasted = val.slice(0, length).split('');
      pasted.forEach((ch, idx) => {
        newDigits[idx] = ch;
        if (inputRefs.current[idx]) inputRefs.current[idx].value = ch;
      });
      setDigits(newDigits);
      if (newDigits.every((d) => d !== '')) {
        onComplete(newDigits.join(''));
      }
      return;
    }

    newDigits[index] = val.slice(-1);
    setDigits(newDigits);

    // Auto-advance to next box
    if (index < length - 1 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1].focus();
    }

    if (newDigits.every((d) => d !== '')) {
      onComplete(newDigits.join(''));
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0 && inputRefs.current[index - 1]) {
        inputRefs.current[index - 1].focus();
      }
      const newDigits = [...digits];
      newDigits[index] = '';
      setDigits(newDigits);
    }
  };

  return (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '20px 0' }}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => (inputRefs.current[i] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={(e) => handleChange(e, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          disabled={isSubmitting}
          style={{
            width: '46px',
            height: '52px',
            textAlign: 'center',
            fontSize: '22px',
            fontWeight: '700',
            color: '#0f172a',
            background: '#ffffff',
            border: digit ? '2px solid #ea580c' : '1.5px solid #cbd5e1',
            borderRadius: '10px',
            boxShadow: digit ? '0 0 0 3px rgba(234, 88, 12, 0.15)' : 'none',
            outline: 'none',
            transition: 'all 0.2s ease',
          }}
        />
      ))}
    </div>
  );
}
```

---

### 4.8 Collaborator Step-by-Step Setup Guide

Share this section with your collaborator friend so they can test both verification modes on their machine:

#### Step 1: Clone & Install
```bash
git clone https://github.com/thisissaditya/CommunityCart.git
cd CommunityCart
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..
```

#### Step 2: Configure Environment Variables
In `server/.env`, keep your existing MongoDB URI or leave it blank to test the in-memory fallback.  
To test **real email sending**, add your Gmail credentials:
```env
PORT=5000
JWT_SECRET=communitycart_secret_key
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=your_16_char_app_password
```

#### Step 3: Run the Application
```bash
# Start both server and client concurrently
npm run dev
```

#### Step 4: Testing the Verification Flow
1. Open `http://localhost:3000` in your browser.
2. Click **"Sign In / Register"** in the top navigation bar.
3. Switch to **"Register"** or **"Sign In"**.
4. Enter your email (e.g., `friend@gmail.com`) or mobile number (`9876543210`).
5. **If testing with Email**: Check your real Gmail inbox for the branded 6-digit code!
6. **If testing with Phone**: Check the simulated `SmsNotificationToast` in the bottom-right corner or the server terminal log (`[RURAL SMS DISPATCH]`).
7. Enter the 6 digits in the modal ➔ Account is verified and session begins!

---

## 5. Upcoming Roadmap (Phase 4 & Phase 5)

```
┌────────────────────────────────────────────────────────────────────────┐
│                      PROJECT DEVELOPMENT ROADMAP                       │
├────────────────────────────────────────────────────────────────────────┤
│  [x] Phase 1 (10%): Monorepo Skeleton, Design Tokens, Marketplace Hub  │
│  [x] Phase 2 (30%): MongoDB Atlas Sync, Cloudinary Prescription Upload │
│  [x] Phase 3 (60%): Dhaba Menus, Order Pipeline, Framer Grievances    │
│  [ ] Phase 4 (80%): Bilingual Hindi/English, Grievance Photos, Charts  │
│  [ ] Phase 5 (100%): Offline PWA Sync, 2G Optimization, Final Defense  │
└────────────────────────────────────────────────────────────────────────┘
```

### 🎯 Phase 4 Deliverables (80% Milestone):
1. **Bilingual Hindi / English UI Switcher (हिन्दी / English)**:
   - Dictionary-based language pack for rural citizens who cannot read English menus or legal grievance terms.
2. **Civic Grievance Photo & Video Proof Upload**:
   - Allowing villagers to snap and attach real photos of broken pipelines or burst transformers via Cloudinary.
3. **Panchayat Public Analytics Dashboard**:
   - Interactive Recharts/Chart.js graphs tracking resolution rate times, grievance categories, and grain availability across wards.

---

## 6. Collaborator Quickstart & Local Execution

| Command | Action |
| :--- | :--- |
| `npm run dev` | Runs both React client (`localhost:3000`) and Express server (`localhost:5000`) concurrently. |
| `npm run client` | Runs only the Vite React frontend. |
| `npm run server` | Runs only the Node.js Express backend. |
| `npm run seed` | Re-seeds the MongoDB database with all 7 authentic dhabas, 27+ products, and demo complaints. |

*Built with passion for rural empowerment and academic excellence — Fall Semester 2026.*
