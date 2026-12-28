import { FormControl, Select, InputLabel, MenuItem, FormHelperText } from '@mui/material';
import { FormattedMessage, useIntl } from 'react-intl';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import QuestionHeader from '../QuestionComponents/QuestionHeader';
import { useQueryString } from '../QuestionComponents/questionHooks';
import QuestionQuestion from '../QuestionComponents/QuestionQuestion';
import PrevAndContinueButtons from '../PrevAndContinueButtons/PrevAndContinueButtons';
import { Controller, SubmitHandler, useForm } from 'react-hook-form';
import * as z from 'zod';
import ErrorMessageWrapper from '../ErrorMessage/ErrorMessageWrapper';
import { useUpdateWhiteLabelAndNavigate } from '../RouterUtil/RedirectToWhiteLabel';
import QuestionDescription from '../QuestionComponents/QuestionDescription';
import { zodResolver } from '@hookform/resolvers/zod';
import { OTHER_PAGE_TITLES } from '../../Assets/pageTitleTags';
import { usePageTitle } from '../Common/usePageTitle';
import { useTrackEvent } from '../../Assets/analytics';
import { PRE_DIRECTORY_STEP_IDS } from '../../Assets/analytics/stepIds';
import { useStateOptions } from '../../Assets/stateOptions';

const SELECT_STATE_STEP_ANALYTICS_ID = PRE_DIRECTORY_STEP_IDS.selectState;

const SelectStatePage = () => {
  const { whiteLabel, uuid } = useParams();
  const states = useStateOptions();

  const queryString = useQueryString();
  const navigate = useNavigate();
  const track = useTrackEvent();

  usePageTitle(OTHER_PAGE_TITLES.state);

  // This page is outside QuestionComponentContainer (reached only when no
  // whiteLabel is resolved yet), so it tracks its own view.
  useEffect(() => {
    track('screener_form_step', {
      screener_step_name: SELECT_STATE_STEP_ANALYTICS_ID,
      step_action: 'view',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { formatMessage } = useIntl();

  const stateErrorMessage = formatMessage({ id: 'stateStep.error', defaultMessage: 'Please select a state' });

  // The message goes on the check as well as the type: zod 4 does not carry it from the schema to chained checks.
  const formSchema = z.object({
    state: z.string({ error: () => stateErrorMessage }).min(1, stateErrorMessage),
  });

  type FormSchema = z.infer<typeof formSchema>;

  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      state: whiteLabel ?? '',
    },
  });

  const updateWhiteLabelAndNavigate = useUpdateWhiteLabelAndNavigate();

  const submitHandler: SubmitHandler<FormSchema> = ({ state }) => {
    track('screener_form_step', {
      screener_step_name: SELECT_STATE_STEP_ANALYTICS_ID,
      step_action: 'complete',
    });
    let navUrl = `/${state}/step-2${queryString}`;
    if (uuid !== undefined) {
      navUrl = `/${state}/${uuid}/step-2${queryString}`;
    }
    updateWhiteLabelAndNavigate(state, navUrl);
  };

  const createMenuItems = () => {
    const disabledSelectMenuItem = (
      <MenuItem value="disabled-select" key="disabled-select" disabled>
        <FormattedMessage id="selectState.disabledItem" defaultMessage="Choose your state" />
      </MenuItem>
    );

    const dropdownMenuItems = states.map(({ code, name }) => {
      return (
        <MenuItem value={code} key={code}>
          {name}
        </MenuItem>
      );
    });

    return [disabledSelectMenuItem, dropdownMenuItems];
  };

  const backNavigationFunction = () => {
    if (uuid !== undefined && whiteLabel !== undefined) {
      navigate(`/${whiteLabel}/${uuid}/step-1${queryString}`);
      return;
    }

    navigate(`/step-1${queryString}`);
  };

  return (
    <main className="benefits-form" data-step-id="select-state">
      <QuestionHeader>
        <FormattedMessage id="stateStep.header" defaultMessage="Before you begin..." />
      </QuestionHeader>
      <QuestionQuestion>
        <FormattedMessage id="stateStep.question" defaultMessage="What is your state?" />
      </QuestionQuestion>
      <QuestionDescription>
        <FormattedMessage id="stateStep.missingState.1" defaultMessage="Don't see your state? Click " />
        <a href="https://www.myfriendben.org/" className="link-color">
          <FormattedMessage id="stateStep.missingState.link" defaultMessage="here" />
        </a>
      </QuestionDescription>
      <form onSubmit={handleSubmit(submitHandler)}>
        <FormControl sx={{ mt: 1, mb: 2, minWidth: 210, maxWidth: '100%' }} error={errors.state !== undefined}>
          <InputLabel id="state-select-label">
            <FormattedMessage id="stateStep.placeholder" defaultMessage="State" />
          </InputLabel>
          <Controller
            name="state"
            control={control}
            rules={{ required: true }}
            render={({ field }) => (
              <>
                <Select
                  {...field}
                  labelId="state-select-label"
                  id="state-source-select"
                  label={<FormattedMessage id="stateStep.placeholder" defaultMessage="State" />}
                >
                  {createMenuItems()}
                </Select>
                {errors.state !== undefined && (
                  <FormHelperText>
                    <ErrorMessageWrapper>{errors.state.message}</ErrorMessageWrapper>
                  </FormHelperText>
                )}
              </>
            )}
          />
        </FormControl>
        <div style={{ marginTop: '1rem' }}>
          <PrevAndContinueButtons backNavigationFunction={backNavigationFunction} />
        </div>
      </form>
    </main>
  );
};

export default SelectStatePage;
