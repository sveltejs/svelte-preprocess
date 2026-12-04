import { describe, it, expect } from 'vitest';
import { globalStyle, stylus } from '../../src';
import { doesCompileThrow, preprocess } from '../utils';

describe(`processor - globalStyle`, () => {
  it('should transform bare :global selectors without a global attribute', async () => {
    const template = `<style>:global div { color: red; }</style>`;
    const preprocessed = await preprocess(template, [globalStyle()]);

    expect(preprocessed.toString?.()).toContain(`:global(div) { color: red; }`);
  });

  it('should leave a :global wrapping block untouched', async () => {
    const template = `<style>:global { div { color: red; } p { color: blue; } }</style>`;
    const preprocessed = await preprocess(template, [globalStyle()]);

    expect(preprocessed.toString?.()).toBe(template);
  });

  it('should leave styles without :global selectors or a global attribute untouched', async () => {
    const template = `<style>div { color: red; }</style>`;
    const preprocessed = await preprocess(template, [globalStyle()]);

    expect(preprocessed.toString?.()).toBe(template);
  });

  it('should transform a bare :global block in a stylus style tag', async () => {
    const template = `<style lang="stylus">
:global
  div
    display block
  p
    display inline-block
</style>`;

    const opts = [stylus(), globalStyle()];
    const preprocessed = await preprocess(template, opts);

    expect(preprocessed.toString?.()).toContain(':global(div)');
    expect(preprocessed.toString?.()).toContain(':global(p)');
    expect(await doesCompileThrow(template, opts)).toBe(false);
  });
});
