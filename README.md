# Lingoo Bingoo - Chrome Extension

Convert any webpage into AI-generated, personalized language-learning activities (A1–C2).

## Features

- **One-Click Webpage Extraction**: Extract text content from any webpage with a single click
- **Automatic Language Detection**: Automatically detects the source language of the content
- **Multi-Language Support**: Supports 13+ languages including English, Spanish, French, German, Chinese, Japanese, and more
- **14 Learning Activities**: Generate diverse exercises including:
  - Keyword Drill
  - Paraphrasing
  - Synonym/Antonym Matching
  - Word Family Grouping
  - One-Sentence Summary
  - Creative Sentence Formation
  - Micro Story Writing
  - True or False Quiz
  - Guided Sentence Construction
  - Fill-in-the-Blank (Grammar)
  - Dialogue Completion
  - Cloze Test
  - Error Identification & Correction
- **Difficulty Levels**: A1 to C2 (CEFR scale)
- **Bilingual UI**: Switch between English and Chinese interface
- **Local Storage**: Save articles and settings locally

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the extension directory

## Setup

1. Click the Lingoo Bingoo icon in your Chrome toolbar to open the side panel
2. Click the settings icon (gear) in the top right
3. Enter your Google AI API key (get one at https://aistudio.google.com/app/apikey)
4. Click "Save Settings"

## Usage

1. Navigate to any webpage with text content
2. Open the Lingoo Bingoo side panel
3. Click "Use Current Page" to extract the content
4. Select your target language (language for exercises)
5. Select your instruction language (language for explanations)
6. Choose your difficulty level (A1-C2)
7. Click any activity button to generate an exercise
8. Complete the exercise and check your answers

## Project Structure

```
lingo-bingo/
├── manifest.json           # Extension configuration
├── background.js           # Service worker
├── content-script.js       # Page content extractor
├── sidepanel/
│   ├── index.html         # Side panel UI
│   ├── main.js            # Main application logic
│   └── styles.css         # Styles
├── api/
│   └── llm.js             # Google Gemini API integration
├── utils/
│   └── languageDetection.js # Language detection utility
├── storage/
│   └── storage.js         # Chrome storage management
├── i18n/
│   ├── en.json            # English translations
│   └── zh.json            # Chinese translations
└── icons/                 # Extension icons
```

## Requirements

- Chrome browser (version 114 or later for side panel support)
- Google AI API key (for exercise generation)

## API Usage

This extension uses Google's Gemini 1.5 Flash model for generating exercises. API costs apply based on your Google AI account (generous free tier available).

## Privacy

- All extracted content is processed locally or sent directly to Google AI
- No data is sent to third-party servers
- Settings and saved articles are stored locally in Chrome storage

## Development

To modify the extension:

1. Edit the source files
2. Reload the extension in `chrome://extensions/`
3. Test your changes

## License

MIT License

## Contributing

Contributions are welcome! Please feel free to submit pull requests.
