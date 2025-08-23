# Mobile Solutions - React Native App

A React Native mobile application for the Mobile Solutions payment system with wallet functionality, QR code scanning, and transaction management.

## Features

### Customer Features
- 🔐 **Authentication** - Login, Signup, Forgot Password
- 💰 **Wallet Management** - View balance, make payments
- 📱 **QR Code Scanning** - Scan shop QR codes for payments
- 📊 **Transaction History** - View all payment and cashback transactions
- 🎁 **Cashback System** - Automatic cashback on eligible payments

### Admin Features
- 👥 **User Management** - View all customers
- 💳 **Fund Management** - Add/Remove funds from customer wallets
- 📈 **Transaction Monitoring** - View customer transaction histories
- 🏪 **Shop QR Code** - Generate and manage shop payment QR codes

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)

### Installation

1. **Clone and setup the project:**
   ```bash
   cd MobileSolutionsApp
   npm install
   ```

2. **Configure Supabase:**
   - Update `src/lib/supabase.ts` with your Supabase URL and anon key
   - Replace `YOUR_SUPABASE_URL` and `YOUR_SUPABASE_ANON_KEY` with actual values

3. **Start the development server:**
   ```bash
   npm start
   ```

4. **Run on device/simulator:**
   - For Android: Press `a` in the terminal or scan QR code with Expo Go app
   - For iOS: Press `i` in the terminal or scan QR code with Expo Go app

### Building for Production

1. **Build for Android:**
   ```bash
   expo build:android
   ```

2. **Build for iOS:**
   ```bash
   expo build:ios
   ```

## Project Structure

```
MobileSolutionsApp/
├── src/
│   ├── components/
│   │   ├── auth/           # Authentication screens
│   │   ├── customer/       # Customer dashboard and features
│   │   ├── admin/          # Admin dashboard and features
│   │   └── common/         # Shared components
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Supabase configuration
│   └── types/              # TypeScript type definitions
├── App.tsx                 # Main app component
└── app.json               # Expo configuration
```

## Key Technologies

- **React Native** - Mobile app framework
- **Expo** - Development platform and tools
- **TypeScript** - Type safety
- **React Navigation** - Navigation between screens
- **Supabase** - Backend database and authentication
- **Expo Camera** - QR code scanning functionality
- **AsyncStorage** - Local data persistence

## Database Schema

The app uses the same Supabase database schema as the web version:
- `users_ms` - User accounts
- `wallets` - User wallet balances
- `transactions` - Payment and cashback records
- `config_cashback_rules` - Cashback configuration
- `config_shop` - Shop QR code configuration

## Features Implementation

### Authentication
- Custom authentication using Supabase database
- Session management with AsyncStorage
- Role-based access (customer/admin)

### QR Code Scanning
- Camera permission handling
- Real-time QR code detection
- Validation against shop QR codes

### Payment System
- Wallet balance validation
- Automatic cashback calculation
- Transaction recording
- Real-time balance updates

### Admin Panel
- User management interface
- Fund loading/deducting
- Transaction history viewing
- Shop QR code management

## Permissions

The app requires the following permissions:
- **Camera** - For QR code scanning functionality

## Development Notes

- The app uses Expo managed workflow for easier development
- All styling is done with React Native StyleSheet
- Navigation uses React Navigation v6
- State management uses React hooks
- Database operations use Supabase client

## Deployment

The app can be deployed to:
- **Google Play Store** (Android)
- **Apple App Store** (iOS)
- **Expo Application Services (EAS)** for easier deployment

For production deployment, consider:
- Adding proper error boundaries
- Implementing crash reporting
- Adding analytics
- Setting up proper CI/CD pipeline
- Adding proper security measures for API keys