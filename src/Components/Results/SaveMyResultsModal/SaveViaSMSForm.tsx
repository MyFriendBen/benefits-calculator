import { useContext } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { FormattedMessage, useIntl } from 'react-intl';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Checkbox, FormControlLabel } from '@mui/material';
import { Context } from '../../Wrapper/Wrapper';
import { AssistantVisibleProgram } from '../../../apiCalls';
import { useSaveResultsSubmit } from '../shared/useSaveResultsSubmit';
import { useBenjiOnrampSubmit } from '../shared/useBenjiOnrampSubmit';
import PhoneNumberInput from '../../Common/PhoneNumberInput';
import ErrorMessageWrapper from '../../ErrorMessage/ErrorMessageWrapper';
import './SaveMyResultsModal.css';

/**
 * Whether the form offers the Benji consent sentence (MFB-3060).
 *
 * - `off`: today's form. Posts to Save My Results only.
 * - `optional`: Save My Results with the `benji_sms` flag on. Unticked, it posts to
 *   Save My Results exactly as `off` does; ticked, to the Benji on-ramp.
 * - `required`: "Text with Benji". The form exists to start that conversation, so it
 *   won't submit unticked.
 */
export type BenjiConsentMode = 'off' | 'optional' | 'required';

/** Which endpoint sent the text: Save My Results, or the Benji on-ramp. */
export type SmsSentVia = 'sms' | 'benji_sms';

type SaveViaSMSFormProps = {
  onSuccess: (via: SmsSentVia) => void;
  /** The language the API should compose the text in. */
  language: string;
  benjiConsent?: BenjiConsentMode;
  /** For the on-ramp: what the results page shows. See `postBenjiOnramp`. */
  visiblePrograms?: AssistantVisibleProgram[];
  /** Told when the box is ticked or unticked, so the modal can say what is kept. */
  onBenjiConsentChange?: (ticked: boolean) => void;
};

const SaveViaSMSForm = ({
  onSuccess,
  language,
  benjiConsent = 'off',
  visiblePrograms,
  onBenjiConsentChange,
}: SaveViaSMSFormProps) => {
  const { formData } = useContext(Context);
  const { formatMessage } = useIntl();

  const phoneErrorMsg = formatMessage({
    id: 'validation-helperText.phoneNumber',
    defaultMessage: 'Please enter a 10 digit phone number',
  });
  const consentRequiredMsg = formatMessage({
    id: 'saveMyResults.benjiConsentRequired',
    defaultMessage: 'Please check the box to get texts from Benji.',
  });

  const schema = z.object({
    phone: z
      .string({ error: () => phoneErrorMsg })
      .trim()
      .transform((value) => value.replace(/\D/g, ''))
      .refine((value) => value.length === 10, { message: phoneErrorMsg }),
    benjiConsent: z.boolean().refine((ticked) => ticked || benjiConsent !== 'required', {
      message: consentRequiredMsg,
    }),
  });

  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { phone: formData.signUpInfo.phone ?? '', benjiConsent: false },
  });

  const save = useSaveResultsSubmit<z.output<typeof schema>>({
    buildPayload: (data) => ({ phone: '+1' + data.phone, type: 'textScreen', language }),
    onSuccess: () => onSuccess('sms'),
  });
  const onramp = useBenjiOnrampSubmit({
    language,
    visiblePrograms,
    onSuccess: () => onSuccess('benji_sms'),
  });

  const apiError = save.apiError ?? onramp.apiError;
  const isSubmitting = save.isSubmitting || onramp.isSubmitting;
  const clearApiError = () => {
    save.clearApiError();
    onramp.clearApiError();
  };

  // A box that isn't shown is never ticked, so `off` can only reach Save My Results.
  const onSubmit = async (data: z.output<typeof schema>) => {
    clearApiError();
    if (benjiConsent !== 'off' && data.benjiConsent) {
      await onramp.onSubmit(data.phone);
    } else {
      await save.onSubmit(data);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="save-my-results-form">
      <label className="save-my-results-field-label">
        <FormattedMessage id="saveMyResults.phoneLabel" defaultMessage="Phone Number" />
      </label>
      <Controller
        name="phone"
        control={control}
        render={({ field }) => (
          <PhoneNumberInput
            value={field.value}
            onChange={(value) => {
              field.onChange(value);
              clearApiError();
            }}
            onBlur={field.onBlur}
            inputRef={field.ref}
            name={field.name}
            error={errors.phone !== undefined || apiError !== null}
            helperText={
              errors.phone !== undefined ? (
                <ErrorMessageWrapper>{errors.phone.message}</ErrorMessageWrapper>
              ) : apiError !== null ? (
                <ErrorMessageWrapper>{apiError}</ErrorMessageWrapper>
              ) : (
                <FormattedMessage id="saveMyResults.phoneHelper" defaultMessage="Enter 10-digit US phone number" />
              )
            }
            sx={{ mb: 0 }}
          />
        )}
      />
      {benjiConsent !== 'off' && (
        <Controller
          name="benjiConsent"
          control={control}
          render={({ field }) => (
            <div className="save-my-results-benji-consent">
              <FormControlLabel
                control={
                  <Checkbox
                    name={field.name}
                    inputRef={field.ref}
                    checked={field.value}
                    onBlur={field.onBlur}
                    onChange={(event) => {
                      field.onChange(event.target.checked);
                      onBenjiConsentChange?.(event.target.checked);
                      clearApiError();
                    }}
                    inputProps={{
                      'aria-required': benjiConsent === 'required',
                      'aria-invalid': errors.benjiConsent !== undefined,
                      'aria-describedby': errors.benjiConsent !== undefined ? 'benji-consent-error' : undefined,
                    }}
                  />
                }
                // The label `consent_version` names (benefits-api CONSENT_VERSION). A
                // change to this wording needs that bumped too.
                label={
                  <FormattedMessage
                    id="saveMyResults.benjiConsent"
                    defaultMessage="I agree to receive text messages from Benji, MyFriendBen's AI assistant, about my results. Message frequency varies; message and data rates may apply. Reply STOP to end, HELP for help."
                  />
                }
              />
              {errors.benjiConsent !== undefined && (
                <div id="benji-consent-error">
                  <ErrorMessageWrapper>{errors.benjiConsent.message}</ErrorMessageWrapper>
                </div>
              )}
            </div>
          )}
        />
      )}
      <div className="save-my-results-form-actions">
        <button type="submit" className="modal-primary-btn" disabled={isSubmitting}>
          <FormattedMessage id="saveMyResults.sendResults" defaultMessage="Send Results" />
        </button>
      </div>
    </form>
  );
};

export default SaveViaSMSForm;
