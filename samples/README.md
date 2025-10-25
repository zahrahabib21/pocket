# Pocket Classroom

A modern, offline-first learning application for creating and studying educational capsules.

## Features

- 📚 **Library View** - Manage all your learning capsules
- ✏️ **Author Mode** - Create capsules with notes, flashcards, and quizzes
- 🎓 **Learn Mode** - Study in three different modes: Notes, Flashcards, and Quiz
- 💾 **Offline Storage** - All data stored locally in your browser
- 📤 **Export/Import** - Share capsules via JSON files
- 🎨 **Dark/Light Theme** - Toggle between themes
- 📱 **Responsive Design** - Works on desktop and mobile
- ⌨️ **Keyboard Shortcuts** - Efficient navigation with keyboard

## Tech Stack

- **HTML5** - Semantic structure
- **CSS3** - Modern styling with CSS variables and animations
- **Bootstrap Icons** - Beautiful icon set
- **Vanilla JavaScript** - No frameworks, pure JS
- **LocalStorage** - Client-side data persistence

## Quick Start

1. Clone or download this project
2. Open `index.html` in your web browser
3. Start creating learning capsules!

## Keyboard Shortcuts

### Flashcards Mode
- **Space** - Flip card
- **Arrow Right** - Next card
- **K** - Mark as Known
- **U** - Mark as Unknown

### Global
- **[** - Previous mode (Notes ← Flashcards ← Quiz)
- **]** - Next mode (Notes → Flashcards → Quiz)

## Data Structure

Capsules are stored with this schema:

```json
{
  "schema": "pocket-classroom/v1",
  "id": "unique-id",
  "createdAt": "ISO-date",
  "updatedAt": "ISO-date",
  "meta": {
    "title": "Capsule Title",
    "subject": "Subject",
    "level": "beginner|intermediate|advanced",
    "description": "Brief description"
  },
  "notes": ["Note 1", "Note 2", ...],
  "flashcards": [
    {"front": "Question", "back": "Answer"},
    ...
  ],
  "quiz": [
    {
      "question": "Question text",
      "options": ["", "", "", ""],
      "correctAnswer": 0,
      "explanation": "Optional explanation"
    }
  ]
}