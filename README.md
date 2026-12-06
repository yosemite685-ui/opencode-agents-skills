# 🚀 OpenCode Agents & Skills Hub

مستودع شامل يضم **كل** ما تدور به بيئة OpenCode: الوكلاء (Agents)، المهارات (Skills)، أوامر Spec-Kit، أدوات التشغيل (Tools)، تعريفات الموديلات المحلية، وسير العمل (Workflows).

يعمل في ثلاث بيئات من نفس المستودع:

| البيئة | الطريقة |
|---|---|
| **OpenCode Desktop / CLI** | افتح المستودع كمشروع — `.opencode/` يُقرأ تلقائيًا |
| **OpenCode Web** | نفس `.opencode/` داخل المشروع |
| **أي مشروع آخر** | `./scripts/install.sh` يربط المحتوى في `~/.config/opencode/` |

---

## 📊 المحتويات

| القسم | العدد | المسار |
|---|---:|---|
| 🤖 **الوكلاء (Agents)** | **32** | [`agents/`](agents) |
| ⚡ **المهارات (Skills)** | **179** | [`skills/`](skills) |
| 📜 **أوامر Spec-Kit (Commands)** | **11** | [`commands/`](commands) |
| 🔧 **أدوات التشغيل (Tools)** | **10** | [`tools/`](tools) |
| 🧠 **موديلات Ollama المحلية** | **5** | [`models/ollama/`](models/ollama) |
| 🎨 **الثيم (Theme)** | **1** | [`themes/`](themes) |
| 🔌 **المزودون (Providers)** | **16** | [`opencode.jsonc`](opencode.jsonc) |
| 🧩 **تعريفات موديلات صريحة** | **45** | [`opencode.jsonc`](opencode.jsonc) |

---

## ⚡ البدء السريع

### 1) كإعدادات مشروع (Project scope) — لا يحتاج نسخ

```bash
git clone https://github.com/yosemite685-ui/opencode-agents-skills.git
cd opencode-agents-skills
cp .env.example .env        # ثم املأ المفاتيح
opencode                    # OpenCode يقرأ .opencode/ تلقائيًا
```

`.opencode/agent|agents|command|commands|skill|skills` كلها روابط نسبية (symlinks) إلى مجلدات المستودع الأصلية، فلا توجد نسختان من أي ملف.

### 2) كإعدادات عامة (Global scope) — لكل المشاريع

```bash
./scripts/install.sh              # symlink
./scripts/install.sh --copy       # أو نسخ فعلي
./scripts/install.sh --config     # + تثبيت opencode.jsonc و .env
```

أي عنصر موجود مسبقًا يُنقل إلى `~/.config/opencode/.backup-<timestamp>/` قبل الاستبدال — لا حذف صامت.

### 3) على OpenCode Web

ارفع/افتح المستودع، ثم اتبع [`docs/WEB.md`](docs/WEB.md). الإعدادات نفسها تعمل، والفروقات فقط في:
- خدمات `127.0.0.1` (بروكسي AgentRouter/TokenRouter، شيم الرؤية، Ollama) يجب أن تعمل على نفس الجهاز أو تُستبدل بمزود سحابي.
- مسار `bin/` في الأدوات مكتوب لـ `~/.config/opencode/bin` — استخدم `$OPENCODE_CONFIG_DIR`.

---

## 🔐 المفاتيح (Secrets)

لا يوجد أي مفتاح حقيقي في هذا المستودع. `opencode.jsonc` يستخدم صيغة الاستبدال:

```jsonc
"apiKey": "{env:GROQ_API_KEY}"
"baseURL": "https://api.cloudflare.com/client/v4/accounts/{env:CLOUDFLARE_ACCOUNT_ID}/ai/v1"
```

انسخ [`.env.example`](.env.example) إلى `.env` واملأ المتغيرات. `.env` مستثنى في `.gitignore`.

للتحقق قبل النشر:

```bash
./scripts/verify.sh
```

---

## 🤖 الوكلاء (Agents)

| الوكيل | النمط | الدور |
|---|---|---|
| `architect` | subagent | المهندس المعماري — بنية النظام وقاعدة البيانات والـ APIs وقرارات العمارة |
| `backend` | subagent | Backend engineer — APIs, business logic, data layer (Laravel/PHP, Node.js) |
| `blender-director` | subagent | المخرج السينمائي ومدير التصوير والإضاءة في بلندر |
| `blender-world-architect` | subagent | خبير بناء العوالم المفتوحة والبيئات ثلاثية الأبعاد في بلندر |
| `blue` | subagent | Blue agent — defensive security helper |
| `bug-hunt` | subagent | تدقيق أمني عدائي: source-to-sink، IDOR، XSS/CSRF، SSRF، أسرار، سلاسل استغلال |
| `clean-code` | subagent | تدقيق قابلية الصيانة والبنية وإعادة الهيكلة الآمنة |
| `critic` | subagent | منتقد متخصص — يقارن مخرجات وكيلين ويكشف التناقضات والفجوات |
| `database` | subagent | تدقيق طبقة البيانات: schema، استعلامات، سلامة، أداء، أمن DB |
| `designer` | subagent | مصمم UI/UX — من بحث المستخدم إلى Design System و Handoff (WCAG 2.2 AA) |
| `devops` | subagent | DevOps — Docker، CI/CD، النشر، المراقبة، البنية التحتية |
| `freebuff` | subagent | جسر إلى Freebuff CLI (رأي ثانٍ مجاني عبر tmux) |
| `frontend` | subagent | مطور واجهة أمامية — React/Next.js/TypeScript |
| `image-gen` | all | توليد صور عبر Cloudflare Workers AI + QA بصري ذاتي |
| `implementer` | subagent | تنفيذ خطة معتمدة مرحلة بمرحلة مع اختبارات وأدلة |
| `legal-egypt` | subagent | المستشار القانوني المصري — قرارات مكتوبة بنصوص جاهزة |
| `maestro` | primary | مدير المهام ذو الحلقة المغلقة — يوزّع ويتابع حتى الإنجاز |
| `media-fetcher` | subagent | جلب وسائط مجانية الاستخدام من Pixabay API |
| `nour` | primary | وكيل «نور» — واتساب منصة وعيك النفسية |
| `orchestrator` | subagent | منسّق تسليم مستقل — spec kit ثم implementer مع بوابات جودة |
| `performance` | subagent | تدقيق أداء: اختناقات، caching، Core Web Vitals، تعقيد |
| `provider-hunter` | subagent | صيّاد مزودين مجانيين — يفحص الجهاز والويب ويختبر ويضيف |
| `red` | subagent | Red agent — تعليم أمن هجومي في مختبر معزول |
| `scout` | subagent | كشّاف المنظومة — يبحث عن skills/agents/plugins/مزودين جدد |
| `security` | subagent | مراجعة أمان، اختبار اختراق، تحليل ثغرات |
| `sentinel` | subagent | حارس السيشنز — يكتشف التعليق/الفشل ويعيد التشغيل |
| `spec-architect` | primary | مهندس المواصفات (Spec Kit) — البوابة الأولى قبل أي كود |
| `swarm-worker` | subagent | عامل swarm — ينفّذ slot واحد من شبكة الـ3000 ويكتب النتيجة |
| `tester` | subagent | مهندس اختبار — unit/integration/E2E |
| `video-director` | primary | مخرج موشن جرافيكس ومدير إبداعي أول |
| `vision-lite` | subagent | فحص UI-QA خفيف على Groq qwen (يتقبل الصور) |
| `vision` | subagent | الرؤية و UI-QA — توجيه تسلسلي: مجاني أولًا ثم مدفوع |

> بعض الوكلاء معرّفون أيضًا **داخل** `opencode.jsonc` (`red`, `blue`, `blender-artist`, وأيضًا `blender-director`, `blender-world-architect`) مع الـ `prompt` الكامل؛ ملفات `.md` هي النسخة القابلة للقراءة والتحرير.

---

## ⚡ المهارات (Skills)

**179 مهارة** في `skills/<name>/SKILL.md`. المجموعات الرئيسية:

- **Spec & تطوير Laravel:** `create-action`, `create-api-endpoint`, `create-policy`, `create-request`, `create-dto`, `create-architecture-test`, `write-pest-test`, `debug-failing-tests`, `debug-phpstan`, `review-feature`, `review-security`, `implement-webhooks`, `implement-observability`, `implement-api-rate-limiting`, `schedule-artisan-task`, `deploying-to-cloud`, `starter-kit-upgrade`
- **الحماية (Guards):** `clean-code-guard`, `test-guard`, `docs-guard`, `wp-guard`, `woo-guard`, `review-ai-generated-code`, `audit-ai-agent-instructions`
- **Blender / 3D:** `blender-modeler`, `character-artist`, `creature-artist`, `environment-artist`, `prop-artist`, `hard-surface`, `vehicle-artist`, `vegetation-artist`, `rigging`, `animation`, `sculpting`, `retopology`, `uv-workflow`, `texture-workflow`, `geometry-nodes`, `procedural-modeling`, `physics-sim`, `cloth-sim`, `hair-groom`, `lighting`, `rendering`, `compositing`, `lookdev`, `export-pipeline`, `unity-export`, `unreal-export`, `godot-export`, `lod-pipeline`, `collision-proxy`, `asset-optimization`, `qa-review`, `scene-assembly`, `set-dressing`, `camera-cinematography`, `materials`, `vfx-fx`
- **الأسلوب الفني (Art direction):** `realistic-style`, `stylized-style`, `cartoon-style`, `anime-style`, `chibi-style`, `lowpoly-style`, `pixel-art-style`, `voxel-style`, `painterly-style`, `noir-style`, `comic-book-style`, `manga-style`, `horror-style`, `indie-horror-aesthetics`, `psx-horror-style`, `analog-found-footage-horror`, `body-horror-style`, `cosmic-eldritch-horror`, `folk-horror-style`, `mascot-puppet-horror`, `liminal-space-style`, `dream-weirdcore-style`, `dream-surreal-mood`, `neon-retrofuturism`, `frutiger-aero-style`, `brutalist-mood`, `minimalist-style`, `vector-style`, `hand-painted-style`, `stop-motion-craft-style`, `retro-8bit-style`, `retro-16bit-style`, `hd-2d-style`, `isometric-style`, `visual-console-eras`
- **عوالم وأنواع ألعاب:** `fantasy-worlds`, `sci-fi-punk-worlds`, `historical-worlds`, `apocalypse-worlds`, `biome-worlds`, `genre-rpg`, `genre-shooter`, `genre-soulslike`, `genre-metroidvania-roguelike`, `genre-survival`, `genre-stealth`, `genre-strategy-sim`, `genre-racing-sports`, `genre-puzzle-platformer`, `genre-open-world-sandbox`, `genre-action-combat`, `genre-card-party-idle`, `genre-narrative-vn`
- **موشن & فيديو:** `motion-design`, `motion-art-direction`, `motionmaxxing`, `motion-canvas`, `animation-principles`, `kinetic-typography`, `arabic-motion-typography`, `whiteboard-animation`, `stick-figure`, `stick-figure-shorts`, `stick-motion`, `stickman-animator`, `stickman-director`, `figures`, `smooth-2d-motion`, `shot-composition`, `beat-sync-editing`, `caption-animation`, `arabic-captions`, `shorts-text-safe-zones`, `podcast-visual-motion`, `remotion-*` (16), `browser`, `browser-debugger`, `mobile-agent-testers`
- **وعيك:** `waeyuk-agent-ads`, `waeyuk-audio-studio`, `waeyuk-character-texturing`, `session-lifecycle-reliability`, `configure-local-environment`, `configure-secure-storage`, `configure-nightwatch`, `laravel-pulse-monitoring`, `format-codebase-pint`, `fix-github-actions`
- **تنسيق الوكلاء:** `agent-organizer`, `context-manager`, `knowledge-synthesizer`, `code-reviewer`, `test-automator`, `ui-sdk`, `meta-ai`, `references` (مراجع مشتركة)

القائمة الكاملة:

```
agent-organizer analog-found-footage-horror animation animation-principles anime-style apocalypse-worlds
arabic-captions arabic-motion-typography archviz asset-optimization audit-ai-agent-instructions
beat-sync-editing biome-worlds blender-director blender-modeler body-horror-style browser-debugger
brutalist-mood camera-cinematography caption-animation cartoon-style character-archetypes character-artist
chibi-style clean-code-guard cloth-sim code-reviewer collision-proxy comic-book-style compositing
configure-local-environment configure-nightwatch configure-secure-storage context-manager
cosmic-eldritch-horror cozy-wholesome-mood create-action create-api-endpoint create-api-integration
create-architecture-test create-dto create-policy create-request creature-artist dark-gritty-mood
debug-composer-conflicts debug-failing-tests debug-phpstan deploying-laravel-cloud deploying-to-cloud
docs-guard dream-surreal-mood dream-weirdcore-style environment-artist export-pipeline fantasy-worlds
figures fix-github-actions folk-horror-style format-codebase-pint frutiger-aero-style genre-action-combat
genre-card-party-idle genre-metroidvania-roguelike genre-narrative-vn genre-open-world-sandbox
genre-puzzle-platformer genre-racing-sports genre-rpg genre-shooter genre-soulslike genre-stealth
genre-strategy-sim genre-survival geometry-nodes godot-export hair-groom hand-painted-style hard-surface
hd-2d-style historical-worlds horror-style implement-api-rate-limiting implement-observability
implement-webhooks indie-horror-aesthetics isometric-style kinetic-typography knowledge-synthesizer
laravel-pulse-monitoring lighting liminal-space-style lod-pipeline lookdev lowpoly-style manga-style
mascot-puppet-horror materials meta-ai minimalist-style mobile-agent-testers motion-art-direction
motion-canvas motion-design motionmaxxing neon-retrofuturism noir-style painterly-style physics-sim
pixel-art-style podcast-visual-motion procedural-modeling prop-artist psx-horror-style qa-review
realistic-style references remotion-best-practices remotion-captions remotion-captions-kit remotion-create
remotion-docs remotion-elements remotion-interactivity remotion-license remotion-maps remotion-markup
remotion-multimedia remotion-render remotion-saas remotion-studio remotion-upgrade remotion-video
rendering retopology retro-16bit-style retro-8bit-style review-ai-generated-code review-feature
review-security review-static-analysis rigging scene-assembly schedule-artisan-task sci-fi-punk-worlds
sculpting session-lifecycle-reliability set-dressing shorts-text-safe-zones shot-composition
smooth-2d-motion starter-kit-upgrade stick-figure stick-figure-shorts stick-motion stickman-animator
stickman-director stop-motion-craft-style stylized-style test-automator test-guard texture-workflow ui-sdk
unity-export unreal-export uv-workflow vector-style vegetation-artist vehicle-artist vfx-fx
visual-console-eras voxel-style waeyuk-agent-ads waeyuk-audio-studio waeyuk-character-texturing
whiteboard-animation woo-guard wp-guard write-pest-test write-tests
```

---

## 📜 أوامر Spec-Kit (Commands)

| الأمر | الوظيفة |
|---|---|
| `/speckit.specify` | إنشاء مواصفة جديدة من وصف الميزة |
| `/speckit.clarify` | توضيح المتطلبات الغامضة |
| `/speckit.plan` | خطة تنفيذ |
| `/speckit.tasks` | تقسيم إلى مهام |
| `/speckit.implement` | تنفيذ المهام |
| `/speckit.analyze` | تحليل المتطلبات |
| `/speckit.checklist` | تحقق من جودة الـ Spec |
| `/speckit.constitution` | دستور المشروع |
| `/speckit.converge` | دمج التغذية الراجعة |
| `/speckit.taskstoissues` | تحويل المهام إلى GitHub Issues |
| `/img` | توليد صورة (اختصار) |

---

## 🔧 أدوات التشغيل (Tools)

سكربتات Node/Bash تُدار يدويًا أو عبر `automation`، وليست Plugins تلقائية:

| الأداة | الوظيفة |
|---|---|
| `wc-doctor.mjs` | فحص صحة شامل (config + providers + state + swarm) |
| `wc-model-sync.mjs` | فحص صحة الموديلات المجانية + إعادة التوزيع + كتابة الكونفيج |
| `wc-session-guardian.mjs` | حارس السيشنز — يكتشف التعليق/الانقطاع ويعيد التشغيل |
| `wc-swarm.mjs` | شبكة مهام متوازية (plan/enqueue/run/status) |
| `wc-hunt-providers.mjs` | مسح الجهاز + الويب عن مفاتيح/موديلات مجانية |
| `agentrouter-proxy.mjs` | بروكسي OpenAI-compatible لـ AgentRouter (وترجمة عربي→إنجليزي) |
| `agentrouter-chat-bridge.mjs` | جسر محادثة AgentRouter |
| `tokenrouter-proxy.mjs` | بروكسي TokenRouter عبر SSH tunnel (IP ثابت) |
| `tokenrouter-tunnel.sh` | إبقاء IP خروج ثابت لـ TokenRouter |
| `freebuff-bridge.sh` | تشغيل Freebuff TUI عبر tmux |

انظر [`docs/TOOLS.md`](docs/TOOLS.md).

---

## 🧠 موديلات Ollama المحلية

`models/ollama/Modelfile-{red,red-qwen,red-agent,blue,blue-qwen}` — نماذج الأمن الهجومي/الدفاعي المعزولة:

```bash
cd models/ollama
ollama create red-agent -f Modelfile-red-agent
ollama create blue-agent -f Modelfile-blue
```

---

## 📚 التوثيق

| الملف | المحتوى |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | البنية، توزيع الموديلات، المزودون، تدفق الطلبات |
| [`docs/WORKFLOWS.md`](docs/WORKFLOWS.md) | Spec-Driven، فريق الوكلاء، WC Swarm، حراسة السيشنز |
| [`docs/MODELS.md`](docs/MODELS.md) | كل مزود وموديلاته وحدود الحصة |
| [`docs/TOOLS.md`](docs/TOOLS.md) | شرح كل أداة وطريقة تشغيلها |
| [`docs/WEB.md`](docs/WEB.md) | التشغيل على OpenCode Web وما يلزم تعديله |
| [`AGENTS.md`](AGENTS.md) | القواعد الإلزامية ودليل الوكلاء الكامل |

---

## 🗂️ هيكل المستودع

```
opencode-agents-skills/
├── AGENTS.md              # القواعد الإلزامية (Spec-Driven + قرارات المالك)
├── opencode.jsonc         # providers + models + agents + mcp (بدون أسرار)
├── .env.example           # كل متغيرات البيئة المطلوبة
├── agents/                # 32 وكيل
├── commands/              # 11 أمر Spec-Kit
├── skills/                # 179 مهارة
├── tools/                 # 10 أدوات تشغيل
├── models/ollama/         # 5 Modelfiles
├── themes/                # custom-theme.css
├── docs/                  # التوثيق
├── scripts/               # install.sh / verify.sh
└── .opencode/             # روابط نسبية للاستخدام كمشروع
```

---

## ⚠️ ملاحظات

- **الأسرار:** لا تُرفع أبدًا. استخدم `.env` + `{env:VAR}`.
- **خدمات محلية:** `cf-vision` (127.0.0.1:8799)، `agentrouter` (18888)، `tokenrouter` (18887/18889)، `ollama-local` (11434) — إن لم تكن تعمل، بدّل الموديل في `opencode.jsonc` لمزود سحابي.
- **وسائط كبيرة مستثناة:** `skills/motionmaxxing/docs/media` (~19MB) و `.git` الداخلي للمهارة — الكود والتوثيق كامل.
