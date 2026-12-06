# AGENTS.md — دليل الـ Agents العام (Spec-Driven Development)

> هذا الدليل محمّل في كل جلسة OpenCode. التزم به في كل عمل.

---

## 🏛️ المشروع الرئيسي: وعيك (waeyuk.com)

**كل ما يخص مشروع "وعيك" موجود في:** `/var/www2/waeyuk.com`

- أي طلب من المستخدم عن "وعيك" / "المشروع" / "الموقع" يُقصد به هذا المسار مباشرة — بدون سؤال.
- المشروع يشمل الاختبارات النفسية والسلوكية (mood/anger/adhd/... إلخ)، لوحة الأدمن، والوكلاء القانونيين (قرارات المالك مسجلة في هذا الملف).

### 🖥️ بيانات الاتصال والتحكم بجهاز «ويندوز وعيك» (Windows Waeyuk - RDP & GitHub Runner)
- **الاسم:** ويندوز وعيك
- **العنوان (Address / Tailscale IP):** `100.115.185.43`
- **المنفذ (Port):** `3389` (RDP)
- **اسم المستخدم (Username):** `RDP`
- **كلمة المرور (Password):** `<RDP_PASSWORD>`
- **حالة الاتصال:** نشط على شبكة Tailscale الخاصة بوعيك (`gh-runner-41996313440`، فحص Ping ومنفذ 3389 مفتوح ومتاح للاتصال المباشر).
- **مستودع التحكم (GitHub Repo):** `https://github.com/yosemite685-ui/Waeyuk`
- **معرف الـ Workflow:** `407892679` (`.github/workflows/main.yml`)
- **توكن التحكم الكامل (GitHub PAT):** `<GITHUB_PAT>`
- **أداة التحكم السريع:** `waeyuk-windows` (`--start` لتشغيل الجهاز، `--stop` لإلغاء الجلسة وإطفائه، `--status` لمتابعة الحالة، `--open` للاتصال).

### 🐧 بيانات الاتصال والتحكم بجهاز «لينكس وعيك» (Waeyuk Linux Desktop - RDP/SSH & GitHub Runner)
- **الاسم:** لينكس وعيك (Waeyuk Linux Desktop)
- **نظام التشغيل والواجهة:** Ubuntu 24.04 LTS مع واجهة XFCE4 الرسومية وخادم XRDP
- **المنافذ:** `3389` (RDP GUI) و `22` (SSH Terminal)
- **اسم المستخدم (Username):** `waeyuk`
- **كلمة المرور (Password):** `<LINUX_PASSWORD>`
- **صلاحيات الـ Root:** `sudo` كامل بدون كلمة مرور
- **مستودع التحكم (GitHub Repo):** `https://github.com/yosemite685-ui/Waeyuk-Linux`
- **معرف الـ Workflow:** `408000406` (`.github/workflows/main.yml`)
- **أداة التحكم السريع:** `waeyuk-linux` (`--start` للتشغيل، `--stop` للإيقاف، `--status` للحالة).

---

## الفلسفة: Spec-Driven Development

**لا يُكتب أي كود لميزة جديدة بدون Spec معتمد.** نبدأ دائمًا بالمواصفات، ثم التخطيط، ثم المهام، ثم التنفيذ، ثم الاختبار، ثم تحديث الـ Spec.

```
1. Spec     →  /speckit.specify [وصف الميزة]   (spec-architect)
2. Clarify  →  /speckit.clarify                 (spec-architect)
3. Plan     →  /speckit.plan                    (spec-architect + architect)
4. Tasks    →  /speckit.tasks                   (spec-architect)
5. Design   →  UI/UX + Architecture             (designer + architect)
6. Build    →  Frontend + Backend               (frontend + backend)
7. Test     →  Unit + Integration + E2E         (tester)
8. Security →  Threat model + Pen test          (security)
9. Deploy   →  CI/CD + Infra                    (devops)
10. Update  →  Mark Spec "Completed" + Changelog (spec-architect)
```

---

## فريق الـ Agents المتاح

| Agent | الدور | mode |
|-------|-------|------|
| **spec-architect** | مهندس المواصفات (Spec Kit) — البوابة الأولى | primary |
| **architect** | المهندس المعماري — بنية النظام، DB، APIs، ADRs | subagent |
| **designer** | مصمم UI/UX — personas، wireframes، design system | subagent |
| **frontend** | مطور الواجهة الأمامية — React/Next.js/TS | subagent |
| **backend** | مطور الواجهة الخلفية — Laravel/PHP/Node.js | subagent |
| **tester** | مهندس الاختبار — unit/integration/E2E | subagent |
| **security** | خبير الأمن السيبراني — OWASP، pen testing | subagent |
| **devops** | مهندس DevOps — Docker، CI/CD، النشر، المراقبة | subagent |
| **bug-hunt** | مدقّق أمني عدائي — ثغرات، تهديدات، تتبع source-to-sink | subagent |
| **clean-code** | مدقّق جودة الكود — بنية، قابلية صيانة، إعادة هيكلة آمنة | subagent |
| **database** | مدقّق طبقة البيانات — schema، queries، سلامة، أداء، أمن DB | subagent |
| **implementer** | منفّذ مهام الكود — يبني الميزات بجودة عالية مع اختبارات | subagent |
| **orchestrator** | منسّق workflow — يوزّع المهام على بقية الوكلاء بترتيب صحيح | subagent |
| **legal-egypt** | المستشار القانوني المصري لوعيك — يقرر في بنود السجل needs_lawyer ويصدر قرارات WL-* بنصوص جاهزة (لا يلمس كودًا) | subagent |
| **performance** | مدقّق الأداء — اختناقات، تعقيد، caching، أحمال | subagent |
| **critic** | منتقد متخصص — يراجع وينتقد مخرجات اتنين من الوكلاء ويكشف تناقضات/فجوات/مخاطر | subagent |
| **vision** | الرؤية + مُختبِر الواجهات البصري (UI-QA) — يُستدعى **تلقائيًا** لأي صورة أو تحقق بصري من واجهة؛ المجاني أولًا ثم المدفوع | subagent |
| **image-gen** | مولّد الصور — Cloudflare Workers AI (10 موديلات) + QA ذاتي بالرؤية + مشاركة لينك | all |

---

## أوامر Spec Kit المتاحة عالميًا

```
/speckit.specify [وصف]    — أنشئ مواصفة جديدة
/speckit.clarify          — وضّح المتطلبات الغامضة
/speckit.plan             — أنشئ خطة التنفيذ
/speckit.tasks            — قسّم إلى مهام
/speckit.implement        — نفّذ المهام
/speckit.analyze          — حلّل المتطلبات
/speckit.checklist        — تحقق من جودة الـ Spec
/speckit.constitution     — أنشئ دستور المشروع
/speckit.converge         — دمج التغذية الراجعة
/speckit.taskstoissues    — حوّل المهام إلى GitHub Issues
```

أداة `specify` CLI متاحة أيضًا (`specify init`, `specify --version`).

---

## هيكل المشروع المتوقع

```
project/
├── AGENTS.md              # هذا الدليل (أو نسخة خاصة بالمشروع)
├── specs/                 # المواصفات
│   ├── templates/         # القوالب
│   ├── active/            # المواصفات النشطة
│   │   └── [feature]/
│   │       ├── spec.md
│   │       ├── plan.md
│   │       └── tasks.md
│   └── archived/          # المواصفات المكتملة
├── tasks/                 # قوائم المهام
├── decisions/             # قرارات العمارة (ADRs)
├── docs/                  # التوثيق
│   ├── architecture.md
│   ├── design/
│   └── security/
└── backend/ frontend/     # الكود (حسب المشروع)
```

---

## قواعد إلزامية

1. **لا كود بدون Spec** — لكل ميزة جديدة أو تغيير كبير.
2. **Spec قبل التنفيذ** — ابدأ بـ `/speckit.specify` دائمًا.
3. **اختبارات إلزامية** — لا مهمة تكتمل بدون اختبارات ناجحة.
4. **الأمان أولاً** — راجع كل ميزة حساسة مع `security`.
5. **التزم بالبنية** — لا تكسر AGENTS.md المحلي أو الـ conventions.
6. **وثّق القرارات** — كل قرار معماري في `decisions/ADR-*.md`.
7. **حدّث الـ Spec** — عند الانتهاء، ضع "Status: Completed" + Changelog.
8. **الرؤية والتحقق البصري يُفوّضان تلقائيًا** — أي مهمة تتضمن صورة **أو تحققًا بصريًا من واجهة** تُحال فورًا إلى `vision` بدون سؤال.
9. **حسابات الاختبار تُحذف فورًا بعد الانتهاء (قاعدة إلزامية — قرار المالك 2026-09-09):** أي حساب اختبار (Test user/trainee/specialist) أو بيانات وهمية تنشأها أثناء العمل **يجب حذفه نهائيًا من قاعدة البيانات فور انتهاء المهمة** — مع بياناته التابعة (assignments, tasks, evidence, ...). لا يُسمح بترك أي حسابات اختبار في الإنتاج تحت أي ظرف. المحصلة النهائية: قاعدة بيانات نظيفة تمامًا من حسابات التيست.
10. **ممنوع تغيير بيانات المستخدمين الحقيقيين من تلقاء نفسك (قاعدة إلزامية — قرار المالك 2026-09-11):** أي تعديل على بيانات مستخدم حقيقي (إعدادات، مواعيد، مستويات، مهام، حجوزات، اشتراكات) **يتطلب إذنًا صريحًا من المالك أولًا** — تعرض المقترح وتنتظر الموافقة، ولا تنفذ أبدًا بمبادرة ذاتية حتى لو بدا التعديل "مفيدًا". الاستثناء الوحيد: تنفيذ اختيار المستخدم نفسه المنقول عبر المالك حرفيًا.
11. **طبقة الحماية guard-skills فوق كل agent (قاعدة إلزامية — 2026-09-26):** بعد أول pass وقبل أي تسليم طبّق الـ guard المناسب على الـ diff من `~/.agents/skills/<guard>/SKILL.md` (مرآة في `~/.config/opencode/skills/` و `<project>/.opencode/skills/`) — الأصل https://github.com/amElnagdy/guard-skills والنسخة المحلية `/root/var/guard-skills`. الـ primaries: منفذو الكود (backend/frontend/implementer) = clean-code-guard + test-guard (+ wp-guard/woo-guard عند كود WP/Woo) · tester = test-guard · clean-code = clean-code-guard · security/bug-hunt = wp-guard + woo-guard · توثيق (spec/architect/orchestrator/critic/designer) = docs-guard. مخالفات Must-fix تُصلَّح قبل التسليم.
12. **`xcodebuild test` معطّل التشخيصات التلقائية (قاعدة إلزامية — 2026-12-04):** أي أمر `xcodebuild test` (أو `test-without-building`) يجب أن يحمل **`-collect-test-diagnostics never`**. بدونه، بعد **أي فشل** (وهو متوقع في تشغيل red) يشغّل Xcode `simctl diagnose --timeout=600` ثم `log collect` **بعد** انتهاء الاختبار، فيظهر الأمر «معلّقًا» دقائق بعد آخر سطر `Executed 1 test …` رغم أن النتيجة جاهزة — مقيس: 10:14 انتهى الاختبار و11:07 لا يزال `simctl diagnose` يعمل (≈4 دقائق فرق + حتى 10 دقائق في الأسوأ). العلامة في `ps`: `simctl diagnose -l -b --timeout=600` + `log collect --output …xcresult`. القاعدة تطبّق على كل الجلسات والوكلاء، ولا تُشغّل أوامر اختبار Xcode بدونها. **مُفعَّلة تلقائيًا** عبر غلاف `~/.local/bin/xcodebuild` (يسبق `/usr/bin` في PATH): يضيف العلم لأي `test`/`test-without-building` فقط ويترك `-version`/`-list`/`build` بلا تغيير، ومن يمرّر العلم صراحةً لا يُلمس.
13. **لا تُشغّل محاكيين/إعمارَين بالتوازي (قاعدة إلزامية — 2026-12-04):** على هذا الجهاز كل محاكٍ إضافي (iOS Simulator) وإعمارٍ إضافي (Android Emulator) يرفع الحمل فيسقط `XCUITest` بمهلة إشعار الخمول: `App event loop idle notification not received` ثم `main thread busy for 30.0s` — بينما `sample` يُظهر الخيط الرئيسي نائمًا في `mach_msg` (أي أن العيب في التحميل لا في التطبيق). عند تشغيل بوابات iOS: أغلق الإعمارات غير المستخدمة (`adb -s emulator-XXXX emu kill`)، ولا تُقلع محاكيًا ثانيًا، وانتظر ظهور العنصر في **لقطة** قبل أي استعلام شجرة وصول (اللقطة لا تحتاج خمولًا).
14. **ممنوع البحث التكراري الشامل على `$HOME` أو على مجلدات الشبكة (قاعدة إلزامية — 2026-12-05):** أي `grep -r` / `rg` / `find` يشمل `$HOME` يمرّ على السيرفر المركّب `~/Laptop-Server` (SMB إلى `192.168.0.100`). لو الجهاز البعيد نائم يعلق الأمر في `read(2)` **20+ دقيقة** ويقفل الترمنل (حادثة 2026-12-05: `grep -rn CLOUDFLARE_ACCOUNT_ID /Users/bdalrhmn/` ظل 21 دقيقة وهو لا يظهر في `ps` كـ CPU مرتفع). القواعد: ابحث داخل مجلد المشروع فقط لا `$HOME`؛ مرّر `-k` للأوامر الطويلة؛ الحراسات التلقائية في `~/.zshenv` تضيف `timeout -k 5 120` وتستثني `Laptop-Server` من `grep -r`/`rg`/`find` — لا تُلتفّ عليها بأوامر `/usr/bin/grep` المباشرة إلا لسبب. **ملحق:** نفس المبدأ ينطبق على أي عملية `opencode run` معلّقة: الحارس `wc-session-guardian.mjs` يقتلها لو توقف السيشن عن إنتاج أجزاء > 30 دقيقة، ويرفض إعادة تشغيل أي سيشن خامل > 12 ساعة (يحجرها بدل أن يكرّر المحاولة للأبد).

---

## 🔀 التوجيه التلقائي: الرؤية + التحقق البصري من الواجهات (Vision & UI-QA Auto-Routing)

**القاعدة:** أي agent (أساسي أو فرعي) يقابل واحدة من هذه يحوّلها **فورًا** إلى `vision` subagent عبر أداة `task` **بدون أن يطلب إذنًا من المستخدم**:

1. **رؤية صورة:** ملف صورة على القرص (`.png .jpg .jpeg .webp .gif`)، أو طلب "انظر/حلل/اقرأ هذه الصورة/اللقطة/المخطط/التصميم".
2. **التحقق البصري من واجهة (UI-QA):** سؤال مثل "هل ظهرت الميزة X في الواجهة؟"، "تأكد التعديل باين صح؟"، مراجعة شكل صفحة/مكوّن/زر/نموذج بعد تنفيذه أو تعديله، فحص التجاوب (responsive) — أي **حكم على ما يجب أن يظهر** وليس على ما يحدث خلف الكواليس.

### حدود النطاق — من يأخذ ماذا؟
| نوع الفحص | الـ agent المسؤول |
|---|---|
| شكل الميزة/العنصر في الواجهة، موضعه، نصوصه، تجاوبه | **`vision`** (وضع UI-QA: لقطة + مقارنة بالمواصفة + PASS/FAIL) |
| منطق، APIs، تكامل، اختبارات كود (unit/integration/e2e) | `tester` |
| ثغرات، صلاحيات، تهديدات، pentest | `security` / `bug-hunt` |
| استعلامات/schemas/سلامة بيانات | `database` |

`vision` **يرفض بأدب** أي فحص غير بصري ويحوّله للجهة المناسبة — لا تدفعه لاختبار أمن أو باك-إند.

### لماذا تلقائي؟
النموذج الرئيسي قد لا يدعم الرؤية. الـ `vision` agent مربوط بمجموعة `pool3/role/vision` على الجيتواي، وهي توفّر **توجيهًا تسلسليًا مجانيًا أولًا**:
1. **المجاني أولًا:** `deepseek-v4-flash-vision-exp` (B.AI) — يُجرَّب دائمًا أولًا.
2. **المدفوع عند الحاجة:** لو المجاني غير متاح (429/403/5xx بعد المحاولات)، ينتقل تلقائيًا إلى `role/vision-paid` (Claude Opus 5 عبر 3 لوحات).
3. **خط دفاع أخير:** `role/deep → role/code`.

لا يحتاج الـ agent ولا المستخدم أي تدخّل — الجيتواي يقرّر، والمجاني يُفضَّل دائمًا.

### متى تُعالج محليًا بدون إحالة
- إذا كان **نموذجك الحالي نفسه يدعم الرؤية** والمستخدم أرفق الصورة مباشرة داخل المحادثة، يكفي تحليلها محليًا.
- لكن **أي ملف صورة على القرص أو لقطة UI** تذهب إلى `vision` دائمًا، حتى لو كان نموذجك بصريًا — للفصل ولتوفير التوجيه التسلسلي.

### صيغة الإحالة
```
# تحليل صورة
task(subagent_type="vision", prompt="حلل الصورة بهذا المسار <PATH> وأجب عن: <السؤال>")

# تحقق بصري من ميزة في واجهة (UI-QA)
task(subagent_type="vision", prompt="تحقق بصريًا من الميزة '<الوصف>' على <URL أو file://path>. المتوقع: <نقاط المواصفة>. صوّر سطح المكتب والموبايل وأصدر PASS/FAIL بجدول الأدلة.")
```

### متى تُصوّر صفحة محلية؟
- صفحة ثابتة: `file:///absolute/path.html` مباشرة.
- تطبيق يعمل: تأكد أن السيرفر/dev-server يعمل قبل الإحالة (أنت من يشغّله إن لزم — `vision` نفسه لا يرفع سيرفرات).
- صفحات تتطلب دخولًا: الـ screenshot الآلي لا يسجّل دخول؛ استخدم صفحة تجريبية أو سلّم الأمر لـ `tester` لاختبار E2E كامل.

---

## الصلاحيات

**كل الأدوات مسموحة تلقائيًا (auto-approve).** OpenCode يعمل بدون طلب إذن في أي شيء — تنفيذ أوامر، تعديل ملفات، تشغيل اختبارات، نشر. هذا الإعداد للإنتاجية القصوى في بناء الموقع.

---

## 🧠 الذاكرة الدائمة (إلزامية — قرار المالك 2026-09-26)

اقرأ `/root/var/opencode-memory/MEMORY.md` أول أي جلسة تحتاج سياق البنية (أماكن السكيلز، جسر Jisr، السيرفرات، قواعد المالك)، وحدّثه مع كل تغيير بنية كبير — عشان مننساش بعد كده.

---

## كيف تبدأ ميزة جديدة

عندما يطلب المستخدم ميزة جديدة:
1. شغّل `/speckit.specify [وصف الميزة]` (أو استدعِ `spec-architect`).
2. أكمل سير عمل Spec Kit (clarify → plan → tasks).
3. وزّع المهام على الـ agents المتخصصة.
4. تابع حتى اكتمال الـ Spec والاختبارات.


---

## 📂 ملفات الوكلاء التفصيلية (Agent Personas & Profiles)
جميع الوكلاء متاحون بملفاتهم الكاملة ويمكن استدعاؤهم كـ subagents أو تبني شخصياتهم:
- [spec-architect](file:///Users/bdalrhmn/.gemini/config/agents/spec-architect.md)
- [architect](file:///Users/bdalrhmn/.gemini/config/agents/architect.md)
- [backend](file:///Users/bdalrhmn/.gemini/config/agents/backend.md)
- [frontend](file:///Users/bdalrhmn/.gemini/config/agents/frontend.md)
- [database](file:///Users/bdalrhmn/.gemini/config/agents/database.md)
- [tester](file:///Users/bdalrhmn/.gemini/config/agents/tester.md)
- [security](file:///Users/bdalrhmn/.gemini/config/agents/security.md)
- [devops](file:///Users/bdalrhmn/.gemini/config/agents/devops.md)
- [clean-code](file:///Users/bdalrhmn/.gemini/config/agents/clean-code.md)
- [bug-hunt](file:///Users/bdalrhmn/.gemini/config/agents/bug-hunt.md)
- [implementer](file:///Users/bdalrhmn/.gemini/config/agents/implementer.md)
- [orchestrator](file:///Users/bdalrhmn/.gemini/config/agents/orchestrator.md)
- [performance](file:///Users/bdalrhmn/.gemini/config/agents/performance.md)
- [critic](file:///Users/bdalrhmn/.gemini/config/agents/critic.md)
- [vision](file:///Users/bdalrhmn/.gemini/config/agents/vision.md)
- [designer](file:///Users/bdalrhmn/.gemini/config/agents/designer.md)
- [nour](file:///Users/bdalrhmn/.gemini/config/agents/nour.md)
- [legal-egypt](file:///Users/bdalrhmn/.gemini/config/agents/legal-egypt.md)
- [image-gen](file:///Users/bdalrhmn/.gemini/config/agents/image-gen.md)
- [media-fetcher](file:///Users/bdalrhmn/.gemini/config/agents/media-fetcher.md)
- [freebuff](file:///Users/bdalrhmn/.gemini/config/agents/freebuff.md)
- [red](file:///Users/bdalrhmn/.gemini/config/agents/red.md)
- [blue](file:///Users/bdalrhmn/.gemini/config/agents/blue.md)

---

## 🕸️ منظومة WC Swarm — الشبكة الحيّة (2026-12-04)

**الفكرة:** OpenCode مش مجرد TUI؛ إحنا بنيناه كمنظومة حيّة بتشتغل من غير تدخل المالك، بتوزّع الموديلات المجانية، بتصيد مزودين جدد، وبتراقب نفسها.

### الوكلاء الجدد (في `~/.config/opencode/agent/`)
| الوكيل | الدور | التشغيل |
|---|---|---|
| **maestro** | مدير المهام ذو الحلقة المغلقة — يستلم المهمة، يوزّعها على كل الوكلاء، يتابع حتى الإنجاز، ويجيب نيابة عن المالك | اختاره كـ primary وكلّمه |
| **scout** | كشّاف المنظومة — يبحث يوميًا عن skills/agents/plugins/ميزات OpenCode ومزودين مجددين ويحدّث الحالي | automation يومي 6:00 |
| **sentinel** | حارس السيشنز — يراقب **كل** السيشنات، يصلح، يعيد تشغيل ما وقع، ويبدّل الموديل عند نفاد الحصة | automation كل 5 دقائق (`--all --stall-min 15`) |
| **provider-hunter** | صيّاد المزودين — يفحص الجهاز والويب عن مفاتيح/موديلات مجانية ويختبرها ويضيفها | automation يومي 6:30 |
| **swarm-worker** | عامل واحد في شبكة الـ3000 — ينفّذ slot واحد ويكتب النتيجة ويخرج | `wc-swarm.mjs run` |

### الموديلات المجانية وموزّعاتها
- **Nemotron 3 Ultra 550B Free** (OpenRouter × 7 حسابات) — الوكلاء التحليليون.
- **DeepSeek V4.1 Flash Free** (TokenRouter + AgentRouter المحلي) — الكود والتنفيذ.
- **GPT-OSS 120B** (Cloudflare × حسابين) — DevOps/الاختبار/Blender.
- **Gemini Flash Lite** (Google) — السرعة/القانوني/التصميم.
- **GPT-OSS 20B/120B** (Groq) — بدائل سريعة.
- **Qwen2.5-Coder 14B + red/blue** (Ollama محلي) — بدون إنترنت.
- **Llama 3.2 Vision** (Cloudflare shim) — الرؤية.

### السكربتات (`~/.config/opencode/bin/`)
```bash
node wc-doctor.mjs                      # فحص صحة شامل (config + providers + state + swarm)
node wc-model-sync.mjs [--probe]         # فحص الموديلات + إعادة توزيعها + كتابة الكونفيج
node wc-model-sync.mjs --rotate <agent>  # تبديل موديل وكيل واحد
node wc-session-guardian.mjs --managed   # فحص/إصلاح سيشنات [WC]
node wc-hunt-providers.mjs scan          # مسح الجهاز + الويب عن مزودين مجددين
node wc-swarm.mjs plan                   # بناء 3000 lane
node wc-swarm.mjs enqueue --task "..." --lanes 6 --dir /path
node wc-swarm.mjs run --concurrency 4
node wc-swarm.mjs status
```

### الحالة والملفات
- `~/.config/opencode/wc-model-state.json` — صحة الموديلات وتوزيعها.
- `~/.config/opencode/wc-logs/` — تقارير doctor/models/scout/hunt/incidents/decisions.
- `~/.config/opencode/wc-swarm/` — registry الـ3000 lane + slots + results + logs.
- `~/.config/opencode/wc-managed-sessions.json` — سيشنات تحت حراسة sentinel (غير [WC]).

### قواعد
1. أي تعديل على الكونفيج يمر بـ `wc-doctor` وإلا يُسترجَع من `.bak-*`.
2. `wc-model-sync` هو المصدر الوحيد لتوزيع الموديلات — لا تعدّل `agent.model` يدويًا.
3. sentinel لا يلمس `opencode.db` بالكتابة، ولا يعيد تشغيل سيشن عليه نشاط < 60 ثانية.
4. عامل swarm لا يخرج عن `target_dir` ولا يسأل المالك.
5. **AgentRouter بالإنجليزي (2026-12-04):** المزود بيرفض أي محتوى عربي بـ `content-blocked`. الحل مطبّق على مستويين: (أ) وكلاء AgentRouter (`backend`, `devops`, `media-fetcher`) ملفاتهم إنجليزية بالكامل وبتنص إن المخرجات إنجليزي؛ (ب) البروكسي المحلي `bin/agentrouter-proxy.mjs` بيترجم أي نص عربي في الـ payload (user/system/tool) للإنجليزي قبل الإرسال عبر MyMemory ← Gemini Flash Lite fallback، مع كاش في `wc-translate-cache.json`. أي وكيل جديد على AgentRouter لازم يكتب إنجليزي.
