"use client";

import { indentUnit } from "@codemirror/language";
import { python } from "@codemirror/lang-python";
import { Prec } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { createTheme } from "@uiw/codemirror-themes";
import CodeMirror from "@uiw/react-codemirror";
import { useMemo } from "react";

/** Syntax colours in the machine's own palette, on the deepest cabinet blue. */
const theme = createTheme({
  theme: "dark",
  settings: {
    background: "var(--color-cabinet-950)",
    foreground: "var(--color-cream-50)",
    caret: "var(--color-sun-400)",
    selection: "oklch(0.42 0.19 263 / 0.75)",
    selectionMatch: "oklch(0.42 0.19 263 / 0.4)",
    lineHighlight: "oklch(0.27 0.13 265 / 0.45)",
    gutterBackground: "var(--color-cabinet-950)",
    gutterForeground: "oklch(0.6 0.1 262)",
    gutterActiveForeground: "var(--color-sun-400)",
    gutterBorder: "transparent",
  },
  styles: [
    { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: "var(--color-sun-400)", fontWeight: "600" },
    { tag: [t.string, t.special(t.string)], color: "var(--color-jade)" },
    { tag: [t.number, t.bool, t.null, t.atom], color: "var(--color-plasma)" },
    { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--color-cabinet-300)", fontStyle: "italic" },
    { tag: [t.function(t.definition(t.variableName)), t.definition(t.variableName)], color: "var(--color-cream-50)", fontWeight: "700" },
    { tag: [t.function(t.variableName), t.standard(t.variableName)], color: "var(--color-cabinet-200)" },
    { tag: [t.operator, t.compareOperator, t.arithmeticOperator, t.logicOperator], color: "var(--color-flame-400)" },
    { tag: [t.self, t.className], color: "var(--color-violet)" },
    { tag: [t.bracket, t.punctuation], color: "var(--color-cream-200)" },
  ],
});

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  onSubmit: () => void;
  label: string;
}

/** The player's Python, with syntax highlighting and four-space indents. */
export default function CodeEditor({ value, onChange, onRun, onSubmit, label }: CodeEditorProps) {
  const extensions = useMemo(
    () => [
      python(),
      indentUnit.of("    "),
      // Highest precedence, so these win over the editor's own Enter handling.
      Prec.highest(
        keymap.of([
          { key: "Mod-Shift-Enter", run: () => (onSubmit(), true) },
          { key: "Mod-Enter", run: () => (onRun(), true) },
        ]),
      ),
    ],
    [onRun, onSubmit],
  );
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      theme={theme}
      extensions={extensions}
      height="100%"
      className="h-full"
      aria-label={label}
      basicSetup={{ foldGutter: false, tabSize: 4, highlightActiveLine: true, autocompletion: false }}
    />
  );
}
