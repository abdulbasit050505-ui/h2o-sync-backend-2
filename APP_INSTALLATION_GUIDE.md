# H2O SYNC - Native App Installation & Packaging Guide

This guide describes how to convert **H2O SYNC** into a native desktop or mobile application on your device. 

Since your workspace contains full integrations, real-time collaboration engines, and server-side logic (e.g., Gemini AI beverage parser), these packaging assets have been fully pre-configured so that everything runs smoothly.

---

## Step 1: Export your Application Workspace

To install H2O SYNC on your local computer or device:
1. Open the **Settings** (gear icon) on the top right of your AI Studio workspace.
2. Under **Export**, choose to download the app as a **ZIP file** or select **Export to GitHub**.
3. Unpack the zip file into a folder on your computer.

---

## Step 2: Running & Installing as a Native Desktop App (Mac, Windows, Linux)

H2O SYNC is pre-configured with **Electron** to wrap your web app, server-side APIs, and local state databases inside a high-speed, standalone desktop shell.

### 1. Requirements
Make sure you have [Node.js](https://nodejs.org/en) installed on your computer.

### 2. Startup Setup
Open your terminal inside your unpacked project folder and run:
```bash
# 1. Install workspace dependencies
npm install

# 2. Install Electron as a package-independent runner
npm install --save-dev electron electron-builder
```

### 3. Test your Desktop Application
Run the launcher command to compile assets and start your desktop window instantly:
```bash
# Compile client and server, then launch Electron desktop window
npm run build && npm run electron:start
```

### 4. Build a Distributable Installer (.exe or .dmg)
To generate a standalone installation file (for offline setup, custom distribution, or desktop launching):
```bash
# Compile and build the native app installer
npx electron-builder
```
Your compiled `.exe` (Windows), `.dmg` (Mac), or `.deb` (Linux) installer package will appear inside the newly created `/dist` folder, ready for seamless deployment.

---

## Step 3: Compiling as a Native Mobile App (Android & iOS)

To encapsulate H2O SYNC as a real mobile utility, **CapacitorJS** configs are bundled. This allows wrapping web pages with native mobile system views (WebViews).

### 1. Requirements & Setup
Make sure you have [Node.js](https://nodejs.org/en) installed on your system. Unpack your project and install core packages:
```bash
npm install
```

### 2. Initialize and Install Bridges
Adding native mobile platform configurations is as simple as running our pre-configured shortcuts:

```bash
# Add Android configuration files
npm run mobile:add-android

# Add iOS configuration files (requires macOS)
npm run mobile:add-ios
```

### 3. Build & Sync Web Assets
Whenever you make updates to the application code and want to push them to your mobile app, compile and sync them with:
```bash
npm run mobile:sync
```

### 4. Build & Run on Physical Phone Devices
- **For Android Phones (.apk)**: 
  Ensure you have [Android Studio](https://developer.android.com/studio) installed. Open your mobile workspace with:
  ```bash
  npm run mobile:open-android
  ```
  This will open Android Studio automatically. Connect your Android phone with USB (ensure USB Debugging is on in Device Developer Options), and click the **Run** button (green play icon) at the top of Android Studio to compile and install H2O SYNC directly onto your phone!

- **For Apple iPhones (.app)**: 
  Ensure you have [Xcode](https://developer.apple.com/xcode/) installed on macOS. Open your native iOS workspace with:
  ```bash
  npm run mobile:open-ios
  ```
  This will open Xcode. Connect your iPhone via USB, select your device at the top toolbar, set your signing team config, and click **Run** to launch and lock the application directly onto your physical iPhone!


---

## Configuration Settings
To enable your AI parsing capabilities locally when running your standalone app:
1. Create a file named `.env` in the root folder of your unpacked computer project.
2. Add your server credentials:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_goes_here
   ```
This completes the setup for running full-stack features completely offline on your home network!
