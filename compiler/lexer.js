/**
 * Lexical Analyzer (Lexer/Scanner)
 * 
 * Phase 1 of the compiler pipeline.
 * Breaks raw input text into a stream of classified tokens,
 * similar to how a compiler's front-end scanner works.
 */

// Token types enum
const TokenType = {
  WORD: 'WORD',
  NUMBER: 'NUMBER',
  PUNCTUATION: 'PUNCTUATION',
  WHITESPACE: 'WHITESPACE',
  NEWLINE: 'NEWLINE',
  CONTRACTION: 'CONTRACTION',
  HYPHENATED: 'HYPHENATED',
  UNKNOWN: 'UNKNOWN',
  EOF: 'EOF'
};

class Token {
  constructor(type, value, line, column, position) {
    this.type = type;
    this.value = value;
    this.line = line;
    this.column = column;
    this.position = position; // absolute position in source
  }
}

class Lexer {
  constructor(input) {
    this.input = input;
    this.pos = 0;
    this.line = 1;
    this.column = 1;
    this.tokens = [];
  }

  peek() {
    return this.pos < this.input.length ? this.input[this.pos] : null;
  }

  advance() {
    const ch = this.input[this.pos];
    this.pos++;
    if (ch === '\n') {
      this.line++;
      this.column = 1;
    } else {
      this.column++;
    }
    return ch;
  }

  isAlpha(ch) {
    return ch && /[a-zA-Z]/.test(ch);
  }

  isDigit(ch) {
    return ch && /[0-9]/.test(ch);
  }

  isWhitespace(ch) {
    return ch && /[ \t\r]/.test(ch);
  }

  isPunctuation(ch) {
    return ch && /[.,;:!?'"()\[\]{}<>\/\\@#$%^&*+=~`|_]/.test(ch);
  }

  /**
   * Read a word token. Handles contractions (don't, I'm) and
   * hyphenated words (well-known, self-aware).
   */
  readWord() {
    const startPos = this.pos;
    const startLine = this.line;
    const startCol = this.column;
    let value = '';

    while (this.pos < this.input.length && this.isAlpha(this.peek())) {
      value += this.advance();
    }

    // Check for contraction (apostrophe followed by letters)
    if (this.peek() === "'" && this.pos + 1 < this.input.length && this.isAlpha(this.input[this.pos + 1])) {
      value += this.advance(); // consume apostrophe
      while (this.pos < this.input.length && this.isAlpha(this.peek())) {
        value += this.advance();
      }
      return new Token(TokenType.CONTRACTION, value, startLine, startCol, startPos);
    }

    // Check for hyphenated word
    if (this.peek() === '-' && this.pos + 1 < this.input.length && this.isAlpha(this.input[this.pos + 1])) {
      value += this.advance(); // consume hyphen
      while (this.pos < this.input.length && (this.isAlpha(this.peek()) || (this.peek() === '-' && this.pos + 1 < this.input.length && this.isAlpha(this.input[this.pos + 1])))) {
        value += this.advance();
      }
      return new Token(TokenType.HYPHENATED, value, startLine, startCol, startPos);
    }

    return new Token(TokenType.WORD, value, startLine, startCol, startPos);
  }

  readNumber() {
    const startPos = this.pos;
    const startLine = this.line;
    const startCol = this.column;
    let value = '';

    while (this.pos < this.input.length && this.isDigit(this.peek())) {
      value += this.advance();
    }

    // Handle decimals
    if (this.peek() === '.' && this.pos + 1 < this.input.length && this.isDigit(this.input[this.pos + 1])) {
      value += this.advance();
      while (this.pos < this.input.length && this.isDigit(this.peek())) {
        value += this.advance();
      }
    }

    return new Token(TokenType.NUMBER, value, startLine, startCol, startPos);
  }

  readWhitespace() {
    const startPos = this.pos;
    const startLine = this.line;
    const startCol = this.column;
    let value = '';

    while (this.pos < this.input.length && this.isWhitespace(this.peek())) {
      value += this.advance();
    }

    return new Token(TokenType.WHITESPACE, value, startLine, startCol, startPos);
  }

  /**
   * Main tokenization method.
   * Scans the entire input and produces a token stream.
   */
  tokenize() {
    this.tokens = [];

    while (this.pos < this.input.length) {
      const ch = this.peek();

      if (ch === '\n') {
        const startPos = this.pos;
        const startLine = this.line;
        const startCol = this.column;
        this.advance();
        this.tokens.push(new Token(TokenType.NEWLINE, '\n', startLine, startCol, startPos));
      } else if (this.isWhitespace(ch)) {
        this.tokens.push(this.readWhitespace());
      } else if (this.isAlpha(ch)) {
        this.tokens.push(this.readWord());
      } else if (this.isDigit(ch)) {
        this.tokens.push(this.readNumber());
      } else if (this.isPunctuation(ch)) {
        const startPos = this.pos;
        const startLine = this.line;
        const startCol = this.column;
        this.advance();
        this.tokens.push(new Token(TokenType.PUNCTUATION, ch, startLine, startCol, startPos));
      } else {
        const startPos = this.pos;
        const startLine = this.line;
        const startCol = this.column;
        this.advance();
        this.tokens.push(new Token(TokenType.UNKNOWN, ch, startLine, startCol, startPos));
      }
    }

    this.tokens.push(new Token(TokenType.EOF, '', this.line, this.column, this.pos));
    return this.tokens;
  }

  /**
   * Returns a summary of the lexical analysis.
   */
  getSummary() {
    const counts = {};
    for (const token of this.tokens) {
      counts[token.type] = (counts[token.type] || 0) + 1;
    }
    return {
      totalTokens: this.tokens.length,
      tokenCounts: counts,
      lines: this.line
    };
  }
}

module.exports = { Lexer, Token, TokenType };
