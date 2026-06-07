---
name: Velocity Modern
colors:
  surface: '#fcf9f8'
  surface-dim: '#dcd9d9'
  surface-bright: '#fcf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f2'
  surface-container: '#f0eded'
  surface-container-high: '#eae7e7'
  surface-container-highest: '#e5e2e1'
  on-surface: '#1c1b1b'
  on-surface-variant: '#4c4546'
  inverse-surface: '#313030'
  inverse-on-surface: '#f3f0ef'
  outline: '#7e7576'
  outline-variant: '#cfc4c5'
  surface-tint: '#5e5e5e'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#1b1b1b'
  on-primary-container: '#848484'
  inverse-primary: '#c6c6c6'
  secondary: '#556500'
  on-secondary: '#ffffff'
  secondary-container: '#cef127'
  on-secondary-container: '#5a6c00'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#1a1c1b'
  on-tertiary-container: '#838483'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2e2e2'
  primary-fixed-dim: '#c6c6c6'
  on-primary-fixed: '#1b1b1b'
  on-primary-fixed-variant: '#474747'
  secondary-fixed: '#cef127'
  secondary-fixed-dim: '#b4d400'
  on-secondary-fixed: '#181e00'
  on-secondary-fixed-variant: '#3f4c00'
  tertiary-fixed: '#e2e3e1'
  tertiary-fixed-dim: '#c6c7c5'
  on-tertiary-fixed: '#1a1c1b'
  on-tertiary-fixed-variant: '#454746'
  background: '#fcf9f8'
  on-background: '#1c1b1b'
  surface-variant: '#e5e2e1'
  surface-base: '#000000'
  surface-strong: '#F7F7F5'
  surface-raised: '#D2F52C'
  text-primary: '#1A1A1A'
  text-secondary: '#666666'
  border-glass: rgba(255, 255, 255, 0.4)
  success-ramp: '#228641'
typography:
  headline-4xl:
    fontFamily: Hanken Grotesk
    fontSize: 40px
    fontWeight: '600'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-3xl:
    fontFamily: Hanken Grotesk
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-2xl:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-xl:
    fontFamily: Hanken Grotesk
    fontSize: 20px
    fontWeight: '400'
    lineHeight: 28px
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-base:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-sm:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-xs:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.02em
  headline-xl-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  container-margin: 40px
  gutter: 20px
---

## Brand & Style

This design system is engineered for precision, speed, and absolute clarity in financial operations. It draws heavily from **Corporate Minimalism** and **Glassmorphism**, balancing a clinical, implementation-oriented aesthetic with subtle depth. The personality is authoritative yet frictionless, designed to evoke confidence in users managing high-stakes accounts payable and spend workflows.

The visual language emphasizes high-contrast accessibility (WCAG 2.2 AA) through a restricted palette and sharp typography. By utilizing translucent layers and frosted effects, the system maintains a light, breathable feel even when displaying dense data tables. Every interaction is optimized for keyboard-first power users, ensuring that efficiency is built into the visual DNA.

## Colors

The palette is built on a foundation of extreme contrast. **Black (#000000)** serves as the structural anchor for high-priority navigation and header elements. **Surface Strong (#F7F7F5)** provides a warm, off-white canvas that reduces eye strain while maintaining a clean look.

The **Lime/Yellow (#D2F52C)** acts as the functional catalyst—used sparingly for primary actions and "new" status indicators. Dark modes should invert the surface logic but maintain the lime accent for brand continuity. For data visualization and status tracking, a secondary green and refined grays ensure accessibility standards are met without compromising the minimal aesthetic.

## Typography

This system uses **Hanken Grotesk** as a contemporary substitute for Lausanne, providing the same geometric clarity and professional weight. For technical data, transaction IDs, and status labels, **JetBrains Mono** is introduced to provide a clear distinction between narrative text and systemic data.

Typography is treated as a structural element. Use heavy weights for headlines to create a clear hierarchy. The base size is strictly **14px** for standard UI density, while the **13px monospaced** variant is reserved for table data and metadata to maximize information density without losing legibility.

## Layout & Spacing

The layout follows a **Fixed Grid** philosophy for dashboard views and a **Fluid Grid** for marketing or report-heavy pages. The rhythm is based on a 4px baseline, ensuring all components align to a mathematical grid.

- **Desktop:** 12-column grid, 1200px max-width, 20px gutters.
- **Tablet:** 8-column grid, 16px margins.
- **Mobile:** 4-column grid, 16px margins, vertical stack for all multi-column inputs.

Navigation is docked to the left for power users, maximizing vertical scanability for long lists of transactions. Horizontal white space is used aggressively to separate disparate data sections.

## Elevation & Depth

Depth is conveyed through **Glassmorphism** and tonal layering rather than traditional drop shadows. 

1.  **Base Layer:** The surface strong (#F7F7F5) background.
2.  **Raised Surfaces:** Cards and modals utilize a semi-transparent white background with a `backdrop-filter: blur(12px)`.
3.  **Refinement:** All raised elements feature a `1px` subtle white inset border (`rgba(255, 255, 255, 0.4)`) on the top and left edges to simulate light hitting a physical edge.
4.  **Shadows:** When shadows are necessary for high-level modals, use a very diffused, low-opacity neutral tint (`0px 10px 30px rgba(0, 0, 0, 0.05)`) to keep the interface feeling light.

## Shapes

The shape language is "Softly Geometric." While the grid is rigid, the corners are rounded to make the technical interface feel more approachable and modern.

- **Standard Buttons/Inputs:** 10px (sm) for a compact look.
- **Cards/Modals:** 16px (lg) to create a clear container boundary.
- **Inner Elements:** When nesting elements (like a chip inside a card), the inner radius should be 2-4px smaller than the outer radius to maintain visual harmony.

## Components

### Buttons
- **Primary:** Surface Raised (#D2F52C) with Black text. 10px radius. Bold, high-visibility.
- **Secondary:** Surface Base (#000000) with White text.
- **Ghost:** Transparent background with 1px border (#E5E5E5) or just text for low-priority actions.

### Inputs & Fields
- **Search:** Background #FFFFFF, 1px border #E5E5E5. Focus state uses a 2px black ring.
- **Form Fields:** Labels are 14px Medium. Monospaced font for numeric inputs (amounts/IDs).

### Cards
- White background or Glassmorphic translucent background. 16px radius. Minimal padding of 24px. Sub-headers inside cards should use Label-xs for metadata.

### Chips & Badges
- **Status Badges:** Small, 13px mono text. Green (#228641) for "Paid", Gray for "Draft". Pill-shaped (rounded-xl) to contrast against rectangular cards.

### Interactive States
- **Keyboard Focus:** High-contrast 2px solid black ring with 2px offset.
- **Hover:** Subtle shift in background opacity (e.g., 90% opacity on hover).