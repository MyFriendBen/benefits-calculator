import { useState, useCallback, useMemo, useEffect, useContext } from 'react';
import IosShareIcon from '@mui/icons-material/IosShare';
import EmailIcon from '@mui/icons-material/Email';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import SmsIcon from '@mui/icons-material/Sms';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { FormattedMessage, useIntl } from 'react-intl';
import LanguageSelect, { useSupportedLocale } from '../LanguageSelect/LanguageSelect';
import ModalShell from '../Results/shared/ModalShell';
import ModalOption from '../Results/shared/ModalOption';
import CopyLinkOption from '../Results/shared/CopyLinkOption';
import SuccessView from '../Results/shared/SuccessView';
import { useTrackEvent } from '../../Assets/analytics';
import { useShareMessages } from './useShareMessages';
import { partnerShareLink } from './partnerShareLink';
import { Context } from '../Wrapper/Wrapper';
import { useIsEnergyCalculator } from '../EnergyCalculator/hooks';
import '../Results/shared/ModalShell.css';
import './ShareModal.css';

const SHARE_URL_EMAIL = 'https://screener.myfriendben.org/share/email';
const SHARE_URL_SMS = 'https://screener.myfriendben.org/share/sms';
const SHARE_URL_WHATSAPP = 'https://screener.myfriendben.org/share/whatsapp';
const SHARE_URL_COPY = 'https://screener.myfriendben.org';

function isMobile() {
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function buildGmailUrl(subject: string, body: string) {
  return `https://mail.google.com/mail/?view=cm&to=&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function buildOutlookUrl(subject: string, body: string) {
  return `https://outlook.live.com/owa/?path=/mail/action/compose&subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
}

function buildYahooUrl(subject: string, body: string) {
  return `https://compose.mail.yahoo.com/?to=&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function buildMailtoUrl(subject: string, body: string) {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

type ShareView = 'language' | 'options' | 'email' | 'success';

type ShareModalProps = {
  open: boolean;
  onClose: () => void;
  shareLocation: 'results_popup' | 'footer';
};

const ShareModal = ({ open, onClose, shareLocation }: ShareModalProps) => {
  const intl = useIntl();
  // Sanitized rather than raw `intl.locale`, which can be a stale code that is
  // not offered by this white label — see useSupportedLocale.
  const senderLanguage = useSupportedLocale();
  const [view, setView] = useState<ShareView>('language');
  // The recipient's language, which defaults to the sender's but is deliberately
  // kept separate from it: choosing one here must not re-language the sender's UI.
  const [shareLanguage, setShareLanguage] = useState(senderLanguage);
  const { subject: shareSubject, buildBody, loading: messagesLoading } = useShareMessages(shareLanguage);
  const track = useTrackEvent();
  const { getReferrer } = useContext(Context);
  const isEnergyCalculator = useIsEnergyCalculator();
  // A partner page shares the partner's own link in every channel; see partnerShareLink.
  const partnerLink = partnerShareLink(getReferrer('shareLink', ''), isEnergyCalculator);

  const handleClose = useCallback(() => {
    track('screener_share', { share_location: shareLocation, share_action: 'close' });
    onClose();
    setView('language');
    // Reset to the sender's current language: a stale pick from the last share
    // must not silently carry into the next one.
    setShareLanguage(senderLanguage);
  }, [onClose, track, shareLocation, senderLanguage]);

  const handleBack = useCallback(() => {
    track('screener_share', { share_location: shareLocation, share_action: 'back' });
    setView((current) => (current === 'email' ? 'options' : 'language'));
  }, [track, shareLocation]);

  useEffect(() => {
    if (open) {
      track('screener_share', { share_location: shareLocation, share_action: 'open' });
    }
    // Fire once per modal open — intentionally excludes `track`/`shareLocation` so
    // re-renders while open don't re-fire the impression.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const emailBody = buildBody(partnerLink ?? SHARE_URL_EMAIL);
  const smsBody = buildBody(partnerLink ?? SHARE_URL_SMS);
  const whatsappBody = buildBody(partnerLink ?? SHARE_URL_WHATSAPP);

  const emailProviders = useMemo(
    () => [
      {
        name: 'Gmail',
        url: buildGmailUrl(shareSubject, emailBody),
        icon: (
          <span className="modal-option-provider-icon" aria-hidden="true">
            <img
              src="https://www.google.com/favicon.ico"
              alt=""
              className="modal-option-provider-favicon"
              width="28"
              height="28"
            />
          </span>
        ),
      },
      {
        name: 'Outlook',
        url: buildOutlookUrl(shareSubject, emailBody),
        icon: (
          <span className="modal-option-provider-icon" aria-hidden="true">
            <img
              src="https://outlook.live.com/favicon.ico"
              alt=""
              className="modal-option-provider-favicon"
              width="28"
              height="28"
            />
          </span>
        ),
      },
      {
        name: 'Yahoo Mail',
        url: buildYahooUrl(shareSubject, emailBody),
        icon: (
          <span className="modal-option-provider-icon" aria-hidden="true">
            <img
              src="https://www.yahoo.com/favicon.ico"
              alt=""
              className="modal-option-provider-favicon"
              width="28"
              height="28"
            />
          </span>
        ),
      },
      {
        name: intl.formatMessage({ id: 'sharePopup.appleMail', defaultMessage: 'Apple Mail' }),
        url: buildMailtoUrl(shareSubject, emailBody),
        icon: (
          <span className="modal-option-provider-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
            </svg>
          </span>
        ),
      },
      {
        name: intl.formatMessage({ id: 'sharePopup.otherEmail', defaultMessage: 'Other' }),
        url: buildMailtoUrl(shareSubject, emailBody),
        icon: (
          <span className="modal-option-provider-icon" aria-hidden="true">
            <MailOutlineIcon style={{ fontSize: '1.75rem' }} />
          </span>
        ),
      },
    ],
    [shareSubject, emailBody, intl],
  );

  if (!open) return null;

  if (view === 'language') {
    return (
      <ModalShell
        headerIcon={<IosShareIcon />}
        title={<FormattedMessage id="sharePopup.title" defaultMessage="Share MyFriendBen" />}
        subtitle={
          <FormattedMessage id="sharePopup.languageSubtitle" defaultMessage="What language should we send it in?" />
        }
        onClose={handleClose}
      >
        <div className="share-modal-language-step">
          <LanguageSelect
            id="share-language-select"
            variant="outlined"
            value={shareLanguage}
            onChange={(languageCode) => setShareLanguage(languageCode)}
            label={<FormattedMessage id="sharePopup.languageLabel" defaultMessage="Language" />}
            formControlSx={{ width: '100%' }}
          />
          <div className="share-modal-language-actions">
            <button
              type="button"
              className="modal-primary-btn"
              // The channel options build `sms:`/`mailto:` links as real anchors, so
              // the translated copy has to be in hand before they can be clicked.
              disabled={messagesLoading}
              onClick={() => {
                track('screener_share', {
                  share_location: shareLocation,
                  share_language: shareLanguage,
                  share_action: 'language_selected',
                });
                setView('options');
              }}
            >
              {messagesLoading ? (
                <FormattedMessage id="sharePopup.languageLoading" defaultMessage="Loading..." />
              ) : (
                <FormattedMessage id="sharePopup.languageContinue" defaultMessage="Continue" />
              )}
            </button>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (view === 'success') {
    return (
      <SuccessView
        title={<FormattedMessage id="sharePopup.successTitle" defaultMessage="Link Shared!" />}
        subtitle={<FormattedMessage id="sharePopup.successSubtitle" defaultMessage="Thanks for spreading the word" />}
        doneLabel={<FormattedMessage id="sharePopup.successDone" defaultMessage="Done" />}
        onClose={handleClose}
      />
    );
  }

  if (view === 'email') {
    return (
      <ModalShell
        headerIcon={<IosShareIcon />}
        title={<FormattedMessage id="sharePopup.emailProviderTitle" defaultMessage="Choose email provider" />}
        subtitle={
          <FormattedMessage
            id="sharePopup.emailProviderSubtitle"
            defaultMessage="Select your preferred email service"
          />
        }
        onClose={handleClose}
        onBack={handleBack}
      >
        <div className="modal-options-list">
          {emailProviders.map((provider) => (
            <ModalOption
              key={provider.name}
              icon={provider.icon}
              label={provider.name}
              href={provider.url}
              onClick={() => {
                // Include share_channel: 'email' so all email sends group
                // together without inferring from provider name.
                track('screener_share', {
                  share_location: shareLocation,
                  share_channel: 'email',
                  share_provider: provider.name,
                  share_language: shareLanguage,
                  share_action: 'send',
                });
                setView('success');
              }}
            />
          ))}
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell
      headerIcon={<IosShareIcon />}
      title={<FormattedMessage id="sharePopup.title" defaultMessage="Share MyFriendBen" />}
      subtitle={<FormattedMessage id="sharePopup.subtitle" defaultMessage="Help a friend discover benefits" />}
      onClose={handleClose}
      onBack={handleBack}
    >
      <div className="modal-options-list">
        {isMobile() && (
          <>
            <ModalOption
              icon={
                <span className="modal-option-icon-circle">
                  <SmsIcon />
                </span>
              }
              label={<FormattedMessage id="sharePopup.sms" defaultMessage="SMS" />}
              sublabel={<FormattedMessage id="sharePopup.smsSublabel" defaultMessage="Share via text message" />}
              href={`sms:?body=${encodeURIComponent(smsBody)}`}
              onClick={() => {
                track('screener_share', {
                  share_location: shareLocation,
                  share_channel: 'sms',
                  share_language: shareLanguage,
                  share_action: 'send',
                });
                setView('success');
              }}
            />
            <ModalOption
              icon={
                <span className="modal-option-icon-circle">
                  <WhatsAppIcon />
                </span>
              }
              label={<FormattedMessage id="sharePopup.whatsapp" defaultMessage="WhatsApp" />}
              sublabel={<FormattedMessage id="sharePopup.whatsappSublabel" defaultMessage="Share via WhatsApp" />}
              href={`https://wa.me/?text=${encodeURIComponent(whatsappBody)}`}
              onClick={() => {
                track('screener_share', {
                  share_location: shareLocation,
                  share_channel: 'whatsapp',
                  share_language: shareLanguage,
                  share_action: 'send',
                });
                setView('success');
              }}
            />
          </>
        )}
        <ModalOption
          icon={
            <span className="modal-option-icon-circle">
              <EmailIcon />
            </span>
          }
          label={<FormattedMessage id="sharePopup.email" defaultMessage="Email" />}
          sublabel={<FormattedMessage id="sharePopup.emailSublabel" defaultMessage="Share via email" />}
          onClick={() => {
            track('screener_share', {
              share_location: shareLocation,
              share_channel: 'email',
              share_language: shareLanguage,
              share_action: 'open',
            });
            setView('email');
          }}
        />
        <CopyLinkOption
          url={partnerLink ?? SHARE_URL_COPY}
          label={<FormattedMessage id="sharePopup.copyLink" defaultMessage="Copy Link" />}
          sublabel={<FormattedMessage id="sharePopup.copyLinkSublabel" defaultMessage="Copy link to clipboard" />}
          copiedLabel={<FormattedMessage id="sharePopup.copied" defaultMessage="Copied!" />}
          errorLabel={<FormattedMessage id="sharePopup.copyFailed" defaultMessage="Copy failed" />}
          errorSublabel={
            <FormattedMessage id="sharePopup.copyFailedSublabel" defaultMessage="Could not access clipboard" />
          }
          // Copy Link has no message body to translate, so it carries no language.
          onCopy={() =>
            track('screener_share', { share_location: shareLocation, share_channel: 'copy_link', share_action: 'send' })
          }
        />
      </div>
    </ModalShell>
  );
};

export default ShareModal;
