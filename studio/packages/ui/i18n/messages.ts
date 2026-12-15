import ts from "typescript";

const properties = /^(label|title|subtitle|placeholder|description|desc|hint|tooltip|aria-label|alt|empty|emptyText|help|caption|confirmLabel|cancelLabel|actionLabel|backLabel|noun|tip|note|message|detail|heading|reason|ariaLabel|explanation|shortLabel|unit|suffix|prefix|noneLabel|closeTitle|word|who|ASK_FIRST_LABEL|ASK_FIRST_HINT|settingsTitle|keyState)$/;

// Only localize UI literals, never values read from a project, conversation or input.
function displayed(node: ts.Node, file: string): boolean {
  if (ts.isJsxText(node)) return true;
  if (file.endsWith("/settings/SettingsDialog.tsx") && ts.isArrayLiteralExpression(node.parent)) return ts.findAncestor(node, ts.isVariableDeclaration)?.name.getText() === "UI_SCALE_LABELS";
  if (file.endsWith("/board/ScopeNav.tsx") && ts.isStringLiteral(node) && ts.isCallExpression(node.parent)) return ["row", "head"].includes(node.parent.expression.getText());
  if (file.endsWith("/newtask/ChoiceRow.tsx") && ts.isBindingElement(node.parent)) return node.parent.name.getText() === "noneLabel";
  if (file.endsWith("/newtask/NewTaskPage.tsx")) {
    const declaration = ts.findAncestor(node, ts.isVariableDeclaration);
    if (declaration?.name.getText() === "where") return true;
  }
  for (let n = node; n.parent; n = n.parent) {
    const p = n.parent;
    if (ts.isJsxAttribute(p)) return properties.test(p.name.getText());
    if (ts.isJsxExpression(p)) return !ts.isJsxAttribute(p.parent) || properties.test(p.parent.name.getText());
    if (ts.isPropertyAssignment(p) || ts.isVariableDeclaration(p)) {
      if (p.initializer !== n) return false;
      if (properties.test(p.name.getText())) return true;
      const decl = p.parent.parent;
      return ts.isVariableDeclaration(decl) && /(?:LABELS|TITLES|NAMES|LABEL|TITLE|SCHEME|STATUS_WORDS|PET_SKINS|TRANSCRIPT_VIEW_HINTS)$/.test(decl.name.getText());
    }
    if (ts.isConditionalExpression(p)) {
      if (p.condition === n) return false;
    } else if (ts.isBinaryExpression(p)) {
      if (![ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.PlusToken].includes(p.operatorToken.kind)) return false;
    } else if (ts.isCallExpression(p)) {
      return /^(alert|confirm|prompt|setError|setMessage|setNotice|setHint|toast|showError|setWarning|setProblem|setNote|window\.confirm|window\.alert)$/.test(p.expression.getText());
    } else if (ts.isReturnStatement(p) || ts.isArrowFunction(p)) {
      const fn = ts.findAncestor(p, ts.isFunctionDeclaration);
      return file.endsWith("/lib/status.ts") || !!(fn && /(?:Label|Title|Hint|Description|Tooltip|Caption|Message|Time|Summary|Name|Text)$/i.test(fn.name?.text ?? ""));
    } else if (!ts.isParenthesizedExpression(p) && !ts.isTemplateExpression(p) && !ts.isTemplateSpan(p) && !ts.isAsExpression(p)) return false;
  }
  return false;
}

export function localize(source: string, file: string, lookup: (key: string) => string | undefined) {
  const root = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  let result = "", cursor = 0;
  function visit(node: ts.Node) {
    if ((ts.isStringLiteral(node) || ts.isJsxText(node) || ts.isTemplateLiteralToken(node)) && /\p{Script=Han}/u.test(node.text) && displayed(node, file)) {
      const key = node.text.trim();
      const value = lookup(key);
      if (!value) return;
      const text = node.text.replace(key, () => value);
      let start = node.getStart(root), end = node.end;
      const choose = (en: string, zh: string) => '(globalThis.amo?.language === "en" ? ' + JSON.stringify(en) + ' : ' + JSON.stringify(zh) + ')';
      let replacement = choose(text, node.text);
      if (ts.isJsxText(node)) {
        start = node.pos;
        const clean = (s: string) => s.replace(/^\s*\n\s*|\s*\n\s*$/g, "");
        replacement = "{" + choose(clean(text), clean(node.text)) + "}";
      } else if (ts.isJsxAttribute(node.parent)) replacement = "{" + replacement + "}";
      else if (ts.isTemplateLiteralToken(node)) {
        start++;
        end -= ts.isTemplateHead(node) || ts.isTemplateMiddle(node) ? 2 : 1;
        replacement = "${" + replacement + "}";
      }
      result += source.slice(cursor, start) + replacement;
      cursor = end;
    } else ts.forEachChild(node, visit);
  }
  visit(root);
  return result + source.slice(cursor);
}
