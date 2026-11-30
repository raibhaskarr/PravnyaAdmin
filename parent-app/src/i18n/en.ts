// English copy. The source of truth for strings the parent app displays. Any key not translated
// in hi.ts falls back to this file, so a partially-translated screen still reads cleanly.
//
// Keys are dotted paths; the value can contain {placeholders} that useT fills in. Keep them short
// enough to read on a phone screen, and prefer the same tone across pages (warm, concrete, no
// product jargon).

export const en = {
  // Shared buttons + statuses --------------------------------------------------
  "common.save": "Save",
  "common.saving": "Saving…",
  "common.cancel": "Cancel",
  "common.delete": "Delete",
  "common.deleting": "Deleting…",
  "common.remove": "Remove",
  "common.back": "Back",
  "common.next": "Next",
  "common.loading": "Loading…",
  "common.notNow": "Not now",
  "common.yes": "Yes",
  "common.no": "No",
  "common.optional": "(optional)",
  "common.retry": "Try again",
  "common.ok": "OK",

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
  "home.askPlaceholder": "Ask Pravnya anything about {kidName}…",
  "home.loadingUpdates": "Loading {kidName}'s updates…",
  "home.welcomeMessage": "Welcome! Ask me anything about {kidName}, or tell me what you tried today.",
  "home.saveForTherapist": "Save for my therapist",

  // Nudges --------------------------------------------------------------------
  "nudges.therapies.title": "What therapies is {name} doing?",
  "nudges.therapies.subtitle": "Tap any that apply — you can change this later.",
  "nudges.schedule.title": "Which days has therapy?",
  "nudges.schedule.subtitle": "Rough is fine. We use it to remind you.",
  "nudges.gender.title": "How does {name} identify?",
  "nudges.gender.subtitle": "Optional. We use it to word things naturally.",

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
  "questions.removeConfirm": "Remove this question? The therapist won't see it."
};

export type TranslationKey = keyof typeof en;
