/**
 * Scrolls an input element into view when focused on mobile.
 * This helps keep the input visible above the virtual keyboard.
 */
export function scrollInputIntoView(element: HTMLElement | null) {
  if (!element) return;

  // Small delay to let the keyboard animate open
  setTimeout(() => {
    element.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, 300);
}
