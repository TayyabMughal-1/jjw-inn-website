'use client';

import { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { safeArticleHtml } from '../../../blog/sanitizeArticleHtml';

export default function RichHtmlEditor({ content, onChange, onRequestImage, onReady }) {
  const [mode, setMode] = useState(() => /<style\b/i.test(content || '') ? 'html' : 'visual');
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Image.configure({ inline: false, allowBase64: false }),
      Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true }),
      Placeholder.configure({ placeholder: 'Write your blog post here…' })
    ],
    content: content || '',
    onUpdate: ({ editor: current }) => onChange(current.getHTML())
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) editor.commands.setContent(content || '', { emitUpdate: false });
  }, [content, editor]);
  useEffect(() => { if (editor) onReady?.(editor); }, [editor, onReady]);

  if (!editor) return <div className="admin-editor-rich" aria-busy="true" />;
  const run = action => { action(); editor.commands.focus(); };
  const addLink = () => {
    const existing = editor.getAttributes('link').href || '';
    const href = window.prompt('Enter a link URL', existing);
    if (href === null) return;
    if (!href.trim()) editor.chain().focus().extendMarkRange('link').unsetLink().run();
    else if (/^(https?:\/\/|mailto:|tel:)/i.test(href.trim())) editor.chain().focus().extendMarkRange('link').setLink({ href: href.trim() }).run();
  };

  return <div className="admin-content-editor">
    <div className="admin-content-mode-tabs" role="tablist" aria-label="Content mode">
      <button type="button" role="tab" aria-selected={mode === 'visual'} className={mode === 'visual' ? 'selected' : ''} onClick={() => setMode('visual')}>Visual</button>
      <button type="button" role="tab" aria-selected={mode === 'html'} className={mode === 'html' ? 'selected' : ''} onClick={() => setMode('html')}>HTML source</button>
      <button type="button" role="tab" aria-selected={mode === 'preview'} className={mode === 'preview' ? 'selected' : ''} onClick={() => setMode('preview')}>Preview</button>
    </div>
    <div className="admin-content-mode-panel" hidden={mode !== 'visual'}>
    <div className="admin-toolbar" role="toolbar" aria-label="Content formatting">
      <button type="button" className={editor.isActive('heading', { level: 2 }) ? 'is-active' : ''} onClick={() => run(() => editor.chain().focus().toggleHeading({ level: 2 }).run())} title="Heading 2">H2</button>
      <button type="button" className={editor.isActive('heading', { level: 3 }) ? 'is-active' : ''} onClick={() => run(() => editor.chain().focus().toggleHeading({ level: 3 }).run())} title="Heading 3">H3</button><span />
      <button type="button" className={editor.isActive('bold') ? 'is-active' : ''} onClick={() => run(() => editor.chain().focus().toggleBold().run())} title="Bold">B</button>
      <button type="button" className={editor.isActive('italic') ? 'is-active' : ''} onClick={() => run(() => editor.chain().focus().toggleItalic().run())} title="Italic"><i>I</i></button>
      <button type="button" className={editor.isActive('link') ? 'is-active' : ''} onClick={addLink} title="Insert link">↗</button><span />
      <button type="button" className={editor.isActive('bulletList') ? 'is-active' : ''} onClick={() => run(() => editor.chain().focus().toggleBulletList().run())} title="Bullet list">• List</button>
      <button type="button" className={editor.isActive('orderedList') ? 'is-active' : ''} onClick={() => run(() => editor.chain().focus().toggleOrderedList().run())} title="Numbered list">1. List</button>
      <button type="button" className={editor.isActive('blockquote') ? 'is-active' : ''} onClick={() => run(() => editor.chain().focus().toggleBlockquote().run())} title="Quote">❝</button>
      <button type="button" className={editor.isActive('codeBlock') ? 'is-active' : ''} onClick={() => run(() => editor.chain().focus().toggleCodeBlock().run())} title="Code">&lt;/&gt;</button>
      <button type="button" onMouseDown={event => event.preventDefault()} onClick={onRequestImage} title="Insert image"><span className="material-symbols-outlined">image</span></button>
      <span />
      <button type="button" onClick={() => run(() => editor.chain().focus().undo().run())} disabled={!editor.can().undo()} title="Undo">↶</button>
      <button type="button" onClick={() => run(() => editor.chain().focus().redo().run())} disabled={!editor.can().redo()} title="Redo">↷</button>
    </div>
    <EditorContent editor={editor} className="admin-editor-rich" />
    </div>
    <div className="admin-content-mode-panel" hidden={mode !== 'html'}>
      <textarea className="admin-html-source" aria-label="HTML source code" spellCheck="false" autoCapitalize="off" autoCorrect="off" value={content || ''} onChange={event => onChange(event.target.value)} placeholder="Paste or edit your HTML here…" />
      <p className="admin-html-source-help">Paste the HTML markup for this post. The website displays the rendered result, not this source.</p>
    </div>
    <div className="admin-content-mode-panel admin-html-preview" hidden={mode !== 'preview'}>
      <div className="admin-editor-preview"><div className="blog-content" dangerouslySetInnerHTML={{ __html: safeArticleHtml(content, '.admin-editor-preview') }} /></div>
    </div>
  </div>;
}
