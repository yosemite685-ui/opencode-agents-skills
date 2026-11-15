---
name: meta-ai
description: Generate high-quality 2D images, animate images, and generate video clips using authenticated Meta AI CLI (meta-ai). Use whenever generating visual concept art, illustrations, social media graphics, video clips, or creating reference textures and concept sheets for Blender workflows.
---

# meta-ai CLI & Visual Generation Skill

This skill provides full instructions for using the local authenticated `meta-ai` CLI tool to generate images and videos via Meta AI.

## 🚀 Execution & Environment

- **CLI binary:** `meta-ai` (located at `~/.deno/bin/meta-ai`, automatically on PATH)
- **Active Auth Session:** `~/.auth/cliat@meta-ai.json` (Authenticated and persistent)
- **Engine Source:** `~/.gemini/antigravity/scratch/meta-ai`

---

## 🎨 What Meta AI Can Do (القدرات المدعومة)

1. **توليد صور فائقة الجودة (Image Generation):**
   - توليد صور واقعية، فنية، أو كرتونية بناءً على البرومبت.
   - دعم نسب الأبعاد: `16:9` (عرضي), `1:1` (مربع), `9:16` (طولي/ستوري).
   - إمكانية تحديد عدد الصور (`--count <n>`).

2. **تحريك الصور الثابتة إلى فيديو (Image-to-Video Animation):**
   - أخذ الصورة وتطبيق حركة عليها بناءً على حركة الكاميرا أو العناصر.

3. **توليد مقاطع فيديو مباشرة (Text-to-Video):**
   - توليد فيديو مدته ثوانٍ مباشرة من الوصف النصي.
   - إمكانية تمديد مدة الفيديو (`--extend <n>`).

4. **إدارة سجل الوسائط (History Management):**
   - تحميل كامل أرشيف الوسائط المولدة سابقاً من حساب المستخدم إلى مجلد محلي.

---

## 🧱 حدود الأداة مع بلندر (Blender Integration Boundaries)

- **هل تولد مجسمات 3D مباشرة؟**
  * **لا**: الأداة لا تنتج ملفات هندسية 3D مثل `.blend`, `.obj`, أو `.glb`.
- **كيف تُستخدم بذكاء واحترافية داخل بلندر (Blender Workflows)؟**
  1. **Reference Concept Sheets (المخططات المرجعية):** توليد صور مرجعية متعامدة (Front / Side view) لاستيرادها كخلفية نمذجة (Reference Image) داخل بلندر لتسهيل تشكيل المجسمات.
  2. **Texture & Environment Maps (الخامات والخلفيات):** توليد خامات أسطح دقيقة، أو صور عالية الدقة تُستخدم كـ Texture Maps / Decals / Environment Backdrops في المشاهد.
  3. **Video Textures (خامات الفيديو):** استخدام الفيديوهات المولدة كخامات متحركة على شاشات الأجهزة (TVs, holographic displays, billboards) داخل بيئة بلندر.

---

## 💻 أهم أوامر التشغيل (Commands Reference)

### 1. توليد صور:
```bash
# صورة واحدة بنسبة 16:9
meta-ai image create --prompt "a cinematic futuristic oasis in the desert, golden hour" --image-out out/oasis --aspect 16:9

# 4 صور مربعة بنسبة 1:1
meta-ai image create --prompt "isometric 3d low poly cozy coffee shop" --image-out out/cafe --aspect 1:1 --count 4
```

### 2. توليد صورة وتحريكها في نفس الوقت:
```bash
meta-ai image create --prompt "a cybernetic eagle taking off" --image-out out/eagle --animate "smooth cinematic slow motion wings flapping" --video-out out/eagle_video --aspect 16:9
```

### 3. توليد فيديو مباشر من نص:
```bash
meta-ai video create --prompt "gentle waves lapping on a glowing bioluminescent beach at night" --video-out out/waves --aspect 16:9
```

### 4. سحب سجل الصور والفيديوهات السابقة:
```bash
meta-ai history download --out out/meta_history
```
