// Hindi (Devanagari) translations. Keys missing here fall back to en.ts, so a partial file still
// works. Short, warm, and in the same tone as the English copy -- not a literal dictionary swap.
// Hindi reviewer notes welcome.

import type { TranslationKey } from "./en";

export const hi: Partial<Record<TranslationKey, string>> = {
  // Shared ---------------------------------------------------------------------
  "common.save": "सहेजें",
  "common.saving": "सहेज रहे हैं…",
  "common.cancel": "रद्द करें",
  "common.delete": "हटाएँ",
  "common.deleting": "हटा रहे हैं…",
  "common.remove": "हटाएँ",
  "common.back": "वापस",
  "common.next": "आगे",
  "common.loading": "लोड हो रहा है…",
  "common.notNow": "अभी नहीं",
  "common.yes": "हाँ",
  "common.no": "नहीं",
  "common.optional": "(वैकल्पिक)",
  "common.retry": "फिर से कोशिश करें",
  "common.ok": "ठीक है",
  "common.yourChild": "आपका बच्चा",

  // Bottom navigation ---------------------------------------------------------
  "nav.home": "होम",
  "nav.growth": "प्रगति",
  "nav.activities": "गतिविधियाँ",
  "nav.goals": "लक्ष्य",
  "nav.profile": "प्रोफ़ाइल",

  // Onboarding / auth ---------------------------------------------------------
  "auth.welcome.title": "प्रव्ंया में आपका स्वागत है",
  "auth.welcome.subtitle": "अपने बच्चे की थेरेपी कैसे चल रही है, इसे शांति से और निजी रूप से रिकॉर्ड करने की जगह।",
  "auth.welcome.signUp": "खाता बनाएँ",
  "auth.welcome.signIn": "साइन इन करें",
  "auth.email": "ईमेल",
  "auth.password": "पासवर्ड",
  "auth.yourName": "आपका नाम",
  "auth.childName": "बच्चे का नाम",
  "auth.childDob": "जन्म तिथि",
  "auth.gender": "लिंग",
  "auth.language": "भाषा",
  "auth.language.en": "English",
  "auth.language.hi": "हिन्दी",

  // Home ----------------------------------------------------------------------
  "home.greeting": "नमस्ते {name},",
  "home.askPlaceholder": "{kidName} के बारे में प्रव्ंया से कुछ भी पूछें…",
  "home.loadingUpdates": "{kidName} के अपडेट लोड हो रहे हैं…",
  "home.welcomeMessage": "स्वागत है! {kidName} के बारे में मुझसे कुछ भी पूछें, या बताएँ आज क्या किया।",
  "home.saveForTherapist": "मेरे थेरेपिस्ट के लिए सहेजें",
  "home.firstUse.eyebrow": "शुरुआत करने की आसान जगह",
  "home.firstUse.noGoals.title": "{kidName} के साथ एक चीज़ से शुरुआत करें",
  "home.firstUse.noGoals.body": "आपका थेरेपिस्ट यहाँ लक्ष्य और गतिविधियाँ जोड़ सकता है। तब तक आप बोलने वाला बोर्ड या विज़ुअल शेड्यूल बना सकते हैं — दोनों अपने आप काम करते हैं।",
  "home.firstUse.noGoals.aac": "बोलने वाला बोर्ड बनाएँ",
  "home.firstUse.noGoals.schedule": "विज़ुअल शेड्यूल बनाएँ",
  "home.firstUse.noGoals.iep": "IEP है? लक्ष्य में जोड़ें",
  "home.firstUse.noGoals.note": "आप इसे कभी भी बदल या और जोड़ सकते हैं।",
  "home.firstUse.withGoals.title": "{kidName} के साथ घर पर पहला कदम",
  "home.firstUse.withGoals.body": "आपकी देखभाल टीम ने लक्ष्य जोड़े हैं। एक गतिविधि आज़माएँ, फिर जो हुआ उसे दर्ज करें ताकि अगला कदम साफ़ दिखे।",
  "home.firstUse.withGoals.activities": "आज़माने के लिए गतिविधियाँ देखें",
  "home.firstUse.withGoals.log": "घर का अनुभव दर्ज करें",
  "home.firstUse.withGoals.note": "फ़ोटो या वॉइस नोट भी जोड़ सकते हैं।",
  "home.firstUse.notNow": "अभी नहीं",

  // Nudges --------------------------------------------------------------------
  "nudges.therapies.title": "{name} को अभी कौन-सी मदद मिलती है?",
  "nudges.therapies.subtitle": "ज़रूरी नहीं — बस बाद में सही तरह से टैग करने के लिए।",
  "nudges.schedule.title": "{name} की थेरेपी आम तौर पर किन दिनों होती है?",
  "nudges.schedule.subtitle": "समय बाद में भी जोड़ सकते हैं।",
  "nudges.gender.title": "{name} का लिंग क्या है?",
  "nudges.gender.subtitle": "न बताना चाहें तो छोड़ दें।",

  // Account / profile ---------------------------------------------------------
  "account.yourChildren": "आपके बच्चे",
  "account.addAnotherChild": "+ और बच्चा जोड़ें",
  "account.yourAccount": "आपका खाता",
  "account.signedInAs": "{name} के रूप में साइन इन हैं",
  "account.changeName": "नाम बदलें",
  "account.changePassword": "पासवर्ड बदलें",
  "account.downloadMyData": "मेरा डेटा डाउनलोड करें",
  "account.deleteMyAccount": "मेरा खाता हटाएँ",
  "account.language": "भाषा",
  "account.languageHint": "प्रव्ंया भी आपकी चुनी हुई भाषा में जवाब देगी।",
  "account.currentPassword": "वर्तमान पासवर्ड",
  "account.newPassword": "नया पासवर्ड (कम से कम 8 अक्षर)",
  "account.passwordChanged": "पासवर्ड बदल गया।",

  // Care team / questions -----------------------------------------------------
  "questions.title": "देखभाल टीम के लिए सवाल",
  "questions.emptyHint": "जब प्रव्ंया कहे कि यह आपके थेरेपिस्ट से पूछें, तो सवाल यहाँ सहेज सकते हैं। वे उसे अपनी तरफ देखेंगे।",
  "questions.saveTitle": "अपने थेरेपिस्ट के लिए सहेजें",
  "questions.saveQuestionLabel": "सवाल",
  "questions.routeTo": "किसे भेजें",
  "questions.willRouteTo": "{name} को भेजा जाएगा।",
  "questions.noTherapistsYet": "पहले अपनी देखभाल टीम में एक थेरेपिस्ट जोड़ें — उसके बाद उनके लिए सवाल भेज सकते हैं।",
  "questions.recentlyDiscussed": "हाल ही में चर्चा हुई",
  "questions.forTherapistAt": "{therapist} के लिए · {date}",
  "questions.removeConfirm": "यह सवाल हटाएँ? थेरेपिस्ट इसे नहीं देख पाएँगे।",

  // Welcome (pre-sign-in splash) ---------------------------------------------
  "welcome.tagline": "अपने बच्चे की प्रगति एक ही जगह देखें।",
  "welcome.getStarted": "शुरू करें",
  "welcome.alreadyHaveAccount": "पहले से खाता है? साइन इन करें",

  // Onboarding shell + shared -------------------------------------------------
  "onboarding.shell.back": "वापस",
  "onboarding.shell.almostThere": "लगभग हो गया — कुछ वैकल्पिक जानकारी बाकी है",
  "onboarding.continue": "आगे बढ़ें",
  "onboarding.saving": "सहेज रहे हैं…",

  // Create login --------------------------------------------------------------
  "onboarding.login.title": "शुरुआत करते हैं",
  "onboarding.login.subtitle": "बस दो चीज़ें, बाकी बाद में।",
  "onboarding.login.emailInvalid": "सही ईमेल डालें।",
  "onboarding.login.passwordTooShort": "कम से कम 8 अक्षर।",

  // Your name -----------------------------------------------------------------
  "onboarding.yourName.title": "हम आपको क्या कहें?",

  // Consent -------------------------------------------------------------------
  "onboarding.consent.title": "आगे बढ़ने से पहले",
  "onboarding.consent.intro": "प्रव्ंया आपके बच्चे की जानकारी सुरक्षित रखती है ताकि आप और उनकी देखभाल टीम प्रगति एक ही जगह देख सकें।",
  "onboarding.consent.checkbox": "मैं इस बच्चे का माता-पिता या कानूनी अभिभावक हूँ, और {privacyPolicy} के अनुसार प्रव्ंया द्वारा उनकी जानकारी सुरक्षित रखने और उपयोग करने की अनुमति देता/देती हूँ।",
  "onboarding.consent.privacyPolicy": "प्राइवेसी पॉलिसी",
  "onboarding.consent.sendingCode": "कोड भेज रहे हैं…",

  // Verify email --------------------------------------------------------------
  "onboarding.verify.title": "अपना ईमेल देखें",
  "onboarding.verify.sentTo": "हमने {email} पर 6 अंकों का कोड भेजा है।",
  "onboarding.verify.codeLabel": "वेरिफिकेशन कोड",
  "onboarding.verify.invalid": "यह कोड सही नहीं है। फिर कोशिश करें।",
  "onboarding.verify.verifying": "जाँच हो रही है…",

  // Child name ----------------------------------------------------------------
  "onboarding.childName.title": "अब बच्चे की जानकारी",
  "onboarding.childName.hint": "अभी बस नाम और जन्मदिन — बाकी सब बाद में।",

  // Child DOB -----------------------------------------------------------------
  "onboarding.childDob.title": "{name} का जन्म कब हुआ?",

  // Child gender --------------------------------------------------------------
  "onboarding.childGender.title": "{name} का लिंग क्या है?",
  "onboarding.childGender.optionalHint": "वैकल्पिक — न बताना चाहें तो छोड़ दें।",
  "onboarding.childGender.male": "लड़का",
  "onboarding.childGender.female": "लड़की",
  "onboarding.childGender.nonBinary": "नॉन-बाइनरी",
  "onboarding.childGender.preferNotToSay": "बताना नहीं चाहते",

  // Child therapies -----------------------------------------------------------
  "onboarding.childTherapies.title": "{name} को अभी कौन-सी मदद मिलती है?",
  "onboarding.childTherapies.optionalHint": "वैकल्पिक — जितने लागू हों, चुनें।",
  "therapies.speech": "स्पीच थेरेपी",
  "therapies.aba": "ABA",
  "therapies.ot": "ऑक्यूपेशनल थेरेपी",
  "therapies.pt": "फिज़ियोथेरेपी",
  "therapies.specialEducation": "स्पेशल एजुकेशन",
  "therapies.other": "अन्य",

  // Child schedule ------------------------------------------------------------
  "onboarding.childSchedule.title": "{name} की थेरेपी आम तौर पर किन दिनों होती है?",
  "onboarding.childSchedule.optionalHint": "वैकल्पिक — समय बाद में भी जोड़ सकते हैं।",
  "days.mon": "सोम",
  "days.tue": "मंगल",
  "days.wed": "बुध",
  "days.thu": "गुरु",
  "days.fri": "शुक्र",
  "days.sat": "शनि",
  "days.sun": "रवि",

  // Child IEP -----------------------------------------------------------------
  "onboarding.childIep.title": "क्या आपके पास IEP दस्तावेज़ है?",
  "onboarding.childIep.optionalHint": "वैकल्पिक — अभी अपलोड करें या बाद में।",
  "onboarding.childIep.tapToChoose": "फ़ाइल चुनने के लिए टैप करें",
  "onboarding.childIep.fileTypes": "PDF, फ़ोटो या स्कैन",
  "onboarding.childIep.reading": "दस्तावेज़ पढ़ा जा रहा है…",
  "onboarding.childIep.foundGoals": "{count} संभावित लक्ष्य मिले",
  "onboarding.childIep.reviewHint": "इन्हें आप लक्ष्य पेज से कभी भी देख/बदल सकते हैं।",
  "onboarding.childIep.addGoals": "लक्ष्य जोड़ें",
  "onboarding.childIep.noGoalsFound": "इस दस्तावेज़ में कोई लक्ष्य नहीं मिला — बाद में हाथ से जोड़ सकते हैं।",
  "onboarding.childIep.couldntRead": "यह दस्तावेज़ पढ़ा नहीं जा सका। फिर कोशिश करें या अभी छोड़ दें।",

  // Done ----------------------------------------------------------------------
  "onboarding.done.title": "सब तैयार है",
  "onboarding.done.ready": "आपका खाता तैयार है — होम पर जाकर देखें क्या-क्या है।",
  "onboarding.done.anytime": "{name} के लिए जो कुछ भी छोड़ा है, वो होम से कभी भी जोड़ सकते हैं — जल्दी नहीं है।",
  "onboarding.done.goHome": "होम पर जाएँ",

  // Home nudges ---------------------------------------------------------------
  "nudges.pravnya": "प्रव्ंया",

  // Home shell errors --------------------------------------------------------
  "home.couldntLoad": "होम लोड नहीं हो सका। फिर कोशिश करें।",

  // Notifications card --------------------------------------------------------
  "notifications.title": "सूचनाएँ",
  "notifications.on": "इस डिवाइस पर सूचनाएँ चालू हैं।",
  "notifications.blocked": "सूचनाएँ ब्लॉक हैं। अपने ब्राउज़र की साइट सेटिंग्स में अनुमति दें।",
  "notifications.needsHomeScreen": "iPhone / iPad पर पहले प्रव्ंया को होम स्क्रीन पर जोड़ें: Share पर टैप करें, फिर Add to Home Screen।",
  "notifications.unsupported": "यह ब्राउज़र पुश नोटिफिकेशन सपोर्ट नहीं करता।",
  "notifications.turnOn": "सूचनाएँ चालू करें",
  "notifications.turningOn": "चालू कर रहे हैं…",
  "notifications.beforeTherapy": "थेरेपी से पहले रिमाइंडर",
  "notifications.logNudge": "सेशन लॉग करने की याद",
  "notifications.weeklyDigest": "साप्ताहिक डायजेस्ट ईमेल",
  "notifications.newFromTherapist": "आपकी देखभाल टीम से नया",
  "notifications.visualSchedules": "पिक्चर शेड्यूल के रिमाइंडर"
};
