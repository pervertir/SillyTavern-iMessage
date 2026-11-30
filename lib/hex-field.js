// A text box for typing a hex code next to a native color swatch, kept in sync both ways.
//   const text = hexField(picker, { prefix: 'yt' });
//   row.append(picker, text);
// Typing a valid code (#abc, #aabbcc, with or without '#') sets the swatch and fires its own
// 'input' and 'change' events, so the swatch's existing listeners save the color. Code that sets
// picker.value later (refresh, reset) updates the box too, unless someone is typing in it.

export const VERSION = 1;

const nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

/**
 * Reads a typed hex code.
 * @param {string} raw
 * @returns {string|null} '#rrggbb' in lower case, or null when it isn't a hex color
 */
export function parseHex(raw) {
    const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(raw ?? '').trim());
    if (!match) {
        return null;
    }
    const digits = match[1].length === 3 ? [...match[1]].map(c => c + c).join('') : match[1];
    return `#${digits.toLowerCase()}`;
}

/**
 * @param {HTMLInputElement} picker an <input type="color">
 * @param {{ prefix: string, label?: string }} options
 * @returns {HTMLInputElement} the text box, for the caller to place next to the swatch
 */
export function hexField(picker, { prefix, label } = { prefix: 'theme' }) {
    const text = document.createElement('input');
    text.type = 'text';
    text.className = `text_pole ${prefix}-hex`;
    text.spellcheck = false;
    text.autocomplete = 'off';
    text.maxLength = 7;
    text.placeholder = '#rrggbb';
    text.setAttribute('aria-label', `${label || picker.getAttribute('aria-label') || 'Color'} (hex)`);
    text.value = nativeValue.get.call(picker);

    Object.defineProperty(picker, 'value', {
        configurable: true,
        get() {
            return nativeValue.get.call(this);
        },
        set(value) {
            nativeValue.set.call(this, value);
            if (document.activeElement !== text) {
                text.value = nativeValue.get.call(this);
                text.removeAttribute('aria-invalid');
            }
        },
    });
    picker.addEventListener('input', () => {
        if (document.activeElement !== text) {
            text.value = picker.value;
            text.removeAttribute('aria-invalid');
        }
    });

    text.addEventListener('input', (event) => {
        event.stopPropagation();
        const hex = parseHex(text.value);
        text.toggleAttribute('aria-invalid', !hex && text.value.trim() !== '');
        if (hex && hex !== picker.value) {
            nativeValue.set.call(picker, hex);
            picker.dispatchEvent(new Event('input', { bubbles: true }));
            picker.dispatchEvent(new Event('change', { bubbles: true }));
        }
    });
    text.addEventListener('change', (event) => {
        event.stopPropagation();
        text.value = picker.value;
        text.removeAttribute('aria-invalid');
    });
    text.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            text.blur();
        }
    });
    return text;
}
