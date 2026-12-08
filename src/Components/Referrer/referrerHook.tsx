import { useState } from 'react';
import { FormattedMessageType, QuestionName } from '../../Types/Questions';
import { UiOption } from './uiOptions';

type ReferrerOptions<T> = {
  default: T;
  [key: string]: T | undefined;
};

export type HeaderStyle = 'light' | 'dark';

// Each limit is a CSS length. A width limit left out falls back to the room the header leaves the logo;
// a height limit left out isn't applied.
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

// A call, text or web link that partner text places with a {name} placeholder. The screener builds the
// link from this config, so translated text carries no markup: a call or text link shows its number as
// written here, and a web link shows its own (translated) text.
export type PartnerLink = { tel: string } | { sms: string } | { url: LocalizedUrl; text: PartnerMessage };

// The partner information section between the screener and the footer. All of its text is plain. A
// help panel item's text and note, and a text block, can place {phone} (a call link to the referrer's
// footerPhone) and the links they declare in "links"; a help panel item's label is its heading.
export type HelpPanelItem = {
  type: 'phone' | 'text' | 'chat' | 'form';
  label: PartnerMessage;
  text: PartnerMessage;
  note?: PartnerMessage;
  links?: Record<string, PartnerLink>;
};

export type PartnerInfoBlock =
  | { type: 'text'; text: PartnerMessage; links?: Record<string, PartnerLink> }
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
