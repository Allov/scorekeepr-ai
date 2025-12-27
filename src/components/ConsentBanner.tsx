import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getConsentStatus, setConsentStatus, type ConsentStatus } from '../utils/consent';
import { enableAnalytics } from '../firebase/config';
import './ConsentBanner.css';

export default function ConsentBanner() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<ConsentStatus>('pending');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const currentStatus = getConsentStatus();
    setStatus(currentStatus);

    if (currentStatus === 'pending') {
      // Small delay for smoother entrance
      const timer = setTimeout(() => setVisible(true), 500);
      return () => clearTimeout(timer);
    } else if (currentStatus === 'granted') {
      // Initialize analytics if previously granted
      enableAnalytics();
    }
  }, []);

  const handleAccept = () => {
    setConsentStatus('granted');
    setStatus('granted');
    setVisible(false);
    enableAnalytics();
  };

  const handleDecline = () => {
    setConsentStatus('denied');
    setStatus('denied');
    setVisible(false);
  };

  if (status !== 'pending' || !visible) {
    return null;
  }

  return (
    <div className="consent-banner">
      <div className="consent-content">
        <p>
          {t('consent.message')}
        </p>
        <div className="consent-buttons">
          <button className="consent-btn consent-btn-decline" onClick={handleDecline}>
            {t('consent.decline')}
          </button>
          <button className="consent-btn consent-btn-accept" onClick={handleAccept}>
            {t('consent.accept')}
          </button>
        </div>
      </div>
    </div>
  );
}
