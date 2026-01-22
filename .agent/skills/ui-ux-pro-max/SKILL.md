---
name: ui-ux-pro-max
description: A comprehensive guide for implementing top-tier, "Pro Max" quality UI/UX in web applications.
---

# UI/UX Pro Max Skill

This skill guides the agent in elevating the user interface and user experience to a premium, "Pro Max" level. It focuses on aesthetics, interactivity, responsiveness, and overall polish.

## Core Principles

1.  **Premium Aesthetics**:
    *   Avoid default browser styles. Use custom, refined visuals.
    *   **Colors**: Use semantic color scales (primary, secondary, destructive, muted). Ensure sufficient contrast. Use subtle gradients or glassmorphism (backdrop-blur) where appropriate for depth.
    *   **Shadows & Borders**: Use subtle, multi-layered shadows to create depth. Use thin, crisp borders (often 1px with low opacity) for separation.
    *   **Typography**: Establish a clear type hierarchy. Use headings, subheadings, and body text distinctively. Use varying font weights (light, normal, medium, bold) to guide attention.

2.  **Dynamic Interactivity (The "Alive" Feel)**:
    *   **Hover States**: *Every* interactive element must have a hover state. It should be obvious what is clickable.
    *   **Active/Focus States**: Buttons and inputs must have distinct active and focus ring states for accessibility and feedback.
    *   **Transitions**: Use smooth CSS transitions (`transition-all duration-200`) for state changes. Avoid instant, jarring snaps.
    *   **Animation**: Incorporate `framer-motion` for entrance animations, modal popups, and list reordering. Use "layout" props for smooth resizing.

3.  **Feedback & reliability**:
    *   **Loading States**: Never show a blank screen. Use Skeletons (`<Skeleton />`) or spinners (`<Loader2 />`) located exactly where the content will appear.
    *   **Action Feedback**: Use Toasts (`sonner`) to confirm success (e.g., "Saved successfully") or report errors.
    *   **Error Handling**: valid form inputs with clear error messages. Handle API failures gracefully with retry options or friendly error UIs.

4.  **Layout & Spacing**:
    *   **Whitespace**: Use generous padding and margin. Avoid clutter. "Airy" interfaces feel more premium.
    *   **Grid/Flex**: Use CSS Grid and Flexbox for solid structure. align items consistently (center, start, end).
    *   **Responsive**: Mobile-first approach. Ensure layouts stack or adapt gracefully on smaller screens. Hide/show complexity based on screen real estate.

## Implementation Checklist

When building or refactoring a component, ask:

- [ ] **Is it beautiful?** Does it look like a top-tier SaaS product?
- [ ] **Is it responsive?** Does it break on mobile?
- [ ] **Does it react?** Do buttons change when hovered/clicked?
- [ ] **Is it smooth?** Are there transitions?
- [ ] **Is it clear?** Is the text readable and hierarchy obvious?
- [ ] **Is it accessible?** fast keyboard navigation, focus states visible?

## Tech Stack Recommendations

*   **Tailwind CSS**: For all styling. Utilize `cn()` utility for conditional classes.
*   **Framer Motion**: For complex animations (modals, drawers, list transitions).
*   **Lucide React**: For consistent, clean iconography.
*   **Shadcn UI**: Use as the base component library, but customize it to fit the premium theme.
*   **Sonner**: For high-quality toast notifications.

## Example: The "Pro Max" Button

Instead of a plain button:
```tsx
<button className="bg-blue-500 text-white p-2">Click Me</button>
```

Use a polished version:
```tsx
<Button 
  className="relative overflow-hidden bg-primary text-primary-foreground shadow-md hover:shadow-lg hover:bg-primary/90 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0"
>
  Click Me
</Button>
```

## Example: Data Fetching UI

Instead of just `if (loading) return "Loading...";`:

Use a structured skeleton that mirrors the final content layout:
```tsx
if (loading) {
  return (
    <div className="space-y-4 p-6 border rounded-xl bg-card/50">
       <Skeleton className="h-8 w-1/3" />
       <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
       </div>
    </div>
  )
}
```
