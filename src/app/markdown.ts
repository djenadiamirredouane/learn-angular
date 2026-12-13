import { Pipe, PipeTransform } from '@angular/core';
import { Marked } from 'marked';
import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';
import javascript from 'highlight.js/lib/languages/javascript';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import bash from 'highlight.js/lib/languages/bash';

hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('bash', bash);

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const marked = new Marked({
  gfm: true,
  renderer: {
    code({ text, lang }) {
      const language = lang && hljs.getLanguage(lang) ? lang : undefined;
      const html = language ? hljs.highlight(text, { language }).value : escape(text);
      return `<pre class="code"><code class="hljs${language ? ' language-' + language : ''}">${html}</code></pre>`;
    },
  },
});

const cache = new Map<string, string>();

export function renderMarkdown(src: string, inline = false): string {
  const key = (inline ? 'i:' : 'b:') + src;
  let html = cache.get(key);
  if (html === undefined) {
    html = (inline ? marked.parseInline(src) : marked.parse(src)) as string;
    cache.set(key, html);
  }
  return html;
}

@Pipe({ name: 'md' })
export class MarkdownPipe implements PipeTransform {
  transform(value: string | null | undefined, mode: 'block' | 'inline' = 'block'): string {
    return value ? renderMarkdown(value, mode === 'inline') : '';
  }
}
