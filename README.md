# Campus Navigation System (Version 1)

A full-stack web application that helps freshers, students, parents, faculty, and visitors locate buildings and calculate the shortest walking route across **Aditya University, Surampalem (Kakinada)**.

---

## Architecture Overview

This project separates responsibilities into two independent applications:

```text
campus-navigator/
├── backend/                  # Node.js + Express REST API + Dijkstra Engine
│   ├── data/
│   │   └── campusData.json   # Campus buildings, landmarks, coordinates, and walkable paths
│   ├── services/
│   │   ├── graphService.js        # Haversine distance calculator & weighted graph builder
│   │   ├── campusRepository.js    # Data access layer (isolated for easy MongoDB upgrade)
│   │   └── dijkstraService.js     # Dijkstra's shortest-path algorithm + walking time
│   ├── routes/
│   │   └── campusRoutes.js        # REST endpoints (/api/campus, /api/buildings, /api/route)
│   ├── tests/
│   │   ├── dijkstra.test.js       # Unit tests for graph & Dijkstra logic
│   │   └── api.test.js            # Integration tests for Express endpoints
│   └── server.js             # Express server entry point (port 5000)
│
└── frontend/                 # React + Vite + React Router + Leaflet.js + OpenStreetMap
    ├── src/
    │   ├── context/
    │   │   └── NavigationContext.jsx # Shared campus, selection, GPS, and route state
    │   ├── components/
    │   │   ├── SearchBar.jsx         # Reusable debounced location search input
    │   │   ├── DestinationInfo.jsx   # Selected building metadata & quick actions
    │   │   ├── NavigationPanel.jsx   # Start/destination pickers, swap, metrics & timeline steps
    │   │   ├── CampusMap.jsx         # Interactive OpenStreetMap with animated shortest route
    │   │   └── GlowCursor.jsx        # Subtle WebGL2 cursor trail wrapper
    │   ├── pages/
    │   │   ├── WelcomePage.jsx       # Page 1 (/): Welcome screen & Explore Campus CTA
    │   │   ├── NavigationPage.jsx    # Page 2 (/navigate): Interactive campus map & routing
    │   │   └── LocationSearchPage.jsx# Page 3 (/search): Dedicated Start/Destination picker
    │   ├── services/
    │   │   └── api.js                # Fetch helpers communicating with the Express API
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── vite.config.js        # Proxies /api -> http://localhost:5000 during dev
    └── index.html
```

---

## How Frontend & Backend Communicate

1. On startup, the React frontend requests `GET /api/campus` to load campus metadata, building markers, and walkable path edges.
2. As the user types in the search box, the frontend calls `GET /api/buildings?q=<query>` to display matching suggestions.
3. When both starting location and destination are chosen, the frontend calls:
   `GET /api/route?from=<startId>&to=<destinationId>`
4. The Express backend runs **Dijkstra's algorithm** on the weighted campus graph and returns JSON containing:
   - `path`: ordered coordinates from start to destination
   - `intermediateLandmarks`: notable landmarks passed along the way
   - `totalDistanceMeters`: total walking distance in meters
   - `estimatedWalkingMinutes`: walking duration assuming ~1.35 m/s
   - `steps`: segment-by-segment directions with remaining distance

---

## Running Locally on `localhost`

You need **Node.js (v18+)** installed. Open **two terminals** inside the project folder:

### Terminal 1 — Start the Backend (Port 5000)
```bash
cd backend
npm install
npm start
```
The API runs at `http://localhost:5000`.

To run backend automated tests:
```bash
cd backend
npm test
```

### Terminal 2 — Start the Frontend (Port 5173)
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser (desktop or mobile).

---

## Module 6: Adding or Updating Buildings & Paths

All campus data lives in `backend/data/campusData.json`:
1. Add a new object to `"nodes"` with a unique `id`, `name`, `shortName`, `category` (`building`, `landmark`, `facility`, `hostel`, or `junction`), `lat`, `lng`, `description`, `facilities`, and `"isSearchable": true`.
2. Connect it to nearby nodes in `"edges"` with `{ "from": "new-id", "to": "existing-id", "pathName": "Walkway Name" }`.
   Edge distances in meters are automatically calculated from coordinates (or you can specify `"distanceMeters": 120` explicitly).
3. Restart the backend (`npm start`), and the new building appears automatically on the map, search bar, and Dijkstra graph.

---

## Deployment Guide

1. **Backend (Render / Railway):**
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`
   - Note the deployed backend URL (e.g., `https://campus-nav-api.onrender.com`).
2. **Frontend (Vercel / Netlify):**
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variable: `VITE_API_URL=https://campus-nav-api.onrender.com`

---

## Extensibility for Version 2

Version 2 features (Electric Vehicle pickup & live tracking, voice navigation, QR location codes, accessibility-weighted routes) can be added cleanly by:
- Adding `accessible: false` or path flags to edges in `campusData.json` and filtering edges in `dijkstraService.js`.
- Mounting a new router (e.g., `app.use('/api/v2/ev', evRoutes)`) in `backend/server.js`.
- Replacing file reads inside `campusRepository.js` with MongoDB queries if persistent live EV data is introduced.
