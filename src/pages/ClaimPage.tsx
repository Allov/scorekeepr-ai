import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDeviceId } from '../hooks/useDeviceId';
import { getClaimToken, claimToken } from '../firebase/firestore';
import LanguageSelector from '../components/LanguageSelector';
import './ClaimPage.css';

type ClaimState = 'loading' | 'claiming' | 'success' | 'error';

interface ClaimError {
  type: 'not_found' | 'expired' | 'already_claimed' | 'invalidated' | 'unknown';
  message: string;
}

export default function ClaimPage() {
  const { t } = useTranslation();
  const { tokenId } = useParams<{ tokenId: string }>();
  const navigate = useNavigate();
  const deviceId = useDeviceId();

  const [state, setState] = useState<ClaimState>('loading');
  const [error, setError] = useState<ClaimError | null>(null);
  const [claimedGameId, setClaimedGameId] = useState<string | null>(null);

  useEffect(() => {
    if (!tokenId) {
      setError({ type: 'not_found', message: t('claim.tokenNotFound') });
      setState('error');
      return;
    }

    async function processClaim() {
      try {
        // First, check if the token is valid
        const token = await getClaimToken(tokenId!);

        if (!token) {
          setError({ type: 'not_found', message: t('claim.tokenNotFound') });
          setState('error');
          return;
        }

        if (token.invalidated) {
          setError({ type: 'invalidated', message: t('claim.tokenInvalidated') });
          setState('error');
          return;
        }

        if (token.claimedBy) {
          // Check if this device already claimed it
          if (token.claimedBy === deviceId) {
            // Already claimed by this device, redirect to game
            setClaimedGameId(token.gameId);
            setState('success');
            return;
          }
          setError({ type: 'already_claimed', message: t('claim.alreadyClaimed') });
          setState('error');
          return;
        }

        if (token.expiresAt.toDate() < new Date()) {
          setError({ type: 'expired', message: t('claim.tokenExpired') });
          setState('error');
          return;
        }

        // Token is valid, attempt to claim it
        setState('claiming');
        const result = await claimToken(tokenId!, deviceId);
        setClaimedGameId(result.gameId);
        setState('success');
      } catch (err) {
        console.error('Claim error:', err);
        const message = err instanceof Error ? err.message : t('claim.unknownError');
        setError({ type: 'unknown', message });
        setState('error');
      }
    }

    processClaim();
  }, [tokenId, deviceId, t]);

  // Auto-redirect after successful claim
  useEffect(() => {
    if (state === 'success' && claimedGameId) {
      const timeout = setTimeout(() => {
        navigate(`/game/${claimedGameId}`);
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [state, claimedGameId, navigate]);

  return (
    <div className="claim-page">
      <div className="container">
        {state === 'loading' && (
          <div className="claim-state claim-loading">
            <div className="claim-spinner" />
            <p>{t('claim.validating')}</p>
          </div>
        )}

        {state === 'claiming' && (
          <div className="claim-state claim-claiming">
            <div className="claim-spinner" />
            <p>{t('claim.claiming')}</p>
          </div>
        )}

        {state === 'success' && (
          <div className="claim-state claim-success">
            <div className="claim-icon">&#127881;</div>
            <h2>{t('claim.success')}</h2>
            <p>{t('claim.successDescription')}</p>
            <p className="claim-redirect">{t('claim.redirecting')}</p>
            {claimedGameId && (
              <Link to={`/game/${claimedGameId}`} className="claim-link">
                {t('claim.goToGame')}
              </Link>
            )}
          </div>
        )}

        {state === 'error' && error && (
          <div className="claim-state claim-error">
            <div className="claim-icon claim-icon-error">&#10060;</div>
            <h2>{t('claim.failed')}</h2>
            <p>{error.message}</p>
            <Link to="/" className="back-link">
              {t('game.createNewGame')}
            </Link>
          </div>
        )}

        <footer className="claim-footer">
          <LanguageSelector />
        </footer>
      </div>
    </div>
  );
}
