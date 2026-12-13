import { marked } from "marked";
import DOMPurify from "dompurify";

export function renderSanitizedMarkdown(markdownText) {
    if (!markdownText) return "";
    const rawHtml = marked.parse(String(markdownText), {
        breaks: true,
        gfm: true
    });
    return DOMPurify.sanitize(rawHtml);
}
