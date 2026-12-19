// backend/utils/validators.js
// Small input helpers shared by the artisan and product controllers.

// Sizes are short labels: S, XL, One Size, 28 cm ...  (also blocks keys like "__proto__")
export const SIZE_PATTERN = /^[A-Za-z0-9 .\-\/()]{1,12}$/

// Always returns a trimmed string ('' if the value isn't a string)
export const text = (v) => (typeof v === 'string' ? v.trim() : '')

// Accepts an array, a JSON array string, or "a, b, c" and returns a clean string array
export const parseList = (v) => {
    if (Array.isArray(v)) return v.map(text).filter(Boolean)
    if (typeof v === 'string' && v.trim()) {
        try {
            const parsed = JSON.parse(v)
            if (Array.isArray(parsed)) return parsed.map(text).filter(Boolean)
        } catch { /* not JSON, treat as comma separated */ }
        return v.split(',').map(text).filter(Boolean)
    }
    return []
}

export const toBool = (v) => v === true || v === 'true'
