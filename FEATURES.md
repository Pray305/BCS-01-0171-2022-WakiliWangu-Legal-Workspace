# MFUMO WA WAKILIWANGU: MAELEZO YA VIPENGELE NA UTEKELEZAJI

Mfumo wa **WakiliWangu Legal Workspace** ni jukwaa la kidijitali lililoundwa kurahisisha usimamizi wa mashauri, mawasiliano kati ya mawakili na wateja, pamoja na usimamizi wa fedha katika ofisi za sheria.

## 1. Usimamizi wa Watumiaji (User Management & RBAC)
Mfumo unatumia mfumo wa majukumu (Roles) kuhakikisha usalama wa data:
*   **Admin:** Ana uwezo wa kuona takwimu za ofisi nzima, kuthibitisha mawakili wapya (Verification), na kuona kumbukumbu za mfumo (Audit Logs).
*   **Lawyer (Wakili):** Anasimamia mashauri aliyopangiwa, anafanya mawasiliano na wateja, na kupakia nyaraka zilizotiwa saini.
*   **Client (Mteja):** Ana uwezo wa kufuatilia maendeleo ya kesi yake, kulipia huduma, na kupata nyaraka zake rasmi.

## 2. Dashibodi ya Mawakili (Advocate Directory)
*   **Directory Inayotafutika:** Wateja wanaweza kutafuta mawakili kulingana na utaalamu (Specialization) kama sheria ya ndoa, ardhi, au jinai.
*   **Verification Status:** Mawakili wanaonyeshwa kama 'VERIFIED' baada ya Admin kuhakiki namba zao za usajili wa TLS (Bar Numbers).
*   **Profaili ya Wakili:** Inaonyesha uzoefu, lugha anazozungumza (kupitia mfumo wa multi-select uliotafsiriwa), na maoni (Reviews) kutoka kwa wateja wengine.
*   **Visual Asset Management:** Admin anaweza kuona picha halisi za vyeti (Certificates), mihuri (Stamps), na saini (Signatures) moja kwa moja kwenye profaili ya wakili kwa ajili ya uhakiki wa haraka.

## 3. Usimamizi wa Mashauri (Case Management)
*   **Smart Intake:** Fomu maalum kwa mteja kuanzisha shauri jipya kwa kutoa maelezo ya awali na nyaraka husika.
*   **Case Progression:** Mfumo unapiga hesabu ya asilimia ya hatua ya kesi (0-100%) kulingana na nyaraka zilizokamilika na hali ya shauri (Status).
*   **Priority Labeling:** Mashauri yanapangwa kulingana na uharaka wake (Normal, Urgent, Critical).

## 4. Usimamizi wa Nyaraka (Secure Document Management)
*   **Encryption:** Nyaraka zote nyeti zinasimbwa (Encrypted) kabla ya kuhifadhiwa kwenye Cloud Storage kwa kutumia AES-GCM ili kuzuia udukuzi.
*   **Document Lifecycle:** Nyaraka hupitia hatua nne rasmi: `SUBMITTED` (Iliyowasilishwa), `VERIFIED` (Iliyopigwa mhuri/saini), `APPROVED` (Iliyotolewa kwa mteja), na `REVISION_REQUESTED` (Inayohitaji marekebisho).
*   **Digital Stamping & Signing:** Uwezo wa mawakili kuweka mhuri wa kidijitali na saini halisi kwenye nyaraka (PDF). Mfumo unazalisha toleo jipya la "softcopy" lenye serial number ya kipekee na QR code ya uhakiki.
*   **Visual Preview:** Mawakili na wateja wanaweza kuona hakikisho la nyaraka iliyopigwa stamp moja kwa moja kwenye kivinjari (browser) kabla ya kuipakua.
*   **Dynamic QR Verification:** Kila hati ina QR Code inayoelekeza kwenye portal ya uhakiki. Link hizi ni 'dynamic', zikijirekebisha kulingana na mazingira (Local/Production) ili kuhakikisha uhakiki unafanya kazi wakati wowote.
*   **Distribution & Feedback:** 
    *   **Release to Client:** Wakili anaidhinisha hati na kuifanya ipatikane kwa mteja kwa ajili ya matumizi rasmi.
    *   **Sendback / Revise:** Wakili anaweza kurudisha hati kwa mteja kwa ajili ya masahihisho akielezea sababu maalum, jambo linalorahisisha mchakato wa feedback.
*   **Tracking Numbers:** Kila hati inapewa namba maalum (mf. DOC-2026-XXXX) kwa ajili ya ufuatiliaji wa kihistoria.

## 5. Mfumo wa Fedha na Malipo (Financial Ledger)
*   **Automated Billing:** Mfumo unatengeneza ankara (Invoices) moja kwa moja kulingana na huduma iliyochaguliwa.
*   **Mobile Money Integration:** Simulation ya STK Push kwa ajili ya malipo ya simu (M-Pesa, Tigo-Pesa, Airtel Money).
*   **PDF Exports:** Mteja na Wakili wanaweza kupakua risiti na ankara katika mfumo wa PDF.

## 6. Mawasiliano na Arifa (Collaboration Tools)
*   **In-App Messaging:** Sehemu ya mazungumzo ndani ya kila kesi inayoruhusu Wakili na Mteja kutumiana ujumbe na mrejesho wa haraka.
*   **Real-time Notifications:** Arifa za papo hapo mteja anapopokea hati mpya au ankara, au wakili anapopangiwa kesi mpya.

## 7. Usalama na Utawala (Security & Governance)
*   **Audit Logs:** Admin anaweza kuona kila hatua muhimu iliyofanyika kwenye mfumo (Nani alifuta nini, nani alibadilisha hali ya malipo, n.k).
*   **Conflict Check:** Kifaa cha kuhakiki kama kuna mgongano wa kimaslahi (Conflict of Interest) kabla ya kupokea mteja mpya.
*   **Social Auth:** Uingiaji salama kupitia Google na Apple kwa urahisi wa watumiaji.

---
*Imeandaliwa kwa ajili ya Mradi wa WakiliWangu - 2026*
