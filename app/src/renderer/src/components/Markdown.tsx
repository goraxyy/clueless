import katex from 'katex'
import ReactMarkdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkMath from 'remark-math'
import { mathToTex } from '../../../shared/mathText'
import { cx } from './ui'

/** Tutor messages (and flashcards): Markdown with $...$ math. */
export function Markdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cx('md selectable leading-relaxed', className ?? 'text-[13.5px]')}>
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {text}
      </ReactMarkdown>
    </div>
  )
}

/** Render what the student typed as math, e.g. "u = x, dv = e^x dx". Null if it doesn't parse. */
export function mathToHtml(input: string): string | null {
  const tex = mathToTex(input)
  return tex === null ? null : katex.renderToString(tex, { throwOnError: false, output: 'html' })
}

export function MathText({ input, className }: { input: string; className?: string }) {
  const html = mathToHtml(input)
  if (!html) return <span className={className}>{input}</span>
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
