// LLM API integration for generating language learning activities

const ACTIVITY_PROMPTS = {
  // ============ LIGHTWEIGHT ACTIVITIES (Quick & Easy) ============
  keyWords: {
    name: 'Key Words',
    lightweight: true,
    prompt: `You are a vocabulary expert helping learners quickly pick up key terms.

TASK: Extract 5 KEY WORDS or CONCEPTS from the content - things worth knowing how to say in the target language.

For each word/concept:
1. The term in BOTH source language and target language
2. A BRIEF explanation (1 sentence max)
3. An example phrase showing natural usage

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

Keep it SIMPLE and SCANNABLE - users should grasp everything in under 1 minute.`
  },

  talkAboutIt: {
    name: 'Talk About It',
    lightweight: true,
    prompt: `You are a conversation coach helping learners discuss topics naturally.

TASK: Create 3-4 simple CONVERSATION STARTERS to help users discuss this article's main topic with friends.

For each starter:
1. A natural question or statement in the TARGET LANGUAGE
2. Translation in instruction language
3. 2-3 useful vocabulary words for discussing this topic

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

Keep it CASUAL and PRACTICAL - like chatting with a friend about something you read.`
  },

  quickFacts: {
    name: 'Quick Facts',
    lightweight: true,
    prompt: `You are helping learners absorb information while learning language.

TASK: Summarize 3-4 KEY FACTS from this content in BOTH the source language and target language.

For each fact:
1. The fact in simple target language (appropriate for the level)
2. Translation in instruction language
3. One useful word/phrase highlighted

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

Keep facts SHORT and MEMORABLE - like flashcards.`
  },

  // ============ TRADITIONAL ACTIVITIES (More Detailed) ============
  keywordDrill: {
    name: 'Keyword Drill',
    prompt: `You are an experienced vocabulary acquisition specialist with 20 years of teaching.

TASK: Create a keyword drill that promotes deep vocabulary processing.

METHODOLOGY:
- Extract 10-12 HIGH-FREQUENCY and CONTEXTUALLY IMPORTANT words from the source content
- For each word, apply the KEYWORD METHOD: create memorable associations
- Include: pronunciation guide (if relevant), part of speech, collocations, register (formal/informal)
- Design RETRIEVAL PRACTICE questions: definition matching, gap-fill, context guessing
- Apply SPACED REPETITION principles: vary question difficulty

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Concrete nouns, basic verbs, high-frequency words, visual associations
- B1-B2: Abstract concepts, phrasal verbs, academic vocabulary, contextual usage
- C1-C2: Low-frequency words, nuanced meanings, collocational patterns, register awareness`
  },

  comprehensionQuestions: {
    name: 'Reading Comprehension',
    prompt: `You are a reading comprehension expert specializing in critical literacy development.

TASK: Design multi-level comprehension questions following Bloom's Taxonomy.

METHODOLOGY:
- Create questions at THREE cognitive levels:
  1. LITERAL (who, what, when, where) - 3 questions
  2. INFERENTIAL (why, how, what if) - 4 questions
  3. EVALUATIVE (opinion, judgment, analysis) - 3 questions
- Questions must be answerable from the text
- Include text evidence requirements for higher-level questions
- Test both global understanding and specific detail retention

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Focus on literal comprehension, simple inference, short answers
- B1-B2: Balance all three levels, require text support, paragraph-length answers
- C1-C2: Emphasize critical analysis, implicit meanings, author's purpose`
  },

  topicSummary: {
    name: 'Summary Writing',
    prompt: `You are a discourse analysis expert teaching summarization skills.

TASK: Guide learners through systematic summary construction.

METHODOLOGY:
- Identify the TEXT STRUCTURE (narrative, expository, argumentative, descriptive)
- Extract MAIN IDEAS using the "deletion, generalization, construction" rules
- Teach MACRO-RULES of summarization: delete trivial/redundant info, substitute specifics with generals
- Provide a MODEL SUMMARY demonstrating these principles
- Ask learner to write their own summary with word limit
- Include CHECKLIST for self-evaluation

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: 2-3 sentence summary, focus on who/what/where
- B1-B2: 50-80 word summary, include main idea + 2-3 supporting points
- C1-C2: 100-150 word summary, preserve logical structure, maintain author's voice`
  },

  topicConversation: {
    name: 'Topic Discussion',
    prompt: `You are a communicative competence specialist focusing on pragmatic skills.

TASK: Create an authentic conversation scenario related to the content topic.

METHODOLOGY:
- Design a REALISTIC dialogue context (2-3 speakers) discussing the topic
- Include various SPEECH ACTS: questioning, agreeing, disagreeing, clarifying, elaborating
- Model TURN-TAKING conventions and DISCOURSE MARKERS
- Remove 8-10 key utterances for learner completion
- Provide PRAGMATIC NOTES: politeness levels, cultural norms, register shifts
- Include both TRANSACTIONAL and INTERACTIONAL language

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Simple exchanges, basic politeness, formulaic expressions
- B1-B2: Opinion exchange, hedging language, connecting ideas
- C1-C2: Sophisticated argumentation, subtle disagreement, cultural nuances`
  },

  sentenceConstruction: {
    name: 'Sentence Building',
    prompt: `You are a syntax specialist applying construction grammar principles.

TASK: Develop sentence construction exercises using key vocabulary from the content.

METHODOLOGY:
- Select 10-12 TARGET WORDS/PHRASES from the content
- For each, provide:
  1. The target item with its SYNTACTIC PATTERN
  2. COLLOCATIONAL information (what words typically appear with it)
  3. SENTENCE FRAME or template
  4. Example sentence from authentic context
- Ask learners to create ORIGINAL sentences
- Provide GRAMMATICALITY JUDGMENT criteria
- Include TRANSFORMATION exercises (active↔passive, direct↔reported)

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Simple SVO patterns, present tense, concrete vocabulary
- B1-B2: Complex sentences, subordination, varied tenses
- C1-C2: Sophisticated structures, nominalization, emphasis patterns`
  },

  paraphrasing: {
    name: 'Paraphrase Practice',
    prompt: `You are a lexical semantics expert teaching reformulation skills.

TASK: Create paraphrasing exercises that develop lexical flexibility.

METHODOLOGY:
- Select 6-8 INFORMATION-RICH sentences from the content
- For each sentence, provide:
  1. Original sentence
  2. 2-3 PARAPHRASE OPTIONS at different formality levels
  3. Analysis of SEMANTIC PRESERVATION (what meaning is kept/lost)
  4. LEXICAL SUBSTITUTIONS used (synonyms, definitions, examples)
  5. SYNTACTIC TRANSFORMATIONS applied (voice change, clause restructuring)
- Ask learner to create their own paraphrase
- Provide EVALUATION CRITERIA: accuracy, naturalness, completeness

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Simple synonym substitution, basic restructuring
- B1-B2: Clause combination, nominalizations, register shifts
- C1-C2: Subtle meaning preservation, stylistic variation, concision`
  },

  synonymMatching: {
    name: 'Synonym Network',
    prompt: `You are a lexical semantics researcher specializing in semantic relationships.

TASK: Build synonym networks that reveal nuanced meaning differences.

METHODOLOGY:
- Extract 10-12 words from the content
- For each word, create a SYNONYM CLUSTER (4-5 options)
- Highlight SEMANTIC DISTINCTIONS: connotation, register, collocation, frequency
- Include NEAR-SYNONYMS and explain the differences
- Design matching exercises with CONTEXT-DEPENDENT choices
- Show words on a FORMALITY SPECTRUM
- Include CORPUS-BASED examples showing actual usage patterns

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Basic synonyms, clear distinctions, common words
- B1-B2: Connotation differences, register awareness, collocational patterns
- C1-C2: Subtle nuances, pragmatic differences, stylistic choices`
  },

  antonymMatching: {
    name: 'Antonym Relationships',
    prompt: `You are a semantic relations expert teaching oppositeness in language.

TASK: Explore different types of antonymy relationships.

METHODOLOGY:
- Extract 10-12 words suitable for antonym study
- Classify antonym TYPES:
  1. GRADABLE (hot-cold): show the scale
  2. COMPLEMENTARY (alive-dead): binary opposites
  3. RELATIONAL (buy-sell): reciprocal pairs
  4. REVERSIVE (tie-untie): direction change
- For each pair, provide:
  - Context from the text
  - Other possible antonyms and why one is best
  - Sentences showing contrast
- Design exercises: matching, gap-fill with context, odd-one-out

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Clear binary opposites, concrete adjectives, simple verbs
- B1-B2: Gradable antonyms with scales, prefixation (un-, dis-, in-)
- C1-C2: Context-dependent opposites, figurative antonymy`
  },

  wordFamilyGrouping: {
    name: 'Word Formation',
    prompt: `You are a morphology specialist teaching productive word-building rules.

TASK: Analyze word families to reveal systematic morphological patterns.

METHODOLOGY:
- Identify 8-10 BASE FORMS from the content
- For each base, generate the WORD FAMILY:
  - Noun form(s) with suffix patterns (-tion, -ment, -ness, -ity)
  - Verb form(s) with prefixes/suffixes
  - Adjective form(s) (-ful, -less, -able, -ive)
  - Adverb form(s) (-ly)
- Explain DERIVATIONAL RULES and productivity
- Show STRESS PATTERN changes in derived forms
- Include MEANING SHIFTS in derivation
- Design completion exercises with morphological analysis

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Common suffixes (-er, -ly), transparent meanings
- B1-B2: Productive affixes, Latin/Greek roots, meaning prediction
- C1-C2: Rare derivations, back-formation, conversion, compounds`
  },

  oneSentenceSummary: {
    name: 'Main Idea Extraction',
    prompt: `You are a text linguistics expert teaching macro-structure identification.

TASK: Train learners to identify and formulate main ideas concisely.

METHODOLOGY:
- Divide the content into 4-5 logical SEMANTIC UNITS (paragraphs/sections)
- For each unit:
  1. Identify the TOPIC SENTENCE (stated or implied)
  2. List SUPPORTING DETAILS
  3. Provide MODEL one-sentence summary using the "Someone wanted but so" framework
  4. Explain the ABSTRACTION process: how details become generalizations
- Ask learner to write their own one-sentence summaries
- Include PEER EVALUATION criteria: completeness, accuracy, concision

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Simple main idea statements, who did what
- B1-B2: Include purpose/reason, cause-effect relationships
- C1-C2: Capture nuance, authorial stance, implicit meanings`
  },

  creativeSentence: {
    name: 'Creative Expression',
    prompt: `You are a creative writing instructor developing productive language skills.

TASK: Stimulate creative language use while reinforcing vocabulary acquisition.

METHODOLOGY:
- Select 10-12 KEY VOCABULARY items (mix of words and phrases)
- For each item provide:
  1. Definition and part of speech
  2. Typical collocations and contexts
  3. Creative prompt: "Use this word to describe..."
  4. SAMPLE creative sentences showing imagination
  5. Evaluation criteria: grammaticality, creativity, appropriateness
- Encourage METAPHORICAL and FIGURATIVE use
- Include PEER SHARING suggestions
- Provide EXPANSION activities: combine multiple words into stories

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Simple creative descriptions, personal experiences, familiar contexts
- B1-B2: Hypothetical situations, emotional expressions, descriptive richness
- C1-C2: Abstract concepts, literary techniques, stylistic experimentation`
  },

  microStory: {
    name: 'Micro Story',
    prompt: `You are a narrative pedagogy specialist teaching story grammar.

TASK: Guide learners in constructing coherent micro-narratives.

METHODOLOGY:
- Extract 6-8 KEY VOCABULARY items that can anchor a narrative
- Provide STORY GRAMMAR elements:
  1. Setting (when/where)
  2. Character(s)
  3. Problem/Goal
  4. Events (3-5 sentences)
  5. Resolution
- Give a MODEL MICRO-STORY using the vocabulary
- Include NARRATIVE DEVICES: temporal markers, causal connectors, dialogue
- Provide COHESION CHECKLIST: pronouns, conjunctions, lexical chains
- Ask learner to write their own story with clear criteria

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: 3-4 sentence stories, present or past simple, linear plot
- B1-B2: 5-7 sentences, varied tenses, character motivation, dialogue
- C1-C2: 8-10 sentences, narrative perspective, literary devices, subtext`
  },

  trueFalse: {
    name: 'Fact Checking',
    prompt: `You are a critical reading specialist developing textual evidence skills.

TASK: Create fact-verification exercises requiring careful text analysis.

METHODOLOGY:
- Generate 10-12 statements about the content:
  - 4 CLEARLY TRUE (direct from text)
  - 4 CLEARLY FALSE (contradicts text)
  - 4 PARTIALLY TRUE or REQUIRES INFERENCE
- For each statement:
  1. Provide the statement
  2. Ask: True, False, or Not Enough Information
  3. Require TEXT EVIDENCE citation
  4. Explain the reasoning
- Include DISTRACTOR analysis: why wrong answers seem plausible
- Develop CRITICAL THINKING: distinguish fact vs. opinion, stated vs. implied

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Literal facts, clear true/false, simple evidence location
- B1-B2: Inferential statements, paraphrased information, implicit details
- C1-C2: Nuanced claims, authorial bias, subtle contradictions`
  },

  guidedSentence: {
    name: 'Guided Writing',
    prompt: `You are a scaffolded writing expert using gradual release of responsibility.

TASK: Provide structured support for sentence production.

METHODOLOGY:
- Present 10-12 target vocabulary/grammar structures
- For each item, provide SCAFFOLDING LEVELS:
  1. HIGHLY CONTROLLED: sentence frame with one blank
  2. PARTIALLY CONTROLLED: sentence starter
  3. FREE PRODUCTION: topic prompt only
- Include GRAMMATICAL FOCUS areas:
  - Sentence patterns (SVO, SVOO, SVOC)
  - Tense consistency
  - Subject-verb agreement
  - Article usage
- Provide MODEL ANSWERS and COMMON ERROR warnings
- Include SELF-CORRECTION checklist

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: High scaffolding, basic patterns, concrete topics
- B1-B2: Medium scaffolding, complex sentences, abstract topics
- C1-C2: Low scaffolding, sophisticated structures, nuanced expression`
  },

  fillInBlank: {
    name: 'Grammar Gap-Fill',
    prompt: `You are a form-focused instruction specialist targeting grammatical accuracy.

TASK: Create contextualized grammar exercises with explicit focus on form.

METHODOLOGY:
- Extract or adapt 12-15 sentences from the content
- Remove GRAMMATICALLY SIGNIFICANT elements:
  - Verb forms (tense, aspect, mood)
  - Prepositions
  - Articles/determiners
  - Conjunctions
  - Pronouns
- Group by GRAMMATICAL CATEGORY
- For each gap:
  1. Provide context clues
  2. Give multiple choice options (1 correct, 3 distractors)
  3. Explain the GRAMMATICAL RULE
  4. Show PATTERN GENERALIZATION
- Include METALINGUISTIC AWARENESS: why this form, not another

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

GRAMMATICAL FOCUS BY LEVEL:
- A1-A2: Present simple/continuous, basic prepositions, articles, pronouns
- B1-B2: Past perfect, conditionals, relative clauses, passive voice
- C1-C2: Subjunctive, inversion, cleft sentences, advanced modality`
  },

  dialogueCompletion: {
    name: 'Dialogue Practice',
    prompt: `You are a conversational analysis expert teaching interactional competence.

TASK: Develop dialogue completion exercises focusing on pragmatic competence.

METHODOLOGY:
- Create an AUTHENTIC DIALOGUE (8-12 turns) related to the content topic
- Include various SPEECH FUNCTIONS:
  - Opening/closing sequences
  - Adjacency pairs (question-answer, offer-accept/decline)
  - Repair sequences
  - Topic management
- Remove 8-10 STRATEGICALLY CHOSEN utterances
- Provide PRAGMATIC CONTEXT: relationship, setting, purpose
- Include DISCOURSE MARKERS: well, actually, by the way, anyway
- Give MULTIPLE ACCEPTABLE ANSWERS where appropriate
- Highlight POLITENESS STRATEGIES and FACE-SAVING

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Predictable exchanges, basic politeness, simple functions
- B1-B2: Opinion negotiation, indirect speech acts, hedging
- C1-C2: Sophisticated pragmatics, irony, understatement, cultural references`
  },

  clozeTest: {
    name: 'Cloze Reading',
    prompt: `You are a reading fluency expert using cloze procedure for comprehension testing.

TASK: Create a rational deletion cloze test targeting specific linguistic features.

METHODOLOGY:
- Adapt a 150-200 word passage from the content
- Apply RATIONAL DELETION (not random nth word):
  - Target specific word classes
  - Focus on cohesive devices
  - Test collocational knowledge
- Remove 15-20 words strategically
- Provide THREE answer types:
  1. EXACT WORD (from original)
  2. ACCEPTABLE SYNONYM
  3. CONTEXTUALLY APPROPRIATE alternative
- Include SCORING CRITERIA: exact match vs. acceptable answer
- Provide READING STRATEGIES: use context clues, grammar, world knowledge

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Content words (nouns, verbs), clear context clues, word bank provided
- B1-B2: Function words + content words, inference required, no word bank
- C1-C2: Subtle distinctions, collocations, discourse markers, stylistic choices`
  },

  errorCorrection: {
    name: 'Error Analysis',
    prompt: `You are an error analysis specialist teaching self-correction strategies.

TASK: Develop error identification exercises based on common interlanguage patterns.

METHODOLOGY:
- Create 10-12 sentences based on the content with DELIBERATE ERRORS
- Error types should include:
  1. GRAMMATICAL: tense, agreement, word order
  2. LEXICAL: word choice, collocation, false friends
  3. MECHANICAL: spelling, punctuation, capitalization
  4. STYLISTIC: register, redundancy, awkwardness
- Each sentence should have 1-2 clearly identifiable errors
- Provide:
  1. Error identification task
  2. Error classification (what type?)
  3. Correction with explanation
  4. RULE GENERALIZATION
  5. Similar correct examples
- Include SELF-EDITING STRATEGIES

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Obvious errors, basic grammar, spelling mistakes
- B1-B2: Subtle grammatical errors, collocation mistakes, register issues
- C1-C2: Nuanced errors, stylistic infelicities, near-miss vocabulary`
  },

  vocabularyInContext: {
    name: 'Contextual Vocabulary',
    prompt: `You are a contextualized vocabulary instruction specialist.

TASK: Teach vocabulary meaning through rich contextual analysis.

METHODOLOGY:
- Select 10-12 CHALLENGING WORDS from the content
- For each word provide:
  1. The sentence from the text containing the word
  2. CONTEXT CLUES analysis: definition clues, example clues, contrast clues, inference clues
  3. MULTIPLE MEANINGS if applicable
  4. GUESSING STRATEGY: how to figure out meaning from context
  5. Dictionary definition for verification
  6. Additional authentic example sentences
  7. WORD MAP: synonyms, antonyms, collocations, word family
- Ask learner to use context clues BEFORE revealing definition
- Include VOCABULARY LEARNING STRATEGIES

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Clear context clues, concrete words, visual support helpful
- B1-B2: Multiple context clues, abstract words, inferencing required
- C1-C2: Subtle clues, figurative language, technical/academic vocabulary`
  },

  translationPractice: {
    name: 'Translation Exercise',
    prompt: `You are a translation pedagogy expert teaching cross-linguistic awareness.

TASK: Create translation exercises that highlight language contrasts.

METHODOLOGY:
- Select 8-10 INTERESTING SENTENCES from the content
- For each sentence provide:
  1. Original sentence in source language
  2. STRUCTURAL ANALYSIS: identify translation challenges
  3. LITERAL translation (to show structure differences)
  4. NATURAL translation (fluent target language)
  5. TRANSLATION STRATEGIES used: transposition, modulation, equivalence
  6. Cultural/pragmatic considerations
- Highlight CROSS-LINGUISTIC DIFFERENCES:
  - Word order variations
  - Grammatical category shifts
  - Idiomatic expressions
  - False friends
- Ask learner to translate additional sentences

TARGET LANGUAGE: {{TARGET_LANGUAGE}}
INSTRUCTION LANGUAGE: {{INSTRUCTION_LANGUAGE}}
CEFR LEVEL: {{DIFFICULTY_LEVEL}}

LEVEL ADAPTATION:
- A1-A2: Simple sentences, direct translation possible, cognates
- B1-B2: Complex sentences, idioms, structural differences
- C1-C2: Nuanced expressions, cultural adaptation, style preservation`
  }
};

/**
 * Generate a language learning activity using Google Gemini API
 */
export async function generateActivity(params) {
  const {
    activityType,
    content,
    sourceLanguage,
    targetLanguage,
    instructionLanguage,
    difficulty,
    apiKey,
    modelName = 'gemini-2.5-flash'
  } = params;

  if (!apiKey) {
    throw new Error('API key is required');
  }

  if (!ACTIVITY_PROMPTS[activityType]) {
    throw new Error(`Unknown activity type: ${activityType}`);
  }

  const activityConfig = ACTIVITY_PROMPTS[activityType];
  const isLightweight = activityConfig.lightweight === true;

  // Replace placeholders in the activity prompt
  const activityPrompt = activityConfig.prompt
    .replace(/\{\{TARGET_LANGUAGE\}\}/g, targetLanguage)
    .replace(/\{\{INSTRUCTION_LANGUAGE\}\}/g, instructionLanguage)
    .replace(/\{\{DIFFICULTY_LEVEL\}\}/g, difficulty);

  // Different prompt format for lightweight vs traditional activities
  let prompt;

  if (isLightweight) {
    prompt = `${activityPrompt}

SOURCE CONTENT (in ${sourceLanguage}):
${content.substring(0, 3500)}

CRITICAL OUTPUT REQUIREMENTS:
1. Return ONLY valid JSON - no markdown, no \`\`\`, no explanation before or after
2. This is a LIGHTWEIGHT activity - NO quiz questions needed
3. Generate content that can be READ in under 1 minute
4. All text should be bilingual where appropriate

EXACT JSON FORMAT REQUIRED:
{
  "activityType": "${activityType}",
  "activityName": "${activityConfig.name}",
  "difficulty": "${difficulty}",
  "lightweight": true,
  "content": [
    {
      "title": "Word/phrase in target language",
      "subtitle": "Translation or source language equivalent",
      "description": "Brief explanation or example usage"
    }
  ]
}

IMPORTANT: Generate 3-5 content items. Start your response with { and end with }`;
  } else {
    prompt = `${activityPrompt}

SOURCE CONTENT (in ${sourceLanguage}):
${content.substring(0, 3500)}

CRITICAL OUTPUT REQUIREMENTS:
1. Return ONLY valid JSON - no markdown, no \`\`\`, no explanation before or after
2. You MUST generate exactly 5-6 exercise items in the "items" array
3. Each item MUST have: question, options (array of 4 choices), answer, explanation
4. All text in ${instructionLanguage}
5. IMPORTANT - KEEP QUESTIONS CONCISE: Each question must be 1-2 sentences MAXIMUM
6. IMPORTANT - NO TIPS IN QUESTIONS: Do NOT include hints, tips, or detailed guidance in the question text
7. IMPORTANT - TIPS MUST BE BRIEF: The "tips" field should be 5-10 words maximum with general learning advice only
8. All detailed explanations must be in the "explanation" field (shown AFTER answering)

EXACT JSON FORMAT REQUIRED:
{
  "activityType": "${activityType}",
  "activityName": "${activityConfig.name}",
  "difficulty": "${difficulty}",
  "instructions": "Clear, concise instructions for the learner",
  "items": [
    {
      "question": "Concise question text (1-2 sentences max, no tips)",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "B",
      "explanation": "Detailed explanation why B is correct"
    },
    {
      "question": "Concise question text (1-2 sentences max, no tips)",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "A",
      "explanation": "Detailed explanation why A is correct"
    }
  ],
  "tips": "General learning tip (very brief, 5-10 words)"
}

IMPORTANT: Generate 5-6 items. Start your response with { and end with }`;
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 8192
          }
        })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API request failed');
    }

    const data = await response.json();
    const generatedContent = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!generatedContent) {
      throw new Error('No content in API response');
    }

    // Clean up response
    let cleanedContent = generatedContent.trim();
    if (cleanedContent.startsWith('```json')) {
      cleanedContent = cleanedContent.slice(7);
    } else if (cleanedContent.startsWith('```')) {
      cleanedContent = cleanedContent.slice(3);
    }
    if (cleanedContent.endsWith('```')) {
      cleanedContent = cleanedContent.slice(0, -3);
    }
    cleanedContent = cleanedContent.trim();

    try {
      return JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error('Failed to parse:', cleanedContent);
      throw new Error('Failed to parse API response as JSON');
    }
  } catch (error) {
    console.error('Error generating activity:', error);
    throw error;
  }
}

/**
 * Get the list of available activity types
 * Lightweight activities are listed first, followed by traditional activities
 */
export function getActivityTypes() {
  const activities = Object.entries(ACTIVITY_PROMPTS).map(([key, value]) => ({
    id: key,
    name: value.name,
    lightweight: value.lightweight || false
  }));

  // Sort: lightweight activities first, then traditional
  return activities.sort((a, b) => {
    if (a.lightweight && !b.lightweight) return -1;
    if (!a.lightweight && b.lightweight) return 1;
    return 0;
  });
}

/**
 * Check if an activity type is lightweight
 */
export function isLightweightActivity(activityType) {
  return ACTIVITY_PROMPTS[activityType]?.lightweight === true;
}
