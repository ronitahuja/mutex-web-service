import React from 'react';
import ReactMarkdown from 'react-markdown';

interface ReadmePanelProps {
  content: string;
}

export const ReadmePanel: React.FC<ReadmePanelProps> = ({ content }) => {
  return (
    <div className="h-full overflow-y-auto p-6 bg-white prose prose-sm max-w-none prose-blue">
      {content ? (
        <ReactMarkdown>{content}</ReactMarkdown>
      ) : (
        <div className="text-gray-500 text-center py-12">
          No README.md found in the project root.
        </div>
      )}
    </div>
  );
};
