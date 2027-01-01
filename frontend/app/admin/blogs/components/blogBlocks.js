import { Node, mergeAttributes } from '@tiptap/core';

export const FIGURE_LAYOUTS = [['full', 'Full width'], ['left', 'Left, text wraps'], ['right', 'Right, text wraps'], ['small', 'Small, centered']];

const variant = (element, base, allowed, fallback) => allowed.find(name => element.classList.contains(`${base}--${name}`)) || fallback;

// An image with a caption that is typed directly in the editor.
export const BlogFigure = Node.create({
  name: 'blogFigure',
  group: 'block',
  content: 'text*',
  marks: 'bold italic link',
  draggable: true,
  isolating: true,
  addAttributes() {
    return {
      src: { default: null, rendered: false, parseHTML: element => element.querySelector('img')?.getAttribute('src') },
      alt: { default: '', rendered: false, parseHTML: element => element.querySelector('img')?.getAttribute('alt') || '' },
      layout: { default: 'full', rendered: false, parseHTML: element => variant(element, 'blog-figure', FIGURE_LAYOUTS.map(([name]) => name), 'full') }
    };
  },
  parseHTML() {
    return [{
      tag: 'figure',
      getAttrs: element => (element.querySelectorAll('img').length === 1 ? null : false),
      contentElement: element => element.querySelector('figcaption') || element.ownerDocument.createElement('figcaption')
    }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const { src, alt, layout } = node.attrs;
    return ['figure', mergeAttributes(HTMLAttributes, { class: `blog-figure blog-figure--${layout}` }), ['img', { src, alt }], ['figcaption', 0]];
  },
  addKeyboardShortcuts() {
    return {
      // Enter in a caption continues the article below the image.
      Enter: () => {
        const { $from } = this.editor.state.selection;
        if ($from.parent.type.name !== this.name) return false;
        const after = $from.after();
        return this.editor.chain().insertContentAt(after, { type: 'paragraph' }).setTextSelection(after + 1).run();
      }
    };
  }
});

export const BlogSectionText = Node.create({
  name: 'blogSectionText',
  content: 'block+',
  isolating: true,
  parseHTML() { return [{ tag: 'div.blog-section-text' }]; },
  renderHTML() { return ['div', { class: 'blog-section-text' }, 0]; }
});

// A two-column section: one image next to text.
export const BlogSection = Node.create({
  name: 'blogSection',
  group: 'block',
  content: 'blogFigure blogSectionText',
  draggable: true,
  isolating: true,
  addAttributes() {
    return { side: { default: 'left', rendered: false, parseHTML: element => variant(element, 'blog-section', ['left', 'right'], 'left') } };
  },
  parseHTML() { return [{ tag: 'section.blog-section' }]; },
  renderHTML({ node }) { return ['section', { class: `blog-section blog-section--${node.attrs.side}` }, 0]; }
});

export const BlogGallery = Node.create({
  name: 'blogGallery',
  group: 'block',
  content: 'blogFigure+',
  draggable: true,
  isolating: true,
  parseHTML() { return [{ tag: 'div.blog-gallery' }]; },
  renderHTML() { return ['div', { class: 'blog-gallery' }, 0]; }
});

export const figure = (src, alt = '') => ({ type: 'blogFigure', attrs: { src, alt } });
export const section = (src, side) => ({
  type: 'blogSection',
  attrs: { side },
  content: [figure(src), { type: 'blogSectionText', content: [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Section heading' }] }, { type: 'paragraph' }] }]
});
export const gallery = sources => ({ type: 'blogGallery', content: sources.map(src => figure(src)) });
