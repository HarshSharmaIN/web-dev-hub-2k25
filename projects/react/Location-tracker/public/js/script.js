const socket = io();

// 🧭 Loading overlay
const loadingOverlay = document.createElement("div");
loadingOverlay.id = "loading-overlay";
loadingOverlay.innerHTML = `
  <div class="loading-box">
    <div class="spinner"></div>
    <p>📍 Getting your live location…</p>
  </div>
`;
document.body.appendChild(loadingOverlay);

const map = L.map("map").setView([0, 0], 8);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "school",
}).addTo(map);

const marker = {};
let myMarker;
let firstLoad = true;

// ✅ Function to check if location looks valid (India region in this example)
function isValidLocation(lat, lng) {
  return lat >= 5 && lat <= 40 && lng >= 60 && lng <= 100;
}

if (navigator.geolocation) {
  navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      console.log("📍 Got location:", latitude, longitude);

      // 🛡️ Ignore weird fake locations (like Korea)
      if (!isValidLocation(latitude, longitude)) {
        console.warn("⚠️ Ignoring invalid location:", latitude, longitude);
        document.querySelector("#loading-overlay p").textContent =
          "⚠️ Waiting for accurate GPS fix...";
        return;
      }

      // 🟢 Hide loading only after a valid location
      loadingOverlay.style.display = "none";

      socket.emit("sendLocation", { latitude, longitude });

      if (!myMarker) {
        myMarker = L.marker([latitude, longitude], { title: "You are here" }).addTo(map);
      } else {
        myMarker.setLatLng([latitude, longitude]);
      }

      // ✅ Now center the map on first **valid** reading only
      if (firstLoad) {
        map.setView([latitude, longitude], 16);
        firstLoad = false;
      }
    },
    (error) => {
      console.log("Location error:", error);
      document.querySelector("#loading-overlay p").textContent =
        "❌ Failed to get location. Please enable GPS.";
    },
    {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 10000,
    }
  );
}

socket.on("receive-location", (data) => {
  const { id, latitude, longitude } = data;
  if (id === socket.id) return;

  if (marker[id]) {
    marker[id].setLatLng([latitude, longitude]);
  } else {
    marker[id] = L.marker([latitude, longitude]).addTo(map);
  }
});
