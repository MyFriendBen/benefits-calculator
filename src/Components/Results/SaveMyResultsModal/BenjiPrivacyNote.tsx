import { FormattedMessage } from 'react-intl';
import './SaveMyResultsModal.css';

/**
 * The privacy note for a text that starts a Benji conversation (MFB-3060). Replaces
 * "We will not store your ... cell phone number", which stops being true: the on-ramp
 * keeps a keyed hash of the number so Benji can answer replies.
 */
const BenjiPrivacyNote = () => (
  <p className="save-my-results-privacy-note">
    <FormattedMessage
      id="saveMyResults.benjiPrivacyNote"
      defaultMessage="We keep a scrambled code of your number, never the number itself, so Benji can answer your texts."
    />
  </p>
);

export default BenjiPrivacyNote;
