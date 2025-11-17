// LLM API integration for generating language learning activities

const ACTIVITY_PROMPTS = {
  keywordDrill: {
    name: 'Keyword Drill',
    prompt: `Create a keyword drill exercise based on the provided content.
Extract 5-8 important keywords or phrases from the text.
For each keyword:
1. Provide the word/phrase
2. Give a definition in the target language
3. Create an example sentence using the word
4. Provide a hint for remembering the word

Adjust complexity based on the difficulty level.`
  },

  paraphrasing: {
    name: 'Paraphrasing',
    prompt: `Create a paraphrasing exercise based on the provided content.
Select 3-5 sentences from the text.
For each sentence:
1. Show the original sentence
2. Provide 2-3 alternative ways to express the same meaning
3. Highlight the key differences in structure or vocabulary

Adjust complexity based on the difficulty level.`
  },

  synonymMatching: {
    name: 'Synonym Matching',
    prompt: `Create a synonym matching exercise based on the provided content.
Extract 8-10 words from the text.
For each word:
1. Provide the word
2. List 3-4 possible synonyms (one correct, others as distractors)
3. Mark the best synonym
4. Explain why it's the best match

Adjust vocabulary complexity based on the difficulty level.`
  },

  antonymMatching: {
    name: 'Antonym Matching',
    prompt: `Create an antonym matching exercise based on the provided content.
Extract 8-10 words from the text that have clear antonyms.
For each word:
1. Provide the word
2. List 3-4 possible antonyms (one correct, others as distractors)
3. Mark the correct antonym
4. Provide context from the text

Adjust vocabulary complexity based on the difficulty level.`
  },

  wordFamilyGrouping: {
    name: 'Word Family Grouping',
    prompt: `Create a word family grouping exercise based on the provided content.
Identify 4-5 root words from the text.
For each root word:
1. Provide the root word
2. List related word forms (noun, verb, adjective, adverb)
3. Show how each form is used in context
4. Explain the patterns of word formation

Adjust complexity based on the difficulty level.`
  },

  oneSentenceSummary: {
    name: 'One-Sentence Summary',
    prompt: `Create a one-sentence summary exercise based on the provided content.
Break the text into 3-4 key paragraphs or sections.
For each section:
1. Present the section
2. Ask the learner to summarize it in one sentence
3. Provide a model summary
4. List key elements that should be included

Adjust language complexity based on the difficulty level.`
  },

  creativeSentence: {
    name: 'Creative Sentence Formation',
    prompt: `Create a creative sentence formation exercise based on the provided content.
Extract 5-7 key vocabulary items from the text.
For each item:
1. Provide the word/phrase
2. Give context from the original text
3. Ask learner to create a new, original sentence
4. Provide example creative sentences
5. Give criteria for good sentences

Adjust creativity requirements based on the difficulty level.`
  },

  microStory: {
    name: 'Micro Story Writing',
    prompt: `Create a micro story writing exercise based on the provided content.
1. Extract 5-7 key vocabulary words from the text
2. Identify the main theme or topic
3. Ask learner to write a 3-5 sentence story using these words
4. Provide a model micro story
5. List evaluation criteria

The story should relate to the original content's theme.
Adjust length and complexity based on the difficulty level.`
  },

  trueFalse: {
    name: 'True or False Quiz',
    prompt: `Create a true or false quiz based on the provided content.
Generate 8-10 statements about the text.
For each statement:
1. Present the statement
2. Mark it as True or False
3. Explain why with reference to the text
4. Quote the relevant part of the text

Mix obvious and subtle statements based on the difficulty level.`
  },

  guidedSentence: {
    name: 'Guided Sentence Construction',
    prompt: `Create a guided sentence construction exercise based on the provided content.
Provide 5-6 sentence frameworks.
For each framework:
1. Give a sentence template with blanks
2. Provide word choices or hints
3. Show the complete correct sentence
4. Explain the grammar pattern used

Adjust grammar complexity based on the difficulty level.`
  },

  fillInBlank: {
    name: 'Fill-in-the-Blank (Grammar)',
    prompt: `Create a fill-in-the-blank grammar exercise based on the provided content.
Select 6-8 sentences from the text.
For each sentence:
1. Remove a grammatically important word (verb, preposition, article, etc.)
2. Provide options if needed
3. Give the correct answer
4. Explain the grammar rule

Focus on grammar patterns appropriate for the difficulty level.`
  },

  dialogueCompletion: {
    name: 'Dialogue Completion',
    prompt: `Create a dialogue completion exercise based on the provided content.
Transform key information from the text into a dialogue format.
Create a 6-8 turn dialogue where:
1. Some turns are complete
2. Some turns have blanks to fill
3. Context clues are provided
4. Answers and explanations are given

Adjust formality and complexity based on the difficulty level.`
  },

  clozeTest: {
    name: 'Cloze Test',
    prompt: `Create a cloze test based on the provided content.
Take a paragraph from the text and:
1. Remove every 5th-7th word systematically
2. Provide a word bank with extra distractors
3. Give the complete answer key
4. Explain challenging choices

Adjust the gap frequency and word bank size based on the difficulty level.`
  },

  errorCorrection: {
    name: 'Error Identification & Correction',
    prompt: `Create an error identification and correction exercise based on the provided content.
Take 5-7 sentences from the text and introduce deliberate errors.
For each sentence:
1. Show the sentence with one error (grammar, spelling, word choice)
2. Ask learner to identify and correct the error
3. Provide the correct version
4. Explain why it's wrong and how to fix it

Adjust error subtlety based on the difficulty level.`
  }
};

/**
 * Generate a language learning activity using Google Gemini API
 * @param {Object} params - The parameters for generation
 * @param {string} params.activityType - The type of activity to generate
 * @param {string} params.content - The source content
 * @param {string} params.sourceLanguage - The source language code
 * @param {string} params.targetLanguage - The target language code
 * @param {string} params.instructionLanguage - The instruction language code
 * @param {string} params.difficulty - The difficulty level (A1-C2)
 * @param {string} params.apiKey - The Google AI API key
 * @param {string} params.modelName - The Gemini model name (optional)
 * @returns {Promise<Object>} - The generated exercise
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

  const prompt = `You are an expert language learning exercise generator.
Your task is to create engaging and educational language learning exercises.

Important guidelines:
- Generate exercises in the TARGET LANGUAGE: ${targetLanguage}
- Provide all instructions and explanations in the INSTRUCTION LANGUAGE: ${instructionLanguage}
- Adapt content complexity to DIFFICULTY LEVEL: ${difficulty}
- Base exercises on the provided source content
- Ensure exercises are practical and pedagogically sound
- Format output as valid JSON only, no markdown code blocks

Difficulty level guidelines:
- A1: Basic vocabulary, simple present tense, common phrases
- A2: Elementary vocabulary, past and future tenses, simple sentences
- B1: Intermediate vocabulary, all tenses, compound sentences
- B2: Upper intermediate, idioms, complex sentences, nuanced meanings
- C1: Advanced vocabulary, sophisticated grammar, abstract concepts
- C2: Native-level complexity, rare words, subtle distinctions

${activityConfig.prompt}

SOURCE LANGUAGE: ${sourceLanguage}
TARGET LANGUAGE: ${targetLanguage}
INSTRUCTION LANGUAGE: ${instructionLanguage}
DIFFICULTY LEVEL: ${difficulty}

SOURCE CONTENT:
${content.substring(0, 3000)} ${content.length > 3000 ? '...' : ''}

Generate the exercise in this exact JSON format (return ONLY valid JSON, no markdown):
{
  "activityType": "${activityType}",
  "activityName": "${activityConfig.name}",
  "difficulty": "${difficulty}",
  "instructions": "Clear instructions for the learner in ${instructionLanguage}",
  "items": [
    {
      "question": "The exercise item or prompt",
      "options": ["Option A", "Option B", "Option C"],
      "answer": "The correct answer",
      "explanation": "Explanation in ${instructionLanguage}"
    }
  ],
  "tips": "General tips for the exercise in ${instructionLanguage}"
}`;

  try {
    // Using Google Gemini API - v1 endpoint with user-selected model
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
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
            maxOutputTokens: 2048,
            responseMimeType: 'application/json'
          }
        })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API request failed');
    }

    const data = await response.json();

    // Extract text from Gemini response
    const generatedContent = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!generatedContent) {
      throw new Error('No content in API response');
    }

    // Clean up response (remove markdown code blocks if present)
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
 * @returns {Array} - Array of activity type objects
 */
export function getActivityTypes() {
  return Object.entries(ACTIVITY_PROMPTS).map(([key, value]) => ({
    id: key,
    name: value.name
  }));
}
