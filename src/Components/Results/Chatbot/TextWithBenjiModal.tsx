import SmsIcon from '@mui/icons-material/Sms';
import { useState } from 'react';
import { FormattedMessage } from 'react-intl';
import { AssistantVisibleProgram } from '../../../apiCalls';
import { useTrackEvent } from '../../../Assets/analytics';
import { useSupportedLocale } from '../../LanguageSelect/LanguageSelect';
import ModalShell from '../shared/ModalShell';
import SuccessView from '../shared/SuccessView';
import SaveViaSMSForm from '../SaveMyResultsModal/SaveViaSMSForm';
import BenjiPrivacyNote from '../SaveMyResultsModal/BenjiPrivacyNote';
import '../shared/ModalShell.css';

type TextWithBenjiModalProps = {
  visiblePrograms?: AssistantVisibleProgram[];
  onClose: () => void;
};

/**
 * "Text with Benji", opened from the chat widget (MFB-3060). The Save My Results SMS
 * form with the consent sentence required: ticking it is the point of being here.
 * Texts go in the language the person is reading, as Benji's web chat does.
 */
const TextWithBenjiModal = ({ visiblePrograms, onClose }: TextWithBenjiModalProps) => {
  const language = useSupportedLocale();
  const [sent, setSent] = useState(false);
  const track = useTrackEvent();

  const handleClose = () => {
    track('screener_results_save', { save_channel: 'benji_sms', save_action: 'close' });
    onClose();
  };

  if (sent) {
    return (
      <SuccessView
        title={<FormattedMessage id="saveMyResults.successTitle" defaultMessage="Results Sent" />}
        subtitle={
          <FormattedMessage id="saveMyResults.successSubtitle" defaultMessage="Your results are on their way!" />
        }
        doneLabel={<FormattedMessage id="saveMyResults.successClose" defaultMessage="Done" />}
        onClose={handleClose}
      />
    );
  }

  return (
    <ModalShell
      headerIcon={<SmsIcon />}
      title={<FormattedMessage id="chatbot.textWithBenji" defaultMessage="Text with Benji" />}
      subtitle={<FormattedMessage id="saveMyResults.smsSubtitle" defaultMessage="Enter your phone number" />}
      onClose={handleClose}
    >
      <SaveViaSMSForm
        language={language}
        benjiConsent="required"
        visiblePrograms={visiblePrograms}
        onSuccess={() => {
          track('screener_results_save', {
            save_channel: 'benji_sms',
            save_language: language,
            save_action: 'send',
          });
          setSent(true);
        }}
      />
      <BenjiPrivacyNote />
    </ModalShell>
  );
};

export default TextWithBenjiModal;
