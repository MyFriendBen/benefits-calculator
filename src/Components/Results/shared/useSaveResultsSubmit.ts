import { useState } from 'react';
import { useIntl } from 'react-intl';
import { useParams } from 'react-router-dom';
import { postMessage } from '../../../apiCalls';
import { HttpError } from '../../../Assets/httpError';
import { formatRetryAfter } from './formatRetryAfter';

type PostMessagePayload = Parameters<typeof postMessage>[0];

type UseSaveResultsSubmitOptions<TData> = {
  buildPayload: (data: TData) => Omit<PostMessagePayload, 'screen'>;
  onSuccess: () => void;
};

type UseSaveResultsSubmitReturn<TData> = {
  apiError: string | null;
  isSubmitting: boolean;
  clearApiError: () => void;
  onSubmit: (data: TData) => Promise<void>;
};

// Statuses the Save My Results endpoint answers with on purpose.
const TOO_MANY_REQUESTS = 429;
// Twilio refused the number itself: a landline, an unassigned number, or one that replied STOP.
const UNTEXTABLE_NUMBER = 422;

export function useSaveResultsSubmit<TData>({
  buildPayload,
  onSuccess,
}: UseSaveResultsSubmitOptions<TData>): UseSaveResultsSubmitReturn<TData> {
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

  // Trying again right away can't work for a send limit or a number that can't
  // take texts, so those say what will: waiting, or another way to save.
  const errorMessage = (error: unknown): string => {
    if (!(error instanceof HttpError)) {
      return genericError();
    }
    if (error.status === TOO_MANY_REQUESTS) {
      const when = error.retryAfterSeconds === null ? null : formatRetryAfter(error.retryAfterSeconds, locale);
      if (when === null) {
        return formatMessage({
          id: 'saveMyResults.rateLimitedLater',
          defaultMessage:
            "We can't send any more results right now. Please try again later, or go back and copy the link to your results.",
        });
      }
      return formatMessage(
        {
          id: 'saveMyResults.rateLimited',
          defaultMessage:
            "We can't send any more results right now. Please try again {when}, or go back and copy the link to your results.",
        },
        { when },
      );
    }
    if (error.status === UNTEXTABLE_NUMBER) {
      return formatMessage({
        id: 'saveMyResults.untextableNumber',
        defaultMessage:
          "This number can't receive text messages. Please try a different number, or go back to save your results by email or by copying the link.",
      });
    }
    return genericError();
  };

  const onSubmit = async (data: TData) => {
    if (uuid === undefined) {
      setApiError(genericError());
      return;
    }
    setApiError(null);
    setIsSubmitting(true);
    try {
      await postMessage({ screen: uuid, ...buildPayload(data) });
      onSuccess();
    } catch (error) {
      // Network or server error — surface to user rather than swallowing
      setApiError(errorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return { apiError, isSubmitting, clearApiError, onSubmit };
}
