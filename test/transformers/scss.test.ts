/* eslint-disable node/global-require */
/* eslint-disable @typescript-eslint/no-require-imports */

import { resolve } from 'path';
import { describe, it, expect, vi } from 'vitest';
import { sveltePreprocess } from '../../src';
import { preprocess, getTestAppFilename } from '../utils';
import { transformer } from '../../src/transformers/scss';

describe('transformer - scss', () => {
  it('should return @imported files as dependencies - via default async render', async () => {
    const template = `<style lang="scss">@import "./fixtures/style.scss";</style>`;
    const opts = sveltePreprocess();

    const preprocessed = await preprocess(template, opts);

    expect(preprocessed.dependencies).toContain(
      resolve(__dirname, '..', 'fixtures', 'style.scss'),
    );
  });

  it('should return @imported files as dependencies - via renderSync', async () => {
    const template = `<style lang="scss">@import "fixtures/style.scss";</style>`;
    const opts = sveltePreprocess({});

    const preprocessed = await preprocess(template, opts);

    expect(preprocessed.dependencies).toContain(
      resolve(__dirname, '..', 'fixtures', 'style.scss'),
    );
  });

  it('should prepend scss content via `data` option property - via renderSync', async () => {
    const template = `<style lang="scss"></style>`;
    const opts = sveltePreprocess({
      scss: {
        prependData: '$color:blue;div{color:$color}',
      },
    });

    const preprocessed = await preprocess(template, opts);

    expect(preprocessed.toString?.()).toContain('blue');
  });

  it('supports ~ tilde imports (removes the character)', async () => {
    const template = `<style lang="scss">@import '~scss-package/main.scss'</style>`;
    const opts = sveltePreprocess();

    const preprocessed = await preprocess(template, opts);

    expect(preprocessed.toString?.()).toMatchInlineSnapshot(`
      "<style lang="scss">div {
        color: pink;
      }</style>"
    `);
  });

  it('resolves relative @use and @forward from tilde imports', async () => {
    const template = `<style lang="scss">@use '~@scss-package/nested/main.scss'; div { font-weight: main.$weight; }</style>`;

    const preprocessed = await preprocess(template, sveltePreprocess());

    expect(preprocessed.toString?.()).toMatchInlineSnapshot(`
      "<style lang="scss">div {
        color: pink;
      }

      div {
        font-weight: bold;
      }</style>"
    `);
    expect(preprocessed.dependencies?.sort()).toEqual(
      ['main.scss', '_colors.scss', '_weight.scss']
        .map((file) =>
          resolve(
            __dirname,
            '..',
            'node_modules',
            '@scss-package/nested',
            file,
          ),
        )
        .sort(),
    );
  });

  it('does not return the resolved file from tilde imports on sass < 1.38', async () => {
    vi.doMock('sass', async (importOriginal) => ({
      ...(await importOriginal<Record<string, unknown>>()),
      info: 'dart-sass\t1.37.5\t(Sass Compiler)\t[Dart]',
    }));

    try {
      const { code, dependencies } = await transformer({
        content: `@import '~scss-package/main.scss';`,
        filename: getTestAppFilename(),
        options: { silenceDeprecations: ['legacy-js-api'] },
      });

      expect(code).toContain('color: pink');
      expect(dependencies).not.toContain(
        resolve(__dirname, '..', 'node_modules', 'scss-package', 'main.scss'),
      );
    } finally {
      vi.doUnmock('sass');
    }
  });

  it('returns the source map and removes sourceMappingURL from code', async () => {
    const content = `
$color:red;

div{
  color:$color
}
`;

    const filename = '/file';
    const options = {
      sourceMap: true,
    };

    const { map, code } = await transformer({ content, filename, options });

    expect(code).not.toContain('sourceMappingURL');
    expect(map).toBeDefined();
  });
});
