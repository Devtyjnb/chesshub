// In production the backend address comes from VITE_API_URL.
// On your laptop it falls back to port 5000.
export const SERVER_URL =
  import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;