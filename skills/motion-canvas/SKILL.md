---
name: motion-canvas
description: Programmatic 2D animation engine for explainer videos, node-and-arrow diagrams, algorithmic flows, mathematical charts, and kinetic concept visualizations using Motion Canvas and TypeScript.
---

# Motion Canvas — Programmatic 2D Explainer & Animation Skill

Use this skill when creating or modifying programmatic 2D vector animations, animated flowcharts, step-by-step concept explainers, self-drawing diagrams, comparisons, or math/chart animations in TypeScript.

---

## 🎯 When to Choose Motion Canvas vs Remotion vs Blender vs FFmpeg

| Need | Recommended Engine | Reason |
|---|---|---|
| **Animated Diagrams, Flows & Explainer Schematics** | **Motion Canvas** | Imperative generator timeline (`yield* all(...)`), self-drawing arrows, precise vector geometry, zero frame-rate stutter. |
| **Talking-Head + UI Cards, Word-by-Word Captions & Podcasts** | **Remotion** | React components, audio-reactive waveforms, DOM layout flexbox/grid, HTML video tags. |
| **3D Scenes, Lighting, Cameras & Cinematic Worlds** | **Blender** | 3D meshes, procedural shaders, Geometry Nodes, photorealistic or stylized Cycles/Eevee rendering. |
| **Editorial Cut, Silence Removal, Loudness & Video Assembly** | **FFmpeg** | High-performance audio mastering (-14 LUFS), fast cutting, concatenation, and final delivery. |

---

## 🏗️ Project Location & Structure

The Motion Canvas environment is ready in:
`~/filmcraft/tools/motion_canvas`

```
tools/motion_canvas/
├── package.json          # @motion-canvas/core, @motion-canvas/2d, @motion-canvas/ffmpeg, gsap
├── vite.config.ts        # Motion Canvas & FFmpeg exporter plugins
├── tsconfig.json         # TypeScript configuration
└── src/
    ├── project.ts        # Project entry registering scenes
    └── scenes/
        └── explainer.tsx # 2D Explainer scenes
```

---

## 🎬 Core Motion Canvas Syntax & Best Practices

### 1. Scene Structure with Generators
Always use generator functions (`function* (view)`):
```tsx
import {makeScene2D, Circle, Rect, Txt, Line} from '@motion-canvas/2d';
import {all, chain, easeOutBack, easeInOutCubic, createRef} from '@motion-canvas/core';

export default makeScene2D(function* (view) {
  const card = createRef<Rect>();
  const label = createRef<Txt>();

  view.add(
    <Rect
      ref={card}
      width={1200}
      height={680}
      radius={32}
      fill={'#ffffff'}
      shadowColor={'rgba(0,0,0,0.08)'}
      shadowBlur={40}
      shadowOffsetY={20}
      scale={0}
    >
      <Txt
        ref={label}
        text={'وعيك — Waeyuk Studio'}
        fontFamily={'Cairo, sans-serif'}
        fontWeight={800}
        fontSize={48}
        fill={'#0f172a'}
      />
    </Rect>
  );

  // 1. Spring-physics entrance
  yield* card().scale(1, 0.6, easeOutBack);

  // 2. Parallel actions with all()
  yield* all(
    card().position.y(-20, 0.8, easeInOutCubic),
    label().fill('#3b82f6', 0.8)
  );
});
```

### 2. Self-Drawing Lines & Arrows
```tsx
const arrow = createRef<Line>();

view.add(
  <Line
    ref={arrow}
    points={[[-100, 0], [100, 0]]}
    stroke={'#3b82f6'}
    lineWidth={4}
    endArrow
    arrowSize={12}
    end={0} // Start hidden
  />
);

// Draw arrow smoothly over 0.5s:
yield* arrow().end(1, 0.5, easeInOutCubic);
```

### 3. Arabic Typography Rules
- Use `Cairo` (800 / 900) for titles and `IBM Plex Sans Arabic` for body/labels.
- Never animate Arabic letter-by-letter (it breaks cursive ligatures). Always animate word-by-word or block-by-block.
- Never add letter-spacing to Arabic text.

---

## ⚡ Preview & Headless Render

- **Launch Interactive Studio**:
  ```bash
  cd ~/filmcraft/tools/motion_canvas && npm run serve
  ```
  Opens at `http://localhost:9000` with interactive scrubbing, keyframe graph, and 1-click video render via `@motion-canvas/ffmpeg`.

- **Build Production Bundle**:
  ```bash
  cd ~/filmcraft/tools/motion_canvas && npx vite build
  ```
