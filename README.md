# Wound Healing Progress Tracker — Frontend

React + Vite frontend for the Wound Healing Progress Tracker.

## Requirements
- Node.js 18 or later
- The Spring Boot backend running on `http://localhost:8080`
- MySQL configured for the backend

## Run
1. Extract this ZIP.
2. Open the extracted `Wound-Healing-Progress-Tracker-Frontend` folder in VS Code.
3. Open a terminal in this folder.
4. Run `npm install`
5. Copy `.env.example` to `.env` (the default API URL is already suitable for local development).
6. Run `npm run dev`
7. Open the URL shown by Vite, usually `http://localhost:5173`.

## Important
The frontend calls the backend at `VITE_API_URL`. Start the backend first. User accounts and wound updates are stored by the backend, not in browser local storage. This is an educational tracking and communication tool, not a diagnostic system.
