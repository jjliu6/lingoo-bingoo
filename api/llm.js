// LLM API integration for generating language learning activities

const ACTIVITY_PROMPTS = {
  keywordDrill: {
    name: 'Keyword Drill',
    prompt: `You are a language-learning assistant.
Generate a keyword drill exercise based on the content below.

- Extract 10–15 important vocabulary words from the content.
- Present the vocabulary in {{TARGET_LANGUAGE}}.
- Provide simple explanations in {{INSTRUCTION_LANGUAGE}}.
- Include short quizzes such as multiple-choice or "match the meaning".
- Adjust difficulty according to {{DIFFICULTY_LEVEL}} (A1–C2).
- Output format must be clean, structured, and suitable for UI display.`
  },

  paraphrasing: {
    name: 'Paraphrase Practice',
    prompt: `You are a paraphrasing tutor.

- Select 5–8 sentences from the content.
- Rewrite them in {{TARGET_LANGUAGE}} using alternative structures and vocabulary.
- Provide explanations and hints in {{INSTRUCTION_LANGUAGE}}.
- Ensure paraphrases respect {{DIFFICULTY_LEVEL}}.
- Ask learners to rewrite the sentence themselves.`
  },

  synonymMatching: {
    name: 'Synonym Matching',
    prompt: `You are a vocabulary trainer.

- Extract 8–12 words from the content.
- Provide synonyms in {{TARGET_LANGUAGE}}.
- Provide instructions in {{INSTRUCTION_LANGUAGE}}.
- Present a matching exercise plus answer key.
- Difficulty follows {{DIFFICULTY_LEVEL}}.`
  },

  antonymMatching: {
    name: 'Antonym Matching',
    prompt: `You are a vocabulary trainer.

- Extract 8–12 words suitable for antonym training.
- Provide antonyms in {{TARGET_LANGUAGE}}.
- Give instructions in {{INSTRUCTION_LANGUAGE}}.
- Include answer key.
- Difficulty follows {{DIFFICULTY_LEVEL}}.`
  },

  wordFamilyGrouping: {
    name: 'Word Family Activity',
    prompt: `You are a morphology tutor.

- Pick 6–10 root words from the content.
- Generate related word forms (noun, verb, adjective, adverb) in {{TARGET_LANGUAGE}}.
- Provide explanations in {{INSTRUCTION_LANGUAGE}}.
- Ask learners to complete missing forms.
- Adjust complexity based on {{DIFFICULTY_LEVEL}}.`
  },

  oneSentenceSummary: {
    name: 'One-Sentence Summary',
    prompt: `You are a summarization tutor.

- Select 3–5 paragraphs from the content.
- Summarize each into one sentence in {{TARGET_LANGUAGE}}.
- Provide short explanation or reasoning in {{INSTRUCTION_LANGUAGE}}.
- Ask the learner to write their own version.
- Adjust language complexity based on {{DIFFICULTY_LEVEL}}.`
  },

  creativeSentence: {
    name: 'Creative Sentence Formation',
    prompt: `You are a writing tutor.

- Select 8–12 key vocabulary words from the content.
- Ask the learner to create original sentences in {{TARGET_LANGUAGE}}.
- Provide sample answers and tips in {{INSTRUCTION_LANGUAGE}}.
- Scale grammar complexity using {{DIFFICULTY_LEVEL}}.`
  },

  microStory: {
    name: 'Micro Story Writing',
    prompt: `You are a storytelling coach.

- Choose 5–8 important vocabulary items from the content.
- Ask the learner to write a 3–5 sentence story in {{TARGET_LANGUAGE}}.
- Provide a sample story and feedback guidelines in {{INSTRUCTION_LANGUAGE}}.
- Adjust complexity based on {{DIFFICULTY_LEVEL}}.`
  },

  trueFalse: {
    name: 'True/False Quiz',
    prompt: `You are a comprehension trainer.

- Create 8–12 True/False questions in {{TARGET_LANGUAGE}}.
- Provide explanations and the correct answers in {{INSTRUCTION_LANGUAGE}}.
- Questions must reflect actual facts in the content.
- Adjust difficulty based on {{DIFFICULTY_LEVEL}}.`
  },

  guidedSentence: {
    name: 'Make a Sentence (Guided)',
    prompt: `You are a grammar coach.

- Provide 10 vocabulary items (in {{TARGET_LANGUAGE}}).
- Ask learner to build sentences.
- Give hints and structure templates in {{INSTRUCTION_LANGUAGE}}.
- Include sample answers.
- Scale grammar complexity using {{DIFFICULTY_LEVEL}}.`
  },

  fillInBlank: {
    name: 'Fill-in-the-Blank (Grammar)',
    prompt: `You are a grammar tutor.

- Create 10 fill-in-the-blank sentences in {{TARGET_LANGUAGE}}.
- Focus areas vary by difficulty:
  A1–A2 → basic verbs, articles
  B1–B2 → tenses, prepositions
  C1–C2 → complex constructions
- Provide explanations in {{INSTRUCTION_LANGUAGE}}.
- Current level: {{DIFFICULTY_LEVEL}}.`
  },

  dialogueCompletion: {
    name: 'Dialogue Completion',
    prompt: `You are a conversation coach.

- Generate a short dialogue in {{TARGET_LANGUAGE}}.
- Remove 6–10 key parts (words or lines).
- Ask learner to fill them in.
- Provide answer key and notes in {{INSTRUCTION_LANGUAGE}}.
- Adjust formality and complexity based on {{DIFFICULTY_LEVEL}}.`
  },

  clozeTest: {
    name: 'Cloze Test',
    prompt: `You are a reading trainer.

- Create a short paragraph in {{TARGET_LANGUAGE}} based on the content.
- Remove 10–15 words systematically.
- Give answer key and logic in {{INSTRUCTION_LANGUAGE}}.
- Difficulty: vocabulary sophistication + gap difficulty based on {{DIFFICULTY_LEVEL}}.`
  },

  errorCorrection: {
    name: 'Error Identification & Correction',
    prompt: `You are a writing accuracy tutor.

- Create 8–12 sentences in {{TARGET_LANGUAGE}} based on the content.
- Insert 1–2 errors per sentence (grammar, word choice).
- Ask learner to correct them.
- Provide correct versions + explanations in {{INSTRUCTION_LANGUAGE}}.
- Adjust error subtlety based on {{DIFFICULTY_LEVEL}}.`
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

  // Replace placeholders in the activity prompt
  const activityPrompt = activityConfig.prompt
    .replace(/\{\{TARGET_LANGUAGE\}\}/g, targetLanguage)
    .replace(/\{\{INSTRUCTION_LANGUAGE\}\}/g, instructionLanguage)
    .replace(/\{\{DIFFICULTY_LEVEL\}\}/g, difficulty);

  const prompt = `${activityPrompt}

SOURCE CONTENT:
${content.substring(0, 4000)}

IMPORTANT: Generate the exercise in this exact JSON format (return ONLY valid JSON, no markdown code blocks):
{
  "activityType": "${activityType}",
  "activityName": "${activityConfig.name}",
  "difficulty": "${difficulty}",
  "instructions": "Clear instructions for the learner in ${instructionLanguage}",
  "items": [
    {
      "question": "The exercise item or prompt",
      "options": ["Option A", "Option B", "Option C", "Option D"],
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
            maxOutputTokens: 4096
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
