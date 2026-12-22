import { createContext, useContext } from 'react';
import type { AssistantVisibleProgram } from '../../../apiCalls';

/**
 * Whether the results page may offer Benji by text (MFB-3060), and with what context.
 *
 * Provided by ChatbotProvider, which only mounts with the `benbot` flag on, and only
 * non-null when `benji_sms` is on too. So null, including outside any provider, means
 * "show nothing about texting Benji". Its own module, not Chatbot.tsx, so the Save My
 * Results modal can read it without importing the widget.
 */
export type BenjiSmsOnramp = {
  /** What the results page shows, for the conversation's context. See `postBenjiOnramp`. */
  visiblePrograms?: AssistantVisibleProgram[];
};

export const BenjiSmsOnrampContext = createContext<BenjiSmsOnramp | null>(null);

export function useBenjiSmsOnramp(): BenjiSmsOnramp | null {
  return useContext(BenjiSmsOnrampContext);
}
