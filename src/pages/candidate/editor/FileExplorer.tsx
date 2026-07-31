import React, { useState, useMemo } from 'react';
import { ChevronRight, ChevronDown, File, Folder, FolderOpen } from 'lucide-react';
import { useEditorStore } from '../../../store/editorStore';
import type { ProjectFile } from '../../../types';

const FILE_ICON_COLORS: Record<string, string> = {
  js: '#f7df1e',
  jsx: '#61dafb',
  ts: '#3178c6',
  tsx: '#3178c6',
  py: '#3776ab',
  java: '#ed8b00',
  go: '#00add8',
  rs: '#ce412b',
  css: '#563d7c',
  html: '#e34c26',
  json: '#cbcb41',
  md: '#083fa1',
  yml: '#cb171e',
  yaml: '#cb171e',
  sh: '#89e051',
  env: '#b8bb26',
};

interface FileTreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children: FileTreeNode[];
  file?: ProjectFile;
}

function buildTree(paths: string[]): FileTreeNode {
  const root: FileTreeNode = { name: 'root', path: '', isDirectory: true, children: [] };
  paths.forEach((filePath) => {
    const parts = filePath.split('/').filter(Boolean);
    let current = root;
    parts.forEach((part, index) => {
      const isLast = index === parts.length - 1;
      let child = current.children.find((c) => c.name === part);
      if (!child) {
        child = {
          name: part,
          path: parts.slice(0, index + 1).join('/'),
          isDirectory: !isLast,
          children: [],
          file: isLast ? { path: filePath, content: '', language: 'plaintext', isDirectory: false, sizeBytes: 0 } : undefined,
        };
        current.children.push(child);
      }
      current = child as FileTreeNode;
    });
  });

  const sort = (node: FileTreeNode) => {
    node.children.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sort);
  };
  sort(root);
  return root;
}

const FileIcon: React.FC<{ filename: string }> = ({ filename }) => {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const color = FILE_ICON_COLORS[ext] || '#9ca3af';
  return <File size={14} style={{ color, flexShrink: 0 }} />;
};

interface TreeNodeProps {
  node: FileTreeNode;
  depth: number;
  currentPath: string | undefined;
  onFileClick: (path: string) => void;
}

const TreeNode: React.FC<TreeNodeProps> = ({ node, depth, currentPath, onFileClick }) => {
  const [expanded, setExpanded] = useState(true);
  const indent = 6 + depth * 14;

  if (node.isDirectory) {
    return (
      <div>
        <button
          className="vsc-tree-item vsc-tree-dir"
          style={{ paddingLeft: indent }}
          onClick={() => setExpanded(!expanded)}
          aria-label={`${expanded ? 'Collapse' : 'Expand'} ${node.name}`}
        >
          <span className="vsc-tree-chevron">
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </span>
          {expanded
            ? <FolderOpen size={14} style={{ color: '#dcb67a', flexShrink: 0 }} />
            : <Folder size={14} style={{ color: '#dcb67a', flexShrink: 0 }} />}
          <span className="vsc-tree-label">{node.name}</span>
        </button>
        {expanded && (
          <div>
            {node.children.map((child) => (
              <TreeNode
                key={child.path}
                node={child}
                depth={depth + 1}
                currentPath={currentPath}
                onFileClick={onFileClick}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isActive = currentPath === node.file?.path;

  return (
    <button
      className={`vsc-tree-item vsc-tree-file${isActive ? ' vsc-tree-file--active' : ''}`}
      style={{ paddingLeft: indent + 16 }}
      onClick={() => onFileClick(node.path)}
      title={node.path}
      id={`file-tree-${node.path.replace(/\//g, '-')}`}
    >
      <FileIcon filename={node.name} />
      <span className="vsc-tree-label">{node.name}</span>
    </button>
  );
};

interface FileExplorerProps {
  onFileClick: (path: string) => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  onFileClick,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}) => {
  const { fileTree, currentFile } = useEditorStore();

  const tree = useMemo(() => buildTree(fileTree || []), [fileTree]);

  return (
    <div className="vsc-explorer">
      {tree.children.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          depth={0}
          currentPath={currentFile?.path}
          onFileClick={onFileClick}
        />
      ))}
      {fileTree?.length === 0 && (
        <p className="vsc-explorer-empty">No files yet</p>
      )}
      {hasMore && onLoadMore && (
        <button
          type="button"
          className="vsc-explorer-load-more"
          disabled={loadingMore}
          onClick={onLoadMore}
        >
          {loadingMore ? 'Loading files…' : 'Load more files'}
        </button>
      )}
    </div>
  );
};
