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

/**
 * Split AI markdown responses into interactive web section cards by headings or numbered sections.
 */
export function parseMarkdownSections(markdownText) {
    const text = String(markdownText || "").trim();
    if (!text) return [];

    const lines = text.split(/\r?\n/);
    const sections = [];
    let currentTitle = "";
    let currentLines = [];
    let inCodeBlock = false;

    const flush = () => {
        const body = currentLines.join("\n").trim();
        if (currentTitle || body) {
            sections.push({
                id: `sec-${sections.length + 1}`,
                title: currentTitle || (sections.length === 0 ? "Overview" : `Section ${sections.length + 1}`),
                body
            });
        }
        currentTitle = "";
        currentLines = [];
    };

    for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (trimmed.startsWith("```")) {
            inCodeBlock = !inCodeBlock;
            currentLines.push(rawLine);
            continue;
        }

        if (!inCodeBlock) {
            const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
            const numberedBoldMatch = trimmed.match(/^(?:\d+\.\s+)?\*\*([^*]{3,80})\*\*\s*:?$/);

            if (headingMatch) {
                if (currentTitle || currentLines.join("").trim()) {
                    flush();
                }
                currentTitle = headingMatch[1].replace(/\*\*/g, "").trim();
                continue;
            }

            if (numberedBoldMatch && currentLines.length > 0) {
                flush();
                currentTitle = numberedBoldMatch[1].trim();
                continue;
            }
        }

        currentLines.push(rawLine);
    }

    flush();

    if (sections.length <= 1 && text.length > 0) {
        return [{ id: "sec-1", title: "AI Output", body: text }];
    }

    return sections;
}
