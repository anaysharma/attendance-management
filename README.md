# Attendance Management System


## Architecture Overview

- **Frontend Application**: 
  - **Framework**: React.js (Vite)
  - **State Management**: Redux Toolkit & RTK Query for efficient, cached API interactions.
  - **Styling**: Tailwind CSS v4 and custom Shadcn UI components for a premium, responsive, and dark-mode compatible design.
  - **Real-time**: Socket.io-client for instant notifications.
- **Backend Application**:
  - **Framework**: Node.js with Express.js REST API.
  - **Database**: MongoDB with Mongoose ODM.
  - **Real-time**: Socket.io for emitting push notifications.
- **Security & Authorization**:
  - **Authentication**: JWT (JSON Web Tokens) with HttpOnly practices (where applicable) and bcrypt password hashing.
  - **Access Control**: Role-Based Access Control (RBAC) middleware separating `Admin`, `Manager`, and `Employee` permissions.

## Features Implemented

1. **Authentication & Role Management**:
   - Secure Login/Registration with real-time UI feedback.
   - Three distinct roles: Employee, Manager, and Admin.
   - Admins can create users, assign them to managers, and establish custom team names.
2. **Attendance Tracking**:
   - Punch In/Out functionality with mandatory **Live Selfie** (Webcam) and **Geolocation** (GPS) capture.
   - Smart cross-day active session handling (e.g., handles scenarios where a user forgets to punch out the previous day).
   - Automatic calculation of total working hours and shift completion statuses.
3. **Team & Validation Workflows**:
   - Manager/Admin dashboard to view all subordinates' attendances.
   - Granular validation controls: Approve or Invalidate records (with mandatory remarks for invalidation).
   - Real-time Socket.io notifications when employees punch in/out or request overtime.
4. **Overtime Management**:
   - Employees can request specific overtime hours via a dynamic Dialog.
   - Managers receive instant notifications and can Approve/Reject requests.
5. **Reporting & UI**:
   - Export filtered attendance views directly to CSV.
   - Fully interactive tables with server-side pagination, date filtering (via Shadcn Calendar Popover), and text search.
   - Global persistent Dark Mode.

## Assumptions Made

- **Media Storage**: Live selfies are currently captured as Base64 data strings and stored directly in MongoDB to simplify the local development architecture. In a production cloud environment, this should be migrated to an object storage service like AWS S3.
- **Browser APIs**: The frontend heavily relies on standard HTML5 Web APIs (`navigator.geolocation` and `navigator.mediaDevices.getUserMedia`). These require the application to be served over a secure context (`localhost` or `https`).
- **Geofencing**: While location coordinates are recorded for auditing, strict distance-based geofencing prevention (blocking punches outside an office radius) is deferred to future requirements.
- **Overtime Calculation**: Overtime is manually requested by the employee as a discrete numerical value rather than automatically inferred by the system to allow for flexible out-of-office task accounting.
- **Database Indexing**: Pagination is handled server-side via Mongoose `skip` and `limit`. For massive datasets, proper indexing on `date` and `user` fields is assumed for performance.

## Setup Instructions

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Server running locally on port 27017, or a MongoDB Atlas URI.

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` directory (or rely on defaults in `server.js`):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/attendance_mgmt
   JWT_SECRET=your_super_secret_jwt_key
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Ensure the `.env` file exists in the `frontend` directory:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   VITE_SOCKET_URL=http://localhost:5000
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```
5. Access the application in your browser at `http://localhost:5173`.

### 3. Usage & Testing Roles
- Create a new account via the Sign Up UI.
- By default, new users may be created as `employees`. To test managerial workflows, you can either:
  1. Use the Admin UI to create users and assign roles (if an Admin exists).
  2. Modify the `role` field directly in your MongoDB database (e.g., using MongoDB Compass) to `admin` or `manager`.
- Log in, grant Camera and Location permissions, and begin punching in!
