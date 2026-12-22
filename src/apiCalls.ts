import { HttpError } from './Assets/httpError';
import { Language } from './Assets/languageOptions';
import { Category, Program } from './Components/CurrentBenefits/CurrentBenefits';
import {
  AdminTokenResponse,
  HasBenefitsProgram,
  ProgramCategoryResponse,
  SendMessageRequestData,
  TranslationResponse,
  UrgentNeedTypeResponse,
  UserRequestData,
} from './Types/ApiCalls';
import { ApiFormData, ApiFormDataReadOnly } from './Types/ApiFormData';
import { EligibilityResults } from './Types/Results';

const apiKey = 'Token ' + process.env.REACT_APP_API_KEY;
const domain = process.env.REACT_APP_DOMAIN_URL;

const translationsEndpoint = `${domain}/api/translations/`;
const screensEndpoint = `${domain}/api/screens/`;
const userEndpoint = `${domain}/api/users/`;
const messageEndpoint = `${domain}/api/messages/`;
const benjiOnrampEndpoint = `${domain}/api/assistant/sms/onramp/`;
const apiProgramCategoriesEndPoint = `${domain}/api/program_categories/`;
const apiUrgentNeedTypesEndpoint = `${domain}/api/urgent_need_types/`;
export const configEndpoint = `${domain}/api/configuration/`;
const screenerOptionsEndpoint = `${domain}/api/screener-options/`;
const eligibilityEndpoint = `${domain}/api/eligibility/`;
const authTokenEndpoint = `${domain}/api/auth-token/`;
const getNpsEndpoint = (uuid: string) => `${domain}/api/screens/${uuid}/nps/`;
const assistantConversationsEndpoint = (uuid: string) => `${domain}/api/screens/${uuid}/assistant/conversations/`;
const assistantMessagesEndpoint = (uuid: string, conversationId: string) =>
  `${domain}/api/screens/${uuid}/assistant/conversations/${conversationId}/messages/`;
const assistantMessageRatingEndpoint = (uuid: string, conversationId: string, messageId: string) =>
  `${domain}/api/screens/${uuid}/assistant/conversations/${conversationId}/messages/${messageId}/rating/`;

export type ScreenApiResponse = ApiFormDataReadOnly & ApiFormData;

export const header = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
  Authorization: apiKey,
};

const getTranslations = async (lang: Language) => {
  return fetch(translationsEndpoint + `?lang=${lang}`, {
    method: 'GET',
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<TranslationResponse>;
  });
};

const putUser = (userData: UserRequestData, uuid: string) => {
  return fetch(userEndpoint + uuid + '/', {
    method: 'PUT',
    body: JSON.stringify(userData),
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error('A user with this email or phone number already exists in our system.');
    }
  });
};

const postMessage = async (messageData: SendMessageRequestData) => {
  return fetch(messageEndpoint, {
    method: 'POST',
    body: JSON.stringify(messageData),
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      // Typed, so Save My Results can tell a send limit (429) or a number that
      // can't take texts (422) from any other failure.
      throw HttpError.fromResponse(response);
    }
    return response.json();
  });
};

export type BenjiOnrampRequestData = {
  screen: string;
  /** E.164, +1 only. */
  phone: string;
  /** The language the texts and the SMS conversation use. */
  language: string;
  /** What the results page shows, as for the web start: see `startAssistantConversation`. */
  visible_programs?: AssistantVisibleProgram[];
};

export type BenjiOnrampResponse = {
  /**
   * `invited`: a new binding, the results link and the invitation to reply.
   * `resent`: the same screen again. `results_only`: a shared phone, so the results
   * link without the invitation.
   */
  outcome: 'invited' | 'resent' | 'results_only';
  invited: boolean;
};

// Texts the results link and the invitation to reply to Benji (MFB-3059). Only called
// with the Benji consent sentence ticked, so `consent` is always true; unticked, the
// form posts to `postMessage` as it always has. A refusal throws an HttpError carrying
// the body's `code`, since two 429s (throttled, daily cap) need different words.
const postBenjiOnramp = async (data: BenjiOnrampRequestData): Promise<BenjiOnrampResponse> => {
  const response = await fetch(benjiOnrampEndpoint, {
    method: 'POST',
    body: JSON.stringify({ ...data, consent: true }),
    headers: header,
  });
  if (!response.ok) {
    throw await HttpError.fromResponseWithCode(response);
  }
  return response.json() as Promise<BenjiOnrampResponse>;
};

const getScreen = async (uuid: string) => {
  return fetch(screensEndpoint + uuid, {
    method: 'GET',
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<ScreenApiResponse>;
  });
};

const postScreen = async (partialFormData: ApiFormData) => {
  return fetch(screensEndpoint, {
    method: 'POST',
    body: JSON.stringify(partialFormData),
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<ScreenApiResponse>;
  });
};

const putScreen = async (partialFormData: ApiFormData, uuid: string) => {
  return fetch(screensEndpoint + uuid + '/', {
    method: 'PUT',
    body: JSON.stringify(partialFormData),
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<ScreenApiResponse>;
  });
};

const getEligibility = async (uuid: string, isAdminView?: boolean) => {
  const headerWithLocale = {
    ...header,
  };
  let params = '';
  if (isAdminView) {
    params = '?admin=true';
  }

  return fetch(eligibilityEndpoint + uuid + params, {
    method: 'GET',
    headers: headerWithLocale,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<EligibilityResults>;
  });
};

const getAllLongTermPrograms = async (whiteLabel: string) => {
  const response = await fetch(apiProgramCategoriesEndPoint + whiteLabel, {
    method: 'GET',
    headers: header,
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as ProgramCategoryResponse;

  const categories: Category[] = [];

  for (const category of data) {
    const programs: Program[] = category.programs.map((program) => {
      return {
        name: program.name,
        description: program.website_description,
        link: program.learn_more_link,
      };
    });

    categories.push({ ...category, programs });
  }

  return categories;
};

const getAllNearTermPrograms = async (whiteLabel: string) => {
  const response = await fetch(apiUrgentNeedTypesEndpoint + whiteLabel, {
    method: 'GET',
    headers: header,
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as UrgentNeedTypeResponse;

  const types: Category[] = [];

  for (const type of data) {
    const urgentNeeds: Program[] = type.urgent_needs.map((program) => {
      return {
        name: program.name,
        description: program.website_description,
        link: program.link,
      };
    });

    const { urgent_needs, ...rest } = type;

    types.push({ ...rest, programs: urgentNeeds });
  }
  return types;
};

type NPSScoreData = {
  uuid: string;
  score: number;
};

type NPSReasonData = {
  uuid: string;
  score_reason: string;
};

const postNPSScore = async (data: NPSScoreData) => {
  const { uuid, ...body } = data;
  return fetch(getNpsEndpoint(uuid), {
    method: 'POST',
    body: JSON.stringify(body),
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json();
  });
};

const patchNPSReason = async (data: NPSReasonData) => {
  const { uuid, ...body } = data;
  return fetch(getNpsEndpoint(uuid), {
    method: 'PATCH',
    body: JSON.stringify(body),
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json();
  });
};

const getAuthToken = async (email: string, password: string) => {
  const header = {
    'Content-Type': 'application/json',
  };

  const response = await fetch(authTokenEndpoint, {
    method: 'POST',
    headers: header,
    body: JSON.stringify({
      username: email,
      password: password,
    }),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as AdminTokenResponse;

  return data.token;
};

const getHasBenefitsPrograms = (whiteLabel: string): Promise<HasBenefitsProgram[]> => {
  return fetch(`${screenerOptionsEndpoint}${whiteLabel}/has-benefits-programs/`, {
    method: 'GET',
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<HasBenefitsProgram[]>;
  });
};

export interface ReferralOptionsResponse {
  generic: Record<string, string>;
  partners: Record<string, string>;
  hidden?: Record<string, string>;
}

const getReferralOptions = async (whiteLabel: string, signal?: AbortSignal): Promise<ReferralOptionsResponse> => {
  const response = await fetch(`${screenerOptionsEndpoint}${whiteLabel}/referral-options/`, {
    method: 'GET',
    headers: header,
    signal,
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json() as Promise<ReferralOptionsResponse>;
};

export interface AssistantSuggestedAction {
  type: string;
  label: string;
  url?: string;
}

// +1 thumbs up, -1 thumbs down, null unrated. A union rather than `number` so the
// two thumbs can't be confused with each other or with an arbitrary score anywhere
// between the button and the request body.
export type AssistantRating = 1 | -1 | null;

// Why a reply was rated down. These are STORED CODES, not display text — the label
// for each is a translated string (`chatbot.reason.*`), so the wording can change
// without splitting a code's history in the warehouse. The list is owned by
// benefits-api (`AssistantMessage.RATING_REASON_CHOICES`) and must match it: a code
// the API refuses would render as a dead chip.
export const ASSISTANT_RATING_REASONS = [
  'inaccurate',
  'not_my_results',
  'unanswered',
  'hard_to_follow',
  'other',
] as const;

export type AssistantRatingReason = (typeof ASSISTANT_RATING_REASONS)[number];

export interface AssistantApiMessage {
  message_id: string;
  role: 'user' | 'assistant';
  text: string;
  created_at: string;
  suggested_actions?: AssistantSuggestedAction[];
  // Optional because it is absent from any response produced before MFB-1915
  // deployed, and a cached bundle can outlive a backend release in either direction.
  // Absent and null both mean unrated.
  rating?: AssistantRating;
  // Null whenever the reply was not rated down, and also when it was rated down and
  // the household skipped the chips — which is the common case, not an error.
  rating_reason?: AssistantRatingReason | null;
}

// The screen's other conversation (its SMS one, seen from the web), when it has turns.
// ai-service sends the one with the latest message.
export interface AssistantSiblingActivity {
  channel: string;
  status: string;
  message_count: number;
  // What the person sent, Benji's replies left out.
  user_message_count: number;
  last_message_at: string;
}

export interface AssistantConversationResponse {
  conversation_id: string;
  screen_uuid: string;
  status: string;
  mode: string;
  prompt_version: string;
  messages: AssistantApiMessage[];
  // Optional: absent from responses made before ai-service sent it, and null when the
  // screen has no other conversation with turns.
  sibling_activity?: AssistantSiblingActivity | null;
}

export interface AssistantMessageResponse {
  user_message: AssistantApiMessage;
  assistant_message: AssistantApiMessage;
}

// A program the results page is currently showing the user. BenBot recommends and
// quotes from these, so both fields have to reflect what's on screen.
export interface AssistantVisibleProgram {
  name_abbreviated: string;
  /**
   * `programValue()` — the ANNUAL value in whole USD, which nets out members who
   * already hold the program's insurance.
   *
   * Not literally the string on the card: for the default `value_format` the card
   * renders this divided by 12 with "/month", and when `estimated_value_override` is
   * set it renders prose ("Varies") with no number at all. Annual is what the backend
   * contract expects — ai-service is told these figures are annual totals and converts
   * when it needs a monthly one.
   */
  value: number;
}

// Open (or resume) a Benbot conversation for a screen.
//
// `visiblePrograms` is what the results page is currently rendering. BenBot may only
// recommend programs from the list it is given, so that list has to match what the
// user is actually looking at — otherwise it recommends programs they can't see, or
// quotes a figure they can't find.
//
// This has to come from the client because the relevant filtering only exists here:
// citizenship/legal status, `excludes_programs` mutual exclusions, and per-member
// insurance all run in the browser, and the server's eligibility snapshot stores no
// member breakdown to reproduce them from.
//
// benefits-api can only ever *narrow* using this list, and it bounds `value` by the
// snapshot's own figure — so a bad list degrades the assistant rather than misleading
// the user.
const startAssistantConversation = async (
  uuid: string,
  locale?: string,
  visiblePrograms?: AssistantVisibleProgram[],
): Promise<AssistantConversationResponse> => {
  return fetch(assistantConversationsEndpoint(uuid), {
    method: 'POST',
    body: JSON.stringify({ locale, visible_programs: visiblePrograms }),
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<AssistantConversationResponse>;
  });
};

// Read back a household's existing Benbot conversation, or null if they have none.
//
// GET on the same path the start call POSTs to. Deliberately a different call from
// `startAssistantConversation`, which also resumes by screen but is a WRITE: it
// creates a conversation when there isn't one, and refreshes the stored context
// snapshot when there is. The widget opens on nearly every results page, so using
// the start call to restore a transcript would mint an empty conversation for every
// visitor who never types.
//
// A 404 means "no history yet" — the common case for a first-time visitor — and is
// resolved to `null` HERE, once, so callers can't confuse it with a real failure and
// silently show a blank transcript when the read actually broke.
const getAssistantHistory = async (uuid: string): Promise<AssistantConversationResponse | null> => {
  return fetch(assistantConversationsEndpoint(uuid), {
    method: 'GET',
    headers: header,
  }).then((response) => {
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<AssistantConversationResponse>;
  });
};

// Send a user message to an existing Benbot conversation.
const sendAssistantMessage = async (
  uuid: string,
  conversationId: string,
  text: string,
  clientMessageId?: string,
): Promise<AssistantMessageResponse> => {
  return fetch(assistantMessagesEndpoint(uuid, conversationId), {
    method: 'POST',
    body: JSON.stringify({ text, client_message_id: clientMessageId }),
    headers: header,
  }).then((response) => {
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<AssistantMessageResponse>;
  });
};

// Set, change, or clear the thumbs up/down on one assistant reply (MFB-1915).
//
// Unlike every other assistant call here, this one does NOT reach ai-service:
// benefits-api owns the column and writes it directly. That is invisible from the
// browser except in one way worth knowing — a rating still works while ai-service is
// down, so a failure here is a real failure and not the assistant being unavailable.
//
// PUT with the value rather than a toggle, so the request says what the rating should
// BE. A toggle would depend on the server's current value, and the widget lets a user
// click faster than the round trip: two toggles racing can land in either order and
// leave the row disagreeing with the buttons on screen.
//
// `null` clears. It is sent explicitly rather than omitted — benefits-api rejects a
// body with no `rating` key, deliberately, so that a serialization bug that drops the
// field can't read as "un-rate this".
const rateAssistantMessage = async (
  uuid: string,
  conversationId: string,
  messageId: string,
  rating: AssistantRating,
  reason: AssistantRatingReason | null = null,
): Promise<void> => {
  // `reason` is sent on every call, including as null, because the PUT replaces BOTH
  // fields: the body states the whole feedback. That is what makes picking a chip,
  // switching chips, switching thumbs and un-rating one operation instead of four —
  // and it means the widget never depends on the server remembering a reason it did
  // not just send. benefits-api rejects a reason on anything but a thumbs-down.
  const response = await fetch(assistantMessageRatingEndpoint(uuid, conversationId, messageId), {
    method: 'PUT',
    body: JSON.stringify({ rating, reason: rating === -1 ? reason : null }),
    headers: header,
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
};

export {
  startAssistantConversation,
  getAssistantHistory,
  sendAssistantMessage,
  rateAssistantMessage,
  getTranslations,
  postScreen,
  getScreen,
  putScreen,
  putUser,
  postMessage,
  postBenjiOnramp,
  getEligibility,
  getAllLongTermPrograms,
  getAllNearTermPrograms,
  getAuthToken,
  postNPSScore,
  patchNPSReason,
  getHasBenefitsPrograms,
  getReferralOptions,
};
