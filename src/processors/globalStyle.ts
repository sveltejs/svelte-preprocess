import type { PreprocessorGroup } from '../types';

const globalStyle = (): PreprocessorGroup => {
  return {
    async style({ content, attributes, filename }) {
      const { transformer } = await import('../transformers/globalStyle.js');

      // Skip the transformation only when there is nothing to globalify.
      // A bare `:global` in selector position can appear without a `global`
      // attribute, e.g. stylus compiles a `:global` block into `:global div`
      // rules, and still needs to be transformed, otherwise the Svelte
      // compiler throws a ParseError (#613). The wrapping form,
      // `:global { ... }`, is left alone on purpose: the compiler handles it
      // natively, while the transformer would drop its contents.
      if (
        !attributes.global &&
        !/:global(?!\()\s*([>+~]\s*)?[^\s{(]/.test(content)
      ) {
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
