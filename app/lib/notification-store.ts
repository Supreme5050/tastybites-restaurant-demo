export type NotificationState = {
  reference: string;
  state: "processing" | "sent" | "mocked" | "failed";
  updatedAt: number;
  error?: string;
};

type GlobalStore = typeof globalThis & {
  __tastyBitesNotificationStore?: Map<string, NotificationState>;
};

const root = globalThis as GlobalStore;

export const notificationStore =
  root.__tastyBitesNotificationStore ??
  new Map<string, NotificationState>();

if (!root.__tastyBitesNotificationStore) {
  root.__tastyBitesNotificationStore = notificationStore;
}

export function getNotificationState(reference: string) {
  return notificationStore.get(reference) ?? null;
}

export function setNotificationState(
  reference: string,
  state: NotificationState["state"],
  error?: string
) {
  notificationStore.set(reference, {
    reference,
    state,
    updatedAt: Date.now(),
    ...(error ? { error } : {}),
  });
}

export function alreadyProcessed(reference: string) {
  const current = notificationStore.get(reference);
  return current?.state === "sent" || current?.state === "mocked";
}
