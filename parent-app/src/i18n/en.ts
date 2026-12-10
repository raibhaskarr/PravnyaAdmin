// English copy. The source of truth for strings the parent app displays. Any key not translated
// in hi.ts falls back to this file, so a partially-translated screen still reads cleanly.
//
// Keys are dotted paths; the value can contain {placeholders} that useT fills in. Keep them short
// enough to read on a phone screen, and prefer the same tone across pages (warm, concrete, no
// product jargon).

export const en = {
  // Shared buttons + statuses --------------------------------------------------
  "common.save": "Save",
  "common.saving": "Saving...",
  "common.cancel": "Cancel",
  "common.delete": "Delete",
  "common.deleting": "Deleting...",
  "common.remove": "Remove",
  "common.back": "Back",
  "common.next": "Next",
  "common.loading": "Loading...",
  "common.notNow": "Not now",
  "common.yes": "Yes",
  "common.no": "No",
  "common.optional": "(optional)",
  "common.retry": "Try again",
  "common.ok": "OK",
  "common.yourChild": "your child",

  // Bottom navigation ---------------------------------------------------------
  "nav.home": "Home",
  "nav.growth": "Growth",
  "nav.activities": "Activities",
  "nav.goals": "Goals",
  "nav.profile": "Profile",

  // Onboarding / auth ---------------------------------------------------------
  "auth.welcome.title": "Welcome to Pravnya",
  "auth.welcome.subtitle": "A calm, private place to track how your child's therapy is going.",
  "auth.welcome.signUp": "Create account",
  "auth.welcome.signIn": "Sign in",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.yourName": "Your name",
  "auth.childName": "Child's name",
  "auth.childDob": "Date of birth",
  "auth.gender": "Gender",
  "auth.language": "Language",
  "auth.language.en": "English",
  "auth.language.hi": "हिन्दी",

  // Home ----------------------------------------------------------------------
  "home.greeting": "Hi {name},",
  "home.askPlaceholder": "Ask Pravnya anything about {kidName}...",
  "home.loadingUpdates": "Loading {kidName}'s updates...",
  "home.welcomeMessage": "Welcome! Ask me anything about {kidName}, or tell me what you tried today.",
  "home.saveForTherapist": "Save for my therapist",
  "home.firstUse.eyebrow": "A simple place to start",
  "home.firstUse.noGoals.title": "Choose one thing to try with {kidName}",
  "home.firstUse.noGoals.body": "Your therapist can add goals and activities here. Until then, you can set up a talking board or a visual schedule — both work on their own.",
  "home.firstUse.noGoals.aac": "Set up a talking board",
  "home.firstUse.noGoals.schedule": "Make a visual schedule",
  "home.firstUse.noGoals.iep": "Have an IEP? Add it in Goals",
  "home.firstUse.noGoals.note": "You can change or add more anytime.",
  "home.firstUse.withGoals.title": "Take the first home step with {kidName}",
  "home.firstUse.withGoals.body": "Your care team has added goals. Try one activity, then log what happened so the next step is easier to see.",
  "home.firstUse.withGoals.activities": "See activities to try",
  "home.firstUse.withGoals.log": "Log a home moment",
  "home.firstUse.withGoals.note": "A photo or voice note works too.",
  "home.firstUse.notNow": "Maybe later",

  // Nudges --------------------------------------------------------------------
  "nudges.therapies.title": "What kind of support does {name} get right now?",
  "nudges.therapies.subtitle": "Not required — just helps us tag things right later.",
  "nudges.schedule.title": "Which days does {name} usually have therapy?",
  "nudges.schedule.subtitle": "You can add exact times later.",
  "nudges.gender.title": "What's {name}'s gender?",
  "nudges.gender.subtitle": "Skip if you'd rather not say.",

  // Account / profile ---------------------------------------------------------
  "account.yourChildren": "Your children",
  "account.addAnotherChild": "+ Add another child",
  "account.yourAccount": "Your account",
  "account.signedInAs": "Signed in as {name}",
  "account.changeName": "Change name",
  "account.changePassword": "Change password",
  "account.downloadMyData": "Download my data",
  "account.deleteMyAccount": "Delete my account",
  "account.language": "Language",
  "account.languageHint": "Pravnya will also reply in your chosen language.",
  "account.currentPassword": "Current password",
  "account.newPassword": "New password (8+ characters)",
  "account.passwordChanged": "Password changed.",

  // Care team / questions -----------------------------------------------------
  "questions.title": "Questions for the care team",
  "questions.emptyHint": "When Pravnya says to check with your therapist, you can save the question here. They'll see it on their side.",
  "questions.saveTitle": "Save for your therapist",
  "questions.saveQuestionLabel": "Question",
  "questions.routeTo": "Route to",
  "questions.willRouteTo": "Will be routed to {name}.",
  "questions.noTherapistsYet": "Add a therapist to your care team first — then you can route questions to them.",
  "questions.recentlyDiscussed": "Recently discussed",
  "questions.forTherapistAt": "For {therapist} · {date}",
  "questions.removeConfirm": "Remove this question? The therapist won't see it.",

  // Welcome (pre-sign-in splash) ---------------------------------------------
  "welcome.tagline": "See your child's progress, all in one place.",
  "welcome.getStarted": "Get started",
  "welcome.alreadyHaveAccount": "Already have an account? Sign in",

  // Onboarding shell + shared -------------------------------------------------
  "onboarding.shell.back": "Back",
  "onboarding.shell.almostThere": "Almost there — a few optional details",
  "onboarding.continue": "Continue",
  "onboarding.saving": "Saving...",

  // Create login --------------------------------------------------------------
  "onboarding.login.title": "Let's get set up",
  "onboarding.login.subtitle": "Just a couple of things, the rest can wait.",
  "onboarding.login.emailInvalid": "Enter a valid email address.",
  "onboarding.login.passwordTooShort": "At least 8 characters.",

  // Your name -----------------------------------------------------------------
  "onboarding.yourName.title": "What should we call you?",

  // Consent -------------------------------------------------------------------
  "onboarding.consent.title": "Before we continue",
  "onboarding.consent.intro": "Pravnya stores information about your child so you and their care team can see progress in one place.",
  "onboarding.consent.checkbox": "I'm this child's parent or legal guardian, and I consent to Pravnya storing and processing information about them, as described in the {privacyPolicy}.",
  "onboarding.consent.privacyPolicy": "Privacy Policy",
  "onboarding.consent.sendingCode": "Sending code...",

  // Verify email --------------------------------------------------------------
  "onboarding.verify.title": "Check your email",
  "onboarding.verify.sentTo": "We sent a 6-digit code to {email}.",
  "onboarding.verify.codeLabel": "Verification code",
  "onboarding.verify.invalid": "Couldn't verify that code. Try again.",
  "onboarding.verify.verifying": "Verifying...",

  // Child name ----------------------------------------------------------------
  "onboarding.childName.title": "Now let's add your child",
  "onboarding.childName.hint": "Just their name and birthday for now — everything else can wait.",

  // Child DOB -----------------------------------------------------------------
  "onboarding.childDob.title": "When was {name} born?",

  // Child gender --------------------------------------------------------------
  "onboarding.childGender.title": "What's {name}'s gender?",
  "onboarding.childGender.optionalHint": "Optional — skip if you'd rather not say.",
  "onboarding.childGender.male": "Male",
  "onboarding.childGender.female": "Female",
  "onboarding.childGender.nonBinary": "Non-binary",
  "onboarding.childGender.preferNotToSay": "Prefer not to say",

  // Child therapies -----------------------------------------------------------
  "onboarding.childTherapies.title": "What kind of support does {name} get right now?",
  "onboarding.childTherapies.optionalHint": "Optional — pick as many as apply.",
  "therapies.speech": "Speech therapy",
  "therapies.aba": "ABA",
  "therapies.ot": "Occupational therapy",
  "therapies.pt": "Physiotherapy",
  "therapies.specialEducation": "Special education",
  "therapies.other": "Other",

  // Child schedule ------------------------------------------------------------
  "onboarding.childSchedule.title": "Which days does {name} usually have therapy?",
  "onboarding.childSchedule.optionalHint": "Optional — you can add exact times later.",
  "days.mon": "Mon",
  "days.tue": "Tue",
  "days.wed": "Wed",
  "days.thu": "Thu",
  "days.fri": "Fri",
  "days.sat": "Sat",
  "days.sun": "Sun",

  // Child IEP -----------------------------------------------------------------
  "onboarding.childIep.title": "Have an IEP document handy?",
  "onboarding.childIep.optionalHint": "Optional — upload now or add it anytime later.",
  "onboarding.childIep.tapToChoose": "Tap to choose a file",
  "onboarding.childIep.fileTypes": "PDF, photo, or scan",
  "onboarding.childIep.reading": "Reading document...",
  "onboarding.childIep.foundGoals": "We found {count} possible goal(s)",
  "onboarding.childIep.reviewHint": "You can review and adjust these anytime from Goals.",
  "onboarding.childIep.addGoals": "Add goals",
  "onboarding.childIep.noGoalsFound": "Couldn't find any goals in this document — you can add them manually later.",
  "onboarding.childIep.couldntRead": "Couldn't read that document. Try again, or skip for now.",

  // Done ----------------------------------------------------------------------
  "onboarding.done.title": "You're all set",
  "onboarding.done.ready": "Your account's ready -- head to Home to see what's already there.",
  "onboarding.done.anytime": "Anything you skipped for {name} can be added anytime from Home -- no rush.",
  "onboarding.done.goHome": "Go to Home",

  // Home nudges (card label + additional strings) ----------------------------
  "nudges.pravnya": "Pravnya",

  // Home shell errors --------------------------------------------------------
  "home.couldntLoad": "Couldn't load your home. Try again.",

  // Notifications card --------------------------------------------------------
  "notifications.title": "Notifications",
  "notifications.on": "Notifications on for this device.",
  "notifications.blocked": "Notifications are blocked. Allow them in your browser's site settings.",
  "notifications.needsHomeScreen": "On iPhone / iPad, add Pravnya to the Home Screen first: tap Share, then Add to Home Screen.",
  "notifications.unsupported": "This browser doesn't support push notifications.",
  "notifications.turnOn": "Turn on notifications",
  "notifications.turningOn": "Turning on...",
  "notifications.beforeTherapy": "Reminders before therapy",
  "notifications.logNudge": "Nudge to log the session",
  "notifications.weeklyDigest": "Weekly digest email",
  "notifications.newFromTherapist": "New from your care team",
  "notifications.visualSchedules": "Reminders for picture schedules"
};

export type TranslationKey = keyof typeof en;
