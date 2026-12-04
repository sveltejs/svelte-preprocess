import type { PreprocessorGroup } from '../types';

const globalStyle = (): PreprocessorGroup => {
  return {
    async style({ content, attributes, filename }) {
      const { transformer } = await import('../transformers/globalStyle.js');

      // Skip the transformation only when there is nothing to globalify.
      // A bare `:global` selector can appear without a `global` attribute,
      // e.g. a `:global` block in a stylus style tag, and still needs to be
      // transformed, otherwise the Svelte compiler throws a ParseError (#613).
      if (!attributes.global && !/:global(?!\()/.test(content)) {
        return { code: content };
      }

      return transformer({ content, filename, attributes });
    },
  };
};

// both for backwards compat with old svelte-preprocess versions
// (was only default export once, now is named export because of transpilation causing node not to detect the named exports of 'svelte-preprocess' otherwise)
export default globalStyle;
export { globalStyle };
