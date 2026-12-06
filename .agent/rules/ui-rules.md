# UI & Project Rules

- Frontend only until I say "start backend". Never build backend on your own.
- Stack: React JS (.jsx), Tailwind v4, shadcn/ui, lucide-react, framer-motion
- Mobile-first (360-430px), scaling cleanly to tablet (768-1023px) and desktop (>= 1024px, max 1280px centered)
- Corporate HR aesthetic (Linear / Zoho People / Keka style): Inter font, 12px meta / 14px body / 16px titles, calm whitespace, minimal shadows
- Radius: 8px for buttons/inputs, 12px for cards. 1px solid var(--border), no oversized rounded-2xl
- Header: solid surface (white in light, dark surface in dark) with 1px bottom border; solid primary #4F46E5 for primary actions (no gradients)
- Colors only from CSS variables in src/index.css, never hardcode hex in components
- Simplified 4-status model ONLY: Present (green), Absent (red), Half Day (1st/2nd Half, amber), Leave (blue)
- Status colors use soft tinted backgrounds with darker text of the same hue, and solid fill only when selected
- Phone numbers: 12px muted gray text; only the phone icon is a tappable tel: link
- Light and dark mode. Every list has a skeleton loader and an empty state
- Use Drawer (bottom sheet) on mobile and centered Dialog on desktop for forms; Drawer for notes
- Single admin app. No employee login or employee screens
- Employee fields: Thari Number (loomNumber, unique 1-6 chars), Name, Phone Number, Address ONLY
- No bulk CSV/Excel/paste import for employees; add one by one only
- Build only the phase requested, then stop and wait for approval
