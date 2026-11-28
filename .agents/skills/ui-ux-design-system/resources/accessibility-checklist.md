# WHISTLECODE WCAG 2.2 AA Accessibility Checklist

This checklist is mandatory for all UI work across WHISTLECODE.
Antigravity and engineers must verify every item before deploying or approving any component or view.

---

## 1. Golden Rule: First Rule of ARIA
> **If you can use a native HTML element or attribute with the semantics and behavior you require already built-in, then do so instead of re-purposing an element and adding ARIA.**

- Never use `<div onClick={...}>` or `<span onClick={...}>` when a native `<button>` or `<a>` is appropriate.
- Never use ARIA roles to simulate `<input>`, `<select>`, `<dialog>`, or `<summary>` without strict justification.
- Avoid redundant ARIA (e.g., `<button role="button">` or `<nav role="navigation">`).

---

## 2. Color & Contrast (WCAG 1.4.3, 1.4.11, 1.4.1)

- [ ] **Normal Text Contrast**: Text smaller than 18pt (or 14pt bold) achieves at least **4.5:1** contrast ratio against its background.
- [ ] **Large Text Contrast**: Headings (18pt+ or 14pt+ bold) achieve at least **3.0:1** contrast ratio.
- [ ] **UI Component & Graphic Contrast**: Form boundaries, active icons, checkboxes, toggle switches, and status indicators achieve at least **3.0:1** against adjacent surfaces.
- [ ] **Color Independence**: Status information (running, failed, approved, warning) is NEVER conveyed solely through color.
  - Pair status dots with textual labels ("Failed", "Running").
  - Pair colored icons with distinctive geometric shapes (Checkmark for success, Exclamation triangle for warning, Octagon/X for error).
- [ ] **High Contrast Mode Support**: In Windows Forced Colors Mode (`@media (forced-colors: active)`), ensure transparent borders exist under box-shadows so boundaries remain visible.

---

## 3. Keyboard Navigation & Focus Management (WCAG 2.1.1, 2.1.2, 2.4.7, 2.4.11)

- [ ] **Total Keyboard Operability**: Every interactive element can be reached and activated using keyboard only (`Tab`, `Shift+Tab`, `Enter`, `Space`, and Arrow keys).
- [ ] **Logical Tab Sequence**: Tab order matches the visual reading order (top-to-bottom, left-to-right). Avoid positive `tabindex` values (use `tabindex="0"` or `tabindex="-1"` only).
- [ ] **No Keyboard Traps**: Focus is never trapped in any component, except deliberately inside active modal dialogs.
- [ ] **Escape Key Handlers**: Pressing `Escape` closes modals, slide-out drawers, open dropdowns, popovers, and tooltips.
- [ ] **Visible Focus Rings (Focus Not Obscured)**:
  - Focus indicator is never suppressed with `outline: none` without a high-visibility replacement.
  - Standard focus ring: `box-shadow: 0 0 0 2px var(--color-surface), 0 0 0 4px var(--color-brand-primary)`.
  - Contrast of the focus ring against adjacent backgrounds is at least **3.0:1**.
- [ ] **Focus Restoration**: When a modal or drawer closes, focus must immediately return to the button or element that triggered it.

---

## 4. Semantic HTML & Accessible Names (WCAG 1.3.1, 4.1.2)

- [ ] **Landmarks**: The page structure utilizes standard landmarks: `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`.
- [ ] **Headings Hierarchy**: Exactly one `<h1>` per view; nested sub-sections follow a strict non-skipping hierarchy (`<h2>` -> `<h3>` -> `<h4>`).
- [ ] **Lists**: Menus, logs, execution steps, and timelines use `<ul>`, `<ol>`, and `<li>`.
- [ ] **Icon Buttons Accessible Names**: Every icon-only button possesses an explicit accessible name:
  - `<button aria-label="Cancel task execution">` or `<span className="sr-only">Cancel</span>`.
- [ ] **SVG Graphics**: Decorative SVGs carry `aria-hidden="true"`. Informational SVGs carry `<title>` or an enclosing `aria-label`.

---

## 5. Forms, Validation & Error Handling (WCAG 3.3.1, 3.3.2, 3.3.3)

- [ ] **Explicit Input Labels**: Every input, select, and textarea has a matching `<label htmlFor="id">`.
- [ ] **No Placeholder-Only Labels**: Placeholders disappear upon typing and fail contrast rules; they must only provide sample format hints.
- [ ] **Error Announcement**:
  - Invalid inputs carry `aria-invalid="true"`.
  - Error messages have a unique `id` linked to the input via `aria-describedby="input-id-error"`.
  - The error container uses `role="alert"` or `aria-live="assertive"`.
- [ ] **Required Fields**: Required inputs carry `aria-required="true"` and a visible indicator (e.g., "*").

---

## 6. Live Regions & Agent Transparency Announcements (WCAG 4.1.3)

- [ ] **Asynchronous Agent Messages**: When an agent sends a new message or updates an execution plan, the container announces via `aria-live="polite"`.
- [ ] **Critical Approval Alerts**: Dangerous action gates or security permission prompts announce via `role="alert"` or `aria-live="assertive"`.
- [ ] **Progress Updates**: Steppers and progress bars announce progress milestones without spamming the screen reader:
  - Use `role="progressbar"` with `aria-valuenow`, `aria-valuemin`, and `aria-valuemax`.
  - Limit live text announcements to key phase changes ("Step 2 of 4 started: Creating Trello Card").

---

## 7. Touch Target Sizes & Pointer Gestures (WCAG 2.5.5, 2.5.8)

- [ ] **Target Size Minimum**: Interactive targets have a touch target area of at least **44x44 CSS pixels** on mobile/tablet.
- [ ] **Desktop Target Size**: Minimum 32x32px or 24x24px with at least 8px spacing between adjacent clickable targets.
- [ ] **No Pointer Cancellation Traps**: Operations are activated on the `up` event (click), allowing users to abort by dragging away before release.

---

## 8. Motion & Responsive Behavior (WCAG 2.3.3, 1.4.10)

- [ ] **Reduced Motion Support**: All CSS animations, transitions, and pulsing badges respect `prefers-reduced-motion`:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
- [ ] **Reflow (Zoom to 400%)**: The entire UI is usable when zoomed up to 400% on a 1280px screen without horizontal scrolling or clipping content.
- [ ] **Responsive Breakpoints**: Layouts function cleanly without overlapping elements at:
  - Mobile: **375px**
  - Tablet: **768px**
  - Laptop: **1280px**
  - Desktop: **1440px**

---

## 9. Accessible Modal Dialog Pattern

Verify that modals adhere to this exact structural blueprint:

```tsx
<div className="modal-backdrop" aria-hidden="true" />
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="dialog-title"
  aria-describedby="dialog-desc"
  className="modal-container"
  onKeyDown={handleKeyDown} // Traps tab, listens to Escape
>
  <header>
    <h2 id="dialog-title">Confirm Plan Approval</h2>
    <button type="button" aria-label="Close dialog" onClick={onClose}>
      <XIcon aria-hidden="true" />
    </button>
  </header>
  <div id="dialog-desc">
    <p>Please review the external API actions below before proceeding.</p>
  </div>
  {/* Content and Action Buttons */}
</div>
```
