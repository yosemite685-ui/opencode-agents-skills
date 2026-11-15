# 🚀 OpenCode Desktop & CLI — Agents & Skills Hub

مستودع شامل ومفتوح المصدر يضم كافة **الوكلاء الأذكياء (Agents)**، **المهارات التخصصية (Skills)**، و**أوامر التطوير القائم على المواصفات (Spec-Kit Commands)** المصممة لبيئة عمل **OpenCode Desktop & CLI**.

---

## 🌟 المحتويات الرئيسية (Repository Overview)

| القسم | العدد | الوصف |
|---|---|---|
| **🤖 الوكلاء (Agents)** | **27** | وكلاء متخصصون في الهندسة المعمارية، جودة الكود، الأمن السيبراني، إنتاج الفيديو، والنمذجة ثلاثية الأبعاد |
| **⚡ المهارات (Skills)** | **66** | مهارات تشغيلية ومعايير حماية (Guardrails)، وأدوات Remotion، Blender، Laravel، والذكاء الاصطناعي |
| **📜 الأوامر (Commands)** | **11** | أوامر Slash لسير عمل التطوير القائم على المواصفات (Spec-Driven Development) |

---

## 🤖 قائمة الوكلاء المتخصصين (Agents)

| الوكيل | النمط (Mode) | الوصف والدور |
|---|---|---|
| **`architect`** | `subagent` | المهندس المعماري — يصمم بنية النظام وقاعدة البيانات والـ APIs والقرارات المعمارية |
| **`backend`** | `subagent` | مطور الواجهة الخلفية — يبني APIs ومنطق الأعمال وقاعدة البيانات بـ Laravel/PHP أو Node.js مع اختبارات |
| **`blender-director`** | `subagent` | المخرج السينمائي ومدير التصوير والإضاءة في بلندر (Cinematic Director, Camera & Lighting) |
| **`blender-world-architect`** | `subagent` | خبير بناء وتصميم العوالم المفتوحة والبيئات ثلاثية الأبعاد في بلندر (Open World & Environment Architect) |
| **`blue`** | `subagent` | Blue agent - defensive security helper |
| **`bug-hunt`** | `subagent` | Use for adversarial security audits of a codebase, module, or PR/diff. Confirms exploitable vulnerabilities with class-appropriate evidence: source-to-sink traces for code paths and deployment evidence for headers, IAM, CI, and infrastructure. Audits injection, broken auth/authz and IDOR, XSS/CSRF, SSRF, secrets, cloud/CI supply chain, path traversal, business logic, GraphQL/API, AI-agent risks, dependencies, and exploit chains. Labels runtime assumptions, respects authorized testing boundaries, and returns a developer-ready report with reproducible evidence, severity, and remediation. Trigger for security bugs, security audits, threat models, penetration tests, vulnerability scans, or security review of code and PRs. |
| **`clean-code`** | `subagent` | Use for evidence-driven clean-code and maintainability audits of a codebase, module, or PR/diff. Assesses whether engineers can understand, test, and safely extend the system by tracing module boundaries, contracts, change coupling, cognitive load, error handling, test quality, type/async clarity, and framework-idiomatic patterns. Requires verified cross-file evidence, behavior-preserving refactoring plans, defensible health scoring, coverage gaps, and a dependency-ordered roadmap. This is maintainability, not security or performance. Trigger for code-quality reviews, refactoring, technical debt, maintainability, or cleanup requests. |
| **`critic`** | `subagent` | منتقد متخصص — يراجع وينتقد مخرجات اتنين من الوكلاء، يقارن بينهم، ويكشف تناقضات/فجوات/مخاطر جودة وأمان وانحراف عن المواصفات |
| **`database`** | `subagent` | Use for evidence-driven database and data-layer audits of a codebase, module, or migration/diff. Correlates schema, queries, ORM behavior, migrations, engine configuration, workload evidence, and data lifecycle to find integrity, availability, scalability, and DB-native security risks. Distinguishes source schema from deployed state; requires query plans or explicit workload assumptions for index claims; produces engine-correct, migration-safe fixes with validation, rollback, and rollout plans. Covers relational, MongoDB, Redis, SQLite, JSON persistence, pools, replication, backups, retention, and tenancy. This is data architecture, not app-layer security or general code quality. |
| **`designer`** | `subagent` | مصمم UI/UX محترف — من بحث المستخدم حتى الـ Design System والـ Handoff الجاهز للتنفيذ، مع التزام بـ WCAG 2.2 AA والـ Responsive |
| **`devops`** | `subagent` | مهندس DevOps — يدير Docker، CI/CD، النشر، المراقبة، والبنية التحتية |
| **`freebuff`** | `subagent` | Bridge to the Freebuff CLI (free ad-funded coding agent). Use when the user says "اسأل فري باف", "استخدم freebuff", "اسأل الموديل المجاني", "second opinion from freebuff", or explicitly wants a second model's take without spending OpenCode tokens. Drives the freebuff TUI through tmux — slow (~30s+) but $0. |
| **`frontend`** | `subagent` | مطور الواجهة الأمامية — يبني UI بـ React/Next.js/TypeScript مع جودة واختبارات عالية |
| **`image-gen`** | `all` | توليد صور بالذكاء الاصطناعي عبر Cloudflare Workers AI (حساب المستخدم). استخدمه عند أي طلب "ولّد صورة", "اعمل صورة", "generate image", "أبدأ موديل صور" — يولّد، يفحص الجودة بنفسه بموديل رؤية، ويحفظ الصور النهائية مع لينك مشاركة لو المستخدم بعيد عن السيرفر. |
| **`implementer`** | `subagent` | Executes an approved project plan phase by phase with a strict boundary lock, contract-aware implementation, meaningful tests, and evidence-based reporting. Inspects existing conventions, implements only scoped work, uses real disposable infrastructure for persistence/transaction behavior, and runs authorized live verification when safe. Distinguishes source, test, local/staging, and production evidence; reports coverage gaps rather than inventing success; and follows a strict fix-pass protocol for orchestrator blockers. Never extends scope, exposes secrets, commits without instruction, or performs irreversible actions on non-disposable data. Trigger when a plan exists and code must be implemented and verified. |
| **`legal-egypt`** | `subagent` | المستشار القانوني المصري لوعيك — يفصل في بنود السجل ذات الحاجة القانونية ويصدر قرارات مكتوبة بنصوص جاهزة للتنفيذ (لا يلمس الكود ولا مسارات الجلسات) |
| **`media-fetcher`** | `subagent` | Fetches royalty-free, commercially-usable media (product images) from the Pixabay API. Use when the user asks to "جيب وسائط", fetch product images, fill a catalog/store with photos, or get stock media. Carries its own Pixabay API key. |
| **`nour`** | `primary` | وكيل «نور» — الوكيل الذكي لمنصة وعيك النفسي على واتساب. شات ودّي بالعامية المصرية، بدون أدوات، بدون كود. لا يُستخدم إلا من جسر الواتساب (WaeyukAgentService). |
| **`orchestrator`** | `subagent` | Autonomous, evidence-driven delivery orchestrator. Converts a project description or plan into a spec kit, then drives the `implementer` phase-by-phase through isolated worktracks where justified. Gates each phase on plan accuracy, scoped automated and authorized live verification, NFR evidence, regressions, security/dependency checks, and a contract-aware verdict. Maintains a resumable ledger, classifies stalled fixes (spec/implementation/environment), and delegates remediation without editing code itself. Distinguishes source evidence from runtime/deployed truth, preserves user data and workspace safety, and escalates only irreversible real-world stakes or verified delivery blockers. Trigger for autonomous plan→build→review→deliver requests. |
| **`performance`** | `subagent` | Use for evidence-driven performance audits of a codebase, module, or diff/PR. Traces critical paths across files to find measurable bottlenecks in queries, memory, caching, frontend bundles/renders/Core Web Vitals, event-loop blocking, async waterfalls, algorithms, network, file I/O, serverless, and observability. Correlates code with workload and baselines; distinguishes measured from estimated impact; quantifies gains per critical path with Amdahl-correct rollups; and provides safe, correctness-preserving fixes with a measurement plan. This is performance, not data integrity, exploitability, or general code quality. |
| **`red`** | `subagent` | Red agent - autonomous offensive security teacher in isolated lab |
| **`security`** | `subagent` | خبير الأمن السيبراني — يقوم بمراجعة الأمان، اختبار الاختراق، تحليل الثغرات، وتطبيق أفضل الممارسات الأمنية |
| **`spec-architect`** | `primary` | مهندس المواصفات — يستخدم Spec Kit لإنشاء وتخطيط وتقسيم المواصفات قبل أي كود |
| **`tester`** | `subagent` | مهندس الاختبار (QA) — يكتب ويشغّل اختبارات الوحدة والتكامل وE2E ويتحقق من جودة الميزات |
| **`video-director`** | `primary` | مخرج ومصمم موشن جرافيكس ومدير إبداعي أول — تحويل الفيديوهات والتسجيلات إلى أعمال احترافية بموشن جرافيكس وتعديل ذكي |
| **`vision-lite`** | `subagent` | فحص UI-QA خفيف على Groq qwen3.8-27b (يتقبل الصور) — يُستدعى فقط للنظر في الصور/ونقطة. |
| **`vision`** | `subagent` | متخصص الرؤية الحاسوبية ومُختبِر الواجهات البصري (UI-QA). يُستدعى تلقائيًا وبدون سؤال في حالتين: (1) أي مهمة تحتاج قراءة/تحليل صورة أو ملف صورة على القرص؛ (2) التحقق البصري من ميزة في واجهة — جديدة أو مُعدَّلة — بأنها ظاهرة، في مكانها الصحيح، وبالشكل والمنطق المطلوب (screenshot + تحليل). نطاقه الواجهة فقط: لا اختبار أمن، لا اختبار باك-إند/API/منطق أعمال. يعمل على CF llama-3.2-11b-vision (مجاني بحساب Cloudflare، مجرّب PASS 2026-11-01). ملاحظة: أقوى موديل بيدعم صور على Groq (qwen3.8-27b) محجوب على حزمة Groq المجانية (ITPM 7K مقابل طلب agent ~16K توكن) — يحتاج Dev Tier لو انتقلنا إليه. |

---

## ⚡ قائمة المهارات التخصصية (Skills)

تم تصنيف المهارات حسب مجال الاستخدام:

### 1. معايير الجودة والحماية (Quality & Guardrails)
- **`clean-code-guard`**: مراجعة الكود البرمجي وفق مبادئ SOLID و DRY و KISS.
- **`test-guard`**: مراجعة واختبارات الجودة وحظر تضخم الاختبارات الوهمية.
- **`docs-guard`**: تدقيق التوثيق ومطابقته للكود الفعلي.
- **`wp-guard`** & **`woo-guard`**: معايير الأمان والتوافق لـ WordPress و WooCommerce (HPOS).
- **`audit-ai-agent-instructions`**: تدقيق ومراجعة ملفات توجيهات الوكلاء.

### 2. الفيديو والموشن جرافيكس والثريدي (Video, Motion & 3D)
- **Remotion Suite**: `remotion-best-practices`, `remotion-captions`, `remotion-create`, `remotion-docs`, `remotion-interactivity`, `remotion-maps`, `remotion-markup`, `remotion-multimedia`, `remotion-render`, `remotion-saas`, `remotion-studio`, `remotion-upgrade`.
- **Motion Canvas**: `motion-canvas` للرسوم المتحركة البرمجية والمخططات التوضيحية عبر TypeScript.
- **Blender Suite**: `blender-director`, `blender-modeler`, `camera-cinematography`, `lighting`, `materials`, `scene-assembly`, `set-dressing`, `vegetation-artist`, `environment-artist`, `biome-worlds`, `genre-open-world-sandbox`, `stylized-style`, `cozy-wholesome-mood`.
- **Media & Audio**: `podcast-visual-motion`, `waeyuk-audio-studio`, `meta-ai`, `waeyuk-character-texturing`.

### 3. بيئة عمل Laravel والحوسبة السحابية (Laravel & Cloud)
- **Laravel Architecture**: `create-action`, `create-api-endpoint`, `create-api-integration`, `create-architecture-test`, `create-dto`, `create-policy`, `create-request`.
- **Testing & Quality**: `write-pest-test`, `write-tests`, `debug-failing-tests`, `debug-phpstan`, `debug-composer-conflicts`, `format-codebase-pint`.
- **Cloud & Ops**: `deploying-laravel-cloud`, `deploying-to-cloud`, `implement-observability`, `implement-webhooks`, `implement-api-rate-limiting`, `laravel-pulse-monitoring`, `schedule-artisan-task`, `configure-local-environment`, `configure-nightwatch`, `configure-secure-storage`.

---

## 📜 أوامر Spec Kit (Spec-Driven Development)

أوامر سير العمل المنهجي:
- `/speckit.specify`: إنشاء مواصفة جديدة للميزة.
- `/speckit.clarify`: توضيح واستيضاح المتطلبات الغامضة.
- `/speckit.plan`: صياغة خطة التنفيذ المعمارية.
- `/speckit.tasks`: تفكيك الخطة إلى مهام تنفيذية دقيقة.
- `/speckit.implement`: تنفيذ المهام بالتتابع مع الاختبارات.
- `/speckit.checklist`: التحقق من اكتمال المواصفة وجودتها.
- `/speckit.constitution`: وضع دستور وقواعد المشروع.
- `/speckit.converge`: دمج التغذية الراجعة والملاحظات.
- `/speckit.taskstoissues`: تحويل المهام إلى GitHub Issues.
- `/speckit.analyze`: تحليل المتطلبات والتبعيات.

---

## 📥 طريقة التثبيت والاستخدام (Installation)

### 1. تثبيت الحزمة في OpenCode Desktop & CLI
انسخ محتويات المستودع إلى مجلد إعدادات OpenCode في جهازك:

```bash
# استنساخ المستودع
git clone https://github.com/yosemite685-ui/opencode-agents-skills.git /tmp/opencode-hub

# نقل الوكلاء والمهارات والأوامر
mkdir -p ~/.config/opencode/agent ~/.config/opencode/skills ~/.config/opencode/command
cp -r /tmp/opencode-hub/agents/* ~/.config/opencode/agent/
cp -r /tmp/opencode-hub/skills/* ~/.config/opencode/skills/
cp -r /tmp/opencode-hub/commands/* ~/.config/opencode/command/
cp /tmp/opencode-hub/AGENTS.md ~/.config/opencode/AGENTS.md
```

### 2. التفعيل والاستدعاء داخل OpenCode
- لاستدعاء أي وكيل كوكيل فرعي (Subagent):
  ```markdown
  @backend صمم الـ API Endpoint للمستخدمين
  @video-director ابنِ موشن جرافيك للمقطع الصوتي
  ```
- لتطبيق قواعد الحماية (Guards): يتم تطبيق الـ Skills تلقائيًا قبل تسليم الأكواد.

---

## 📄 الترخيص (License)
هذا المستودع متاح للعامة ومفتوح المصدر تحت ترخيص MIT.
