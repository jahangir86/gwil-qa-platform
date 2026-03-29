import fs from 'node:fs';
import path from 'node:path';

import { createClient } from '@supabase/supabase-js';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const lines = fs.readFileSync(filePath, 'utf8').split('\n');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, '');

    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.resolve('.env.local'));

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

function localized(text) {
  return {
    en: text,
    ru: text,
    hi: text,
  };
}

function step(instruction, expectedResult) {
  return {
    instruction_en: instruction,
    instruction_ru: instruction,
    instruction_hi: instruction,
    expected_result_en: expectedResult,
    expected_result_ru: expectedResult,
    expected_result_hi: expectedResult,
  };
}

function testCase(title, steps) {
  return {
    title: localized(title),
    steps: steps.map((entry, index) => ({
      step_number: index + 1,
      ...entry,
    })),
  };
}

function daysFromNow(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(18, 0, 0, 0);
  return date.toISOString();
}

const campaignPack = [
  {
    title: localized('Core game flow smoke'),
    description: localized(
      'Goal: validate one full GWIL round from session creation to score history. Use two accounts. Done when every case has a result and every failure has a linked bug.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['manual_functional', 'exploratory', 'regression', 'mobile_device'],
    priority: 'critical',
    status: 'active',
    deadline: daysFromNow(7),
    maxTesters: 15,
    testCases: [
      testCase('Create a new session and choose a category', [
        step('Open GWIL, start a new game, and choose Movies.', 'A new session opens and the Movies category is active.'),
        step('Repeat the same flow for Music and Books.', 'Each category opens the correct picker and no session state is lost.'),
        step('Return to the previous screen and reopen the session.', 'The session still exists and the chosen category is correct.'),
      ]),
      testCase('Pick Top 3 favorites and submit choices', [
        step('Choose three favorites in the active category.', 'The app allows exactly three picks and shows the current selection clearly.'),
        step('Change the order of the picks before submitting.', 'The saved Top 3 order matches the final order shown before submit.'),
        step('Submit the selection.', 'Submission succeeds and the session moves to the next step without duplicate saves.'),
      ]),
      testCase('Share an invite link and let a friend join', [
        step('Generate an invite link from the session.', 'A valid share link is created with no error state.'),
        step('Open the link on a second device or browser.', 'The friend can join the correct session directly from the link.'),
        step('Confirm both players see the same session details.', 'Session name, category, and player state are consistent for both players.'),
      ]),
      testCase('Complete guesses from both sides', [
        step('Player one enters guesses for player two.', 'All guess inputs save correctly and stay visible before submit.'),
        step('Player two enters guesses for player one.', 'Both players can finish independently without blocking each other.'),
        step('Submit both sides.', 'The round completes only after both submissions are accepted.'),
      ]),
      testCase('Verify GWIL score and score breakdown', [
        step('Open the score screen after both players submit.', 'A final GWIL score is shown with no missing values.'),
        step('Open the score breakdown details.', 'The breakdown matches the actual picks and guesses from both players.'),
        step('Compare the visible score with the breakdown math.', 'The total score matches the per-item breakdown.'),
      ]),
      testCase('Play another round and check history', [
        step('Use Play again or start a new category from the completed round.', 'A second round starts cleanly without overwriting the first one.'),
        step('Finish the second round.', 'The second result saves successfully.'),
        step('Open session history or past scores.', 'Both rounds appear in history with the correct categories and scores.'),
      ]),
      testCase('Recover from network loss during a round', [
        step('Begin a round and then disable the network before submit.', 'The app shows a clear error or retry state.'),
        step('Reconnect and submit again.', 'The round can continue without creating duplicates or losing previous choices.'),
        step('Verify the final score flow still works.', 'The finished round is correct after reconnect.'),
      ]),
      testCase('Long names and special characters inside a session', [
        step('Use long display names and names with emoji or non-Latin characters.', 'Names render without crashes or broken layout.'),
        step('Create and complete a round with those names.', 'The session flow works end to end.'),
        step('Check invite, score, and history screens.', 'Names stay readable and consistent across all major screens.'),
      ]),
    ],
  },
  {
    title: localized('Account and sign-in checks'),
    description: localized(
      'Goal: verify that account creation, login, logout, profile updates, and session persistence are stable. Done when the tester can complete the full auth cycle without getting blocked.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['manual_functional', 'regression', 'mobile_device', 'cross_browser'],
    priority: 'high',
    status: 'active',
    deadline: daysFromNow(8),
    maxTesters: 12,
    testCases: [
      testCase('Create a new account with email', [
        step('Open sign up and create a new account with a fresh email.', 'Account creation completes with a clear success state.'),
        step('Close and reopen the app or tab.', 'The new account stays signed in if the product is meant to persist sessions.'),
        step('Open the profile screen.', 'The new account data is visible and editable.'),
      ]),
      testCase('Log in with an existing account', [
        step('Open the login screen and use valid credentials.', 'Login succeeds on the first try.'),
        step('Refresh the page or reopen the app.', 'The session restores correctly.'),
        step('Open one protected screen after login.', 'The protected screen loads without a loop or blank state.'),
      ]),
      testCase('Handle invalid credentials clearly', [
        step('Try to log in with the wrong password.', 'The app blocks access and shows a clear non-technical error.'),
        step('Fix the password and try again.', 'Login succeeds after entering the correct password.'),
        step('Check there is no stale loading state left behind.', 'The app is usable after the failed attempt.'),
      ]),
      testCase('Log out cleanly', [
        step('Log in to a valid account.', 'The dashboard loads normally.'),
        step('Use the logout action.', 'The session is cleared and the app returns to a public screen.'),
        step('Open a protected URL directly.', 'Protected routes redirect to login when the session is gone.'),
      ]),
      testCase('Update the profile and keep the changes', [
        step('Open profile settings and change display name or language.', 'The profile saves without error.'),
        step('Refresh the app after saving.', 'The new profile values remain saved.'),
        step('Open another screen that shows the profile data.', 'The updated data is used everywhere.'),
      ]),
      testCase('Check password reset flow', [
        step('Start a password reset request.', 'The app confirms the request without exposing sensitive account details.'),
        step('Complete the reset through the delivered flow if available.', 'The new password is accepted.'),
        step('Log in with the new password.', 'The account is accessible with the updated credentials.'),
      ]),
      testCase('Verify session persistence across reopen', [
        step('Log in successfully.', 'The app reaches the dashboard.'),
        step('Fully close the app or browser tab, then reopen it.', 'The session restores if persistence is expected.'),
        step('Navigate to a protected screen.', 'Protected content still loads for the active session.'),
      ]),
      testCase('Check behavior on a second device or browser', [
        step('Log in to the same account on two devices or browsers.', 'Both sessions can authenticate successfully.'),
        step('Perform a profile change on one device.', 'The other device eventually reflects the new profile data.'),
        step('Log out on one device.', 'The other device behavior matches the intended product rules.'),
      ]),
    ],
  },
  {
    title: localized('Invite links and sharing'),
    description: localized(
      'Goal: verify that invite links and share actions work from creation to join. Done when testers can create a link, open it on another device, and land in the correct session.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['manual_functional', 'exploratory', 'mobile_device', 'cross_browser'],
    priority: 'high',
    status: 'active',
    deadline: daysFromNow(9),
    maxTesters: 10,
    testCases: [
      testCase('Generate an invite from iOS', [
        step('Create a fresh session on iOS.', 'The session is ready for sharing.'),
        step('Use the share action to generate the link.', 'The link is created with no error.'),
        step('Copy the link and open it elsewhere.', 'The link opens the expected session.'),
      ]),
      testCase('Generate an invite from Android', [
        step('Create a fresh session on Android.', 'The session is ready for sharing.'),
        step('Use the share action to generate the link.', 'The link is created with no error.'),
        step('Open the link on another device.', 'The correct session opens.'),
      ]),
      testCase('Generate an invite from the web app', [
        step('Create a session on the web version.', 'The session enters the shareable state.'),
        step('Use copy link or share.', 'The link is copied or shared successfully.'),
        step('Open the link in a new browser context.', 'The join screen opens for the same session.'),
      ]),
      testCase('Open invite links with the app installed', [
        step('Use a device where the GWIL app is installed.', 'The device is ready for deep link testing.'),
        step('Open an invite link from a message or browser.', 'The link opens in the app or the intended in-app experience.'),
        step('Join the session.', 'The player lands in the correct session.'),
      ]),
      testCase('Open invite links without the app installed', [
        step('Use a device without the GWIL app installed.', 'The device is ready for fallback testing.'),
        step('Open an invite link.', 'The link falls back to the intended web or store destination.'),
        step('Confirm the fallback path is not broken.', 'The user can still understand how to proceed.'),
      ]),
      testCase('Share through common messaging targets', [
        step('Share a link through WhatsApp, Telegram, iMessage, or another common app.', 'The share sheet opens and the target receives the link.'),
        step('Open the received link.', 'The join experience still works after passing through the target app.'),
        step('Repeat with copy-to-clipboard.', 'Clipboard paste produces the same working link.'),
      ]),
    ],
  },
  {
    title: localized('UI, layout, and device coverage'),
    description: localized(
      'Goal: check that GWIL looks stable on small phones, large phones, tablets, and desktop web. Done when key screens stay readable, tappable, and visually consistent.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['ui_ux', 'regression', 'accessibility', 'mobile_device', 'cross_browser'],
    priority: 'high',
    status: 'active',
    deadline: daysFromNow(10),
    maxTesters: 12,
    testCases: [
      testCase('Check small phone layouts', [
        step('Open the main game screens on a small phone size.', 'Nothing critical is cut off or hidden.'),
        step('Scroll through the full game flow.', 'All sections remain usable on the smaller viewport.'),
        step('Tap the primary actions.', 'Buttons remain reachable and easy to tap.'),
      ]),
      testCase('Check tablet layouts', [
        step('Open the main screens on a tablet.', 'The layout expands cleanly without awkward empty gaps.'),
        step('Play a full round.', 'Interactive elements still feel correctly sized for tablet use.'),
        step('Check rotation if supported.', 'Landscape and portrait layouts remain stable.'),
      ]),
      testCase('Check dark mode visuals', [
        step('Use the app in dark mode if supported.', 'Text remains readable and surfaces look intentional.'),
        step('Open game, score, and profile screens.', 'Important contrast and hierarchy remain clear.'),
        step('Check overlays and modals.', 'They remain readable and layered correctly.'),
      ]),
      testCase('Check light mode visuals', [
        step('Use the app in light mode if supported.', 'The UI remains readable and polished.'),
        step('Move through the main flow and score screens.', 'Spacing, contrast, and icon visibility stay consistent.'),
        step('Check inputs and disabled states.', 'States are still obvious in light mode.'),
      ]),
      testCase('Check loading, empty, and error states', [
        step('Open screens that load remote content.', 'Loading states are visible and do not look broken.'),
        step('Find screens with no data or use a new account.', 'Empty states explain what to do next.'),
        step('Trigger a network or validation error.', 'Errors are clear and do not trap the user.'),
      ]),
      testCase('Check tap targets and motion quality', [
        step('Tap small buttons, chips, and close actions.', 'Targets are large enough to hit reliably.'),
        step('Move through animated transitions.', 'Animations feel smooth and do not block input.'),
        step('Watch for jank or visual jumps.', 'The UI does not visibly stutter during normal use.'),
      ]),
    ],
  },
  {
    title: localized('Localization review, English, Russian, Hindi'),
    description: localized(
      'Goal: review the three shipping languages for correctness and layout quality. Done when the tester checks the main flows in each language and files every translation or formatting issue.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['localization', 'manual_functional', 'ui_ux'],
    priority: 'high',
    status: 'active',
    deadline: daysFromNow(11),
    maxTesters: 9,
    testCases: [
      testCase('Switch language and keep the selection', [
        step('Switch from English to Russian or Hindi.', 'The UI changes language immediately.'),
        step('Refresh the app or reopen it.', 'The chosen language stays selected.'),
        step('Move to another screen.', 'The next screen stays in the chosen language.'),
      ]),
      testCase('Review the full flow in English', [
        step('Play through onboarding, gameplay, and score screens in English.', 'Core text is clear and natural.'),
        step('Review menus, buttons, and empty states.', 'No placeholder or broken copy appears.'),
        step('Log any confusing or awkward text.', 'Issues are captured with exact screen context.'),
      ]),
      testCase('Review the full flow in Russian', [
        step('Play through the same core flow in Russian.', 'Core text is understandable and consistent.'),
        step('Check that strings fit the layout.', 'No major truncation or overlap appears.'),
        step('Log any translation, grammar, or context issue.', 'Issues are captured with screenshots if needed.'),
      ]),
      testCase('Review the full flow in Hindi', [
        step('Play through the same core flow in Hindi.', 'Core text is understandable and consistent.'),
        step('Check script rendering and wrapping.', 'Hindi text stays readable with no broken glyphs.'),
        step('Log any translation or layout issue.', 'Issues are recorded clearly.'),
      ]),
      testCase('Review date, time, and number formats', [
        step('Check date and number displays across available screens.', 'Formatting matches the selected language and locale well enough for users.'),
        step('Compare score and count formatting across languages.', 'Numbers remain consistent and readable.'),
        step('Log any inconsistent format.', 'Formatting issues are captured precisely.'),
      ]),
      testCase('Check long text and mixed-script input', [
        step('Use names and text with Latin, Cyrillic, Devanagari, emoji, and mixed scripts.', 'The UI accepts and renders them without breaking.'),
        step('Open score, history, and profile screens.', 'Mixed-script content remains readable.'),
        step('Log any clipping or alignment issue.', 'Every display issue is documented.'),
      ]),
    ],
  },
  {
    title: localized('Performance and edge cases'),
    description: localized(
      'Goal: push the app under weak or unusual conditions. Done when testers cover slow network, reconnect behavior, interruptions, and ugly input data.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['performance', 'exploratory', 'mobile_device', 'network_conditions'],
    priority: 'medium',
    status: 'active',
    deadline: daysFromNow(12),
    maxTesters: 8,
    testCases: [
      testCase('Measure cold start and first usable screen', [
        step('Fully close the app and launch it from cold.', 'The first usable screen appears quickly and without a visible hang.'),
        step('Repeat several times.', 'Launch time is reasonably consistent.'),
        step('Log device model and approximate startup time.', 'Performance notes are recorded.'),
      ]),
      testCase('Use a slow 3G or weak network profile', [
        step('Throttle the network or use a weak real connection.', 'The app still shows clear progress or retry states.'),
        step('Create a session and try to submit selections.', 'Requests eventually succeed or fail cleanly.'),
        step('Log slow or confusing flows.', 'Pain points are documented.'),
      ]),
      testCase('Go offline and reconnect', [
        step('Start a session and then disconnect from the network.', 'The app reflects the offline state clearly.'),
        step('Reconnect and continue the flow.', 'The session can resume without corruption or duplication.'),
        step('Confirm the final data saved once.', 'No duplicate rounds or extra requests appear.'),
      ]),
      testCase('Interrupt the app and return mid-round', [
        step('Start a round, then background the app or switch tabs.', 'The app can be resumed cleanly.'),
        step('Return after a short delay.', 'The session state is preserved or recovered safely.'),
        step('Finish the round.', 'Gameplay still completes successfully.'),
      ]),
      testCase('Test ugly input data', [
        step('Use very long names and text near input limits.', 'The app accepts valid max-length input without visual breakage.'),
        step('Use emoji and special characters.', 'The app stores and displays them safely.'),
        step('Check score, history, and profile screens.', 'Ugly input does not break downstream screens.'),
      ]),
      testCase('Observe low-resource device behavior', [
        step('Use a lower-end device or energy-saving mode if available.', 'The app remains usable in normal flows.'),
        step('Run a full round with transitions and score screens.', 'The device does not show major jank or crashes.'),
        step('Log any performance regression.', 'Issues include device and mode details.'),
      ]),
    ],
  },
  {
    title: localized('Security review for advanced testers'),
    description: localized(
      'Goal: probe for privacy, scoring, and endpoint weaknesses. Done when the tester attempts the listed abuse paths and reports any issue with exact reproduction details.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['security', 'api', 'exploratory'],
    priority: 'critical',
    status: 'active',
    deadline: daysFromNow(13),
    maxTesters: 4,
    testCases: [
      testCase('Try to inspect a friend’s answers before submit', [
        step('Open a live round before both sides have submitted.', 'Only allowed data is visible.'),
        step('Inspect requests, responses, local storage, and obvious client state.', 'Friend answers are not exposed early.'),
        step('Log any leak with proof.', 'A clear security report is created if any leak exists.'),
      ]),
      testCase('Attempt to manipulate the final GWIL score', [
        step('Complete a round and intercept or modify obvious client-side values if possible.', 'The app rejects tampering or recalculates securely.'),
        step('Try to replay or resend score-related requests.', 'Replayed requests do not create invalid scores.'),
        step('Compare the visible score with server truth.', 'The final score remains trustworthy.'),
      ]),
      testCase('Check endpoint auth and access control', [
        step('Inspect authenticated and unauthenticated requests during normal use.', 'Private actions require proper auth.'),
        step('Try to call private endpoints with missing or wrong auth.', 'Requests are rejected correctly.'),
        step('Log any broken access control.', 'The report includes exact endpoint and payload details.'),
      ]),
      testCase('Look for PII leakage in client traffic', [
        step('Inspect requests and responses for email, name, or other private user data.', 'Only expected user data is exposed.'),
        step('Compare what each player should know versus what is actually returned.', 'No extra private data leaks across users.'),
        step('Document any exposure.', 'The report includes request samples and impact.'),
      ]),
      testCase('Check text fields for XSS or unsafe rendering', [
        step('Use suspicious strings in display names and any free-text fields.', 'The UI renders them as text, not executable content.'),
        step('Open every screen that displays the value.', 'No script execution or broken markup occurs.'),
        step('Log any unsafe rendering path.', 'The report includes exact payload and screen.'),
      ]),
      testCase('Probe basic abuse and rate-limit paths', [
        step('Rapidly create sessions or invite links using normal UI actions.', 'The product behaves safely under repeated actions.'),
        step('Watch for missing limits or silent failures.', 'The app either rate limits or handles load gracefully.'),
        step('Document any abuse path.', 'The report includes request counts and timing.'),
      ]),
    ],
  },
  {
    title: localized('Accessibility sweep'),
    description: localized(
      'Goal: make sure GWIL can be used with assistive tech and better visibility settings. Done when the tester covers screen readers, scaling, contrast, and keyboard flow where relevant.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['accessibility', 'ui_ux', 'mobile_device', 'cross_browser'],
    priority: 'high',
    status: 'active',
    deadline: daysFromNow(14),
    maxTesters: 6,
    testCases: [
      testCase('Use VoiceOver on iOS', [
        step('Enable VoiceOver and open the core GWIL flow.', 'The focus order is logical and usable.'),
        step('Navigate buttons, lists, and score content.', 'Interactive elements announce useful labels.'),
        step('Log any missing labels or focus traps.', 'Every issue includes the exact screen.'),
      ]),
      testCase('Use TalkBack on Android', [
        step('Enable TalkBack and open the core flow.', 'The app is usable with TalkBack enabled.'),
        step('Move through gameplay and score screens.', 'The controls announce understandable text.'),
        step('Log any broken announcements or focus order.', 'Issues are captured clearly.'),
      ]),
      testCase('Check visible focus and keyboard flow on web', [
        step('Use only the keyboard on the web version.', 'Main controls are reachable without a mouse.'),
        step('Watch the focus indicator as you move.', 'Focus remains visible and logical.'),
        step('Log traps or hidden focus states.', 'Keyboard issues are documented clearly.'),
      ]),
      testCase('Check contrast and readability', [
        step('Review primary screens in bright and dim settings if possible.', 'Text and controls remain readable.'),
        step('Check button text, helper text, and disabled states.', 'Contrast is strong enough to read comfortably.'),
        step('Log weak contrast areas.', 'The report includes screen and color pairing context.'),
      ]),
      testCase('Check larger text and scaling', [
        step('Increase system font or browser zoom.', 'The UI still works without major clipping.'),
        step('Open gameplay, score, and history screens.', 'Large text does not block key actions.'),
        step('Log clipping or overlap issues.', 'Scaling issues are recorded clearly.'),
      ]),
      testCase('Review labels for all major interactive controls', [
        step('Audit the main buttons, share actions, form fields, and score actions.', 'Labels match the control purpose.'),
        step('Check icons without visible text.', 'Icon-only actions still announce well.'),
        step('Log any unlabeled control.', 'The exact control and screen are documented.'),
      ]),
    ],
  },
  {
    title: localized('Cross-platform consistency'),
    description: localized(
      'Goal: compare the same GWIL behavior across iOS, Android, and web. Done when testers confirm that the same flow produces the same result everywhere or document the exact mismatch.'
    ),
    platforms: ['ios', 'android', 'web'],
    appVersion: 'current live build',
    testingTypes: ['manual_functional', 'regression', 'mobile_device', 'cross_browser'],
    priority: 'high',
    status: 'active',
    deadline: daysFromNow(15),
    maxTesters: 8,
    testCases: [
      testCase('Compare one full round on iOS and Android', [
        step('Use the same two accounts and complete the same round on iOS and Android.', 'The round result is functionally the same on both platforms.'),
        step('Compare selections, guesses, and final score.', 'No platform-specific mismatch appears.'),
        step('Log any platform difference.', 'The bug notes which platform is wrong and how.'),
      ]),
      testCase('Compare one full round on web and native', [
        step('Complete the same round on web and one native app.', 'The flow remains consistent across platforms.'),
        step('Compare score, history, and session state.', 'Results and saved data match.'),
        step('Log any parity issue.', 'The report includes both environments.'),
      ]),
      testCase('Compare invite link behavior across platforms', [
        step('Generate invite links from iOS, Android, and web.', 'Each platform creates a usable share link.'),
        step('Open each link on another platform.', 'Each link lands in the intended join flow.'),
        step('Log any mismatch.', 'Cross-platform link issues are documented.'),
      ]),
      testCase('Compare profile and account settings', [
        step('Update profile data on one platform.', 'The change saves successfully.'),
        step('Open the account on another platform.', 'The same profile data appears there too.'),
        step('Log any stale or inconsistent field.', 'The mismatch is documented clearly.'),
      ]),
      testCase('Compare notifications if the product supports them', [
        step('Trigger the same relevant event on multiple platforms.', 'Notifications appear according to the product rules.'),
        step('Compare the message and destination behavior.', 'Notification content and deep links are consistent enough.'),
        step('Log any platform-specific break.', 'The issue includes platform and event type.'),
      ]),
      testCase('Retest a previously fixed bug across platforms', [
        step('Pick one known fixed bug and retest it on all supported platforms.', 'The fix behaves the same everywhere.'),
        step('Compare the before and after behavior.', 'The bug stays fixed across the matrix.'),
        step('Log any regression.', 'The report calls out the broken platform and build.'),
      ]),
    ],
  },
];

async function findOwnerId() {
  const { data: admins, error: adminError } = await supabase
    .from('testers')
    .select('id,email')
    .eq('is_admin', true)
    .order('created_at', { ascending: true })
    .limit(1);

  if (adminError) {
    throw adminError;
  }

  if (admins?.[0]?.id) {
    return admins[0].id;
  }

  const { data: testers, error: testerError } = await supabase
    .from('testers')
    .select('id,email')
    .order('created_at', { ascending: true })
    .limit(1);

  if (testerError) {
    throw testerError;
  }

  if (!testers?.[0]?.id) {
    throw new Error('No tester exists to own the campaign pack');
  }

  return testers[0].id;
}

async function upsertCampaign(ownerId, campaign) {
  const { data: existingRows, error: existingError } = await supabase
    .from('campaigns')
    .select('id')
    .eq('title_en', campaign.title.en)
    .limit(1);

  if (existingError) {
    throw existingError;
  }

  const campaignPayload = {
    title_en: campaign.title.en,
    title_ru: campaign.title.ru,
    title_hi: campaign.title.hi,
    description_en: campaign.description.en,
    description_ru: campaign.description.ru,
    description_hi: campaign.description.hi,
    platforms: campaign.platforms,
    app_version: campaign.appVersion,
    testing_types: campaign.testingTypes,
    priority: campaign.priority,
    status: campaign.status,
    deadline: campaign.deadline,
    max_testers: campaign.maxTesters,
    created_by: ownerId,
  };

  let campaignId = existingRows?.[0]?.id ?? null;

  if (campaignId) {
    const { error } = await supabase.from('campaigns').update(campaignPayload).eq('id', campaignId);
    if (error) {
      throw error;
    }
  } else {
    const { data, error } = await supabase
      .from('campaigns')
      .insert(campaignPayload)
      .select('id')
      .single();

    if (error) {
      throw error;
    }

    campaignId = data.id;
  }

  const { error: deleteCasesError } = await supabase.from('campaign_test_cases').delete().eq('campaign_id', campaignId);
  if (deleteCasesError) {
    throw deleteCasesError;
  }

  const testCasePayload = campaign.testCases.map((entry, index) => ({
    campaign_id: campaignId,
    title_en: entry.title.en,
    title_ru: entry.title.ru,
    title_hi: entry.title.hi,
    steps: entry.steps,
    order_index: index,
  }));

  const { error: insertCasesError } = await supabase.from('campaign_test_cases').insert(testCasePayload);
  if (insertCasesError) {
    throw insertCasesError;
  }

  return {
    id: campaignId,
    title: campaign.title.en,
    cases: campaign.testCases.length,
  };
}

async function main() {
  const ownerId = await findOwnerId();
  const results = [];

  for (const campaign of campaignPack) {
    const result = await upsertCampaign(ownerId, campaign);
    results.push(result);
  }

  console.log(
    JSON.stringify(
      {
        ownerId,
        campaignsCreatedOrUpdated: results.length,
        totalTestCases: results.reduce((sum, entry) => sum + entry.cases, 0),
        campaigns: results,
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
