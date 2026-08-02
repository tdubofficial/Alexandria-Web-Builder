# Alexandria Web Rules (distilled from the open-source ECC rule packs)

## Performance budgets (CI-enforced targets)
| Metric | Target |    | Page type | JS (gz) | CSS |
|--------|--------|----|-----------|---------|-----|
| LCP | < 2.5s |    | Landing | < 150kb | < 30kb |
| INP | < 200ms |   | App | < 300kb | < 50kb |
| CLS | < 0.1 |     | Microsite | < 80kb | < 15kb |

Loading: preload hero image + primary font only; `fetchpriority="high"` on hero media only; lazy-load below the fold; dynamically import GSAP per page; explicit width/height on every image; AVIF/WebP preferred; max two font families, `display=swap`.

## Motion
Animate compositor-friendly properties only (transform/opacity). Prefer the `css` driver (native scroll-driven animations) → `motion` → `gsap`, in that order of cost. `respectReducedMotion` is schema-enforced and cannot be disabled.

## Security
Production headers ship via `public/_headers` (HSTS, nosniff, frame-deny, referrer, permissions, CSP). Never inject unsanitized HTML; the one sanctioned `dangerouslySetInnerHTML` is the speculation-rules JSON in `app/layout.tsx` (static, non-user content). Third-party scripts: async + SRI, audited quarterly.

## Forms
Every state-changing endpoint gets: honeypot field, KV rate limiting, client + server validation. Prefer honeypots over CAPTCHA. Reference implementation: `functions/api/contact.ts`.

## HIG floor (every interactive element)
≥ 44×44pt hit target (`min-h-11 min-w-11`), visible `focus-visible` ring, high-contrast text via theme tokens (WCAG AA gated in CI), `[text-wrap:balance]` on display headlines, errors state what happened and how to fix it.
