import postcss from 'postcss';

import type { PreprocessorGroup } from '../types';

// A bare `:global` in selector position, followed by something to globalify.
const legacyGlobal = /:global(?!\()\s*([>+~]\s*)?[^\s{(]/;
// Stands in for the selector of a native `:global { ... }` block while the
// transformer runs, since the transformer would drop such a rule.
const nativePlaceholder = '__svelte_preprocess_native_global__';

const inspect = (content: string, protect: boolean) => {
  let legacy = false;
  let changed = false;
  let root: postcss.Root;

  try {
    root = postcss.parse(content);
  } catch {
    return { legacy, code: content };
  }

  root.walkRules((rule) => {
    if (legacyGlobal.test(rule.selector)) legacy = true;

    if (
      protect &&
      rule.selector === ':global' &&
      rule.parent?.type !== 'atrule' &&
      rule.nodes?.length
    ) {
      rule.selector = nativePlaceholder;
      changed = true;
    }
  });

  return { legacy, code: changed ? root.toString() : content };
};

const globalStyle = (): PreprocessorGroup => {
  return {
    async style({ content, attributes, filename }) {
      const { transformer } = await import('../transformers/globalStyle.js');

      // Skip the transformation only when there is nothing to globalify.
      // A bare `:global` in a rule selector can appear without a `global`
      // attribute, e.g. stylus compiles a `:global` block into `:global div`
      // rules, and still needs to be transformed, otherwise the Svelte
      // compiler throws a ParseError (#613). The wrapping form,
      // `:global { ... }`, is left alone on purpose: the compiler handles it
      // natively, while the transformer would drop its contents.
      const { legacy, code } = inspect(content, !attributes.global);

      if (!attributes.global && !legacy) {
        return { code: content };
      }

      const result = await transformer({ content: code, filename, attributes });

      return result && typeof result.code === 'string'
        ? {
            ...result,
            code: result.code.split(nativePlaceholder).join(':global'),
          }
        : result;
    },
  };
};

// both for backwards compat with old svelte-preprocess versions
// (was only default export once, now is named export because of transpilation causing node not to detect the named exports of 'svelte-preprocess' otherwise)
export default globalStyle;
export { globalStyle };
