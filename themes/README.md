# 🎨 Theme

`custom-theme.css` is the TUI theme used with this setup.

Apply it from OpenCode's theme settings (Desktop: **Settings → Appearance →
Custom theme**, CLI: place it in your config dir and reference it from
`opencode.jsonc`):

```jsonc
{
  "theme": "custom-theme"
}
```

The CSS targets OpenCode's TUI tokens; adjust the palette variables at the top
of the file.
