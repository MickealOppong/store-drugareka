
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import {
  PushNotifications,
  type PushNotificationSchema,
  type RegistrationError,
  type Token,
} from "@capacitor/push-notifications";

import { userApi } from "../features/api/userApi";
import i18n from "../i18n";
import { store } from "../store";

type DeviceLanguage = "pl" | "en";
type DevicePlatform = "ANDROID" | "IOS";

const PUSH_TOKEN_KEY = "kasoa_push_token";
const NOTIFICATION_CHANNEL_ID = "kasoa_notifications_v2";

let listenersRegistered = false;
let listenersPromise: Promise<void> | null = null;
let initializationPromise: Promise<void> | null = null;
let languageChangeListenerRegistered = false;
let notificationChannelPromise: Promise<void> | null = null;

let lastSuccessfulRegistration = "";
const registrationRequests = new Map<string, Promise<void>>();

// -----------------------------------------------------------------------------
// User and device information
// -----------------------------------------------------------------------------

const getDeviceLanguage = (
  language: string = i18n.resolvedLanguage || i18n.language
): DeviceLanguage => {
  return language?.toLowerCase().startsWith("pl") ? "pl" : "en";
};

const getDevicePlatform = (): DevicePlatform | null => {
  const platform = Capacitor.getPlatform();

  if (platform === "android") return "ANDROID";
  if (platform === "ios") return "IOS";

  return null;
};

const getCurrentUserId = () => {
  const userId = store.getState().userSlice.userId;

  if (
    userId === null ||
    userId === undefined ||
    userId === -1 ||
    String(userId).trim() === ""
  ) {
    return null;
  }

  return userId;
};

const isUserLoggedIn = (): boolean => {
  return getCurrentUserId() !== null;
};

// -----------------------------------------------------------------------------
// Backend device registration
// -----------------------------------------------------------------------------

const registerTokenWithBackend = async (
  token: string,
  language: DeviceLanguage = getDeviceLanguage()
): Promise<void> => {
  const platform = getDevicePlatform();
  const userId = getCurrentUserId();

  if (!platform || userId === null || !token) {
    return;
  }

  const registrationKey = `${userId}:${token}:${language}`;

  if (lastSuccessfulRegistration === registrationKey) {
    return;
  }

  const existingRequest = registrationRequests.get(registrationKey);

  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    try {
      // Preserve the token so a failed backend registration can be retried.
      localStorage.setItem(PUSH_TOKEN_KEY, token);

      console.info("[PUSH] Registering device:", {
        platform,
        language,
        userId,
      });

      await store
        .dispatch(
          userApi.endpoints.registerDevice.initiate({
            token,
            platform,
            language,
          })
        )
        .unwrap();

      lastSuccessfulRegistration = registrationKey;

      console.info("[PUSH] Device registered successfully:", {
        platform,
        language,
      });
    } catch (error) {
      console.error(
        "[PUSH] Backend device registration failed:",
        error
      );

      throw error;
    } finally {
      registrationRequests.delete(registrationKey);
    }
  })();

  registrationRequests.set(registrationKey, request);

  return request;
};

// -----------------------------------------------------------------------------
// Application language changes
// -----------------------------------------------------------------------------

const updateDeviceLanguage = async (
  selectedLanguage: string
): Promise<void> => {
  const token = localStorage.getItem(PUSH_TOKEN_KEY);

  if (!token || !getDevicePlatform() || !isUserLoggedIn()) {
    return;
  }

  const language = getDeviceLanguage(selectedLanguage);

  try {
    await registerTokenWithBackend(token, language);

    console.info(
      "[PUSH] Device language synchronized:",
      language
    );
  } catch (error) {
    console.error(
      "[PUSH] Failed to synchronize device language:",
      error
    );
  }
};

const registerLanguageChangeListener = (): void => {
  if (languageChangeListenerRegistered) return;

  i18n.on("languageChanged", (language: string) => {
    console.info("[PUSH] Language changed:", language);

    void updateDeviceLanguage(language);
  });

  languageChangeListenerRegistered = true;
};

// -----------------------------------------------------------------------------
// Notification permissions
// -----------------------------------------------------------------------------

const ensurePushPermission = async (): Promise<boolean> => {
  try {
    let permission = await PushNotifications.checkPermissions();

    if (permission.receive === "prompt") {
      permission = await PushNotifications.requestPermissions();
    }

    if (permission.receive !== "granted") {
      console.warn("[PUSH] Push permission not granted.");
      return false;
    }

    return true;
  } catch (error) {
    console.error(
      "[PUSH] Push permission request failed:",
      error
    );

    return false;
  }
};

const ensureLocalNotificationPermission =
  async (): Promise<boolean> => {
    try {
      let permission = await LocalNotifications.checkPermissions();

      if (permission.display === "prompt") {
        permission = await LocalNotifications.requestPermissions();
      }

      if (permission.display !== "granted") {
        console.warn(
          "[PUSH] Local notification permission not granted."
        );

        return false;
      }

      return true;
    } catch (error) {
      console.error(
        "[PUSH] Local notification permission failed:",
        error
      );

      return false;
    }
  };

// -----------------------------------------------------------------------------
// Android notification channel
// -----------------------------------------------------------------------------

const ensureNotificationChannel = async (): Promise<void> => {
  if (Capacitor.getPlatform() !== "android") return;

  if (notificationChannelPromise) {
    return notificationChannelPromise;
  }

  notificationChannelPromise = LocalNotifications.createChannel({
    id: NOTIFICATION_CHANNEL_ID,
    name: "Kasoa notifications",
    description: "Order and account notifications",
    importance: 4,
  }).then(() => {
    console.info("[PUSH] Android notification channel ready.");
  }).catch((error) => {
    notificationChannelPromise = null;

    console.error(
      "[PUSH] Notification channel creation failed:",
      error
    );

    throw error;
  });

  return notificationChannelPromise;
};

// -----------------------------------------------------------------------------
// Translated notification content
// -----------------------------------------------------------------------------

const getNotificationText = (
  notification: PushNotificationSchema
): { title: string; body: string } => {
  const data = notification.data ?? {};
  const language = getDeviceLanguage();

  const localizedTitle =
    language === "pl"
      ? data.title_pl ?? data.titlePl
      : data.title_en ?? data.titleEn;

  const localizedBody =
    language === "pl"
      ? data.message_pl ??
      data.body_pl ??
      data.messagePl ??
      data.bodyPl
      : data.message_en ??
      data.body_en ??
      data.messageEn ??
      data.bodyEn;

  const title =
    notification.title ||
    localizedTitle ||
    data.title ||
    data.notificationTitle ||
    "Kasoa";

  const body =
    notification.body ||
    localizedBody ||
    data.body ||
    data.message ||
    data.notificationBody ||
    "";

  return {
    title: String(title),
    body: String(body),
  };
};

// -----------------------------------------------------------------------------
// Foreground notification display
// -----------------------------------------------------------------------------

const showForegroundNotification = async (
  notification: PushNotificationSchema
): Promise<void> => {
  const permissionGranted =
    await ensureLocalNotificationPermission();

  if (!permissionGranted) {
    console.warn(
      "[PUSH] Foreground notification skipped: permission denied."
    );

    return;
  }

  const { title, body } = getNotificationText(notification);

  if (!body.trim()) {
    console.warn(
      "[PUSH] Notification has no usable message:",
      notification.data
    );

    return;
  }

  try {
    if (Capacitor.getPlatform() === "android") {
      await ensureNotificationChannel();
    }

    const notificationData = notification.data ?? {};

    const extra = {
      ...notificationData,
      targetUrl:
        notificationData.targetUrl ??
        notificationData.target_url,
    };

    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2147483647),
          title,
          body,
          schedule: {
            at: new Date(Date.now() + 100),
          },
          channelId:
            Capacitor.getPlatform() === "android"
              ? NOTIFICATION_CHANNEL_ID
              : undefined,
          extra,
        },
      ],
    });

    console.info("[PUSH] Foreground notification displayed:", {
      title,
      body,
      targetUrl: extra.targetUrl,
    });
  } catch (error) {
    console.error(
      "[PUSH] Foreground notification display failed:",
      error
    );
  }
};

// -----------------------------------------------------------------------------
// Capacitor event listeners
// -----------------------------------------------------------------------------

const ensureListenersRegistered = async (): Promise<void> => {
  if (listenersRegistered) return;

  if (listenersPromise) {
    return listenersPromise;
  }

  listenersPromise = (async () => {
    const handles: Array<{
      remove: () => Promise<void>;
    }> = [];

    try {
      handles.push(
        await PushNotifications.addListener(
          "registration",
          async (token: Token) => {
            console.info("[PUSH] FCM token received.");

            if (!isUserLoggedIn()) {
              console.warn(
                "[PUSH] Token received without authenticated user."
              );

              localStorage.setItem(
                PUSH_TOKEN_KEY,
                token.value
              );

              return;
            }

            try {
              await registerTokenWithBackend(
                token.value,
                getDeviceLanguage()
              );
            } catch (error) {
              console.error(
                "[PUSH] Token backend registration failed:",
                error
              );
            }
          }
        )
      );

      handles.push(
        await PushNotifications.addListener(
          "registrationError",
          (error: RegistrationError) => {
            console.error(
              "[PUSH] FCM registration error:",
              error
            );
          }
        )
      );

      handles.push(
        await PushNotifications.addListener(
          "pushNotificationReceived",
          async (notification: PushNotificationSchema) => {
            console.info(
              "[PUSH] Foreground FCM notification:",
              JSON.stringify(notification, null, 2)
            );

            await showForegroundNotification(notification);
          }
        )
      );

      listenersRegistered = true;

      console.info("[PUSH] All FCM listeners registered.");
    } catch (error) {
      await Promise.allSettled(
        handles.map((handle) => handle.remove())
      );

      throw error;
    }
  })();

  try {
    await listenersPromise;
  } finally {
    listenersPromise = null;
  }
};

// -----------------------------------------------------------------------------
// Push initialization
// -----------------------------------------------------------------------------

export const initializePushNotifications =
  (): Promise<void> => {
    if (initializationPromise) {
      return initializationPromise;
    }

    const initialization = (async () => {
      const platform = getDevicePlatform();
      const userId = getCurrentUserId();

      if (!platform || userId === null) {
        console.warn("[PUSH] Initialization skipped:", {
          platform,
          loggedIn: userId !== null,
        });

        return;
      }

      registerLanguageChangeListener();

      try {
        const permissionGranted =
          await ensurePushPermission();

        if (!permissionGranted) return;

        await ensureListenersRegistered();

        const localPermissionGranted =
          await ensureLocalNotificationPermission();

        if (localPermissionGranted && platform === "ANDROID") {
          try {
            await ensureNotificationChannel();
          } catch {
            // Channel failure must not block FCM registration.
          }
        }

        // Re-register an existing token after login or app restart.
        const existingToken =
          localStorage.getItem(PUSH_TOKEN_KEY);

        if (existingToken) {
          try {
            await registerTokenWithBackend(
              existingToken,
              getDeviceLanguage()
            );
          } catch (error) {
            console.warn(
              "[PUSH] Existing token registration will be retried:",
              error
            );
          }
        }

        // Request a fresh FCM registration event.
        console.info("[PUSH] Requesting FCM registration.");

        await PushNotifications.register();

        console.info("[PUSH] FCM registration requested.");
      } catch (error) {
        console.error(
          "[PUSH] Initialization failed:",
          error
        );
      }
    })();

    initializationPromise = initialization;

    void initialization.then(
      () => {
        if (initializationPromise === initialization) {
          initializationPromise = null;
        }
      },
      () => {
        if (initializationPromise === initialization) {
          initializationPromise = null;
        }
      }
    );

    return initialization;
  };

// -----------------------------------------------------------------------------
// Logout / device unregistration
// -----------------------------------------------------------------------------

export const unregisterPushNotifications =
  async (): Promise<void> => {
    const platform = getDevicePlatform();

    if (!platform) {
      console.warn("[PUSH] Unsupported platform.");
      return;
    }

    const token = localStorage.getItem(PUSH_TOKEN_KEY);

    if (!token) {
      console.warn("[PUSH] No stored device token.");
      return;
    }

    try {
      console.info("[PUSH] Unregistering device.");

      await store
        .dispatch(
          userApi.endpoints.unregisterDevice.initiate({
            token,
          })
        )
        .unwrap();

      localStorage.removeItem(PUSH_TOKEN_KEY);

      lastSuccessfulRegistration = "";

      console.info("[PUSH] Device successfully unregistered.");
    } catch (error) {
      console.error(
        "[PUSH] Device unregistration failed:",
        error
      );

      // Keep the token so unregistration can be retried.
      throw error;
    }
  };
