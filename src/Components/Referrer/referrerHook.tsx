import { useState } from 'react';
import { FormattedMessageType, QuestionName } from '../../Types/Questions';
import { UiOption } from './uiOptions';

type ReferrerOptions<T> = {
  default: T;
  [key: string]: T | undefined;
};

export type HeaderStyle = 'light' | 'dark';

// Each limit is a CSS length; a limit left out isn't applied.
export type LogoSize = {
  maxHeight?: string;
  maxWidth?: string;
  mobileMaxWidth?: string;
} | null;

// One URL for every language, or one per language code (always including "en-us").
export type LocalizedUrl = string | { [language: string]: string };

export type PartnerMessage = { id: string; defaultMessage: string };

export type HeaderLink = {
  label: PartnerMessage;
  url: LocalizedUrl;
};

// The partner information section between the screener and the footer. Its text may say {phone}
// for the referrer's footerPhone and use <b> for bold. A phone item whose value is "{phone}" dials
// footerPhone. Phone and text items show the label above the number; chat and form items make the
// label the link.
export type HelpPanelItem =
  | { type: 'phone' | 'text'; label: PartnerMessage; value: string; note?: PartnerMessage }
  | { type: 'chat' | 'form'; label: PartnerMessage; value: LocalizedUrl; note?: PartnerMessage };

export type PartnerInfoBlock =
  | { type: 'text'; text: PartnerMessage }
  | { type: 'link'; text: PartnerMessage; url: LocalizedUrl }
  | { type: 'image'; source: string; alt: PartnerMessage };

export type PartnerInfo = {
  helpPanel: { heading: PartnerMessage; items: HelpPanelItem[] } | null;
  blocks: PartnerInfoBlock[];
};

export type StepDirectory = QuestionName[] | { default: QuestionName[]; [key: string]: QuestionName[] };

export type ReferrerData = {
  theme: ReferrerOptions<string>;
  logoSource: ReferrerOptions<string>;
  faviconSource: ReferrerOptions<string>;
  logoAlt: ReferrerOptions<{ id: string; defaultMessage: string }>;
  logoFooterSource: ReferrerOptions<string>;
  logoFooterAlt: ReferrerOptions<{ id: string; defaultMessage: string }>;
  logoClass: ReferrerOptions<string>;
  footerLogoClass: ReferrerOptions<string>;
  shareLink: ReferrerOptions<string>;
  uiOptions: ReferrerOptions<UiOption[]>;
  stepDirectory: ReferrerOptions<StepDirectory>;
  noResultMessage: ReferrerOptions<FormattedMessageType>;
  defaultLanguage: ReferrerOptions<string>;
  // White label codes offered in the state dropdown; empty means "use the public list"
  stateOptions: ReferrerOptions<string[]>;
  stateName: ReferrerOptions<string>;
  // Partner phone number for a branded footer, formatted for display; empty hides the phone link
  footerPhone: ReferrerOptions<string>;
  // Standard partner page layout
  headerStyle: ReferrerOptions<HeaderStyle>;
  logoSize: ReferrerOptions<LogoSize>;
  headerLinks: ReferrerOptions<HeaderLink[]>;
  partnerInfo: ReferrerOptions<PartnerInfo>;
};

export type ReferrerDataValue<T extends keyof ReferrerData> = ReferrerData[T]['default'];

export default function useReferrer(referrerCode?: string, referrerData?: ReferrerData) {
  const [referrer, setReferrer] = useState<string | undefined>(referrerCode);

  function getReferrer<T extends keyof ReferrerData>(
    key: T,
    defaultValue?: ReferrerDataValue<T>,
  ): ReferrerDataValue<T> {
    if (referrerData === undefined) {
      if (defaultValue !== undefined) return defaultValue;

      throw new Error('referrerData is not loaded yet. Consider adding a default value.');
    }

    if (referrerData[key] === undefined) {
      if (defaultValue !== undefined) return defaultValue;

      throw new Error(`${key} is not in referrerData`);
    }

    return (referrerData[key][referrer ?? 'default'] ?? referrerData[key].default) as ReferrerDataValue<T>;
  }

  return { getReferrer, setReferrer };
}
