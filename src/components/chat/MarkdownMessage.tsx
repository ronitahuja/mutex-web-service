import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownMessageProps {
  content: string;
}

export function MarkdownMessage({ content }: MarkdownMessageProps) {
  return (
    <div className="copilot-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children, node, ...props }) => {
            void node;
            return (
              <a
                {...props}
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            );
          },
          table: ({ children, node, ...props }) => {
            void node;
            return (
              <div
                className="copilot-markdown-table-wrap"
                role="region"
                aria-label="Scrollable Markdown table"
                tabIndex={0}
              >
                <table {...props}>{children}</table>
              </div>
            );
          },
          img: ({ alt, src }) => (
            <a
              className="copilot-markdown-image-link"
              href={src}
              target="_blank"
              rel="noopener noreferrer"
            >
              {alt ? `Open image: ${alt}` : 'Open linked image'}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
