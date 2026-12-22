import { useState } from 'react';
import { useIntl } from 'react-intl';
import { useParams } from 'react-router-dom';
import { AssistantVisibleProgram, BenjiOnrampResponse, postBenjiOnramp } from '../../../apiCalls';
import { HttpError } from '../../../Assets/httpError';
import { formatWaitTime } from './formatWaitTime';

type UseBenjiOnrampSubmitOptions = {
  /** The language the texts and Benji's SMS conversation use. */
  language: string;
  /** What the results page shows. Undefined lets benefits-api fall back to its own filters. */
  visiblePrograms?: AssistantVisibleProgram[];
  onSuccess: (response: BenjiOnrampResponse) => void;
};

type UseBenjiOnrampSubmitReturn = {
  apiError: string | null;
  isSubmitting: boolean;
  clearApiError: () => void;
  /** `phone` is the 10 digits the form validated, without +1. */
  onSubmit: (phone: string) => Promise<void>;
};

// The on-ramp's refusals that need their own words (benefits-api
// docs/BENJI_SMS_ONRAMP.md). Everything else is "try again", as Save My Results
// says: right for a conflict or a failed send, though not for the rare 10-digit
// number the API won't read as a US number (`invalid_phone`).
const DAILY_CAP = 'onramp_daily_cap';
const THROTTLED = 'onramp_throttled';
// Also what a number that texted STOP gets: the API answers the two alike on purpose,
// so a results link can't reveal who opted out. Hence the START hint.
const UNTEXTABLE = 'untextable_number';

/** Sends the results link and the invitation to text Benji (MFB-3059's endpoint). */
export function useBenjiOnrampSubmit({
  language,
  visiblePrograms,
  onSuccess,
}: UseBenjiOnrampSubmitOptions): UseBenjiOnrampSubmitReturn {
  const { uuid } = useParams();
  const { formatMessage, locale } = useIntl();
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearApiError = () => setApiError(null);

  const genericError = () =>
    formatMessage({
      id: 'emailResults.error',
      defaultMessage: 'Failed to send. Please try again.',
    });

  const errorMessage = (error: unknown): string => {
    if (!(error instanceof HttpError)) {
      return genericError();
    }
    if (error.code === DAILY_CAP) {
      return formatMessage({
        id: 'saveMyResults.benjiDailyCap',
        defaultMessage: "We've sent a lot of texts today. Please try again tomorrow.",
      });
    }
    if (error.code === THROTTLED) {
      const limited = formatMessage({
        id: 'saveMyResults.benjiThrottled',
        defaultMessage: "We can't send any more texts right now. Please try again later.",
      });
      const wait = error.retryAfterSeconds === null ? null : formatWaitTime(error.retryAfterSeconds, locale);
      if (wait === null) {
        return limited;
      }
      // The duration stays outside the translated text: see formatWaitTime.
      const waitLabel = formatMessage({ id: 'saveMyResults.rateLimitedWaitTime', defaultMessage: 'Wait time' });
      return `${limited} ${waitLabel}: ${wait}`;
    }
    if (error.code === UNTEXTABLE) {
      return formatMessage({
        id: 'saveMyResults.benjiUntextable',
        defaultMessage:
          "This number can't receive text messages. Please try a different number. If you replied STOP before, text START to us first.",
      });
    }
    return genericError();
  };

  const onSubmit = async (phone: string) => {
    if (uuid === undefined) {
      setApiError(genericError());
      return;
    }
    setApiError(null);
    setIsSubmitting(true);
    try {
      const response = await postBenjiOnramp({
        screen: uuid,
        phone: '+1' + phone,
        language,
        visible_programs: visiblePrograms,
      });
      onSuccess(response);
    } catch (error) {
      setApiError(errorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return { apiError, isSubmitting, clearApiError, onSubmit };
}
