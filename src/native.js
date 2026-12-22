import { Capacitor, registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { scheduledReminders } from "./reminders";

export const android = Capacitor.getPlatform() === "android";
const login = registerPlugin("GoogleLogin");
export function googleLogin() {
  return login.signIn({ clientId: import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID });
}
export async function allowAlerts() {
  return (await LocalNotifications.requestPermissions()).display === "granted";
}
let queue = Promise.resolve();
export function scheduleAlerts(db) {
  if (!android) return Promise.resolve();
  queue = queue
    .catch(() => {})
    .then(async () => {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length)
        await LocalNotifications.cancel(pending);
      if (!db) return;
      if ((await LocalNotifications.checkPermissions()).display !== "granted")
        throw Error("Permission denied");
      const notifications = scheduledReminders(db);
      if (notifications.length)
        await LocalNotifications.schedule({ notifications });
    });
  return queue;
}
