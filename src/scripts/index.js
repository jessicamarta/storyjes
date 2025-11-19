// import "regenerator-runtime";
import "../../public/styles/styles.css";
import App from "./views/app.js";

// Inisialisasi App
const app = new App({
  button: document.querySelector("#drawer-button"),
  drawer: document.querySelector("#nav-list"),
  content: document.querySelector("#app"),
});

window.addEventListener("hashchange", () => app.renderPage());
window.addEventListener("load", async () => {
  await app.renderPage();
  await registerServiceWorker();
  await requestNotificationPermission();
});

// ==========================
// 🔧 Fungsi: Register Service Worker
// ==========================
async function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.register("./sw.js", {
        scope: "./",
      });

      console.log("✅ Service Worker registered successfully");
      console.log("📍 Scope:", registration.scope);
      console.log(
        "🔄 State:",
        registration.installing
          ? "installing"
          : registration.waiting
          ? "waiting"
          : registration.active
          ? "active"
          : "unknown"
      );

      // Subscribe to push notifications setelah SW active
      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing;
        console.log("🆕 New service worker found");

        newWorker.addEventListener("statechange", () => {
          console.log("🔄 SW State changed to:", newWorker.state);
          if (newWorker.state === "activated") {
            console.log("✅ New service worker activated");
            subscribeToPushNotifications(registration);
          }
        });
      });

      // Jika sudah active, langsung subscribe
      if (registration.active) {
        console.log("✅ Service Worker already active");
        await subscribeToPushNotifications(registration);
      }

      return registration;
    } catch (error) {
      console.error("❌ Service Worker registration failed:", error);
      console.error("Error details:", error.message);
    }
  } else {
    console.warn("⚠️ Service Worker tidak didukung di browser ini");
  }
}

// ==========================
// 🔔 Fungsi: Meminta izin notifikasi
// ==========================
async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    console.warn("⚠️ Browser tidak mendukung notifikasi.");
    return false;
  }

  const permission = await Notification.requestPermission();

  if (permission === "granted") {
    console.log("✅ Izin notifikasi diberikan");
    return true;
  } else if (permission === "denied") {
    console.warn("🚫 Izin notifikasi ditolak");
    return false;
  } else {
    console.log("ℹ️ Izin notifikasi belum diputuskan");
    return false;
  }
}

// ==========================
// 📬 Fungsi: Subscribe ke Push Notifications
// ==========================
async function subscribeToPushNotifications(registration) {
  try {
    const permission = Notification.permission;

    if (permission !== "granted") {
      console.warn("⚠️ Notification permission not granted");
      return;
    }

    // VAPID public key dari API Dicoding
    const publicVapidKey =
      "BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk";

    // Konversi VAPID key ke Uint8Array
    const convertedVapidKey = urlBase64ToUint8Array(publicVapidKey);

    // Subscribe
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: convertedVapidKey,
    });

    console.log("✅ Push subscription successful");
    console.log("📬 Subscription:", JSON.stringify(subscription));

    // Kirim subscription ke server Dicoding
    await sendSubscriptionToServer(subscription);
  } catch (error) {
    console.error("❌ Failed to subscribe to push:", error);
  }
}

// ==========================
// 🔧 Helper: Convert VAPID key
// ==========================
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// ==========================
// 📡 Fungsi: Kirim subscription ke server
// ==========================
async function sendSubscriptionToServer(subscription) {
  const token = localStorage.getItem("dicoding_token");

  if (!token) {
    console.warn("⚠️ No token found, cannot subscribe to notifications");
    return;
  }

  try {
    const response = await fetch(
      "https://story-api.dicoding.dev/v1/notifications/subscribe",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          keys: {
            p256dh: arrayBufferToBase64(subscription.getKey("p256dh")),
            auth: arrayBufferToBase64(subscription.getKey("auth")),
          },
        }),
      }
    );

    const result = await response.json();

    if (result.error) {
      console.error(
        "❌ Failed to send subscription to server:",
        result.message
      );
    } else {
      console.log("✅ Subscription sent to server successfully");
    }
  } catch (error) {
    console.error("❌ Error sending subscription to server:", error);
  }
}

// ==========================
// 🔧 Helper: Convert ArrayBuffer to Base64
// ==========================
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}
