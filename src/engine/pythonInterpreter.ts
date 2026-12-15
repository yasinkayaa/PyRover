import {
  Direction,
  EvaluationOutcome,
  ExecutionResult,
  ExecutionStep,
  LevelDefinition,
  RoverWorldState,
  TileColor,
} from '../types/game';

// ============================================================================
// 1. TOKENIZER (Indentation-aware Python subset for High School Curriculum)
// ============================================================================

type TokenType =
  | 'INDENT'
  | 'DEDENT'
  | 'NEWLINE'
  | 'EOF'
  | 'NUMBER'
  | 'STRING'
  | 'FSTRING'
  | 'IDENT'
  | 'KEYWORD'
  | 'OP'
  | 'PUNC';

interface Token {
  type: TokenType;
  value: string;
  line: number;
}

const KEYWORDS = new Set([
  'if',
  'elif',
  'else',
  'for',
  'in',
  'while',
  'and',
  'or',
  'not',
  'True',
  'False',
  'None',
  'break',
  'continue',
  'pass',
  'def',
  'return',
]);

class PythonSyntaxError extends Error {
  line: number;
  constructor(line: number, message: string) {
    super(message);
    this.line = line;
  }
}

class PythonRuntimeError extends Error {
  line: number;
  constructor(line: number, message: string) {
    super(message);
    this.line = line;
  }
}

class NeedsInputSignal {
  prompt: string;
  line: number;
  constructor(prompt: string, line: number) {
    this.prompt = prompt;
    this.line = line;
  }
}

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
  value: PyValue;
  constructor(value: PyValue) {
    this.value = value;
  }
}

type PyValue = number | string | boolean | null | PyValue[] | PyFunction;

interface PyFunction {
  __type: 'function';
  name: string;
  params: string[];
  body: Stmt[];
}

function isIdentStart(ch: string): boolean {
  return /[A-Za-z_çğıöşüÇĞİÖŞÜ]/.test(ch);
}

function isIdentPart(ch: string): boolean {
  return /[A-Za-z0-9_çğıöşüÇĞİÖŞÜ]/.test(ch);
}

function tokenize(source: string): { tokens: Token[]; nonEmptyLines: number } {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const tokens: Token[] = [];
  const indentStack: number[] = [0];
  let nonEmptyLines = 0;

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const lineNum = lineIdx + 1;
    const rawLine = rawLines[lineIdx];

    // Normalize leading tabs to 4 spaces
    let indent = 0;
    let i = 0;
    while (i < rawLine.length) {
      if (rawLine[i] === ' ') {
        indent += 1;
        i += 1;
      } else if (rawLine[i] === '\t') {
        indent += 4;
        i += 1;
      } else {
        break;
      }
    }

    const rest = rawLine.slice(i);
    if (rest.length === 0 || rest.startsWith('#')) {
      continue;
    }

    nonEmptyLines += 1;

    // Emit INDENT / DEDENT tokens
    const currentIndent = indentStack[indentStack.length - 1];
    if (indent > currentIndent) {
      indentStack.push(indent);
      tokens.push({ type: 'INDENT', value: '', line: lineNum });
    } else if (indent < currentIndent) {
      while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) {
        indentStack.pop();
        tokens.push({ type: 'DEDENT', value: '', line: lineNum });
      }
      if (indent !== indentStack[indentStack.length - 1]) {
        throw new PythonSyntaxError(
          lineNum,
          `Satır ${lineNum}: Girinti hatası (IndentationError). Blok içindeki satırların başlangıç boşlukları aynı hizada olmalı.`,
        );
      }
    }

    // Tokenize line body
    let pos = i;
    while (pos < rawLine.length) {
      const ch = rawLine[pos];
      if (ch === ' ' || ch === '\t') {
        pos += 1;
        continue;
      }
      if (ch === '#') {
        break;
      }

      // f-string: f"..." or f'...'
      if ((ch === 'f' || ch === 'F') && (rawLine[pos + 1] === '"' || rawLine[pos + 1] === "'")) {
        const quote = rawLine[pos + 1];
        pos += 2;
        let str = '';
        let closed = false;
        while (pos < rawLine.length) {
          const c = rawLine[pos];
          if (c === '\\' && pos + 1 < rawLine.length) {
            const next = rawLine[pos + 1];
            str += next === 'n' ? '\n' : next === 't' ? '\t' : next;
            pos += 2;
            continue;
          }
          if (c === quote) {
            pos += 1;
            closed = true;
            break;
          }
          str += c;
          pos += 1;
        }
        if (!closed) {
          throw new PythonSyntaxError(lineNum, `Satır ${lineNum}: Kapatılmamış tırnak işareti (${quote}).`);
        }
        tokens.push({ type: 'FSTRING', value: str, line: lineNum });
        continue;
      }

      // String literal
      if (ch === '"' || ch === "'") {
        const quote = ch;
        pos += 1;
        let str = '';
        let closed = false;
        while (pos < rawLine.length) {
          const c = rawLine[pos];
          if (c === '\\' && pos + 1 < rawLine.length) {
            const next = rawLine[pos + 1];
            str += next === 'n' ? '\n' : next === 't' ? '\t' : next;
            pos += 2;
            continue;
          }
          if (c === quote) {
            pos += 1;
            closed = true;
            break;
          }
          str += c;
          pos += 1;
        }
        if (!closed) {
          throw new PythonSyntaxError(lineNum, `Satır ${lineNum}: Kapatılmamış metin tırnağı (${quote}).`);
        }
        tokens.push({ type: 'STRING', value: str, line: lineNum });
        continue;
      }

      // Number literal
      if (/[0-9]/.test(ch)) {
        let num = '';
        let hasDot = false;
        while (pos < rawLine.length && (/[0-9]/.test(rawLine[pos]) || (rawLine[pos] === '.' && !hasDot))) {
          if (rawLine[pos] === '.') hasDot = true;
          num += rawLine[pos];
          pos += 1;
        }
        tokens.push({ type: 'NUMBER', value: num, line: lineNum });
        continue;
      }

      // Identifier or keyword
      if (isIdentStart(ch)) {
        let id = '';
        while (pos < rawLine.length && isIdentPart(rawLine[pos])) {
          id += rawLine[pos];
          pos += 1;
        }
        tokens.push({
          type: KEYWORDS.has(id) ? 'KEYWORD' : 'IDENT',
          value: id,
          line: lineNum,
        });
        continue;
      }

      // Two-character operators
      const two = rawLine.slice(pos, pos + 2);
      if (['==', '!=', '<=', '>=', '//', '**', '+=', '-=', '*=', '/='].includes(two)) {
        tokens.push({ type: 'OP', value: two, line: lineNum });
        pos += 2;
        continue;
      }

      // Single-character operators
      if ('+-*/%<>=!'.includes(ch)) {
        tokens.push({ type: 'OP', value: ch, line: lineNum });
        pos += 1;
        continue;
      }

      // Punctuation
      if ('()[]:,'.includes(ch)) {
        tokens.push({ type: 'PUNC', value: ch, line: lineNum });
        pos += 1;
        continue;
      }

      throw new PythonSyntaxError(
        lineNum,
        `Satır ${lineNum}: Beklenmeyen karakter '${ch}'. Python yazımını kontrol et.`,
      );
    }

    tokens.push({ type: 'NEWLINE', value: '\n', line: lineNum });
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: 'DEDENT', value: '', line: rawLines.length });
  }
  tokens.push({ type: 'EOF', value: '', line: rawLines.length });

  return { tokens, nonEmptyLines };
}

// ============================================================================
// 2. AST & RECURSIVE-DESCENT PARSER
// ============================================================================

type Stmt =
  | { kind: 'expr'; line: number; expr: Expr }
  | { kind: 'assign'; line: number; target: string; op: string; value: Expr }
  | { kind: 'if'; line: number; branches: { cond: Expr; body: Stmt[]; line: number }[]; elseBody?: Stmt[] }
  | { kind: 'for'; line: number; varName: string; iterable: Expr; body: Stmt[] }
  | { kind: 'while'; line: number; cond: Expr; body: Stmt[] }
  | { kind: 'def'; line: number; name: string; params: string[]; body: Stmt[] }
  | { kind: 'return'; line: number; value?: Expr }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'pass'; line: number };

type Expr =
  | { kind: 'number'; line: number; value: number }
  | { kind: 'string'; line: number; value: string }
  | { kind: 'fstring'; line: number; raw: string }
  | { kind: 'bool'; line: number; value: boolean }
  | { kind: 'none'; line: number }
  | { kind: 'var'; line: number; name: string }
  | { kind: 'list'; line: number; items: Expr[] }
  | { kind: 'unary'; line: number; op: string; arg: Expr }
  | { kind: 'binary'; line: number; op: string; left: Expr; right: Expr }
  | { kind: 'call'; line: number; name: string; args: Expr[] }
  | { kind: 'index'; line: number; target: Expr; index: Expr };

class Parser {
  private tokens: Token[];
  private pos = 0;
  public usedKeywords = new Set<string>();

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private advance(): Token {
    const tok = this.tokens[this.pos];
    if (this.pos < this.tokens.length - 1) this.pos += 1;
    return tok;
  }

  private match(type: TokenType, value?: string): boolean {
    const tok = this.peek();
    if (tok.type !== type) return false;
    if (value !== undefined && tok.value !== value) return false;
    this.advance();
    return true;
  }

  private expect(type: TokenType, value: string | undefined, errMsg: string): Token {
    const tok = this.peek();
    if (tok.type !== type || (value !== undefined && tok.value !== value)) {
      throw new PythonSyntaxError(tok.line, `Satır ${tok.line}: ${errMsg}`);
    }
    return this.advance();
  }

  private skipNewlines() {
    while (this.peek().type === 'NEWLINE') {
      this.advance();
    }
  }

  parseProgram(): Stmt[] {
    const stmts: Stmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'EOF') {
      stmts.push(this.parseStmt());
      this.skipNewlines();
    }
    return stmts;
  }

  private parseBlock(parentLine: number): Stmt[] {
    this.expect('PUNC', ':', "Blok başlığının sonuna ':' (iki nokta) koymayı unutmuşsun.");
    this.expect('NEWLINE', undefined, "':' işaretinden sonra yeni satıra geçmelisin.");
    this.skipNewlines();
    if (!this.match('INDENT')) {
      throw new PythonSyntaxError(
        parentLine + 1,
        `Satır ${parentLine + 1}: ':' sonrası kod bloğu en az 4 boşluk içeriden başlamalı (IndentationError).`,
      );
    }
    const body: Stmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'DEDENT' && this.peek().type !== 'EOF') {
      body.push(this.parseStmt());
      this.skipNewlines();
    }
    this.match('DEDENT');
    if (body.length === 0) {
      throw new PythonSyntaxError(parentLine + 1, `Satır ${parentLine + 1}: Boş kod bloğu olamaz.`);
    }
    return body;
  }

  private parseStmt(): Stmt {
    const tok = this.peek();

    if (tok.type === 'KEYWORD') {
      if (tok.value === 'if') return this.parseIf();
      if (tok.value === 'for') return this.parseFor();
      if (tok.value === 'while') return this.parseWhile();
      if (tok.value === 'def') return this.parseDef();
      if (tok.value === 'break') {
        this.advance();
        this.consumeLineEnd();
        return { kind: 'break', line: tok.line };
      }
      if (tok.value === 'continue') {
        this.advance();
        this.consumeLineEnd();
        return { kind: 'continue', line: tok.line };
      }
      if (tok.value === 'pass') {
        this.advance();
        this.consumeLineEnd();
        return { kind: 'pass', line: tok.line };
      }
      if (tok.value === 'return') {
        this.advance();
        let value: Expr | undefined;
        if (this.peek().type !== 'NEWLINE' && this.peek().type !== 'EOF') {
          value = this.parseExpr();
        }
        this.consumeLineEnd();
        return { kind: 'return', line: tok.line, value };
      }
    }

    // Assignment or expression statement
    if (
      tok.type === 'IDENT' &&
      this.peek(1).type === 'OP' &&
      ['=', '+=', '-=', '*=', '/='].includes(this.peek(1).value)
    ) {
      const target = this.advance().value;
      const op = this.advance().value;
      const value = this.parseExpr();
      this.usedKeywords.add('assign');
      this.consumeLineEnd();
      return { kind: 'assign', line: tok.line, target, op, value };
    }

    const expr = this.parseExpr();
    this.consumeLineEnd();
    return { kind: 'expr', line: tok.line, expr };
  }

  private consumeLineEnd() {
    if (this.peek().type === 'NEWLINE') {
      this.advance();
    } else if (this.peek().type !== 'EOF' && this.peek().type !== 'DEDENT') {
      const t = this.peek();
      throw new PythonSyntaxError(
        t.line,
        `Satır ${t.line}: Beklenmeyen ifade '${t.value}'. Satır sonu yazımını kontrol et.`,
      );
    }
  }

  private parseIf(): Stmt {
    const ifTok = this.advance();
    this.usedKeywords.add('if');
    const branches: { cond: Expr; body: Stmt[]; line: number }[] = [];

    const cond = this.parseExpr();
    const body = this.parseBlock(ifTok.line);
    branches.push({ cond, body, line: ifTok.line });

    this.skipNewlines();
    while (this.peek().type === 'KEYWORD' && this.peek().value === 'elif') {
      const elifTok = this.advance();
      this.usedKeywords.add('elif');
      const elifCond = this.parseExpr();
      const elifBody = this.parseBlock(elifTok.line);
      branches.push({ cond: elifCond, body: elifBody, line: elifTok.line });
      this.skipNewlines();
    }

    let elseBody: Stmt[] | undefined;
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'else') {
      const elseTok = this.advance();
      this.usedKeywords.add('else');
      elseBody = this.parseBlock(elseTok.line);
    }

    return { kind: 'if', line: ifTok.line, branches, elseBody };
  }

  private parseFor(): Stmt {
    const forTok = this.advance();
    this.usedKeywords.add('for');
    const varTok = this.expect('IDENT', undefined, "for döngüsünden sonra sayaç değişkeni adı yazmalısın (ör: for i in range(5):).");
    this.expect('KEYWORD', 'in', "for döngüsünde 'in' anahtar kelimesi eksik (ör: for i in range(5):).");
    const iterable = this.parseExpr();
    const body = this.parseBlock(forTok.line);
    return { kind: 'for', line: forTok.line, varName: varTok.value, iterable, body };
  }

  private parseWhile(): Stmt {
    const whileTok = this.advance();
    this.usedKeywords.add('while');
    const cond = this.parseExpr();
    const body = this.parseBlock(whileTok.line);
    return { kind: 'while', line: whileTok.line, cond, body };
  }

  private parseDef(): Stmt {
    const defTok = this.advance();
    this.usedKeywords.add('def');
    const nameTok = this.expect('IDENT', undefined, 'Fonksiyon adı belirtmelisin.');
    this.expect('PUNC', '(', "Fonksiyon adından sonra '(' gelmeli.");
    const params: string[] = [];
    if (!this.match('PUNC', ')')) {
      do {
        params.push(this.expect('IDENT', undefined, 'Parametre adı bekleniyor.').value);
      } while (this.match('PUNC', ','));
      this.expect('PUNC', ')', "Parametre listesi ')' ile kapatılmalı.");
    }
    const body = this.parseBlock(defTok.line);
    return { kind: 'def', line: defTok.line, name: nameTok.value, params, body };
  }

  // Expressions (precedence climbing)
  parseExpr(): Expr {
    return this.parseOr();
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.peek().type === 'KEYWORD' && this.peek().value === 'or') {
      const op = this.advance();
      const right = this.parseAnd();
      left = { kind: 'binary', line: op.line, op: 'or', left, right };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseNot();
    while (this.peek().type === 'KEYWORD' && this.peek().value === 'and') {
      const op = this.advance();
      const right = this.parseNot();
      left = { kind: 'binary', line: op.line, op: 'and', left, right };
    }
    return left;
  }

  private parseNot(): Expr {
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'not') {
      const op = this.advance();
      return { kind: 'unary', line: op.line, op: 'not', arg: this.parseNot() };
    }
    return this.parseComparison();
  }

  private parseComparison(): Expr {
    let left = this.parseAddSub();
    while (true) {
      const tok = this.peek();
      if (tok.type === 'OP' && ['==', '!=', '<', '<=', '>', '>='].includes(tok.value)) {
        this.advance();
        const right = this.parseAddSub();
        left = { kind: 'binary', line: tok.line, op: tok.value, left, right };
      } else if (tok.type === 'KEYWORD' && tok.value === 'in') {
        this.advance();
        const right = this.parseAddSub();
        left = { kind: 'binary', line: tok.line, op: 'in', left, right };
      } else if (
        tok.type === 'KEYWORD' &&
        tok.value === 'not' &&
        this.peek(1).type === 'KEYWORD' &&
        this.peek(1).value === 'in'
      ) {
        this.advance();
        this.advance();
        const right = this.parseAddSub();
        left = { kind: 'binary', line: tok.line, op: 'not in', left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parseAddSub(): Expr {
    let left = this.parseMulDiv();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.advance();
      const right = this.parseMulDiv();
      left = { kind: 'binary', line: op.line, op: op.value, left, right };
    }
    return left;
  }

  private parseMulDiv(): Expr {
    let left = this.parsePower();
    while (this.peek().type === 'OP' && ['*', '/', '//', '%'].includes(this.peek().value)) {
      const op = this.advance();
      const right = this.parsePower();
      left = { kind: 'binary', line: op.line, op: op.value, left, right };
    }
    return left;
  }

  private parsePower(): Expr {
    let left = this.parseUnary();
    if (this.peek().type === 'OP' && this.peek().value === '**') {
      const op = this.advance();
      const right = this.parsePower();
      left = { kind: 'binary', line: op.line, op: '**', left, right };
    }
    return left;
  }

  private parseUnary(): Expr {
    if (this.peek().type === 'OP' && (this.peek().value === '-' || this.peek().value === '+')) {
      const op = this.advance();
      return { kind: 'unary', line: op.line, op: op.value, arg: this.parseUnary() };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (this.peek().type === 'PUNC' && this.peek().value === '[') {
      const lb = this.advance();
      const index = this.parseExpr();
      this.expect('PUNC', ']', "Liste indeksi ']' ile kapatılmalı.");
      expr = { kind: 'index', line: lb.line, target: expr, index };
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const tok = this.peek();

    if (tok.type === 'NUMBER') {
      this.advance();
      return { kind: 'number', line: tok.line, value: Number(tok.value) };
    }

    if (tok.type === 'STRING') {
      this.advance();
      return { kind: 'string', line: tok.line, value: tok.value };
    }

    if (tok.type === 'FSTRING') {
      this.advance();
      return { kind: 'fstring', line: tok.line, raw: tok.value };
    }

    if (tok.type === 'KEYWORD' && tok.value === 'True') {
      this.advance();
      return { kind: 'bool', line: tok.line, value: true };
    }

    if (tok.type === 'KEYWORD' && tok.value === 'False') {
      this.advance();
      return { kind: 'bool', line: tok.line, value: false };
    }

    if (tok.type === 'KEYWORD' && tok.value === 'None') {
      this.advance();
      return { kind: 'none', line: tok.line };
    }

    if (tok.type === 'PUNC' && tok.value === '(') {
      this.advance();
      const inner = this.parseExpr();
      this.expect('PUNC', ')', "Açılan parantez ')' ile kapatılmalı.");
      return inner;
    }

    if (tok.type === 'PUNC' && tok.value === '[') {
      this.advance();
      const items: Expr[] = [];
      if (!this.match('PUNC', ']')) {
        do {
          items.push(this.parseExpr());
        } while (this.match('PUNC', ','));
        this.expect('PUNC', ']', "Liste ']' ile kapatılmalı.");
      }
      return { kind: 'list', line: tok.line, items };
    }

    if (tok.type === 'IDENT') {
      this.advance();
      if (this.peek().type === 'PUNC' && this.peek().value === '(') {
        this.advance();
        if (tok.value === 'print' || tok.value === 'input' || tok.value === 'int') {
          this.usedKeywords.add(tok.value);
        }
        const args: Expr[] = [];
        if (!this.match('PUNC', ')')) {
          do {
            args.push(this.parseExpr());
          } while (this.match('PUNC', ','));
          this.expect('PUNC', ')', `Fonksiyon çağrısı '${tok.value}(...)' kapatılmamış.`);
        }
        return { kind: 'call', line: tok.line, name: tok.value, args };
      }
      return { kind: 'var', line: tok.line, name: tok.value };
    }

    throw new PythonSyntaxError(
      tok.line,
      `Satır ${tok.line}: Beklenmeyen ifade '${tok.value || 'satır sonu'}'.`,
    );
  }
}

// ============================================================================
// 3. STEP-TRACING PYTHON EVALUATOR WITH 3D ROVER WORLD BINDINGS
// ============================================================================

const DIR_DELTAS: Record<Direction, { dx: number; dz: number }> = {
  0: { dx: 0, dz: -1 },
  1: { dx: 1, dz: 0 },
  2: { dx: 0, dz: 1 },
  3: { dx: -1, dz: 0 },
};

const ROVER_COMMANDS = new Set([
  'ileri',
  'geri',
  'saga_don',
  'sola_don',
  'topla',
  'kapi_ac',
  'engel_var',
  'kristal_var',
  'hedefte_mi',
  'zemin_rengi',
  'kristal_sayisi',
  'kalan_kristal',
]);

function coordKey(x: number, z: number): string {
  return `${x},${z}`;
}

function formatPyValue(val: PyValue): string {
  if (val === null) return 'None';
  if (typeof val === 'boolean') return val ? 'True' : 'False';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) return `[${val.map((v) => (typeof v === 'string' ? `'${v}'` : formatPyValue(v))).join(', ')}]`;
  return `<fn ${val.name}>`;
}

function isTruthy(val: PyValue): boolean {
  if (val === null || val === false) return false;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') return val.length > 0;
  if (Array.isArray(val)) return val.length > 0;
  return true;
}

export function createInitialRoverState(level: LevelDefinition): RoverWorldState {
  return {
    x: level.start.x,
    z: level.start.z,
    dir: level.startDir,
    collectedCrystals: [],
    openedGates: [],
  };
}

export function executePythonCode(
  source: string,
  level: LevelDefinition,
  providedInputs: string[] = [],
): ExecutionResult {
  const initialState = createInitialRoverState(level);
  const steps: ExecutionStep[] = [];
  const consoleOutput: string[] = [];

  let ast: Stmt[];
  let usedKeywords: string[] = [];
  let nonEmptyLines = 0;

  try {
    const tokenized = tokenize(source);
    nonEmptyLines = tokenized.nonEmptyLines;
    const parser = new Parser(tokenized.tokens);
    ast = parser.parseProgram();
    usedKeywords = Array.from(parser.usedKeywords);
  } catch (err) {
    if (err instanceof PythonSyntaxError) {
      return {
        status: 'error',
        steps: [],
        finalState: initialState,
        consoleOutput: [],
        errorMessage: err.message,
        errorLine: err.line,
        usedKeywords: [],
        nonEmptyLines,
      };
    }
    return {
      status: 'error',
      steps: [],
      finalState: initialState,
      consoleOutput: [],
      errorMessage: 'Kod ayrıştırılırken beklenmeyen bir yazım hatası oluştu.',
      errorLine: 1,
      usedKeywords: [],
      nonEmptyLines,
    };
  }

  // Mutable world & interpreter runtime state
  const state: RoverWorldState = {
    ...initialState,
    collectedCrystals: [],
    openedGates: [],
  };

  const wallSet = new Set(level.walls.map((w) => coordKey(w.x, w.z)));
  const crystalSet = new Set(level.crystals.map((c) => coordKey(c.x, c.z)));
  const colorMap = new Map<string, TileColor>(
    level.colorTiles.map((t) => [coordKey(t.x, t.z), t.color]),
  );

  const globalEnv: Record<string, PyValue> = {};
  let inputCursor = 0;
  let opCounter = 0;
  const MAX_OPS = 650;

  const cloneState = (): RoverWorldState => ({
    x: state.x,
    z: state.z,
    dir: state.dir,
    collectedCrystals: [...state.collectedCrystals],
    openedGates: [...state.openedGates],
  });

  const snapshotVars = (env: Record<string, PyValue>): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(env)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) continue;
      out[k] = typeof v === 'string' ? `"${v}"` : formatPyValue(v);
    }
    return out;
  };

  const findClosedGateAt = (x: number, z: number) =>
    level.gates.find((g) => g.x === x && g.z === z && !state.openedGates.includes(g.id));

  const isBlocked = (x: number, z: number): boolean => {
    if (x < 0 || z < 0 || x >= level.width || z >= level.height) return true;
    if (wallSet.has(coordKey(x, z))) return true;
    if (findClosedGateAt(x, z)) return true;
    return false;
  };

  const pushStep = (
    line: number,
    action: ExecutionStep['action'],
    env: Record<string, PyValue>,
    extra?: Partial<ExecutionStep>,
  ) => {
    steps.push({
      line,
      action,
      rover: cloneState(),
      variables: snapshotVars(env),
      ...extra,
    });
  };

  const checkOps = (line: number) => {
    opCounter += 1;
    if (opCounter > MAX_OPS) {
      throw new PythonRuntimeError(
        line,
        `Satır ${line}: Sonsuz döngü tespit edildi! while döngüsünün hedefe ulaştığında veya koşul değiştiğinde durduğundan emin ol.`,
      );
    }
  };

  const evalExpr = (expr: Expr, env: Record<string, PyValue>): PyValue => {
    checkOps(expr.line);
    switch (expr.kind) {
      case 'number':
        return expr.value;
      case 'string':
        return expr.value;
      case 'bool':
        return expr.value;
      case 'none':
        return null;
      case 'list':
        return expr.items.map((item) => evalExpr(item, env));
      case 'fstring': {
        return expr.raw.replace(/\{([^}]+)\}/g, (_, innerCode: string) => {
          const innerTokens = tokenize(innerCode.trim()).tokens;
          const innerParser = new Parser(innerTokens);
          const innerAst = innerParser.parseExpr();
          return formatPyValue(evalExpr(innerAst, env));
        });
      }
      case 'var': {
        if (expr.name in env) return env[expr.name];
        if (expr.name in globalEnv) return globalEnv[expr.name];
        if (ROVER_COMMANDS.has(expr.name)) {
          throw new PythonRuntimeError(
            expr.line,
            `Satır ${expr.line}: '${expr.name}' bir fonksiyondur, parantez ile çağırmalısın -> ${expr.name}()`,
          );
        }
        throw new PythonRuntimeError(
          expr.line,
          `Satır ${expr.line}: '${expr.name}' değişkeni tanımlanmamış (NameError). Önce bir değer atamalısın.`,
        );
      }
      case 'unary': {
        const v = evalExpr(expr.arg, env);
        if (expr.op === 'not') return !isTruthy(v);
        if (expr.op === '-') {
          if (typeof v !== 'number') {
            throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: '-' işareti yalnızca sayılarla kullanılabilir.`);
          }
          return -v;
        }
        if (expr.op === '+') {
          if (typeof v !== 'number') {
            throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: '+' işareti yalnızca sayılarla kullanılabilir.`);
          }
          return +v;
        }
        return null;
      }
      case 'binary': {
        if (expr.op === 'and') {
          const left = evalExpr(expr.left, env);
          return isTruthy(left) ? evalExpr(expr.right, env) : left;
        }
        if (expr.op === 'or') {
          const left = evalExpr(expr.left, env);
          return isTruthy(left) ? left : evalExpr(expr.right, env);
        }
        const l = evalExpr(expr.left, env);
        const r = evalExpr(expr.right, env);

        switch (expr.op) {
          case '+':
            if (typeof l === 'number' && typeof r === 'number') return l + r;
            if (typeof l === 'string' && typeof r === 'string') return l + r;
            if (Array.isArray(l) && Array.isArray(r)) return [...l, ...r];
            throw new PythonRuntimeError(
              expr.line,
              `Satır ${expr.line}: Farklı tipler '+' ile toplanamaz (${typeof l} ve ${typeof r}). int() veya str() kullanabilirsin.`,
            );
          case '-':
            if (typeof l === 'number' && typeof r === 'number') return l - r;
            throw new PythonRuntimeError(
              expr.line,
              `Satır ${expr.line}: Çıkarma işlemi yalnızca sayılarla yapılır. Eğer input() kullandıysan int(input(...)) ile tam sayıya çevir!`,
            );
          case '*':
            if (typeof l === 'number' && typeof r === 'number') return l * r;
            if (typeof l === 'string' && typeof r === 'number') return l.repeat(Math.max(0, Math.floor(r)));
            if (typeof l === 'number' && typeof r === 'string') return r.repeat(Math.max(0, Math.floor(l)));
            throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Geçersiz çarpma işlemi.`);
          case '/':
            if (typeof l === 'number' && typeof r === 'number') {
              if (r === 0) throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Sıfıra bölme hatası (ZeroDivisionError).`);
              return l / r;
            }
            throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Bölme işlemi yalnızca sayılarla yapılır.`);
          case '//':
            if (typeof l === 'number' && typeof r === 'number') {
              if (r === 0) throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Sıfıra bölme hatası.`);
              return Math.floor(l / r);
            }
            throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Tam sayı bölmesi yalnızca sayılarla yapılır.`);
          case '%':
            if (typeof l === 'number' && typeof r === 'number') {
              if (r === 0) throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Sıfıra göre mod alınamaz.`);
              return ((l % r) + r) % r;
            }
            throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Mod (%) işlemi yalnızca sayılarla yapılır.`);
          case '**':
            if (typeof l === 'number' && typeof r === 'number') return Math.pow(l, r);
            throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Üs alma yalnızca sayılarla yapılır.`);
          case '==':
            return l === r;
          case '!=':
            return l !== r;
          case '<':
            return (l as number) < (r as number);
          case '<=':
            return (l as number) <= (r as number);
          case '>':
            return (l as number) > (r as number);
          case '>=':
            return (l as number) >= (r as number);
          case 'in':
            if (typeof r === 'string' && typeof l === 'string') return r.includes(l);
            if (Array.isArray(r)) return r.includes(l);
            return false;
          case 'not in':
            if (typeof r === 'string' && typeof l === 'string') return !r.includes(l);
            if (Array.isArray(r)) return !r.includes(l);
            return true;
          default:
            return null;
        }
      }
      case 'index': {
        const target = evalExpr(expr.target, env);
        const idx = evalExpr(expr.index, env);
        if (typeof idx !== 'number') {
          throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: İndeks tam sayı olmalıdır.`);
        }
        if (Array.isArray(target) || typeof target === 'string') {
          const norm = idx < 0 ? target.length + idx : idx;
          if (norm < 0 || norm >= target.length) {
            throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: İndeks sınır dışında (IndexError).`);
          }
          return target[norm];
        }
        throw new PythonRuntimeError(expr.line, `Satır ${expr.line}: Bu değer indekslenemez.`);
      }
      case 'call': {
        const args = expr.args.map((a) => evalExpr(a, env));
        return callFunction(expr.name, args, expr.line, env);
      }
    }
  };

  const moveRover = (stepCount: number, backwards: boolean, line: number, env: Record<string, PyValue>) => {
    const dir = backwards ? (((state.dir + 2) % 4) as Direction) : state.dir;
    const { dx, dz } = DIR_DELTAS[dir];
    for (let s = 0; s < stepCount; s++) {
      checkOps(line);
      const nx = state.x + dx;
      const nz = state.z + dz;
      if (isBlocked(nx, nz)) {
        const gate = findClosedGateAt(nx, nz);
        const msg = gate
          ? `Satır ${line}: Önünde kilitli lazer kapısı var! Önce kapi_ac(sifre) ile açmalısın.`
          : `Satır ${line}: Rover engele çarptı! (${nx}, ${nz}) yönü kapalı.`;
        pushStep(line, 'bump', env, { consoleLine: msg, consoleKind: 'error', message: msg });
        throw new PythonRuntimeError(line, msg);
      }
      state.x = nx;
      state.z = nz;
      pushStep(line, 'move', env);
    }
  };

  const callFunction = (name: string, args: PyValue[], line: number, env: Record<string, PyValue>): PyValue => {
    switch (name) {
      case 'print': {
        const text = args.map((a) => formatPyValue(a)).join(' ');
        consoleOutput.push(text);
        pushStep(line, 'print', env, { consoleLine: text, consoleKind: 'stdout' });
        return null;
      }
      case 'input': {
        const prompt = args.length > 0 ? formatPyValue(args[0]) : 'Giriş bekleniyor: ';
        if (inputCursor >= providedInputs.length) {
          throw new NeedsInputSignal(prompt, line);
        }
        const val = providedInputs[inputCursor];
        inputCursor += 1;
        pushStep(line, 'input', env, {
          consoleLine: `${prompt}${val}`,
          consoleKind: 'input',
        });
        return val;
      }
      case 'int': {
        if (args.length !== 1) throw new PythonRuntimeError(line, `Satır ${line}: int() tek bir değer alır.`);
        const raw = args[0];
        if (typeof raw === 'number') return Math.trunc(raw);
        if (typeof raw === 'boolean') return raw ? 1 : 0;
        if (typeof raw === 'string') {
          const trimmed = raw.trim();
          if (!/^-?\d+$/.test(trimmed)) {
            throw new PythonRuntimeError(
              line,
              `Satır ${line}: '${raw}' tam sayıya dönüştürülemedi (ValueError). Sayısal bir değer gir.`,
            );
          }
          return parseInt(trimmed, 10);
        }
        throw new PythonRuntimeError(line, `Satır ${line}: Bu değer int() ile tam sayıya çevrilemez.`);
      }
      case 'float': {
        const num = Number(args[0]);
        if (Number.isNaN(num)) {
          throw new PythonRuntimeError(line, `Satır ${line}: Ondalıklı sayıya çevrilemedi.`);
        }
        return num;
      }
      case 'str':
        return args.length > 0 ? formatPyValue(args[0]) : '';
      case 'bool':
        return args.length > 0 ? isTruthy(args[0]) : false;
      case 'len': {
        const v = args[0];
        if (typeof v === 'string' || Array.isArray(v)) return v.length;
        throw new PythonRuntimeError(line, `Satır ${line}: len() yalnızca metin veya liste uzunluğu ölçer.`);
      }
      case 'abs':
        return typeof args[0] === 'number' ? Math.abs(args[0]) : 0;
      case 'min':
        return Math.min(...(args as number[]));
      case 'max':
        return Math.max(...(args as number[]));
      case 'range': {
        let start = 0;
        let stop = 0;
        let step = 1;
        if (args.length === 1) {
          stop = Number(args[0]);
        } else if (args.length === 2) {
          start = Number(args[0]);
          stop = Number(args[1]);
        } else if (args.length === 3) {
          start = Number(args[0]);
          stop = Number(args[1]);
          step = Number(args[2]);
        } else {
          throw new PythonRuntimeError(line, `Satır ${line}: range() 1, 2 veya 3 tam sayı alır.`);
        }
        if (!Number.isInteger(start) || !Number.isInteger(stop) || !Number.isInteger(step) || step === 0) {
          throw new PythonRuntimeError(line, `Satır ${line}: range() geçerli tam sayılar bekler.`);
        }
        const out: number[] = [];
        if (step > 0) {
          for (let v = start; v < stop && out.length < 300; v += step) out.push(v);
        } else {
          for (let v = start; v > stop && out.length < 300; v += step) out.push(v);
        }
        return out;
      }

      // Rover Commands
      case 'ileri': {
        let count = 1;
        if (args.length > 0) {
          if (typeof args[0] !== 'number' || !Number.isInteger(args[0])) {
            throw new PythonRuntimeError(
              line,
              `Satır ${line}: ileri() tam sayı (int) bekler, ama '${formatPyValue(args[0])}' aldın! int(input(...)) kullanmayı dene.`,
            );
          }
          count = args[0];
        }
        if (count < 0) {
          moveRover(-count, true, line, env);
        } else {
          moveRover(count, false, line, env);
        }
        return null;
      }
      case 'geri': {
        let count = 1;
        if (args.length > 0) {
          if (typeof args[0] !== 'number' || !Number.isInteger(args[0])) {
            throw new PythonRuntimeError(line, `Satır ${line}: geri() tam sayı (int) bekler.`);
          }
          count = args[0];
        }
        moveRover(Math.max(0, count), true, line, env);
        return null;
      }
      case 'saga_don': {
        state.dir = ((state.dir + 1) % 4) as Direction;
        pushStep(line, 'turn_right', env);
        return null;
      }
      case 'sola_don': {
        state.dir = ((state.dir + 3) % 4) as Direction;
        pushStep(line, 'turn_left', env);
        return null;
      }
      case 'topla': {
        const key = coordKey(state.x, state.z);
        if (crystalSet.has(key) && !state.collectedCrystals.includes(key)) {
          state.collectedCrystals.push(key);
          pushStep(line, 'collect', env, {
            consoleLine: `Enerji kristali toplandı (${state.collectedCrystals.length}/${level.crystals.length})`,
            consoleKind: 'system',
          });
          return true;
        }
        pushStep(line, 'step', env, {
          consoleLine: 'Bu karede toplanacak kristal yok.',
          consoleKind: 'system',
        });
        return false;
      }
      case 'kapi_ac': {
        const { dx, dz } = DIR_DELTAS[state.dir];
        const gate = findClosedGateAt(state.x + dx, state.z + dz);
        if (!gate) {
          pushStep(line, 'step', env, {
            consoleLine: 'Önünde kapalı bir lazer kapısı bulunmuyor.',
            consoleKind: 'system',
          });
          return false;
        }
        const provided = args.length > 0 ? formatPyValue(args[0]).trim() : '';
        if (provided.toUpperCase() === gate.password.toUpperCase()) {
          state.openedGates.push(gate.id);
          pushStep(line, 'open_gate', env, {
            consoleLine: `Güvenlik kapısı '${provided}' kodu ile açıldı!`,
            consoleKind: 'system',
          });
          return true;
        }
        throw new PythonRuntimeError(
          line,
          `Satır ${line}: Hatalı kapı şifresi ('${provided}'). Doğru şifre: ${gate.password}`,
        );
      }
      case 'engel_var': {
        const { dx, dz } = DIR_DELTAS[state.dir];
        return isBlocked(state.x + dx, state.z + dz);
      }
      case 'kristal_var': {
        const key = coordKey(state.x, state.z);
        return crystalSet.has(key) && !state.collectedCrystals.includes(key);
      }
      case 'hedefte_mi':
        return state.x === level.goal.x && state.z === level.goal.z;
      case 'zemin_rengi':
        return colorMap.get(coordKey(state.x, state.z)) ?? 'normal';
      case 'kristal_sayisi':
        return state.collectedCrystals.length;
      case 'kalan_kristal':
        return level.crystals.length - state.collectedCrystals.length;
      default: {
        const fn = env[name] ?? globalEnv[name];
        if (fn && typeof fn === 'object' && !Array.isArray(fn) && fn.__type === 'function') {
          const localEnv: Record<string, PyValue> = { ...globalEnv };
          fn.params.forEach((p, idx) => {
            localEnv[p] = args[idx] ?? null;
          });
          try {
            execBlock(fn.body, localEnv);
          } catch (sig) {
            if (sig instanceof ReturnSignal) return sig.value;
            throw sig;
          }
          return null;
        }
        throw new PythonRuntimeError(
          line,
          `Satır ${line}: '${name}()' adında bir komut bulunamadı. Komut adını (ör: ileri(), topla(), print()) kontrol et.`,
        );
      }
    }
  };

  const execBlock = (stmts: Stmt[], env: Record<string, PyValue>) => {
    for (const stmt of stmts) {
      checkOps(stmt.line);
      switch (stmt.kind) {
        case 'pass':
          break;
        case 'break':
          throw new BreakSignal();
        case 'continue':
          throw new ContinueSignal();
        case 'return':
          throw new ReturnSignal(stmt.value ? evalExpr(stmt.value, env) : null);
        case 'expr':
          evalExpr(stmt.expr, env);
          break;
        case 'assign': {
          const rhs = evalExpr(stmt.value, env);
          if (stmt.op === '=') {
            env[stmt.target] = rhs;
          } else {
            const prev = env[stmt.target];
            if (typeof prev !== 'number' || typeof rhs !== 'number') {
              throw new PythonRuntimeError(
                stmt.line,
                `Satır ${stmt.line}: '${stmt.op}' operatörü için '${stmt.target}' sayısal bir değişken olmalı.`,
              );
            }
            if (stmt.op === '+=') env[stmt.target] = prev + rhs;
            else if (stmt.op === '-=') env[stmt.target] = prev - rhs;
            else if (stmt.op === '*=') env[stmt.target] = prev * rhs;
            else if (stmt.op === '/=') env[stmt.target] = prev / rhs;
          }
          pushStep(stmt.line, 'step', env);
          break;
        }
        case 'if': {
          let matched = false;
          for (const branch of stmt.branches) {
            if (isTruthy(evalExpr(branch.cond, env))) {
              execBlock(branch.body, env);
              matched = true;
              break;
            }
          }
          if (!matched && stmt.elseBody) {
            execBlock(stmt.elseBody, env);
          }
          break;
        }
        case 'for': {
          const iterable = evalExpr(stmt.iterable, env);
          let items: PyValue[] = [];
          if (Array.isArray(iterable)) {
            items = iterable;
          } else if (typeof iterable === 'string') {
            items = iterable.split('');
          } else {
            throw new PythonRuntimeError(
              stmt.line,
              `Satır ${stmt.line}: for döngüsü range(...) veya liste üzerinde çalışabilir.`,
            );
          }
          for (const item of items) {
            checkOps(stmt.line);
            env[stmt.varName] = item;
            try {
              execBlock(stmt.body, env);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (sig instanceof ContinueSignal) continue;
              throw sig;
            }
          }
          break;
        }
        case 'while': {
          while (isTruthy(evalExpr(stmt.cond, env))) {
            checkOps(stmt.line);
            try {
              execBlock(stmt.body, env);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (sig instanceof ContinueSignal) continue;
              throw sig;
            }
          }
          break;
        }
        case 'def': {
          const fn: PyFunction = {
            __type: 'function',
            name: stmt.name,
            params: stmt.params,
            body: stmt.body,
          };
          env[stmt.name] = fn;
          break;
        }
      }
    }
  };

  try {
    execBlock(ast, globalEnv);
  } catch (err) {
    if (err instanceof NeedsInputSignal) {
      return {
        status: 'needs_input',
        steps,
        finalState: cloneState(),
        consoleOutput,
        inputPrompt: err.prompt,
        inputLine: err.line,
        usedKeywords,
        nonEmptyLines,
      };
    }
    if (err instanceof PythonRuntimeError) {
      return {
        status: 'error',
        steps,
        finalState: cloneState(),
        consoleOutput,
        errorMessage: err.message,
        errorLine: err.line,
        usedKeywords,
        nonEmptyLines,
      };
    }
    return {
      status: 'error',
      steps,
      finalState: cloneState(),
      consoleOutput,
      errorMessage: 'Kod çalıştırılırken beklenmeyen bir hata oluştu.',
      errorLine: 1,
      usedKeywords,
      nonEmptyLines,
    };
  }

  return {
    status: 'completed',
    steps,
    finalState: cloneState(),
    consoleOutput,
    usedKeywords,
    nonEmptyLines,
  };
}

// ============================================================================
// 4. CURRICULUM GOAL EVALUATOR
// ============================================================================

export function evaluateLevelOutcome(
  level: LevelDefinition,
  result: ExecutionResult,
  usedHint: boolean,
): EvaluationOutcome {
  const reasons: string[] = [];

  if (result.status !== 'completed') {
    reasons.push(result.errorMessage || 'Kod tam olarak tamamlanamadı.');
    return { passed: false, reasons, stars: 1 };
  }

  const reachedGoal =
    result.finalState.x === level.goal.x && result.finalState.z === level.goal.z;
  if (!reachedGoal) {
    reasons.push(
      `Rover henüz çıkış portalına ulaşmadı (Konum: ${result.finalState.x}, ${result.finalState.z} — Hedef: ${level.goal.x}, ${level.goal.z}).`,
    );
  }

  if (result.finalState.collectedCrystals.length < level.crystals.length) {
    reasons.push(
      `Tüm enerji kristallerini toplamalısın (${result.finalState.collectedCrystals.length}/${level.crystals.length} toplandı).`,
    );
  }

  if (level.requiresPrint && result.consoleOutput.length === 0) {
    reasons.push('Bu bölümde print() kullanarak konsola çıktı yazdırmalısın.');
  }

  if (level.expectedPrintContains && level.expectedPrintContains.length > 0) {
    const joined = result.consoleOutput.join('\n').toLowerCase();
    for (const expected of level.expectedPrintContains) {
      if (!joined.includes(expected.toLowerCase())) {
        reasons.push(`Konsol çıktısında '${expected}' değeri yer almalı.`);
      }
    }
  }

  if (level.requiredKeywords && level.requiredKeywords.length > 0) {
    for (const kw of level.requiredKeywords) {
      if (!result.usedKeywords.includes(kw)) {
        const label = level.requiredKeywordLabels?.[kw] ?? kw;
        reasons.push(`Bu bölümün hedef kavramını kullanmalısın: ${label}.`);
      }
    }
  }

  if (reasons.length > 0) {
    return { passed: false, reasons, stars: 1 };
  }

  let stars: 1 | 2 | 3 = 1;
  if (!usedHint && result.nonEmptyLines <= level.parLines + 2) {
    stars = 3;
  } else if (!usedHint || result.nonEmptyLines <= level.parLines + 2) {
    stars = 2;
  }

  return { passed: true, reasons: [], stars };
}
