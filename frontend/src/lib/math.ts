/**
 * Question text is plain text. It is escaped before it is placed in the page,
 * and line breaks are kept. No LaTeX or maths engine is used.
 */
function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

export function renderMathText(value: string | null | undefined): string {
    return escapeHtml(value ?? '').replace(/\r?\n/g, '<br>');
}
