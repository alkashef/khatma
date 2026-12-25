# Publishing ختمة on Google Play

Checked 24 December 2026. Google's rules change often; the Play Console has the last word.
Items marked **(unconfirmed)** could not be checked against an official page.

**Minimum calendar time:** about 3 weeks, set by the 14-day test and a review of about 7 days.

The Play app is a thin Android shell (Trusted Web Activity) around https://khatma-2d990.web.app.
Web changes reach it on every deploy, with no new Play release.

| # | Step | Who |
|---|---|---|
| 1 | Create the developer account | You |
| 2 | Add what Play requires to the app | Code change |
| 3 | Package the app | You |
| 4 | Link the site to the app | Code change, then you |
| 5 | Prepare the store listing | Both |
| 6 | Fill in the declarations | You |
| 7 | Test with 12 people for 14 days | You and testers |
| 8 | Apply for production and release | You |

## 1. Developer account
- [ ] Choose **Personal**. Organization accounts skip the 12-tester rule but need business verification.
- [ ] Use a separate email for the app. A personal account shows your **legal name, country and developer email** publicly. A free app does not show your address; monetizing or declaring trader status does.
- [ ] Register at https://play.google.com/console and pay the US$25 one-time fee.
- [ ] Verify identity: government ID and a card in your legal name. The fee is not refunded if verification fails.
- [ ] Verify an Android device with the Play Console mobile app.

## 2. App changes required before submitting (not built yet)
- [ ] **Privacy policy** page at `/privacy.html`, linked inside the app. Draft below.
- [ ] **Terms of use** page, accepted before someone creates or joins a khatma. Required because names, titles and dedications are seen by others.
- [ ] **Report** button for objectionable content or a member (email to the developer). Removing a member already exists.
- [ ] **Delete my data**: leave a khatma and erase name, phone and reservations from inside the app, then delete the anonymous sign-in. Needs a security-rule change.
- [ ] **Deletion web page** at `/delete.html` that explains how to request deletion without the app.
- [ ] Correct the phone note to "no other member sees it except the organizer". The developer can see it in the Firebase console.

Assumption: Google's rules do not mention anonymous sign-in, so it is treated here as an account.

## 3. Package the app
Do this after step 2 is deployed.
- [ ] Open https://www.pwabuilder.com and enter `https://khatma-2d990.web.app`.
- [ ] Choose **Package for stores → Android**.
- [ ] Package ID: `app.web.khatma_2d990.twa`. **It can never be changed.**
- [ ] App name `ختمة`, a new signing key, then download the zip.
- [ ] Back up `signing.keystore` and `signing-key-info.txt` in two private places. **Never commit them**: this repository is public.

The zip holds the `.aab` (upload to Play), an `.apk` (try it on your phone) and `assetlinks.json`.
Play requires target Android 16 (API 36). If it rejects the bundle for an older target, the packaging tool is out of date.

## 4. Link the site to the app
Without this, the app shows a browser address bar.
- [ ] Save the zip's `assetlinks.json` as `public/.well-known/assetlinks.json`, then deploy. The current hosting settings publish this folder.
- [ ] After the first upload, copy the **SHA-256 of the app signing key** (Play Console → App integrity → App signing). Add it to the same file, keeping the first one, and deploy again.
- [ ] Check https://khatma-2d990.web.app/.well-known/assetlinks.json opens without a redirect.

## 5. Store listing
- [ ] Icon: 512×512 PNG, 32-bit, up to 1 MB. `public/icon-512.png` is 24-bit, so convert it first.
- [ ] Feature graphic: 1024×500, JPEG or 24-bit PNG, no transparency.
- [ ] 2 to 8 phone screenshots, 9:16, each side 320–3840 px (1080×1920 works).
- [ ] Contact email. Category: Books & Reference (suggestion).
- [ ] Text. Limits of 30, 80 and 4000 characters are **(unconfirmed)**.

**Name**

    ختمة – اقرؤوا القرآن معًا

**Short description**

    ختمة قرآن مع الأهل والأصدقاء: رابط دعوة واحد، وكل مشارك يختار جزءه.

**Full description**

    ختمة تجمع الأهل والأصدقاء على قراءة القرآن الكريم.

    • ابدأ ختمة جديدة وأرسل رابط الدعوة عبر واتساب.
    • يختار كل مشارك جزءًا أو أكثر، ثم يعلّم إتمامه.
    • تابعوا التقدّم: ما اكتمل وما بقي متاحًا.
    • أرسلوا تذكيرًا عبر واتساب.
    • دعاء الختم عند اكتمال الأجزاء الثلاثين.

    بلا تسجيل ولا كلمة مرور، وبلا إعلانات.
    التطبيق لتنسيق القراءة، ولا يتضمن نص المصحف.

## 6. Declarations (Play Console → App content)
| Item | Answer |
|---|---|
| Privacy policy | `https://khatma-2d990.web.app/privacy.html` |
| Ads | No |
| App access | No login. Reviewers can create their own khatma. |
| Target audience | 13 and over. Including under-13s brings in the Families policy. |
| Content rating | Answer the questionnaire; declare that users see each other's names and text. |
| Financial features | None (the form is still mandatory) |
| Health | Not a health app (the form is still mandatory) |
| Data deletion URL | `https://khatma-2d990.web.app/delete.html` |

**Data safety** (proposed answers; confirm the category names in the form)

| Data | Required? | Purpose |
|---|---|---|
| Name | Yes | App functionality |
| Phone number | Optional | App functionality (reminders) |
| User IDs (anonymous sign-in) | Yes | App functionality, account management |
| User-generated content (title, dedication, reservations) | Yes | App functionality |
| Other user-generated content (suggestions, bug reports) | Optional | App functionality, developer communications |
| Device or other info (browser type, sent with a report) | Optional | App functionality |

- Encrypted in transit: **Yes**. Users can request deletion: **Yes** (after step 2).
- Shared with third parties: **No**. Judgment: members and the organizer see data because the user chose to join, and Firebase is a service provider.

## 7. Testing
- [ ] Optional first: **internal testing**, to check the app opens full screen.
- [ ] Create a **closed testing** release and upload the `.aab`.
- [ ] Add at least 12 testers. Recruit 15–20 as a buffer. Each needs a Google account and an Android phone, and opts in with your link.
- [ ] Keep **12 or more opted in for 14 days in a row**. Someone who leaves and rejoins starts again.
- [ ] Ask testers to use it, and note their feedback. The production application asks about it.

Testers who already use the web app in Chrome should keep their khatmas, because the Play app shares Chrome's storage **(unconfirmed)**.

## 8. Production
- [ ] Apply for **production access** and answer the questions about your test. Review usually takes 7 days or less.
- [ ] Create the production release, choose countries, price **Free**, and submit.

## Later releases
Only Android-level changes need a new `.aab` (icon, app name, the yearly target-API rise).
Use the same signing key and a higher version code.

## Draft privacy policy
Replace the bracketed parts.

    سياسة الخصوصية – ختمة (آخر تحديث: [التاريخ])

    • المسؤول: [الاسم] – [بريد التواصل].
    • ما نحفظه: الاسم الذي تكتبه، ورقم هاتفك إن أدخلته (اختياري)، وعنوان الختمة وإهداؤها وتاريخها، والأجزاء التي تحجزها وتتمّها، ومعرّف مجهول ينشئه التطبيق لجهازك، وما ترسله في صفحة الاقتراحات (نص الملاحظة، واسمك إن كتبته، ورقم الإصدار ونوع المتصفح).
    • من يراه: يرى المشاركون في الختمة الأسماء والأجزاء. ولا يرى رقمك من المشاركين إلا منظِّم الختمة. ويستطيع مطوّر التطبيق الوصول إلى البيانات المخزَّنة لإدارة الخدمة.
    • الغرض: تشغيل الختمة والتذكير بها فقط. لا إعلانات، ولا بيع للبيانات.
    • المزوّدون: تُخزَّن البيانات لدى Google Firebase، وتُحمَّل الخطوط من Google Fonts.
    • الحذف: تبقى البيانات إلى أن تحذفها من التطبيق، أو يحذف المنظِّم الختمة، أو تطلب حذفها عبر [بريد التواصل].

    Privacy policy – Khatma (last updated: [date])

    • Controller: [name] – [contact email].
    • Data kept: the name you type, your phone number if you add it (optional), the khatma's title, dedication and date, the parts you reserve and finish, an anonymous ID created for your device, and anything you send from the suggestions page (your text, your name if you add it, the app version and your browser type).
    • Who sees it: members of a khatma see names and parts. Among members, only the organizer sees your number. The developer can access stored data to run the service.
    • Purpose: running the khatma and its reminders only. No ads, no sale of data.
    • Providers: data is stored in Google Firebase; fonts load from Google Fonts.
    • Deletion: data is kept until you delete it in the app, the organizer deletes the khatma, or you ask at [contact email].

## Draft terms of use

    شروط الاستخدام

    • اكتب اسمك وعنوان الختمة والإهداء بما يليق، ويُمنع المحتوى المسيء أو المؤذي أو انتحال شخصية غيرك.
    • للمنظِّم إزالة أي مشارك، ولك أن تبلّغ عن محتوى أو مشارك من داخل التطبيق.
    • نحذف ما يخالف هذه الشروط.
    • لا ترسل رابط الدعوة إلا لمن تعرف.

## Sources
- [Create a developer account](https://support.google.com/googleplay/android-developer/answer/6112435)
- [Required account information and what is public](https://support.google.com/googleplay/android-developer/answer/13628312)
- [Testing rule for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [User-generated content](https://support.google.com/googleplay/android-developer/answer/9876937)
- [Account deletion](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Store graphics](https://support.google.com/googleplay/android-developer/answer/9866151)
- [App content declarations](https://support.google.com/googleplay/android-developer/answer/9859455)
- [Target API level](https://support.google.com/googleplay/android-developer/answer/11926878)
- [PWABuilder package: next steps](https://github.com/pwa-builder/CloudAPK/blob/master/Next-steps.md)
