import { Link } from 'react-router-dom';
import { useTranslation, Trans } from 'react-i18next';
import LanguageSelector from '../components/LanguageSelector';
import './LegalPage.css';

const GITHUB_ISSUES_URL = 'https://github.com/Allov/scorekeepr-ai/issues';

export default function PrivacyPage() {
  const { t } = useTranslation();
  const lastUpdated = '2025-01-01';

  return (
    <div className="legal-page">
      <div className="container">
        <header className="legal-header">
          <Link to="/" className="back-link">
            ← {t('legal.backToHome')}
          </Link>
          <h1>{t('legal.privacyTitle')}</h1>
          <p className="last-updated">{t('legal.privacyLastUpdated', { date: lastUpdated })}</p>
        </header>

        <div className="legal-content">
          <p className="legal-intro">{t('legal.privacyIntro')}</p>

          <section className="legal-section">
            <h2>{t('legal.privacyCollectTitle')}</h2>
            <p>{t('legal.privacyCollectContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.privacyNoCollectTitle')}</h2>
            <p>{t('legal.privacyNoCollectContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.privacyUseTitle')}</h2>
            <p>{t('legal.privacyUseContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.privacyRetentionTitle')}</h2>
            <p>{t('legal.privacyRetentionContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.privacySharingTitle')}</h2>
            <p>{t('legal.privacySharingContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.privacyContactTitle')}</h2>
            <p>
              <Trans
                i18nKey="legal.privacyContactContent"
                components={{
                  github: <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer" />
                }}
              />
            </p>
          </section>
        </div>

        <footer className="legal-footer">
          <LanguageSelector />
        </footer>
      </div>
    </div>
  );
}
