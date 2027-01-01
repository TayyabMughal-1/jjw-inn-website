'use client';

import { useEffect, useRef, useState } from 'react';
import { NodeSelection } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { BlogFigure, BlogGallery, BlogSection, BlogSectionText, FIGURE_LAYOUTS, figure, gallery, section } from './blogBlocks';
import { safeArticleHtml } from '../../../blog/sanitizeArticleHtml';

const imageFiles = transfer => [...(transfer?.files || [])].filter(file => file.type.startsWith('image/'));

// Images go between blocks. A drop in the middle of a paragraph goes before or after it, whichever is closer.
// A drop on an image, section image or gallery goes next to that whole block.
// Sections and galleries always sit at the top level, never inside another section.
function blockPosition(doc, pos, topLevel) {
  const $pos = doc.resolve(Math.min(Math.max(pos, 0), doc.content.size));
  for (let depth = $pos.depth; depth >= 0; depth -= 1) {
    const node = $pos.node(depth);
    if (node.type.name !== 'doc' && (topLevel || node.type.name !== 'blogSectionText')) continue;
    if (depth === $pos.depth) return $pos.pos;
    const before = $pos.before(depth + 1);
    const after = $pos.after(depth + 1);
    const child = $pos.node(depth + 1);
    if (child.type.name === 'paragraph' && !child.content.size) return { from: before, to: after };
    return $pos.pos - before < after - $pos.pos ? before : after;
  }
  return $pos.pos;
}

// The image, section or gallery around the cursor, with its position in the document.
function selectedBlock({ state }, name) {
  const { selection } = state;
  if (selection instanceof NodeSelection && selection.node.type.name === name) return { node: selection.node, pos: selection.from };
  const { $from } = selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if ($from.node(depth).type.name === name) return { node: $from.node(depth), pos: $from.before(depth) };
  }
  return null;
}

export default function RichHtmlEditor({ content, onChange, uploadImage, onError, onUploading }) {
  const [mode, setMode] = useState(() => /<style\b/i.test(content || '') ? 'html' : 'visual');
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(0);
  const inputRef = useRef(null);
  const insertRef = useRef('image');
  const actions = useRef({});

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: false, dropcursor: { color: '#1a4d38', width: 3 } }),
      BlogFigure, BlogSection, BlogSectionText, BlogGallery,
      Image.configure({ inline: false, allowBase64: false }),
      Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true }),
      Placeholder.configure({ placeholder: 'Write your blog post here, or drop an image where you want it…' })
    ],
    content: content || '',
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
    editorProps: {
      handleDrop(view, event, _slice, moved) {
        setDragging(false);
        const files = imageFiles(event.dataTransfer);
        // Moving a block that is already in the article is handled by the editor itself.
        if (moved || view.dragging || !files.length) return false;
        event.preventDefault();
        const drop = view.posAtCoords({ left: event.clientX, top: event.clientY });
        actions.current.insertFiles(files, 'image', drop?.pos);
        return true;
      },
      handlePaste(_view, event) {
        const files = imageFiles(event.clipboardData);
        if (!files.length || event.clipboardData.getData('text/html')) return false;
        actions.current.insertFiles(files, 'image');
        return true;
      }
    }
  });

  // Uploads first, then inserts at the chosen spot, even when text was typed there meanwhile.
  actions.current.insertFiles = async (files, kind, position) => {
    let pos = position ?? editor.state.selection.to;
    const follow = ({ transaction }) => { pos = transaction.mapping.map(pos); };
    editor.on('transaction', follow);
    setPending(count => count + files.length);
    onUploading?.(true);
    try {
      const results = await Promise.allSettled(files.map(file => uploadImage(file).finally(() => setPending(count => count - 1))));
      const sources = results.filter(result => result.status === 'fulfilled').map(result => result.value);
      const failed = results.find(result => result.status === 'rejected');
      if (failed) onError?.(failed.reason.message || 'Could not upload that image.');
      if (!sources.length || editor.isDestroyed) return;
      const blocks = kind === 'gallery' ? [gallery(sources)] : kind === 'image' ? sources.map(src => figure(src)) : [section(sources[0], kind)];
      editor.off('transaction', follow);
      editor.chain().focus().insertContentAt(blockPosition(editor.state.doc, pos, kind !== 'image'), blocks).run();
    } finally {
      editor.off('transaction', follow);
      onUploading?.(false);
    }
  };

  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current) return null;
      const image = selectedBlock(current, 'blogFigure');
      const row = selectedBlock(current, 'blogSection');
      const grid = selectedBlock(current, 'blogGallery');
      return { image: image && { pos: image.pos, ...image.node.attrs }, section: row && { pos: row.pos, side: row.node.attrs.side }, gallery: grid && { pos: grid.pos } };
    }
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) editor.commands.setContent(content || '', { emitUpdate: false });
  }, [content, editor]);

  if (!editor) return <div className="admin-editor-rich" aria-busy="true" />;
  const run = action => { action(); editor.commands.focus(); };
  const addLink = () => {
    const existing = editor.getAttributes('link').href || '';
    const href = window.prompt('Enter a link URL', existing);
    if (href === null) return;
    if (!href.trim()) editor.chain().focus().extendMarkRange('link').unsetLink().run();
    else if (/^(https?:\/\/|mailto:|tel:)/i.test(href.trim())) editor.chain().focus().extendMarkRange('link').setLink({ href: href.trim() }).run();
  };

  const pickImages = kind => {
    insertRef.current = kind;
    inputRef.current.multiple = kind === 'image' || kind === 'gallery';
    inputRef.current.click();
  };
  const setBlock = (pos, attrs) => editor.chain().command(({ tr }) => { Object.entries(attrs).forEach(([key, value]) => tr.setNodeAttribute(pos, key, value)); return true; }).run();
  const removeBlock = pos => editor.chain().focus().command(({ tr }) => { tr.delete(pos, pos + tr.doc.nodeAt(pos).nodeSize); return true; }).run();
  const outer = active?.section || active?.gallery;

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
      <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => pickImages('image')} title="Insert image" aria-label="Insert image"><span className="material-symbols-outlined" aria-hidden="true">image</span></button>
      <button type="button" className="admin-toolbar-wide" onMouseDown={event => event.preventDefault()} onClick={() => pickImages('left')} title="Section with the image on the left and text on the right">Image + text</button>
      <button type="button" className="admin-toolbar-wide" onMouseDown={event => event.preventDefault()} onClick={() => pickImages('right')} title="Section with text on the left and the image on the right">Text + image</button>
      <button type="button" className="admin-toolbar-wide" onMouseDown={event => event.preventDefault()} onClick={() => pickImages('gallery')} title="Two or more images side by side">Gallery</button>
      <span />
      <button type="button" onClick={() => run(() => editor.chain().focus().undo().run())} disabled={!editor.can().undo()} title="Undo">↶</button>
      <button type="button" onClick={() => run(() => editor.chain().focus().redo().run())} disabled={!editor.can().redo()} title="Redo">↷</button>
    </div>
    {(active?.image || outer) && <div className="admin-block-bar" aria-label="Selected block">
      {active.image && <>
        <label>Image description (alt text)<input value={active.image.alt} maxLength={200} onChange={event => setBlock(active.image.pos, { alt: event.target.value })} placeholder="Describe the image" /></label>
        {!outer && <label>Position<select value={active.image.layout} onChange={event => setBlock(active.image.pos, { layout: event.target.value })}>{FIGURE_LAYOUTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
      </>}
      {active.section && <button type="button" onClick={() => setBlock(active.section.pos, { side: active.section.side === 'left' ? 'right' : 'left' })}>Swap sides</button>}
      {active.image && !active.section && <button type="button" className="danger" onClick={() => removeBlock(active.gallery && editor.state.doc.nodeAt(active.gallery.pos).childCount === 1 ? active.gallery.pos : active.image.pos)}>Remove image</button>}
      {outer && <button type="button" className="danger" onClick={() => removeBlock(outer.pos)}>Remove {active.section ? 'section' : 'gallery'}</button>}
    </div>}
    <div className={`admin-drop-zone ${dragging ? 'is-dragging' : ''}`}
      onDragOver={event => { if ([...event.dataTransfer.types].includes('Files') && !editor.view.dragging) { event.preventDefault(); setDragging(true); } }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
      onDrop={event => {
        if (event.defaultPrevented) return;
        // Dropped on the edge of the editor: stop the browser from opening the file, and add it at the end.
        const files = imageFiles(event.dataTransfer);
        setDragging(false);
        if (!files.length) return;
        event.preventDefault();
        actions.current.insertFiles(files, 'image', editor.state.doc.content.size);
      }}>
      <EditorContent editor={editor} className="admin-editor-rich" />
      {pending > 0 && <p className="admin-upload-note" role="status">Uploading {pending} {pending === 1 ? 'image' : 'images'}…</p>}
    </div>
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event => { const files = [...event.target.files]; event.target.value = ''; if (files.length) actions.current.insertFiles(files, insertRef.current); }} />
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
