// Language detection utility using character frequency analysis
// This is a basic implementation that can be enhanced with CLD3 or API-based detection

const LANGUAGE_PATTERNS = {
  // Chinese - check for Chinese characters
  zh: {
    pattern: /[\u4e00-\u9fff\u3400-\u4dbf]/g,
    minRatio: 0.1,
    name: 'Chinese',
    nativeName: '中文'
  },
  // Japanese - check for Hiragana, Katakana, and Kanji
  ja: {
    pattern: /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff]/g,
    hasKana: /[\u3040-\u309f\u30a0-\u30ff]/g,
    minRatio: 0.1,
    name: 'Japanese',
    nativeName: '日本語'
  },
  // Korean - check for Hangul
  ko: {
    pattern: /[\uac00-\ud7af\u1100-\u11ff]/g,
    minRatio: 0.1,
    name: 'Korean',
    nativeName: '한국어'
  },
  // Arabic - check for Arabic characters
  ar: {
    pattern: /[\u0600-\u06ff\u0750-\u077f]/g,
    minRatio: 0.1,
    name: 'Arabic',
    nativeName: 'العربية'
  },
  // Russian/Cyrillic
  ru: {
    pattern: /[\u0400-\u04ff]/g,
    minRatio: 0.1,
    name: 'Russian',
    nativeName: 'Русский'
  },
  // Thai
  th: {
    pattern: /[\u0e00-\u0e7f]/g,
    minRatio: 0.1,
    name: 'Thai',
    nativeName: 'ไทย'
  },
  // Vietnamese - Latin with specific diacritics
  vi: {
    pattern: /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/gi,
    minRatio: 0.02,
    name: 'Vietnamese',
    nativeName: 'Tiếng Việt'
  }
};

// Common words for Latin-based languages
const COMMON_WORDS = {
  en: ['the', 'a', 'is', 'are', 'was', 'were', 'have', 'has', 'had', 'be', 'been', 'being', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'that', 'this', 'it'],
  es: ['el', 'la', 'los', 'las', 'un', 'una', 'es', 'son', 'está', 'están', 'y', 'o', 'pero', 'en', 'de', 'que', 'por', 'para', 'con', 'como'],
  fr: ['le', 'la', 'les', 'un', 'une', 'est', 'sont', 'et', 'ou', 'mais', 'dans', 'sur', 'de', 'du', 'des', 'que', 'pour', 'avec', 'ce', 'cette'],
  de: ['der', 'die', 'das', 'ein', 'eine', 'ist', 'sind', 'und', 'oder', 'aber', 'in', 'auf', 'an', 'zu', 'für', 'von', 'mit', 'dass', 'nicht', 'auch'],
  pt: ['o', 'a', 'os', 'as', 'um', 'uma', 'é', 'são', 'e', 'ou', 'mas', 'em', 'no', 'na', 'de', 'do', 'da', 'que', 'para', 'com'],
  it: ['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'è', 'sono', 'e', 'o', 'ma', 'in', 'su', 'di', 'del', 'della', 'che', 'per', 'con']
};

/**
 * Detect the language of a given text
 * @param {string} text - The text to analyze
 * @returns {Object} - { language: string, confidence: number, name: string }
 */
export function detectLanguage(text) {
  if (!text || typeof text !== 'string') {
    return { language: 'unknown', confidence: 0, name: 'Unknown' };
  }

  const cleanText = text.trim();
  if (cleanText.length < 10) {
    return { language: 'unknown', confidence: 0, name: 'Unknown' };
  }

  // First check for non-Latin scripts
  for (const [langCode, config] of Object.entries(LANGUAGE_PATTERNS)) {
    const matches = cleanText.match(config.pattern);
    if (matches) {
      const ratio = matches.length / cleanText.length;
      if (ratio >= config.minRatio) {
        // Special case for Japanese vs Chinese
        if (langCode === 'zh' && config.hasKana) {
          const kanaMatches = cleanText.match(LANGUAGE_PATTERNS.ja.hasKana);
          if (kanaMatches && kanaMatches.length > 0) {
            continue; // Skip Chinese, it's likely Japanese
          }
        }
        return {
          language: langCode,
          confidence: Math.min(ratio * 2, 0.95),
          name: config.name,
          nativeName: config.nativeName
        };
      }
    }
  }

  // Check for Latin-based languages using common words
  const words = cleanText.toLowerCase().match(/\b[a-zA-ZÀ-ÿ]+\b/g) || [];
  if (words.length < 5) {
    return { language: 'en', confidence: 0.5, name: 'English', nativeName: 'English' };
  }

  const scores = {};
  for (const [langCode, commonWords] of Object.entries(COMMON_WORDS)) {
    let matchCount = 0;
    for (const word of words) {
      if (commonWords.includes(word)) {
        matchCount++;
      }
    }
    scores[langCode] = matchCount / words.length;
  }

  // Find the language with highest score
  let maxScore = 0;
  let detectedLang = 'en';
  for (const [langCode, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      detectedLang = langCode;
    }
  }

  const languageNames = {
    en: { name: 'English', nativeName: 'English' },
    es: { name: 'Spanish', nativeName: 'Español' },
    fr: { name: 'French', nativeName: 'Français' },
    de: { name: 'German', nativeName: 'Deutsch' },
    pt: { name: 'Portuguese', nativeName: 'Português' },
    it: { name: 'Italian', nativeName: 'Italiano' }
  };

  return {
    language: detectedLang,
    confidence: Math.min(maxScore * 3, 0.95),
    name: languageNames[detectedLang]?.name || 'English',
    nativeName: languageNames[detectedLang]?.nativeName || 'English'
  };
}

/**
 * Get a list of all supported languages
 * @returns {Array} - Array of language objects
 */
export function getSupportedLanguages() {
  return [
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'es', name: 'Spanish', nativeName: 'Español' },
    { code: 'fr', name: 'French', nativeName: 'Français' },
    { code: 'de', name: 'German', nativeName: 'Deutsch' },
    { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
    { code: 'it', name: 'Italian', nativeName: 'Italiano' },
    { code: 'zh', name: 'Chinese', nativeName: '中文' },
    { code: 'ja', name: 'Japanese', nativeName: '日本語' },
    { code: 'ko', name: 'Korean', nativeName: '한국어' },
    { code: 'ru', name: 'Russian', nativeName: 'Русский' },
    { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
    { code: 'th', name: 'Thai', nativeName: 'ไทย' },
    { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt' }
  ];
}
