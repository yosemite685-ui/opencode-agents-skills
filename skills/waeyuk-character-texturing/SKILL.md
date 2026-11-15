---
name: waeyuk-character-texturing
description: Production methodology for achieving 100% photo-realistic AAA material and texture matching for Waeyuk 30 characters in Blender from 2D 4K turnaround sheets.
license: MIT
metadata:
  author: Waeyuk 3D Studio
  version: "1.0.0"
  domain: blender
  role: character-shading-specialist
---

# Waeyuk 30 Characters - Perfect Texture & Material Pipeline

This skill documents the exact, verified 6-step engineering pipeline to achieve a 100% photo-true match between Waeyuk 2D 4K turnaround reference sheets and Blender 3D sculpted meshes.

---

## 🏛️ The 6 Core Pillars of the Pipeline

### 1. 4K Reference Panel Extraction & Alpha Isolation
* **Source:** 4K turnaround grid (`3200x3200`) in `شخصيات وعيك ٣٠ مرجع`.
* **Panels:** Crop into uncropped `1600x1600` quadrants (Front: top-left, Side: top-right, Back: bottom-left).
* **Alpha Isolation:** Use Euclidean distance in RGB and HSV saturation thresholding against the neutral studio backdrop `RGB(210, 210, 210)` with morphological closing and Gaussian edge feathering (`(5,5), sigma=1.5`).
* **Rule:** Never use cropped bounding boxes with missing hands/antennae; always maintain the full 1600x1600 square to prevent edge clipping.

### 2. Tri-Planar Directional UV Projection
* **Cameras:** 3 Orthographic projector cameras (Front, Back, Side) positioned at object center with calibrated scale (typically `ortho_scale = 1.84 - 1.88`).
* **Modifiers:** Three `UV_PROJECT` modifiers on the mesh assigning to dedicated UV layers (`UV_Proj_F`, `UV_Proj_B`, `UV_Proj_S`).
* **Normal Directional Weighting:**
  * Front: `Normal.Y < -0.05` (mapped to `[-0.05, -0.55]`).
  * Back: `Normal.Y > 0.05` (mapped to `[0.05, 0.55]`).
  * Side: `abs(Normal.X) > 0.25` (mapped to `[0.25, 0.70]`).
  * Factor = `Tex.Alpha * Normal_Factor`.

### 3. Procedural Fallback Base (Zero Black/Grey Artifacts)
* Underneath the projected layers, a procedural Z-gradient resin material acts as the fallback.
* When alpha is 0 or at extreme glancing angles, the surface naturally melts into the exact character base color (e.g. amber honey orange `#FF5500` to sunny lemon yellow `#FFF024`).
* Zero grey or black projection bleeding.

### 4. Color Management Standard sRGB Override (Critical)
* **The Problem:** Blender 4.x / 5.x defaults to `AgX` View Transform, which desaturates vibrant yellows, honey amber, and cyans into dull khaki/pastel tones.
* **The Fix:** Set `bpy.context.scene.view_settings.view_transform = 'Standard'` with `look = 'None'`. This guarantees 1:1 color fidelity to the artist's original sRGB palette.

### 5. Wet Lacquer Glaze & SSS Calibration
* **Subsurface Scattering:** Keep SSS subtle (`Weight = 0.08 - 0.12`, `Scale = 0.04 - 0.05`) to create organic gelatin depth without clouding or desaturating the surface color.
* **Wet Clearcoat:** Set `Coat Weight = 1.0` with ultra-low roughness (`Coat Roughness = 0.02 - 0.03`, `Coat IOR = 1.52 - 1.54`) for authentic melting candy/jelly reflections.

### 6. Dedicated Detailing for Facial Features & Accents
* Separate dedicated material slots for elements requiring distinct optical properties:
  * **Horns / Antennae Spheres:** Dedicated translucent glowing candy resin (`#FF4422`, SSS 0.85, Coat 1.0, Emission 2.2).
  * **Eyes:** Deep cartoon enamel with crisp catchlights.
  * **Mouth & Teeth:** Clean white tooth enamel and deep cavity shading.
  * **Iridescent Water Droplets:** High metallic/glass reflections (`#00D0FF`, Metallic 0.75, Coat 1.0).
