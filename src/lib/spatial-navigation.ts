/**
 * Advanced 2026 Spatial Navigation D-Pad focus driver.
 * Intercepts keyboard arrow keys and programmatically shifts focus
 * to the nearest visible focusable element using vector projection.
 * Includes automatic focus-break recovery and strict direction band validation.
 */

const FOCUSABLE_SELECTOR = 'button, a, select, input, textarea, [tabindex="0"], [contenteditable="true"]';

function getDistance(rect1: DOMRect, rect2: DOMRect): number {
    const c1 = { x: rect1.left + rect1.width / 2, y: rect1.top + rect1.height / 2 };
    const c2 = { x: rect2.left + rect2.width / 2, y: rect2.top + rect2.height / 2 };
    return Math.sqrt(Math.pow(c1.x - c2.x, 2) + Math.pow(c1.y - c2.y, 2));
}

function getFocusableElements(): HTMLElement[] {
    const elements = Array.from(document.querySelectorAll(FOCUSABLE_SELECTOR)) as HTMLElement[];
    return elements.filter(el => {
        // Filter out hidden, disabled, or non-interactive elements
        if (el.hasAttribute('disabled')) return false;
        if (el.getAttribute('aria-hidden') === 'true') return false;
        if (el.getAttribute('tabindex') === '-1') return false;

        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;

        // Check if element is visible in computed style
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;

        return true;
    });
}

export function handleSpatialNavigation(event: KeyboardEvent): boolean {
    const key = event.key;
    let direction: string | null = null;

    if (key === 'ArrowLeft' || key === 'Left') direction = 'ArrowLeft';
    else if (key === 'ArrowRight' || key === 'Right') direction = 'ArrowRight';
    else if (key === 'ArrowUp' || key === 'Up') direction = 'ArrowUp';
    else if (key === 'ArrowDown' || key === 'Down') direction = 'ArrowDown';

    if (!direction) return false;

    const candidates = getFocusableElements();
    if (candidates.length === 0) return false;

    const activeEl = document.activeElement as HTMLElement;

    // Focus Recovery Catch: If focus breaks, falls back to first playable element
    if (!activeEl || activeEl === document.body || !candidates.includes(activeEl)) {
        // Try focusing the first visible focusable element
        const fallback = candidates[0];
        if (fallback) {
            fallback.focus();
            event.preventDefault();
            return true;
        }
        return false;
    }

    const activeRect = activeEl.getBoundingClientRect();
    let bestCandidate: HTMLElement | null = null;
    let minDistance = Infinity;

    for (const candidate of candidates) {
        if (candidate === activeEl) continue;
        const rect = candidate.getBoundingClientRect();

        // Geometric thresholding to enforce strict direction vector bands
        const isUp = direction === 'ArrowUp' && rect.bottom <= activeRect.top + 2;
        const isDown = direction === 'ArrowDown' && rect.top >= activeRect.bottom - 2;
        const isLeft = direction === 'ArrowLeft' && rect.right <= activeRect.left + 2;
        const isRight = direction === 'ArrowRight' && rect.left >= activeRect.right - 2;

        if (isUp || isDown || isLeft || isRight) {
            const dist = getDistance(activeRect, rect);
            if (dist < minDistance) {
                minDistance = dist;
                bestCandidate = candidate;
            }
        }
    }

    if (bestCandidate) {
        bestCandidate.focus();
        bestCandidate.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'center',
        });
        event.preventDefault();
        return true;
    }

    return false;
}
