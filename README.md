# Bhojwadi Masale — Full-Stack E-Commerce, 3D Pack Studio & Complete Admin Console

A complete cross-platform (Web, PWA, iOS & Android via Capacitor) spice e-commerce platform faithful to the **Bhojwadi Masale** Stitch design system, featuring an interactive **Three.js 3D Product Viewer & Admin 3D Studio**, full **Website Text & Icon CMS**, and end-to-end **Admin Console features merged from `E:\kartik\loan app`**.

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@bhojwadi.com` | `admin123` |
| **Customer** | `aarav@example.com` | `user123` |

## What's Included

### Storefront (iOS, Android & Desktop Responsive)
- **Home Storefront**: Category strip, Editorial Hero Banner, Trust Strip, Bestsellers grid, **Interactive WebGL 3D Showcase**, Store Bulletins/Notices, Heritage Story.
- **Catalog & Search**: Live search, category / pack-size / spice-level / rating filters, sort tabs.
- **Product Detail Page**: Switch between Studio Photo gallery and **Interactive 360° 3D Packaging** (Aroma-Lock Pouch, Clasp Tin, Glass Apothecary Jar, Royal Brass Masala Dabba), pack size variants, pincode delivery check, ingredients/origin & verified customer reviews.
- **Cart & Checkout**: Coupon validation (`BHOJWADI25`, `WELCOME10`, `FESTIVE150`), optional GPS delivery pin, UPI / Card / COD, order confirmation receipt.
- **Customer Account Portal**: Order tracking, Bulletins & Notices, Private 1-to-1 Chat with Admin, **Privacy & Live Support Sharing** (explicit opt-in toggles for Camera, Microphone, Screen, Live Location, and Shared Photos — ALL OFF by default with a visible live session banner!).

### Admin Console (`/admin`)
- **Role-Gated Login** & responsive dark heritage sidebar shell with live badge counters.
- **Dashboard**: 4 KPI cards, **Live Store Settings Card** (free delivery threshold, shipping fee, GST %, delivery promise days, announcement bar), searchable/filterable orders table & printable invoices.
- **Products & 3D Pack Studio**: Full product CRUD, pack variant pricing/stock, image picker/upload, and **live Three.js 3D pack editor** (shape, finish, band/gold/body/powder colors, label title & subtitle).
- **Website Text & Icons CMS**: Edit every single text string, heading, button, brand logo icon, trust strip icon, category icon, footer link, and promo coupon directly from the browser.
- **Members & Live Support** (merged from `E:\kartik\loan app`): Summary strip, presence status, consent toggle status, Member Detail dialog with **Live Location Map** (Leaflet/OpenStreetMap + on-demand GPS ping), **Live Support View** (WebRTC Camera/Mic/Screen + Switch Camera + Mute + Hangup), and **Shared Photos Gallery**.
- **Notices & Announcements**: Create/edit/publish/draft bulletins pushed live to the storefront.
- **Secure Member Chat**: Real-time 1-to-1 WebSocket chat threads with unread badges.

## Quick Start

### 1. Backend API + WebSocket (`http://localhost:4000`)
```powershell
cd backend
npm install
npm start
```

### 2. Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm install
npm run dev
```

Or run `.\start.ps1` to launch both together!

## Building for iOS & Android (Capacitor)
```powershell
cd frontend
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios
npx cap sync
npx cap open android   # opens Android Studio
npx cap open ios       # opens Xcode (macOS)
```
