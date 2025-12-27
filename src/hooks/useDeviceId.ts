import { nanoid } from 'nanoid';

const STORAGE_KEY = 'scorekeepr_device_id';

function getOrCreateDeviceId(): string {
  let deviceId = localStorage.getItem(STORAGE_KEY);
  if (!deviceId) {
    deviceId = nanoid(16);
    localStorage.setItem(STORAGE_KEY, deviceId);
  }
  return deviceId;
}

export function useDeviceId(): string {
  return getOrCreateDeviceId();
}
