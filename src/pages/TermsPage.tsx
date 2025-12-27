import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSelector from '../components/LanguageSelector';
import './LegalPage.css';

export default function TermsPage() {
  const { t } = useTranslation();
  const lastUpdated = '2025-01-01';

  return (
    <div className="legal-page">
      <div className="container">
        <header className="legal-header">
          <Link to="/" className="back-link">
            ← {t('legal.backToHome')}
          </Link>
          <h1>{t('legal.termsTitle')}</h1>
          <p className="last-updated">{t('legal.termsLastUpdated', { date: lastUpdated })}</p>
        </header>

        <div className="legal-content">
          <p className="legal-intro">{t('legal.termsIntro')}</p>

          <section className="legal-section">
            <h2>{t('legal.termsUseTitle')}</h2>
            <p>{t('legal.termsUseContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.termsContentTitle')}</h2>
            <p>{t('legal.termsContentContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.termsDataTitle')}</h2>
            <p>{t('legal.termsDataContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.termsDisclaimerTitle')}</h2>
            <p>{t('legal.termsDisclaimerContent')}</p>
          </section>

          <section className="legal-section">
            <h2>{t('legal.termsChangesTitle')}</h2>
            <p>{t('legal.termsChangesContent')}</p>
          </section>
        </div>

        <footer className="legal-footer">
          <LanguageSelector />
        </footer>
      </div>
    </div>
  );
}
