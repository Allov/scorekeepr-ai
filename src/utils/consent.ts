const CONSENT_KEY = 'analytics_consent';

export type ConsentStatus = 'granted' | 'denied' | 'pending';

export function getConsentStatus(): ConsentStatus {
  const stored = localStorage.getItem(CONSENT_KEY);
  if (stored === 'granted' || stored === 'denied') {
    return stored;
  }
  return 'pending';
}

export function setConsentStatus(status: 'granted' | 'denied'): void {
  localStorage.setItem(CONSENT_KEY, status);
}

export function hasConsentDecision(): boolean {
  return getConsentStatus() !== 'pending';
}
