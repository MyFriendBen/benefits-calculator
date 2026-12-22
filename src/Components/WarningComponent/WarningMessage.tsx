import { Icon } from '../Icon/Icon';
import './WarningMessage.css';
import ResultsTranslate from '../Results/Translate/Translate';
import { WarningMsg } from '../../Types/Results';
import { useIntl } from 'react-intl';

type WarningMessageProps = {
  warning: WarningMsg;
};

// Values every warning message may reference, e.g. "the {priorYear} tax year". Passed as
// strings so react-intl doesn't format them as numbers ("2,025").
const warningValues = (): Record<string, string> => {
  const currentYear = new Date().getFullYear();

  return {
    currentYear: String(currentYear),
    priorYear: String(currentYear - 1),
  };
};

const WarningMessage = ({ warning }: WarningMessageProps) => {
  const intl = useIntl();

  let translatedLink = '';
  if (warning.link_url.default_message !== '') {
    translatedLink = intl.formatMessage({
      id: warning.link_url.label,
      defaultMessage: warning.link_url.default_message,
    });
  }

  return (
    <div className="warning-message">
      <Icon name="info" className="warning-icon" strokeWidth={2} />
      <p>
        <ResultsTranslate translation={warning.message} values={warningValues()} />
        {translatedLink !== '' && (
          <span className="warning-message-link">
            <a href={translatedLink} target="_blank" className="link-color">
              <ResultsTranslate translation={warning.link_text} />
            </a>
          </span>
        )}
      </p>
    </div>
  );
};

export default WarningMessage;
