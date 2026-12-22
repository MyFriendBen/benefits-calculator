// Central catalogue of every analytics event the app emits.
//
// WHY THIS FILE EXISTS:
// All screener analytics events are emitted by the app (not scraped from the DOM
// in GTM). This file is the single source of truth for event names and their
// parameters. Because the payloads are typed, an event fired with a missing or
// misnamed parameter fails to compile — which is what prevents the class of bugs
// we saw when tracking was DOM-scraped (e.g. `[object HTMLElement]` values,
// truncated names, tangled params).
//
// GTM's job is now only to relay these named events to GA4. The event names and
// param keys here ARE the contract GTM/GA4 must mirror (see the analytics
// handoff doc). Keep names snake_case and `screener_`-prefixed.
//
// PRIVACY: never add a parameter that carries PII or identifying values
// (citizenship status, income, raw address, etc.). Emit `screener_uid` and join
// to screener data downstream in dbt/Metabase for any sensitive segmentation.

// Context automatically attached to every event by `useTrackEvent`. Call sites
// never pass these — the hook reads them from the router.
export interface ScreenerContext {
  /** White label / state slug from the route (e.g. "co", "il", "cesn"). */
  screener_state?: string;
  /** The screening UUID from the route; the join key for downstream analysis. */
  screener_uid?: string;
  /** CESN energy path. CESN-only; absent elsewhere and when the path is unknown. */
  screener_path?: 'homeowner' | 'renter';
  /**
   * The partner referrer code the screener was entered with (`?referrer=`), the
   * same value saved as the screen's referrer_code. Lets referrer dashboards scope
   * GA4 events, including steps before a screener_uid exists. Absent without one.
   */
  screener_referrer?: string;
}

// Params common to interactions that happen on a known screener step.
interface StepContext {
  screener_step_name?: string;
  screener_step_number?: number;
}

// A stable, PII-free ordinal for the household member a step/interaction belongs
// to. Derived from the member page (0-based: page N -> member_index N-1), NOT
// from any member attribute, so it carries no identifying data.
interface MemberIndexContext {
  member_index?: number;
}

// Identifies a specific benefit program. Only the stable id is sent; the display
// name is resolved from the id downstream (dbt), so it isn't duplicated onto
// every program event.
interface ProgramContext {
  program_id: string;
}

// Which results-page list a view_item_list impression is for.
export type ItemListName = 'results_programs' | 'results_resources' | 'results_navigators' | 'results_documents';

// One entry in a view_item_list `items` array. These are GA4 ecommerce reserved
// keys, so GA4/BigQuery populate the native `items` RECORD. Per list:
//   programs   — item_id = program_id, item_name = program name
//   resources  — item_name = resource org name (no stable id)
//   navigators — item_id = navigator_id, item_name = name, item_category = parent program_id
//   documents  — item_name = document name, item_category = parent program_id
export interface ItemListItem {
  item_id?: string;
  item_name: string;
  item_category?: string;
  item_list_index?: number;
}

/**
 * The full event map: event name -> its parameter payload.
 *
 * `ScreenerContext` is merged in automatically by `useTrackEvent`, so payloads
 * here only declare the event-specific params.
 */
export interface ScreenerEventMap {
  // ---- Form funnel ----
  screener_form_start: StepContext;
  // One consolidated step event. `step_action` distinguishes landing on a step
  // ('view') from advancing past it ('complete') — that distinction is what
  // makes a real drop-off funnel possible.
  // `member_index` is set only on the per-member-details substep, so a
  // member-detail page view shares the ordinal with the income actions on that
  // same page; absent on all other steps.
  screener_form_step: StepContext & MemberIndexContext & { step_action: 'view' | 'complete' };
  screener_form_complete: {};
  // Emitted once per failed field (not one joined message) so no single param
  // hits GA4's 100-char string cap. `form_field_name` is the canonical field
  // path (array indices normalized, e.g. `members.birthYear`), `form_error_reason`
  // the friendly rule label, and `form_error_count` the total failed fields in
  // that submit, repeated on each event so the submit can be reconstructed.
  screener_form_error: StepContext & {
    form_field_name?: string;
    form_error_reason?: string;
    form_error_count?: number;
  };
  // NOT YET EMITTED — needs a shared form-field wrapper first. Wiring only some
  // steps would produce a partial, misleading dataset, so it's deferred until a
  // single field component exists to instrument once. Tracked in MFB-1268.
  screener_form_field_engaged: StepContext & { form_field_name: string };
  screener_form_back: StepContext;
  // NOT YET EMITTED — reserved for backend submission/API failures (distinct
  // from `screener_form_error`, which is field validation). Wire when there's a
  // central submit handler to hook. Tracked in MFB-1268.
  screener_form_submit_failed: StepContext & { reason?: string };

  // ---- Step interactions ----
  // add / delete = roster changes on the household-basics page.
  // edit_from_summary / delete_from_summary = reopening or removing an already-
  // detailed member from the summary cards — distinct from the basics-page roster.
  screener_household_member: StepContext & { action: 'add' | 'delete' | 'edit_from_summary' | 'delete_from_summary' };
  // `member_index` ties an income add/edit/delete to the member-detail page it
  // happened on (shares the ordinal with that page's screener_form_step view).
  screener_income_source: StepContext & MemberIndexContext & { action: 'add' | 'edit' | 'delete' };
  screener_has_benefits_load_error: StepContext;
  // A referrer's `stateOptions` named states but none resolved to a routable one, so the state
  // dropdown fell back to the public list instead of the referrer's. Always a config/build
  // mismatch — the codes are missing from the API catalog or from ALL_VALID_WHITE_LABELS.
  // `referrer_state_options` is the comma-joined list the config asked for (white label codes,
  // PII-free).
  screener_state_options_unresolved: { referrer_state_options: string };
  screener_language_changed: StepContext & { language_name: string };
  screener_confirmation_edit: { section: string };
  screener_confirmation_proceed: {};
  // Inline "?" tooltip click, sliced by `help_topic` (a step-identifying slug like
  // 'income-frequency') and tagged with the hosting step via StepContext. Not the
  // results-page "More Help / 211" CTA below.
  screener_help_click: StepContext & { help_topic: string };
  // Fired from the Immediate Help tab (location: 'immediate_help_tab') and CESN's
  // bottom button (location: 'results'). Deliberately kept alongside
  // screener_results_tab_click for GA4 continuity — retire once tab_name is confirmed flowing.
  screener_get_help_click: { location?: string };
  // "Visit Website" click on Other Resources Near You — fires from the Immediate Help
  // tab or CESN's standalone more-help page.
  // `resource_name` is the config `label` (a plain string, PII-free);
  // `resource_index` is the item's ordinal on the page.
  screener_more_help_resource_click: { resource_name?: string; resource_index?: number; url?: string };
  // Results "Back to Screener" button — the user returning to edit their answers
  // from results. Distinct from screener_form_back (the in-form step-back button).
  screener_results_back_to_screener: {};

  // ---- Results: outcomes (fired once on results load) ----
  screener_results_loaded: { program_count: number; total_estimated_value?: number };
  screener_results_none_eligible: {};
  screener_results_error: { reference_id?: string };
  screener_results_error_recovery: {};

  // ---- Results: program interactions ----
  screener_apply_click: StepContext & ProgramContext & { url?: string };
  screener_program_more_info: StepContext & ProgramContext;
  screener_program_visit_website: StepContext & ProgramContext & { url?: string };
  screener_program_phone_click: StepContext & ProgramContext;
  screener_program_document_download: StepContext & ProgramContext & { document_name?: string };
  screener_results_tab_click: { tab_name: string };
  // Resource card "More Info" expand — first step of the resource funnel.
  screener_additional_resource_more_info: { resource_name?: string };
  // contact_method distinguishes the website vs phone (tel:) link; phone was
  // previously untracked.
  screener_additional_resource_click: { resource_name?: string; url?: string; contact_method?: 'website' | 'phone' };
  screener_required_program_click: ProgramContext;
  // NOTE: results-page list impressions use the GA4 `view_item_list` event, which
  // is intentionally NOT in this map — it must be emitted via `trackItemList`
  // (which nests items under `ecommerce`), never through `track`/`trackEvent`.
  // Navigator ("Get Help Applying") click, tied to program + specific navigator.
  // Fires INSTEAD of the generic program website/phone events for navigator links
  // (no double-count) and adds the previously-untracked email link.
  screener_navigator_engaged: ProgramContext & {
    navigator_id: number;
    navigator_name: string;
    contact_method: 'website' | 'email' | 'phone';
    url?: string;
  };
  // Results-page scroll depth (results only — form steps force scrolling). Once
  // per depth threshold per tab per screening.
  screener_results_scroll_depth: { depth: 25 | 50 | 75 | 100; tab_name: string };
  // Which filter TYPE was engaged is safe to record; the selected VALUE is not
  // (e.g. citizenship status is PII — never send it). `filter_type` is the
  // category of filter touched, never the chosen option.
  screener_filter_engaged: { filter_type?: string };

  // ---- Share MFB (share the tool with others) ----
  // `share_language` is the language the RECIPIENT will get the message in, not
  // the sender's UI language. Absent on copy_link, which carries no message body.
  screener_share: {
    share_location: 'results_popup' | 'footer';
    share_channel?: 'email' | 'sms' | 'whatsapp' | 'copy_link';
    share_provider?: string;
    share_language?: string;
    share_action: 'open' | 'send' | 'close' | 'back' | 'language_selected';
  };
  screener_share_popup_shown: {};

  // ---- Save My Results (send the user their own results) ----
  // `save_language` is the language the message is composed in, which can differ
  // from the language the screener was taken in. Absent on copy_link, which
  // sends no message.
  // `benji_sms`: a text that also starts a Benji SMS conversation (the consent box
  // ticked on the SMS form, or "Text with Benji" in the chat widget).
  screener_results_save: {
    save_channel?: 'email' | 'sms' | 'copy_link' | 'benji_sms';
    save_language?: string;
    save_action: 'open' | 'send' | 'close' | 'back' | 'language_selected';
  };

  // ---- Links (footer / header / nav) ----
  // `link_location` names the emitting component. The same link_name (e.g.
  // "Privacy Policy") fires from both the footer AND inline on the Disclaimer
  // step; screener_step_name alone can't tell a footer click made while on a
  // step apart from an inline link on that step, so it's needed to distinguish
  // footer chrome from in-step links.
  screener_link_click: StepContext & {
    link_name: string;
    url?: string;
    link_location?: 'header' | 'footer' | 'disclaimer_inline' | 'zip_code_inline' | 'results_needs';
  };
  screener_logo_click: { location: 'header' | 'footer'; logo_name?: string };
  screener_social_click: { network: string };
  screener_feedback_click: { channel: 'survey' | 'email' };

  // ---- BenBot chatbot ----
  // 'auto' = the widget opened itself on results-page load (MFB-1737).
  screener_benbot_opened: { entry: 'fab' | 'auto' };
  screener_benbot_closed: {};
  screener_benbot_message_sent: {};
  screener_benbot_error: {};
  // A render crash caught by ChatbotErrorBoundary (MFB-2222), not a failed send — that
  // is `screener_benbot_error`. 'message' = a message's text failed to format and fell
  // back to raw text (once per distinct text); 'rating' = one reply's rating buttons
  // were dropped; 'widget' = the whole widget was hidden for the rest of the page view.
  screener_benbot_crashed: { scope: 'widget' | 'message' | 'rating' };
  // Thumbs up / down on one reply (MFB-1915). 'cleared' is the user taking a rating
  // BACK, which is its own signal and must not be folded into "never rated" — that is
  // also why the column behind it records the clearing rather than just blanking.
  // `reason` is present only when a chip was picked, which is a minority of
  // thumbs-downs by design — the chips are offered after the rating is already saved
  // and are skippable, so its absence means "skipped", not "missing data".
  screener_benbot_rated: { rating: 'up' | 'down' | 'cleared' };
  // Separate from `screener_benbot_rated` on purpose. Both used to fire from the same
  // call, so every chip press recorded another thumbs-down and one unhappy reply could
  // report three — an overcount that fell hardest on the most engaged households.
  // 'cleared' is a reason taken back, which is not the same as never giving one.
  screener_benbot_rating_reason: { reason: string };

  // ---- NPS survey ----
  screener_nps_score_submitted: { score: number };
  screener_nps_reason_submitted: {};
  screener_nps_reason_skipped: {};

  // ---- Sign up / consent ----
  screener_signup_completed: { email_consent: boolean; sms_consent: boolean };

  // ---- Popups ----
  screener_notification_popup: { action: 'shown' | 'dismiss' | 'minimize' | 'restore' | 'cta_click' };

  // ---- Low-priority UI ----
  screener_document_summary_toggle: { expanded: boolean };

  // ---- CESN Heat Pump Journey ----
  // Privacy: the calculator collects a street address — never send its value.
  // The field event records only that the address field was engaged.
  //
  // section_view is the denominator for the click events: it fires when a section
  // renders, so a click-through rate is clicks / views of the same section.
  //
  // The outbound links (learn more, rebate, the two contractor searches) are
  // emitted here rather than via TrackedOutboundLink so they carry screener_uid /
  // screener_state — the join key Stories 5/6/7 need to tie a click to a screening.
  heat_pump_journey_learn_more_click: { url: string };
  heat_pump_rewiring_america_click: { url: string };
  heat_pump_rebate_link_click: { program?: string; rebate_type?: string; rebate_category?: string; url: string };
  heat_pump_connect_now_find_installer: { url: string };
  heat_pump_connect_now_expand_search: { url: string };
  heat_pump_section_view: {
    // find_contractor_card is the "Whom should I hire?" card on the rebates page;
    // connect_now_page is the ConnectNow page itself — distinct denominators.
    section:
      | 'why_heat_pump'
      | 'bills_impact'
      | 'find_contractor_card'
      | 'connect_now_page'
      | 'rebates'
      | 'calculator'
      | 'contractor_pdf';
  };
  heat_pump_cta_click: { cta: 'calculate_impact' | 'connect_now' };
  heat_pump_calculator_field: {
    field: 'household_type' | 'address' | 'heating_fuel' | 'water_heating' | 'project_type';
  };
  heat_pump_calculator_submit: {
    household_type?: string;
    heating_fuel?: string;
    water_heating?: string;
    project_type?: string;
  };
  heat_pump_calculator_edit: {};
  // error_type is the machine category: the three API/response failures, plus
  // 'validation' for a failed submit (required field missing / invalid). For
  // validation, field + reason name the first failed field and its rule label —
  // PII-safe (rule code only, never the entered value); error_message carries the
  // human-readable text for the generic API 'error' case.
  heat_pump_calculator_error: {
    error_type: 'address_not_supported' | 'error' | 'invalid_response' | 'validation';
    error_message?: string;
    field?: string;
    reason?: string;
  };
  // Fires when Calculate impact is pressed, before validation — the true "clicked
  // the button" count. calculator_submit fires only after validation passes.
  heat_pump_calculator_submit_attempt: {};
  // Annual deltas: negative bill_delta = savings, negative emissions_delta = reduction.
  // Both deltas carry the full median / p20 / p80 range the results UI shows, so
  // trends and ranges can be built for either downstream.
  heat_pump_calculator_result: {
    annual_bill_delta_median?: number;
    annual_bill_delta_p20?: number;
    annual_bill_delta_p80?: number;
    annual_emissions_delta_median?: number;
    annual_emissions_delta_p20?: number;
    annual_emissions_delta_p80?: number;
    project_type?: string;
    // Echoed inputs, so a repeat run with different inputs is unambiguous.
    household_type?: string;
    heating_fuel?: string;
    water_heating?: string;
  };
  heat_pump_pdf_page: { page_number: number };
  heat_pump_pdf_print: {};
  heat_pump_pdf_fullscreen: {};
  // Explicit back-navigation out of a journey page, to tell a deliberate exit
  // apart from silent drop-off.
  heat_pump_back_click: { from: 'calculator' | 'connect_now' };
}

export type ScreenerEventName = keyof ScreenerEventMap;
