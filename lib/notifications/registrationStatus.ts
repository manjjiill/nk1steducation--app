export type PushDeliveryStatus = {
  state: "idle" | "registering" | "registered" | "failed" | "permission-denied";
  message: string;
};

let status: PushDeliveryStatus = { state: "idle", message: "Device registration has not completed." };
const listeners = new Set<() => void>();
export const getPushDeliveryStatus = () => status;
export function subscribeToPushDeliveryStatus(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function setPushDeliveryStatus(value: PushDeliveryStatus) {
  status = value;
  listeners.forEach((listener) => listener());
}
