/**
 * Compiler Pipeline
 * 
 * Orchestrates the full compilation process:
 *   Source Text → Lexer → Spell Checker → Grammar Checker → Report
 * 
 * Each phase produces an intermediate representation that feeds
 * into the next phase, mimicking a real compiler pipeline.
 */

const { Lexer, TokenType } = require('./lexer');
const { SpellChecker } = require('./spellChecker');
const { GrammarChecker } = require('./grammarChecker');

class CompilerPipeline {
  constructor(dictionary) {
    this.spellChecker = new SpellChecker(dictionary);
    this.grammarChecker = new GrammarChecker();
  }

  /**
   * Run the full compiler pipeline on input text.
   */
  compile(sourceText) {
    const startTime = Date.now();
    const phases = [];

    // ============================================
    // PHASE 1: Lexical Analysis
    // ============================================
    const lexerStart = Date.now();
    const lexer = new Lexer(sourceText);
    const tokens = lexer.tokenize();
    const lexerSummary = lexer.getSummary();
    const lexerTime = Date.now() - lexerStart;

    phases.push({
      name: 'Lexical Analysis',
      phase: 1,
      status: 'completed',
      duration: lexerTime,
      summary: lexerSummary,
      description: 'Tokenized input text into classified token stream'
    });

    // ============================================
    // PHASE 2: Spelling Validation
    // ============================================
    const spellStart = Date.now();
    const spellResult = this.spellChecker.analyze(tokens);
    const spellTime = Date.now() - spellStart;

    phases.push({
      name: 'Spelling Validation',
      phase: 2,
      status: 'completed',
      duration: spellTime,
      summary: {
        totalWords: spellResult.totalWords,
        misspelledCount: spellResult.misspelledCount,
        accuracy: spellResult.accuracy
      },
      description: 'Validated tokens against English dictionary'
    });

    // ============================================
    // PHASE 3: Grammar Checking
    // ============================================
    const grammarStart = Date.now();
    const grammarResult = this.grammarChecker.analyze(tokens);
    const grammarTime = Date.now() - grammarStart;

    phases.push({
      name: 'Grammar Analysis',
      phase: 3,
      status: 'completed',
      duration: grammarTime,
      summary: {
        totalChecks: grammarResult.totalChecks,
        issueCount: grammarResult.issueCount,
        errorCount: grammarResult.errorCount,
        warningCount: grammarResult.warningCount,
        infoCount: grammarResult.infoCount
      },
      description: 'Analyzed grammar patterns and style rules'
    });

    // ============================================
    // Generate Corrected Text
    // ============================================
    const correctedText = this.generateCorrectedText(sourceText, tokens, spellResult, grammarResult);

    // ============================================
    // Build Final Report
    // ============================================
    const totalTime = Date.now() - startTime;

    // Merge and deduplicate all errors
    const allErrors = [
      ...spellResult.errors,
      ...grammarResult.errors
    ].sort((a, b) => a.position - b.position);

    // Build token table for display
    const tokenTable = tokens
      .filter(t => t.type !== TokenType.EOF)
      .map(t => ({
        type: t.type,
        value: t.type === TokenType.WHITESPACE ? '⎵'.repeat(t.value.length) :
               t.type === TokenType.NEWLINE ? '↵' : t.value,
        line: t.line,
        column: t.column
      }));

    return {
      success: true,
      sourceText,
      correctedText,
      phases,
      tokens: tokenTable,
      errors: allErrors,
      statistics: {
        totalTime,
        characterCount: sourceText.length,
        wordCount: spellResult.totalWords,
        lineCount: lexerSummary.lines,
        tokenCount: lexerSummary.totalTokens,
        spellingErrors: spellResult.misspelledCount,
        grammarIssues: grammarResult.issueCount,
        accuracy: spellResult.accuracy,
        overallScore: this.calculateScore(spellResult, grammarResult)
      }
    };
  }

  /**
   * Generate corrected text by applying auto-corrections.
   */
  generateCorrectedText(sourceText, tokens, spellResult, grammarResult) {
    // Build a map of position -> correction
    const corrections = new Map();

    // Apply spelling corrections (use first suggestion)
    for (const error of spellResult.errors) {
      if (error.suggestions && error.suggestions.length > 0) {
        corrections.set(error.position, {
          original: error.word,
          replacement: this.matchCase(error.word, error.suggestions[0]),
          length: error.word.length
        });
      }
    }

    // Apply grammar corrections
    for (const error of grammarResult.errors) {
      if (error.suggestion && error.subType === 'capitalization') {
        corrections.set(error.position, {
          original: error.word,
          replacement: error.suggestion,
          length: error.word.length
        });
      } else if (error.suggestion && error.subType === 'common_misspelling') {
        corrections.set(error.position, {
          original: error.word,
          replacement: this.matchCase(error.word, error.suggestion),
          length: error.word.length
        });
      }
    }

    // Reconstruct text with corrections (process from end to start to preserve positions)
    let result = sourceText;
    const sortedPositions = [...corrections.keys()].sort((a, b) => b - a);
    for (const pos of sortedPositions) {
      const corr = corrections.get(pos);
      result = result.slice(0, pos) + corr.replacement + result.slice(pos + corr.length);
    }

    return result;
  }

  /**
   * Match the case pattern of the original word to the suggestion.
   */
  matchCase(original, suggestion) {
    if (original === original.toUpperCase()) {
      return suggestion.toUpperCase();
    }
    if (original[0] === original[0].toUpperCase()) {
      return suggestion[0].toUpperCase() + suggestion.slice(1);
    }
    return suggestion.toLowerCase();
  }

  /**
   * Calculate an overall quality score (0-100).
   */
  calculateScore(spellResult, grammarResult) {
    const totalWords = spellResult.totalWords || 1;
    const spellingPenalty = (spellResult.misspelledCount / totalWords) * 50;
    const grammarPenalty = (grammarResult.errorCount / totalWords) * 30 +
                           (grammarResult.warningCount / totalWords) * 15 +
                           (grammarResult.infoCount / totalWords) * 5;
    const score = Math.max(0, Math.min(100, 100 - spellingPenalty - grammarPenalty));
    return score.toFixed(1);
  }
}

module.exports = { CompilerPipeline };
