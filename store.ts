@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Space+Grotesk:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&family=Syne:wght@400;500;600;700;800&family=Cinzel:wght@400;500;600;700&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: var(--font-primary, "Space Grotesk", ui-sans-serif, system-ui, sans-serif);
  --font-mono: var(--font-secondary, "JetBrains Mono", ui-monospace, SFMono-Regular, monospace);
  --color-primary: var(--theme-primary, #F81682);
  --color-primary-dim: var(--theme-primary-dim, rgba(248, 22, 130, 0.15));
}

@layer base {
  :root {
    --theme-primary: #ec4899; /* Pink/Synthwave */
    --theme-primary-dim: rgba(236, 72, 153, 0.15);
    --font-primary: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
    --font-secondary: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
    background-color: #0A0A0E;
    color: #F4F4F5;
  }

  :root[data-theme="orange"] {
    --theme-primary: #f97316;
    --theme-primary-dim: rgba(249, 115, 22, 0.2);
  }

  :root[data-theme="cyberpunk"] {
    --theme-primary: #eab308;
    --theme-primary-dim: rgba(234, 179, 8, 0.2);
  }

  :root[data-theme="matrix"] {
    --theme-primary: #22c55e;
    --theme-primary-dim: rgba(34, 197, 94, 0.2);
  }

  :root[data-theme="synthwave"] {
    --theme-primary: #ec4899; /* Pink */
    --theme-primary-dim: rgba(236, 72, 153, 0.2);
  }

  :root[data-theme="ocean"] {
    --theme-primary: #0ea5e9; /* Light Blue */
    --theme-primary-dim: rgba(14, 165, 233, 0.2);
  }

  :root[data-theme="blood"] {
    --theme-primary: #ef4444; /* Red */
    --theme-primary-dim: rgba(239, 68, 68, 0.2);
  }

  :root[data-font="mono"] {
    --font-primary: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
  }

  :root[data-font="serif"] {
    --font-primary: "Playfair Display", ui-serif, Georgia, Cambria, serif;
  }

  :root[data-font="space"] {
    --font-primary: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
  }

  :root[data-font="outfit"] {
    --font-primary: "Outfit", ui-sans-serif, system-ui, sans-serif;
  }

  :root[data-font="syne"] {
    --font-primary: "Syne", ui-sans-serif, system-ui, sans-serif;
  }

  :root[data-font="cinzel"] {
    --font-primary: "Cinzel", ui-serif, Georgia, Cambria, serif;
  }
}

@layer utilities {
  .scrollbar-hide {
    -ms-overflow-style: none; /* IE and Edge */
    scrollbar-width: none; /* Firefox */
  }
  .scrollbar-hide::-webkit-scrollbar {
    display: none; /* Chrome, Safari and Opera */
  }
  .shadow-neon {
    box-shadow: 0 0 15px var(--theme-primary-dim), inset 0 0 10px var(--theme-primary-dim);
  }
  .text-neon {
    text-shadow: 0 0 10px var(--theme-primary-dim);
  }
}

.my-content-markdown h1 { @apply text-2xl font-bold mb-4 text-white; }
.my-content-markdown h2 { @apply text-xl font-bold mt-6 mb-3 text-white; }
.my-content-markdown h3 { @apply text-lg font-bold mt-4 mb-2 text-white; }
.my-content-markdown p { @apply mb-4 leading-relaxed; }
.my-content-markdown ul { @apply list-disc pl-6 mb-4 space-y-1; }
.my-content-markdown ol { @apply list-decimal pl-6 mb-4 space-y-1; }
.my-content-markdown li { @apply mb-1; }
.my-content-markdown strong { @apply font-bold text-white; }
.my-content-markdown em { @apply italic; }
.my-content-markdown hr { @apply border-white/10 my-6; }
.my-content-markdown blockquote { @apply border-l-2 border-primary pl-4 py-1 italic opacity-80 bg-primary/5 rounded-r; }
