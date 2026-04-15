/**
 * Grammar Checker
 * 
 * Phase 3 of the compiler pipeline.
 * Performs basic grammar and style checks including:
 *  - Sentence capitalization
 *  - Double word detection (repeated words)
 *  - Missing punctuation at end of sentences
 *  - Common grammatical mistakes
 *  - Spacing issues
 */

const { TokenType } = require('./lexer');

class GrammarChecker {
  constructor() {
    // Common grammar rules: wrong -> correct
    this.commonMistakes = {
      'their': { confusedWith: ['there', "they're"], context: 'possessive pronoun' },
      'there': { confusedWith: ['their', "they're"], context: 'location/existence' },
      'your': { confusedWith: ["you're"], context: 'possessive pronoun' },
      'its': { confusedWith: ["it's"], context: 'possessive pronoun' },
      'then': { confusedWith: ['than'], context: 'time sequence' },
      'than': { confusedWith: ['then'], context: 'comparison' },
      'affect': { confusedWith: ['effect'], context: 'verb (to influence)' },
      'effect': { confusedWith: ['affect'], context: 'noun (result)' },
      'accept': { confusedWith: ['except'], context: 'to receive' },
      'except': { confusedWith: ['accept'], context: 'excluding' },
      'lose': { confusedWith: ['loose'], context: 'to misplace' },
      'loose': { confusedWith: ['lose'], context: 'not tight' },
      'definately': { correction: 'definitely', type: 'common_misspelling' },
      'seperate': { correction: 'separate', type: 'common_misspelling' },
      'occured': { correction: 'occurred', type: 'common_misspelling' },
      'recieve': { correction: 'receive', type: 'common_misspelling' },
      'untill': { correction: 'until', type: 'common_misspelling' },
      'wich': { correction: 'which', type: 'common_misspelling' },
      'wierd': { correction: 'weird', type: 'common_misspelling' },
      'accomodate': { correction: 'accommodate', type: 'common_misspelling' },
      'alot': { correction: 'a lot', type: 'common_misspelling' },
      'arguement': { correction: 'argument', type: 'common_misspelling' },
      'begining': { correction: 'beginning', type: 'common_misspelling' },
      'beleive': { correction: 'believe', type: 'common_misspelling' },
      'calender': { correction: 'calendar', type: 'common_misspelling' },
      'collegue': { correction: 'colleague', type: 'common_misspelling' },
      'commitee': { correction: 'committee', type: 'common_misspelling' },
      'concious': { correction: 'conscious', type: 'common_misspelling' },
      'enviroment': { correction: 'environment', type: 'common_misspelling' },
      'existance': { correction: 'existence', type: 'common_misspelling' },
      'foriegn': { correction: 'foreign', type: 'common_misspelling' },
      'goverment': { correction: 'government', type: 'common_misspelling' },
      'grammer': { correction: 'grammar', type: 'common_misspelling' },
      'humourous': { correction: 'humorous', type: 'common_misspelling' },
      'independant': { correction: 'independent', type: 'common_misspelling' },
      'knowlege': { correction: 'knowledge', type: 'common_misspelling' },
      'liason': { correction: 'liaison', type: 'common_misspelling' },
      'mispell': { correction: 'misspell', type: 'common_misspelling' },
      'neccessary': { correction: 'necessary', type: 'common_misspelling' },
      'noticeable': { correction: 'noticeable', type: 'common_misspelling' },
      'occassion': { correction: 'occasion', type: 'common_misspelling' },
      'parliment': { correction: 'parliament', type: 'common_misspelling' },
      'posession': { correction: 'possession', type: 'common_misspelling' },
      'prefered': { correction: 'preferred', type: 'common_misspelling' },
      'privelege': { correction: 'privilege', type: 'common_misspelling' },
      'pronounciation': { correction: 'pronunciation', type: 'common_misspelling' },
      'publically': { correction: 'publicly', type: 'common_misspelling' },
      'realy': { correction: 'really', type: 'common_misspelling' },
      'refered': { correction: 'referred', type: 'common_misspelling' },
      'religous': { correction: 'religious', type: 'common_misspelling' },
      'responsable': { correction: 'responsible', type: 'common_misspelling' },
      'succesful': { correction: 'successful', type: 'common_misspelling' },
      'suprise': { correction: 'surprise', type: 'common_misspelling' },
      'tommorow': { correction: 'tomorrow', type: 'common_misspelling' },
      'tommorrow': { correction: 'tomorrow', type: 'common_misspelling' },
      'tounge': { correction: 'tongue', type: 'common_misspelling' },
      'truely': { correction: 'truly', type: 'common_misspelling' },
      'unforseen': { correction: 'unforeseen', type: 'common_misspelling' },
      'unfortunatly': { correction: 'unfortunately', type: 'common_misspelling' },
      'usefull': { correction: 'useful', type: 'common_misspelling' },
      'writting': { correction: 'writing', type: 'common_misspelling' },
      'teh': { correction: 'the', type: 'common_misspelling' },
      'adn': { correction: 'and', type: 'common_misspelling' },
      'hte': { correction: 'the', type: 'common_misspelling' },
      'taht': { correction: 'that', type: 'common_misspelling' },
      'waht': { correction: 'what', type: 'common_misspelling' },
      'nto': { correction: 'not', type: 'common_misspelling' },
      'thier': { correction: 'their', type: 'common_misspelling' },
      'freind': { correction: 'friend', type: 'common_misspelling' },
      'acheive': { correction: 'achieve', type: 'common_misspelling' }
    };

    // Words that should trigger subject-verb agreement warnings
    this.subjectVerbPatterns = [
      { pattern: ['i', 'is'], suggestion: 'I am', message: 'Subject-verb disagreement: "I" should be followed by "am" not "is"' },
      { pattern: ['he', 'are'], suggestion: 'he is', message: 'Subject-verb disagreement: "he" should be followed by "is" not "are"' },
      { pattern: ['she', 'are'], suggestion: 'she is', message: 'Subject-verb disagreement: "she" should be followed by "is" not "are"' },
      { pattern: ['it', 'are'], suggestion: 'it is', message: 'Subject-verb disagreement: "it" should be followed by "is" not "are"' },
      { pattern: ['they', 'is'], suggestion: 'they are', message: 'Subject-verb disagreement: "they" should be followed by "are" not "is"' },
      { pattern: ['we', 'is'], suggestion: 'we are', message: 'Subject-verb disagreement: "we" should be followed by "are" not "is"' },
      { pattern: ['you', 'is'], suggestion: 'you are', message: 'Subject-verb disagreement: "you" should be followed by "are" not "is"' },
      { pattern: ['i', 'has'], suggestion: 'I have', message: 'Subject-verb disagreement: "I" should be followed by "have" not "has"' },
      { pattern: ['they', 'has'], suggestion: 'they have', message: 'Subject-verb disagreement: "they" should be followed by "have" not "has"' },
      { pattern: ['we', 'has'], suggestion: 'we have', message: 'Subject-verb disagreement: "we" should be followed by "have" not "has"' },
    ];
  }

  /**
   * Analyze tokens for grammar issues.
   */
  analyze(tokens) {
    const errors = [];
    const wordTokens = tokens.filter(t =>
      t.type === TokenType.WORD ||
      t.type === TokenType.CONTRACTION ||
      t.type === TokenType.HYPHENATED
    );

    // Track sentence boundaries
    let sentenceStart = true;
    let prevWordToken = null;
    let prevPrevWordToken = null;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      // Rule 1: Capitalization at sentence start
      if (token.type === TokenType.WORD && sentenceStart) {
        if (token.value[0] !== token.value[0].toUpperCase()) {
          errors.push({
            type: 'GRAMMAR_ERROR',
            subType: 'capitalization',
            severity: 'warning',
            token: token,
            word: token.value,
            message: `Sentence should start with a capital letter: "${token.value}" → "${token.value[0].toUpperCase() + token.value.slice(1)}"`,
            suggestion: token.value[0].toUpperCase() + token.value.slice(1),
            line: token.line,
            column: token.column,
            position: token.position
          });
        }
        sentenceStart = false;
      }

      // Detect sentence end
      if (token.type === TokenType.PUNCTUATION && ['.', '!', '?'].includes(token.value)) {
        sentenceStart = true;
      }

      // Reset sentence tracking on newlines (for text that uses newlines as separators)
      if (token.type === TokenType.NEWLINE) {
        // Check if previous line ended without punctuation
        if (prevWordToken && !sentenceStart) {
          // Look back for the last non-whitespace token
          let lastSignificant = null;
          for (let j = i - 1; j >= 0; j--) {
            if (tokens[j].type !== TokenType.WHITESPACE && tokens[j].type !== TokenType.NEWLINE) {
              lastSignificant = tokens[j];
              break;
            }
          }
          if (lastSignificant && lastSignificant.type !== TokenType.PUNCTUATION) {
            // Only flag this for lines that look like complete sentences
            if (prevWordToken) {
              errors.push({
                type: 'GRAMMAR_ERROR',
                subType: 'missing_punctuation',
                severity: 'info',
                token: lastSignificant,
                word: lastSignificant.value,
                message: 'Line may be missing ending punctuation',
                suggestion: lastSignificant.value + '.',
                line: lastSignificant.line,
                column: lastSignificant.column,
                position: lastSignificant.position
              });
            }
          }
        }
        sentenceStart = true;
      }

      // Rule 2: Repeated/double words
      if (token.type === TokenType.WORD && prevWordToken) {
        if (token.value.toLowerCase() === prevWordToken.value.toLowerCase()) {
          errors.push({
            type: 'GRAMMAR_ERROR',
            subType: 'repeated_word',
            severity: 'warning',
            token: token,
            word: token.value,
            message: `Repeated word: "${token.value}" appears twice in a row`,
            suggestion: `Remove duplicate "${token.value}"`,
            line: token.line,
            column: token.column,
            position: token.position
          });
        }
      }

      // Rule 3: Common mistakes/confusables
      if (token.type === TokenType.WORD) {
        const lower = token.value.toLowerCase();
        const mistake = this.commonMistakes[lower];
        if (mistake && mistake.type === 'common_misspelling') {
          errors.push({
            type: 'GRAMMAR_ERROR',
            subType: 'common_misspelling',
            severity: 'error',
            token: token,
            word: token.value,
            message: `Common misspelling: "${token.value}" → "${mistake.correction}"`,
            suggestion: mistake.correction,
            line: token.line,
            column: token.column,
            position: token.position
          });
        } else if (mistake && mistake.confusedWith) {
          errors.push({
            type: 'GRAMMAR_ERROR',
            subType: 'confusable',
            severity: 'info',
            token: token,
            word: token.value,
            message: `"${token.value}" (${mistake.context}) - verify it's not confused with: ${mistake.confusedWith.join(', ')}`,
            suggestion: null,
            line: token.line,
            column: token.column,
            position: token.position
          });
        }
      }

      // Rule 4: Subject-verb agreement
      if (token.type === TokenType.WORD && prevWordToken) {
        for (const rule of this.subjectVerbPatterns) {
          if (prevWordToken.value.toLowerCase() === rule.pattern[0] &&
              token.value.toLowerCase() === rule.pattern[1]) {
            errors.push({
              type: 'GRAMMAR_ERROR',
              subType: 'subject_verb_agreement',
              severity: 'error',
              token: token,
              word: `${prevWordToken.value} ${token.value}`,
              message: rule.message,
              suggestion: rule.suggestion,
              line: prevWordToken.line,
              column: prevWordToken.column,
              position: prevWordToken.position
            });
          }
        }
      }

      // Rule 5: "a" before vowel (should be "an")
      if (token.type === TokenType.WORD && prevWordToken) {
        const prevLower = prevWordToken.value.toLowerCase();
        const currLower = token.value.toLowerCase();
        if (prevLower === 'a' && /^[aeiou]/i.test(currLower) && currLower !== 'use' && currLower !== 'user' && currLower !== 'union' && currLower !== 'unique' && currLower !== 'university') {
          errors.push({
            type: 'GRAMMAR_ERROR',
            subType: 'article_agreement',
            severity: 'warning',
            token: prevWordToken,
            word: prevWordToken.value,
            message: `Use "an" instead of "a" before words starting with a vowel sound: "a ${token.value}" → "an ${token.value}"`,
            suggestion: 'an',
            line: prevWordToken.line,
            column: prevWordToken.column,
            position: prevWordToken.position
          });
        }

        // "an" before consonant
        if (prevLower === 'an' && /^[bcdfghjklmnpqrstvwxyz]/i.test(currLower) && currLower !== 'hour' && currLower !== 'honest' && currLower !== 'honor' && currLower !== 'heir') {
          errors.push({
            type: 'GRAMMAR_ERROR',
            subType: 'article_agreement',
            severity: 'warning',
            token: prevWordToken,
            word: prevWordToken.value,
            message: `Use "a" instead of "an" before words starting with a consonant sound: "an ${token.value}" → "a ${token.value}"`,
            suggestion: 'a',
            line: prevWordToken.line,
            column: prevWordToken.column,
            position: prevWordToken.position
          });
        }
      }

      // Update previous tokens
      if (token.type === TokenType.WORD || token.type === TokenType.CONTRACTION) {
        prevPrevWordToken = prevWordToken;
        prevWordToken = token;
      }
    }

    return {
      errors,
      totalChecks: wordTokens.length,
      issueCount: errors.length,
      errorCount: errors.filter(e => e.severity === 'error').length,
      warningCount: errors.filter(e => e.severity === 'warning').length,
      infoCount: errors.filter(e => e.severity === 'info').length
    };
  }
}

module.exports = { GrammarChecker };
