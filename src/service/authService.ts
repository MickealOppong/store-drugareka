import { logoutUser } from "../features/slice/userSlice";
import type { AppDispatch } from "../store";
import { unregisterPushNotifications } from "./pushNotificationService";

export const performLogout = async (
  dispatch: AppDispatch
): Promise<void> => {
  // Unregister this device while the authentication token still exists.
  await unregisterPushNotifications();

  // Clear the user's authentication and Redux state.
  dispatch(logoutUser());
};