/**
 * Spelling Validator
 * 
 * Phase 2 of the compiler pipeline.
 * Validates word tokens against a dictionary using:
 *  - Hash-set O(1) lookup for known words
 *  - Levenshtein distance for generating correction suggestions
 *  - Length-based filtering for performance optimization
 */

const { TokenType } = require('./lexer');

class SpellChecker {
  constructor(dictionary) {
    this.dictionary = new Set(dictionary.map(w => w.toLowerCase()));
    // Build a frequency map for common words (prioritize common suggestions)
    this.commonWords = new Set([
      'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
      'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
      'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
      'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
      'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
      'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take',
      'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see',
      'other', 'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over',
      'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work',
      'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these',
      'give', 'day', 'most', 'us', 'is', 'are', 'was', 'were', 'been', 'has',
      'had', 'did', 'does', 'doing', 'should', 'must', 'may', 'might', 'shall'
    ]);

    // Known contractions
    this.contractions = new Set([
      "i'm", "i've", "i'll", "i'd", "you're", "you've", "you'll", "you'd",
      "he's", "he'd", "he'll", "she's", "she'd", "she'll", "it's", "it'll",
      "we're", "we've", "we'll", "we'd", "they're", "they've", "they'll", "they'd",
      "that's", "that'll", "that'd", "who's", "who'll", "who'd", "who've",
      "what's", "what'll", "what'd", "what've", "where's", "where'd", "where've",
      "when's", "when'd", "how's", "how'd", "how'll",
      "isn't", "aren't", "wasn't", "weren't", "hasn't", "haven't", "hadn't",
      "doesn't", "don't", "didn't", "won't", "wouldn't", "shan't", "shouldn't",
      "can't", "cannot", "couldn't", "mustn't", "mightn't",
      "let's", "here's", "there's", "there'd", "there'll"
    ]);
  }

  /**
   * Compute Levenshtein (edit) distance between two strings.
   * Uses dynamic programming approach - O(m*n) time and space.
   */
  levenshteinDistance(a, b) {
    const m = a.length;
    const n = b.length;

    // Early termination
    if (m === 0) return n;
    if (n === 0) return m;
    if (a === b) return 0;

    const matrix = [];

    for (let i = 0; i <= m; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= n; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,       // deletion
          matrix[i][j - 1] + 1,       // insertion
          matrix[i - 1][j - 1] + cost // substitution
        );
      }
    }

    return matrix[m][n];
  }

  /**
   * Check if a word is valid (exists in dictionary).
   */
  isValidWord(word) {
    const lower = word.toLowerCase();
    return this.dictionary.has(lower);
  }

  /**
   * Check if a contraction is valid.
   */
  isValidContraction(contraction) {
    return this.contractions.has(contraction.toLowerCase());
  }

  /**
   * Find spelling suggestions for a misspelled word.
   * Uses length filtering + Levenshtein distance.
   */
  getSuggestions(word, maxSuggestions = 5, maxDistance = 2) {
    const lower = word.toLowerCase();
    const len = lower.length;
    const candidates = [];

    // First pass: check common words (fast)
    for (const dictWord of this.commonWords) {
      if (Math.abs(dictWord.length - len) > maxDistance) continue;
      const dist = this.levenshteinDistance(lower, dictWord);
      if (dist > 0 && dist <= maxDistance) {
        candidates.push({ word: dictWord, distance: dist, common: true });
      }
    }

    // Second pass: broader dictionary search with length filter
    for (const dictWord of this.dictionary) {
      if (Math.abs(dictWord.length - len) > maxDistance) continue;
      if (this.commonWords.has(dictWord)) continue; // already checked
      const dist = this.levenshteinDistance(lower, dictWord);
      if (dist > 0 && dist <= maxDistance) {
        candidates.push({ word: dictWord, distance: dist, common: false });
      }
      // Performance: stop after checking enough candidates
      if (candidates.length > 200) break;
    }

    // Sort: distance first, then prefer common words, then alphabetical
    candidates.sort((a, b) => {
      if (a.distance !== b.distance) return a.distance - b.distance;
      if (a.common !== b.common) return a.common ? -1 : 1;
      return a.word.localeCompare(b.word);
    });

    return candidates.slice(0, maxSuggestions).map(c => c.word);
  }

  /**
   * Analyze tokens for spelling errors.
   * Returns an array of error objects.
   */
  analyze(tokens) {
    const errors = [];
    const wordTokens = [];

    for (const token of tokens) {
      if (token.type === TokenType.WORD) {
        const word = token.value;

        // Skip single letters (a, I, etc.) and very short words
        if (word.length === 1 && /[aAiI]/.test(word)) {
          wordTokens.push({ ...token, valid: true });
          continue;
        }

        // Skip single letters
        if (word.length === 1) {
          wordTokens.push({ ...token, valid: true });
          continue;
        }

        if (!this.isValidWord(word)) {
          const suggestions = this.getSuggestions(word);
          errors.push({
            type: 'SPELLING_ERROR',
            severity: 'error',
            token: token,
            word: word,
            message: `Unknown word "${word}"`,
            suggestions: suggestions,
            line: token.line,
            column: token.column,
            position: token.position
          });
          wordTokens.push({ ...token, valid: false, suggestions });
        } else {
          wordTokens.push({ ...token, valid: true });
        }
      } else if (token.type === TokenType.CONTRACTION) {
        if (!this.isValidContraction(token.value)) {
          // Check if the base word is valid
          const parts = token.value.split("'");
          const baseValid = this.isValidWord(parts[0]);
          if (!baseValid) {
            const suggestions = this.getSuggestions(parts[0]);
            errors.push({
              type: 'SPELLING_ERROR',
              severity: 'warning',
              token: token,
              word: token.value,
              message: `Unrecognized contraction "${token.value}"`,
              suggestions: suggestions.map(s => `${s}'${parts[1] || ''}`),
              line: token.line,
              column: token.column,
              position: token.position
            });
          }
        }
        wordTokens.push({ ...token, valid: true });
      } else if (token.type === TokenType.HYPHENATED) {
        // Check each part of hyphenated word
        const parts = token.value.split('-');
        let allValid = true;
        for (const part of parts) {
          if (part.length > 1 && !this.isValidWord(part)) {
            allValid = false;
            break;
          }
        }
        if (!allValid) {
          errors.push({
            type: 'SPELLING_ERROR',
            severity: 'warning',
            token: token,
            word: token.value,
            message: `Possibly misspelled hyphenated word "${token.value}"`,
            suggestions: [],
            line: token.line,
            column: token.column,
            position: token.position
          });
        }
        wordTokens.push({ ...token, valid: allValid });
      }
    }

    return {
      errors,
      wordTokens,
      totalWords: wordTokens.length,
      misspelledCount: errors.length,
      accuracy: wordTokens.length > 0
        ? ((wordTokens.length - errors.length) / wordTokens.length * 100).toFixed(1)
        : 100
    };
  }
}

module.exports = { SpellChecker };
