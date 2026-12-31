import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

describe('optional preprocessor peer types', () => {
  it('type-checks emitted option declarations without the optional peers', () => {
    const directory = fs.mkdtempSync(
      path.join(os.tmpdir(), 'svelte-preprocess-types-'),
    );

    try {
      const options: ts.CompilerOptions = {
        target: ts.ScriptTarget.ES2018,
        module: ts.ModuleKind.NodeNext,
        types: [],
      };

      const source = path.resolve('src/types/options.ts');
      const program = ts.createProgram([source], {
        ...options,
        declaration: true,
        emitDeclarationOnly: true,
        skipLibCheck: true,
        outDir: directory,
      });

      expect(program.emit().emitSkipped).toBe(false);

      const consumerOptions = {
        ...options,
        noEmit: true,
        strict: true,
        skipLibCheck: false,
      };

      const host = ts.createCompilerHost(consumerOptions);
      const missing = new Set(['pug', 'sass', 'postcss', '@babel/core']);

      host.resolveModuleNames = (names, containingFile) =>
        names.map((name) =>
          missing.has(name)
            ? undefined
            : ts.resolveModuleName(name, containingFile, consumerOptions, host)
                .resolvedModule,
        );

      const consumer = ts.createProgram(
        [path.join(directory, 'options.d.ts')],
        consumerOptions,
        host,
      );

      const diagnostics = ts
        .getPreEmitDiagnostics(consumer)
        .map((diagnostic) =>
          ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
        );

      expect(diagnostics).toEqual([]);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
});
