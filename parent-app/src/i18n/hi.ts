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

  // Nudges --------------------------------------------------------------------
  "nudges.therapies.title": "{name} कौन-कौन सी थेरेपी ले रहे हैं?",
  "nudges.therapies.subtitle": "जो लागू हो, उस पर टैप करें — बाद में बदल सकते हैं।",
  "nudges.schedule.title": "थेरेपी किन दिनों होती है?",
  "nudges.schedule.subtitle": "अनुमानित ठीक है। हम आपको याद दिलाने के लिए इसका इस्तेमाल करते हैं।",
  "nudges.gender.title": "{name} की पहचान कैसी है?",
  "nudges.gender.subtitle": "वैकल्पिक। इसका उपयोग हम स्वाभाविक रूप से बात करने के लिए करते हैं।",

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
  "questions.removeConfirm": "यह सवाल हटाएँ? थेरेपिस्ट इसे नहीं देख पाएँगे।"
};
