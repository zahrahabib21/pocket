// Constants for localStorage keys
const STORAGE_KEYS = {
    CAPSULES_INDEX: 'pc_capsules_index',
    CAPSULE_PREFIX: 'pc_capsule_',
    PROGRESS_PREFIX: 'pc_progress_',
    SETTINGS: 'pc_settings'
};

// Helper functions
function getCapsuleKey(id) {
    return `${STORAGE_KEYS.CAPSULE_PREFIX}${id}`;
}

function getProgressKey(id) {
    return `${STORAGE_KEYS.PROGRESS_PREFIX}${id}`;
}

// Initialize with no selected level
let selectedLevel = null;
let capsules = JSON.parse(localStorage.getItem(STORAGE_KEYS.CAPSULES_INDEX)) || [];
let activeCapsule = null;

// Learn Mode Variables
let currentMode = 'flashcards';
let currentFlashcardIndex = 0;
let knownFlashcards = new Set();
let isFlipped = false;

// Notes Mode Variables
let currentNoteIndex = 0;
let knownNotes = new Set();
let filteredNotes = [];

// Quiz Variables
let currentQuizIndex = 0;
let quizScore = 0;
let selectedOption = null;
let quizStarted = false;

// Quiz Progress System
let quizProgress = {};

// Load progress from localStorage
capsules.forEach(capsule => {
    const progressKey = getProgressKey(capsule.id);
    const progress = JSON.parse(localStorage.getItem(progressKey));
    if (progress) {
        quizProgress[capsule.id] = progress;
    }
});

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    refreshLibrary();
    clearForm();
    setupLearnModeEventListeners();
    
    // Load theme preference
    const savedTheme = localStorage.getItem('theme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.remove('light');
        document.body.classList.add('dark');
        document.getElementById('themeToggle').querySelector('i').className = 'bi bi-sun';
        document.documentElement.setAttribute('data-theme', 'dark');
    }
}

function setupEventListeners() {
    // Navigation tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const targetSection = this.getAttribute('data-tab');
            showSection(targetSection);
        });
    });

    // Level Selection
    document.querySelectorAll('.level-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.level-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            this.classList.add('selected');
            selectedLevel = this.getAttribute('data-level');
        });
    });

    // Add Flashcard
    document.getElementById('addFlashcardBtn').addEventListener('click', function() {
        const container = document.getElementById('flashcardsContainer');
        const newRow = document.createElement('div');
        newRow.className = 'flashcard-row';
        newRow.innerHTML = `
            <input type="text" class="flashcard-input front-input" placeholder="Front (question or term)">
            <input type="text" class="flashcard-input back-input" placeholder="Back (answer or definition)">
            <button class="remove-flashcard">
                X
            </button>
        `;
        container.appendChild(newRow);

        // Add event listener to new remove button
        newRow.querySelector('.remove-flashcard').addEventListener('click', function() {
            newRow.remove();
        });
    });

    // Add Quiz Question
    document.getElementById('addQuestionBtn').addEventListener('click', function() {
        const container = document.getElementById('quizContainer');
        const newQuestion = document.createElement('div');
        newQuestion.className = 'quiz-question';
        newQuestion.innerHTML = `
            <input type="text" class="question-input" placeholder="Type your question...">
            
            <div class="options-grid">
                <div class="option-group">
                    <div class="option-label">A.</div>
                    <input type="text" class="option-input" placeholder="Enter option A">
                </div>
                <div class="option-group">
                    <div class="option-label">B.</div>
                    <input type="text" class="option-input" placeholder="Enter option B">
                </div>
                <div class="option-group">
                    <div class="option-label">C.</div>
                    <input type="text" class="option-input" placeholder="Enter option C">
                </div>
                <div class="option-group">
                    <div class="option-label">D.</div>
                    <input type="text" class="option-input" placeholder="Enter option D">
                </div>
            </div>

            <div class="correct-answer-section">
                <span class="correct-answer-label">Correct Answer</span>
                <select class="correct-answer-select">
                    <option value="0">A</option>
                    <option value="1">B</option>
                    <option value="2">C</option>
                    <option value="3">D</option>
                </select>
                <span class="correct-answer-label" style="margin-top: 0.5rem;">Explanation</span>
                <input type="text" class="correct-answer-input" placeholder="Why this answer is correct">
            </div>

            <button class="remove-question">
                <i class="bi bi-trash"></i>
                Remove Question
            </button>
        `;
        container.appendChild(newQuestion);

        // Add remove question listener
        newQuestion.querySelector('.remove-question').addEventListener('click', function() {
            newQuestion.remove();
        });
    });

    // Back Button - Go to Library
    document.getElementById('backBtn').addEventListener('click', function() {
        showSection('library');
    });

    // New Capsule Button
    document.getElementById('newCapsuleBtn').addEventListener('click', function() {
        clearForm();
        showSection('author');
        showToast('Create a new learning capsule', 'info');
    });

    // Import JSON Button
    document.getElementById('importJsonBtn').addEventListener('click', function() {
        document.getElementById('importFile').click();
    });

    // Import File Handler
    document.getElementById('importFile').addEventListener('change', function(e) {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            const reader = new FileReader();
            
            reader.onload = function(event) {
                try {
                    const capsuleData = JSON.parse(event.target.result);
                    validateCapsuleSchema(capsuleData);
                    
                    // Add imported capsule to library
                    capsuleData.id = Date.now().toString();
                    capsuleData.createdAt = new Date().toISOString();
                    capsuleData.updatedAt = new Date().toISOString();
                    
                    // Add schema if not present
                    if (!capsuleData.schema) {
                        capsuleData.schema = 'pocket-classroom/v1';
                    }
                    
                    capsules.push({
                        id: capsuleData.id,
                        title: capsuleData.meta.title,
                        subject: capsuleData.meta.subject,
                        level: capsuleData.meta.level,
                        createdAt: capsuleData.createdAt,
                        updatedAt: capsuleData.updatedAt
                    });
                    
                    localStorage.setItem(STORAGE_KEYS.CAPSULES_INDEX, JSON.stringify(capsules));
                    localStorage.setItem(getCapsuleKey(capsuleData.id), JSON.stringify(capsuleData));
                    
                    refreshLibrary();
                    showToast(`Capsule "${capsuleData.meta.title}" imported successfully!`, 'success');
                } catch (error) {
                    showToast(`Error importing capsule: ${error.message}`, 'error');
                }
            };
            
            reader.readAsText(file);
            e.target.value = '';
        }
    });

    // Save Capsule and go to Library - ENHANCED VERSION
    document.getElementById('saveCapsuleBtn').addEventListener('click', function() {
        const title = document.getElementById('metaTitle').value.trim();
        if (!title) {
            showToast('Please enter a capsule title', 'error');
            document.getElementById('metaTitle').focus();
            return;
        }

        if (!selectedLevel) {
            showToast('Please select a level', 'error');
            return;
        }

        // Check if at least one content type exists
        const hasNotes = document.getElementById('notesContent').value.trim().length > 0;
        const hasFlashcards = document.querySelectorAll('.flashcard-row').length > 0;
        const hasQuiz = document.querySelectorAll('.quiz-question').length > 0;

        if (!hasNotes && !hasFlashcards && !hasQuiz) {
            showToast('Please add at least one note, flashcard, or quiz question', 'error');
            return;
        }

        // Save capsule to capsules array
        const capsuleData = getCapsuleData();
        capsuleData.id = Date.now().toString();
        capsuleData.createdAt = new Date().toISOString();
        capsuleData.updatedAt = new Date().toISOString();
        capsuleData.schema = 'pocket-classroom/v1';
        
        // Debug log to check quiz data
        console.log('💾 Saving capsule with quiz data:', {
            quizCount: capsuleData.quiz.length,
            quizQuestions: capsuleData.quiz
        });
        
        capsules.push({
            id: capsuleData.id,
            title: capsuleData.meta.title,
            subject: capsuleData.meta.subject,
            level: capsuleData.meta.level,
            createdAt: capsuleData.createdAt,
            updatedAt: capsuleData.updatedAt
        });
        
        localStorage.setItem(STORAGE_KEYS.CAPSULES_INDEX, JSON.stringify(capsules));
        localStorage.setItem(getCapsuleKey(capsuleData.id), JSON.stringify(capsuleData));
        
        showToast(`Capsule "${title}" saved successfully!`, 'success');
        
        clearForm();
        
        setTimeout(() => {
            showSection('library');
        }, 1000);
    });

    // Theme Toggle
    document.getElementById('themeToggle').addEventListener('click', function() {
        const body = document.body;
        const icon = this.querySelector('i');
        
        if (body.classList.contains('light')) {
            body.classList.remove('light');
            body.classList.add('dark');
            icon.className = 'bi bi-sun';
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
        } else {
            body.classList.remove('dark');
            body.classList.add('light');
            icon.className = 'bi bi-moon';
            document.documentElement.setAttribute('data-theme', 'light');
            localStorage.setItem('theme', 'light');
        }
    });

    // EVENT DELEGATION FOR DYNAMIC BUTTONS - FIXED
    document.addEventListener('click', function(e) {
        // Handle Edit button clicks
        if (e.target.classList.contains('btn-edit') || e.target.closest('.btn-edit')) {
            e.preventDefault();
            const btn = e.target.classList.contains('btn-edit') ? e.target : e.target.closest('.btn-edit');
            const capsuleId = btn.getAttribute('data-capsule');
            editCapsule(capsuleId);
        }

        // Handle Learn button clicks
        if (e.target.classList.contains('btn-learn') || e.target.closest('.btn-learn')) {
            e.preventDefault();
            const btn = e.target.classList.contains('btn-learn') ? e.target : e.target.closest('.btn-learn');
            const capsuleId = btn.getAttribute('data-capsule');
            learnCapsule(capsuleId);
        }

        // Handle Export button clicks
        if (e.target.classList.contains('btn-export') || e.target.closest('.btn-export')) {
            e.preventDefault();
            const btn = e.target.classList.contains('btn-export') ? e.target : e.target.closest('.btn-export');
            const capsuleId = btn.getAttribute('data-capsule');
            exportCapsule(capsuleId);
        }

        // Handle Delete button clicks
        if (e.target.classList.contains('btn-delete') || e.target.closest('.btn-delete')) {
            e.preventDefault();
            const btn = e.target.classList.contains('btn-delete') ? e.target : e.target.closest('.btn-delete');
            const capsuleId = btn.getAttribute('data-capsule');
            deleteCapsule(capsuleId);
        }
    });
}

// Capsule Action Functions
function editCapsule(capsuleId) {
    const fullCapsuleData = JSON.parse(localStorage.getItem(getCapsuleKey(capsuleId)));
    
    if (fullCapsuleData) {
        console.log('✏️ Editing capsule:', fullCapsuleData);
        
        // Fill meta fields
        document.getElementById('metaTitle').value = fullCapsuleData.meta.title || '';
        document.getElementById('metaSubject').value = fullCapsuleData.meta.subject || '';
        document.getElementById('metaDescription').value = fullCapsuleData.meta.description || '';
        
        // Set level selection
        document.querySelectorAll('.level-option').forEach(opt => {
            opt.classList.remove('selected');
            if (opt.getAttribute('data-level') === fullCapsuleData.meta.level) {
                opt.classList.add('selected');
                selectedLevel = fullCapsuleData.meta.level;
            }
        });
        
        // Fill notes
        document.getElementById('notesContent').value = fullCapsuleData.notes ? fullCapsuleData.notes.join('\n') : '';
        
        // Clear and fill flashcards
        const flashcardsContainer = document.getElementById('flashcardsContainer');
        flashcardsContainer.innerHTML = '';
        
        if (fullCapsuleData.flashcards && fullCapsuleData.flashcards.length > 0) {
            fullCapsuleData.flashcards.forEach(flashcard => {
                const newRow = document.createElement('div');
                newRow.className = 'flashcard-row';
                newRow.innerHTML = `
                    <input type="text" class="flashcard-input front-input" placeholder="Front (question or term)" value="${flashcard.front || ''}">
                    <input type="text" class="flashcard-input back-input" placeholder="Back (answer or definition)" value="${flashcard.back || ''}">
                    <button class="remove-flashcard">X</button>
                `;
                flashcardsContainer.appendChild(newRow);
                
                newRow.querySelector('.remove-flashcard').addEventListener('click', function() {
                    newRow.remove();
                });
            });
        }
        
        // Clear and fill quiz questions
        const quizContainer = document.getElementById('quizContainer');
        quizContainer.innerHTML = '';
        
        if (fullCapsuleData.quiz && fullCapsuleData.quiz.length > 0) {
            fullCapsuleData.quiz.forEach(question => {
                const newQuestion = document.createElement('div');
                newQuestion.className = 'quiz-question';
                newQuestion.innerHTML = `
                    <input type="text" class="question-input" placeholder="Type your question..." value="${question.question || ''}">
                    
                    <div class="options-grid">
                        <div class="option-group">
                            <div class="option-label">A.</div>
                            <input type="text" class="option-input" placeholder="Enter option A" value="${question.options && question.options[0] ? question.options[0] : ''}">
                        </div>
                        <div class="option-group">
                            <div class="option-label">B.</div>
                            <input type="text" class="option-input" placeholder="Enter option B" value="${question.options && question.options[1] ? question.options[1] : ''}">
                        </div>
                        <div class="option-group">
                            <div class="option-label">C.</div>
                            <input type="text" class="option-input" placeholder="Enter option C" value="${question.options && question.options[2] ? question.options[2] : ''}">
                        </div>
                        <div class="option-group">
                            <div class="option-label">D.</div>
                            <input type="text" class="option-input" placeholder="Enter option D" value="${question.options && question.options[3] ? question.options[3] : ''}">
                        </div>
                    </div>
                    
                    <div class="correct-answer-section">
                        <span class="correct-answer-label">Correct Answer</span>
                        <select class="correct-answer-select">
                            <option value="0" ${question.correctAnswer === 0 ? 'selected' : ''}>A</option>
                            <option value="1" ${question.correctAnswer === 1 ? 'selected' : ''}>B</option>
                            <option value="2" ${question.correctAnswer === 2 ? 'selected' : ''}>C</option>
                            <option value="3" ${question.correctAnswer === 3 ? 'selected' : ''}>D</option>
                        </select>
                        <span class="correct-answer-label" style="margin-top: 0.5rem;">Explanation</span>
                        <input type="text" class="correct-answer-input" placeholder="Why this answer is correct" value="${question.explanation || ''}">
                    </div>
                    
                    <button class="remove-question">
                        <i class="bi bi-trash"></i> Remove Question
                    </button>
                `;
                quizContainer.appendChild(newQuestion);
                
                newQuestion.querySelector('.remove-question').addEventListener('click', function() {
                    newQuestion.remove();
                });
            });
        }
        
        // Go to author section
        showSection('author');
        showToast(`Editing capsule: ${fullCapsuleData.meta.title}`, 'info');
    }
}

function learnCapsule(capsuleId) {
    const capsuleIndex = capsules.findIndex(c => c.id === capsuleId);
    if (capsuleIndex !== -1) {
        const fullCapsuleData = JSON.parse(localStorage.getItem(getCapsuleKey(capsuleId)));
        activeCapsule = fullCapsuleData;
        updateLearnModeCapsuleInfo();
        refreshLearnMode();
        showSection('learn');
        showToast(`Starting learning session: ${capsules[capsuleIndex].title}`, 'success');
    }
}

function exportCapsule(capsuleId) {
    const fullCapsuleData = JSON.parse(localStorage.getItem(getCapsuleKey(capsuleId)));
    if (!fullCapsuleData) {
        showToast('Capsule data not found', 'error');
        return;
    }
    const jsonString = JSON.stringify(fullCapsuleData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = fullCapsuleData.meta.title.toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') + '.json';
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Capsule "${fullCapsuleData.meta.title}" exported successfully!`, 'success');
}

function deleteCapsule(capsuleId) {
    const capsuleIndex = capsules.findIndex(c => c.id === capsuleId);
    if (capsuleIndex !== -1 && confirm(`Are you sure you want to delete "${capsules[capsuleIndex].title}"?`)) {
        // Remove from capsules array
        capsules.splice(capsuleIndex, 1);
        localStorage.setItem(STORAGE_KEYS.CAPSULES_INDEX, JSON.stringify(capsules));
        
        // Remove capsule data
        localStorage.removeItem(getCapsuleKey(capsuleId));
        
        // Remove progress data
        localStorage.removeItem(getProgressKey(capsuleId));
        
        refreshLibrary();
        showToast(`Capsule deleted`, 'success');
    }
}

function setupLearnModeEventListeners() {
    // Learn Mode Controls
    document.getElementById('changeCapsuleBtn').addEventListener('click', showCapsuleSelectModal);
    document.getElementById('exportCapsuleBtn').addEventListener('click', exportActiveCapsule);
    document.getElementById('closeSelectModal').addEventListener('click', function() {
        document.getElementById('capsuleSelectModal').style.display = 'none';
    });
    
    document.getElementById('capsuleSelectModal').addEventListener('click', function(e) {
        if (e.target === this) {
            this.style.display = 'none';
        }
    });

    // Learn Mode Tabs
    document.querySelectorAll('.mode-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.mode-tab').forEach(t => {
                t.classList.remove('active');
            });
            this.classList.add('active');
            currentMode = this.getAttribute('data-mode');
            showLearnMode(currentMode);
        });
    });

    // Notes Search
    document.getElementById('notesSearch').addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        filterNotes(searchTerm);
    });

    // Flashcard Controls
    document.getElementById('currentFlashcard').addEventListener('click', function() {
        const flashcards = activeCapsule?.flashcards || [];
        if (flashcards.length === 0) return;
        
        isFlipped = !isFlipped;
        this.classList.toggle('flipped');
    });

    document.getElementById('markKnown').addEventListener('click', function() {
        if (!activeCapsule) return;
        knownFlashcards.add(currentFlashcardIndex);
        updateProgressStats(activeCapsule.id, null, Array.from(knownFlashcards));
        document.getElementById('knownCount').textContent = `Mastered: ${knownFlashcards.size}`;
        nextFlashcard();
    });

    document.getElementById('markUnknown').addEventListener('click', function() {
        knownFlashcards.delete(currentFlashcardIndex);
        updateProgressStats(activeCapsule.id, null, Array.from(knownFlashcards));
        document.getElementById('knownCount').textContent = `Mastered: ${knownFlashcards.size}`;
        nextFlashcard();
    });

    document.getElementById('nextFlashcard').addEventListener('click', nextFlashcard);

    // Notes Controls
    document.getElementById('markNoteKnown').addEventListener('click', function() {
        if (!activeCapsule) return;
        knownNotes.add(currentNoteIndex);
        document.getElementById('notesKnownCount').textContent = `Mastered: ${knownNotes.size}`;
        nextNote();
    });

    document.getElementById('markNoteUnknown').addEventListener('click', function() {
        knownNotes.delete(currentNoteIndex);
        document.getElementById('notesKnownCount').textContent = `Mastered: ${knownNotes.size}`;
        nextNote();
    });

    document.getElementById('nextNote').addEventListener('click', nextNote);

    // Quiz Controls
    document.getElementById('submitAnswer').addEventListener('click', submitAnswer);
    document.getElementById('nextQuestion').addEventListener('click', nextQuizQuestion);
    document.getElementById('restartQuiz').addEventListener('click', restartQuiz);

    // Keyboard support
    document.addEventListener('keydown', function(e) {
        if (currentMode === 'flashcards' && activeCapsule) {
            if (e.code === 'Space') {
                e.preventDefault();
                document.getElementById('currentFlashcard').click();
            } else if (e.code === 'ArrowRight') {
                document.getElementById('nextFlashcard').click();
            } else if (e.code === 'KeyK') {
                document.getElementById('markKnown').click();
            } else if (e.code === 'KeyU') {
                document.getElementById('markUnknown').click();
            }
        }
        
        if (currentMode === 'notes' && activeCapsule) {
            if (e.code === 'ArrowRight') {
                document.getElementById('nextNote').click();
            } else if (e.code === 'KeyK') {
                document.getElementById('markNoteKnown').click();
            } else if (e.code === 'KeyU') {
                document.getElementById('markNoteUnknown').click();
            }
        }

        // Mode switching with [ and ]
        if (e.key === '[') {
            // Switch to previous mode
            const modes = ['notes', 'flashcards', 'quiz'];
            const currentIndex = modes.indexOf(currentMode);
            const prevIndex = (currentIndex - 1 + modes.length) % modes.length;
            switchMode(modes[prevIndex]);
        } else if (e.key === ']') {
            // Switch to next mode
            const modes = ['notes', 'flashcards', 'quiz'];
            const currentIndex = modes.indexOf(currentMode);
            const nextIndex = (currentIndex + 1) % modes.length;
            switchMode(modes[nextIndex]);
        }
    });
}

function switchMode(mode) {
    document.querySelectorAll('.mode-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('data-mode') === mode) {
            tab.classList.add('active');
        }
    });
    currentMode = mode;
    showLearnMode(mode);
}

// Navigation between sections
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
    document.querySelector(`[data-tab="${sectionId}"]`).classList.add('active');
    
    if (sectionId === 'author') {
        // Don't clear form here - only when creating new capsule
    }
    if (sectionId === 'library') {
        refreshLibrary();
    }
}

// Clear form
function clearForm() {
    document.getElementById('metaTitle').value = '';
    document.getElementById('metaSubject').value = '';
    document.getElementById('metaDescription').value = '';
    document.getElementById('notesContent').value = '';
    
    document.querySelectorAll('.level-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    selectedLevel = null;
    
    document.getElementById('flashcardsContainer').innerHTML = '';
    document.getElementById('quizContainer').innerHTML = '';
}

// Learn Mode Functions
function showLearnMode(mode) {
    document.querySelectorAll('.learn-mode-content').forEach(content => {
        content.style.display = 'none';
    });
    document.getElementById(mode + 'Mode').style.display = 'block';
    refreshLearnMode();
}

function refreshLearnMode() {
    if (!activeCapsule) return;
    switch (currentMode) {
        case 'notes': showNotesMode(); break;
        case 'flashcards': showFlashcardsMode(); break;
        case 'quiz': showQuizMode(); break;
    }
}

// Notes Search Functionality
function filterNotes(searchTerm) {
    if (!activeCapsule || !activeCapsule.notes) return;
    
    if (!searchTerm) {
        filteredNotes = activeCapsule.notes;
    } else {
        filteredNotes = activeCapsule.notes.filter(note => 
            note.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    
    currentNoteIndex = 0;
    showCurrentNote();
}

// Flashcards Mode
function showFlashcardsMode() {
    const flashcards = activeCapsule?.flashcards || [];
    if (flashcards.length === 0) {
        document.getElementById('flashcardFrontText').textContent = 'No flashcards available for this capsule.';
        document.getElementById('flashcardBackText').textContent = 'No flashcards available for this capsule.';
        document.getElementById('flashcardProgress').textContent = '0 / 0';
        return;
    }
    currentFlashcardIndex = 0;
    knownFlashcards.clear();
    
    // Load known flashcards from progress
    const progress = quizProgress[activeCapsule.id];
    if (progress && progress.knownFlashcards) {
        progress.knownFlashcards.forEach(index => knownFlashcards.add(index));
    }
    
    isFlipped = false;
    document.getElementById('currentFlashcard').classList.remove('flipped');
    showCurrentFlashcard();
}

function showCurrentFlashcard() {
    const flashcards = activeCapsule?.flashcards || [];
    if (flashcards.length === 0) return;
    const currentCard = flashcards[currentFlashcardIndex];
    document.getElementById('flashcardFrontText').textContent = currentCard.front || 'Front content';
    document.getElementById('flashcardBackText').textContent = currentCard.back || 'Back content';
    document.getElementById('flashcardProgress').textContent = `${currentFlashcardIndex + 1} / ${flashcards.length}`;
    document.getElementById('knownCount').textContent = `Mastered: ${knownFlashcards.size}`;
}

function nextFlashcard() {
    const flashcards = activeCapsule?.flashcards || [];
    if (flashcards.length === 0) return;
    currentFlashcardIndex = (currentFlashcardIndex + 1) % flashcards.length;
    isFlipped = false;
    document.getElementById('currentFlashcard').classList.remove('flipped');
    showCurrentFlashcard();
}

// Notes Mode
function showNotesMode() {
    const notes = activeCapsule.notes || [];
    if (notes.length === 0) {
        document.getElementById('noteText').textContent = 'No notes available for this capsule.';
        document.getElementById('notesProgress').textContent = 'Note 0 of 0';
        document.getElementById('notesSearch').style.display = 'none';
        return;
    }
    
    document.getElementById('notesSearch').style.display = 'block';
    filteredNotes = [...notes];
    currentNoteIndex = 0;
    knownNotes.clear();
    showCurrentNote();
}

function showCurrentNote() {
    if (filteredNotes.length === 0) {
        document.getElementById('noteText').textContent = 'No notes match your search.';
        document.getElementById('notesProgress').textContent = 'Note 0 of 0';
        return;
    }
    
    const currentNote = filteredNotes[currentNoteIndex];
    document.getElementById('noteText').textContent = currentNote;
    document.getElementById('notesProgress').textContent = `Note ${currentNoteIndex + 1} of ${filteredNotes.length}`;
    document.getElementById('notesKnownCount').textContent = `Mastered: ${knownNotes.size}`;
}

function nextNote() {
    if (filteredNotes.length === 0) return;
    currentNoteIndex = (currentNoteIndex + 1) % filteredNotes.length;
    showCurrentNote();
}

// Quiz Mode - COMPLETELY FIXED VERSION
function showQuizMode() {
    if (!activeCapsule) {
        document.getElementById('quizQuestionText').textContent = 'Please select a capsule first';
        document.getElementById('quizOptions').innerHTML = '';
        return;
    }
    
    const quizQuestions = activeCapsule.quiz || [];
    
    // دیباگ
    console.log('🔄 showQuizMode called');
    debugQuiz();
    
    if (quizQuestions.length === 0) {
        document.getElementById('quizQuestionText').textContent = 'No quiz questions available for this capsule.';
        document.getElementById('quizOptions').innerHTML = '';
        return;
    }
    
    currentQuizIndex = 0;
    quizScore = 0;
    selectedOption = null;
    quizStarted = false;
    document.getElementById('quizResults').style.display = 'none';
    document.getElementById('submitAnswer').style.display = 'block';
    document.getElementById('nextQuestion').style.display = 'none';
    document.getElementById('restartQuiz').style.display = 'none';
    showCurrentQuestion();
}

function showCurrentQuestion() {
    const quizQuestions = activeCapsule.quiz || [];
    if (quizQuestions.length === 0) return;
    
    const currentQuestion = quizQuestions[currentQuizIndex];
    
    console.log('📝 Showing question:', currentQuestion);
    
    // نمایش سوال
    document.getElementById('quizQuestionText').textContent = currentQuestion.question || 'No question text';
    document.getElementById('quizProgress').textContent = `Question ${currentQuizIndex + 1} of ${quizQuestions.length}`;
    document.getElementById('quizProgressBar').style.width = `${((currentQuizIndex) / quizQuestions.length) * 100}%`;
    document.getElementById('quizScore').textContent = `Score: ${Math.round((quizScore / Math.max(currentQuizIndex, 1)) * 100) || 0}%`;
    
    const optionsContainer = document.getElementById('quizOptions');
    optionsContainer.innerHTML = '';
    
    // نمایش تمام گزینه‌ها - FIXED VERSION
    if (currentQuestion.options && currentQuestion.options.length > 0) {
        currentQuestion.options.forEach((option, index) => {
            const optionLetter = String.fromCharCode(65 + index);
            const optionText = option && option.trim() !== '' ? option.trim() : `Option ${optionLetter}`;
            
            const optionElement = document.createElement('div');
            optionElement.className = 'quiz-option';
            optionElement.setAttribute('data-index', index);
            optionElement.innerHTML = `
                <strong>${optionLetter}.</strong> ${optionText}
            `;
            
            optionsContainer.appendChild(optionElement);
            
            // اضافه کردن event listener برای گزینه‌ها
            optionElement.addEventListener('click', function() {
                if (document.querySelector('.quiz-option.selected')) return;
                document.querySelectorAll('.quiz-option').forEach(opt => {
                    opt.classList.remove('selected');
                });
                this.classList.add('selected');
                selectedOption = parseInt(this.getAttribute('data-index'));
                console.log('✅ Selected option:', selectedOption, optionLetter);
            });
        });
    } else {
        // اگر گزینه‌ای وجود ندارد یا خالی است
        optionsContainer.innerHTML = `
            <div style="color: var(--text-light); text-align: center; padding: 1rem;">
                No options available for this question
            </div>
        `;
    }
    
    // پاک کردن توضیح قبلی اگر وجود دارد
    const existingExplanation = document.querySelector('.quiz-explanation');
    if (existingExplanation) {
        existingExplanation.remove();
    }
    
    // Reset selection
    selectedOption = null;
}

function submitAnswer() {
    if (selectedOption === null) {
        showToast('Please select an answer', 'error');
        return;
    }
    
    const currentQuestion = activeCapsule.quiz[currentQuizIndex];
    const options = document.querySelectorAll('.quiz-option');
    const correctAnswerIndex = currentQuestion.correctAnswer || 0;
    
    console.log('📤 Submitting answer:', {
        selected: selectedOption,
        correct: correctAnswerIndex,
        options: options.length
    });
    
    // نمایش گزینه صحیح
    if (options[correctAnswerIndex]) {
        options[correctAnswerIndex].classList.add('correct');
    }
    
    if (selectedOption !== correctAnswerIndex) {
        if (options[selectedOption]) {
            options[selectedOption].classList.add('incorrect');
        }
        const correctLetter = String.fromCharCode(65 + correctAnswerIndex);
        showToast(`Incorrect! The correct answer is ${correctLetter}.`, 'error');
    } else {
        quizScore++;
        showToast('Correct! Well done!', 'success');
    }
    
    if (currentQuestion.explanation) {
        const explanationDiv = document.createElement('div');
        explanationDiv.className = 'quiz-explanation';
        explanationDiv.innerHTML = `<strong>Explanation:</strong> ${currentQuestion.explanation}`;
        explanationDiv.style.display = 'block';
        document.querySelector('.notes-container').appendChild(explanationDiv);
    }
    
    document.getElementById('submitAnswer').style.display = 'none';
    document.getElementById('nextQuestion').style.display = 'block';
    quizStarted = true;
}

function nextQuizQuestion() {
    const quizQuestions = activeCapsule.quiz || [];
    currentQuizIndex++;
    
    if (currentQuizIndex < quizQuestions.length) {
        selectedOption = null;
        showCurrentQuestion();
        document.getElementById('submitAnswer').style.display = 'block';
        document.getElementById('nextQuestion').style.display = 'none';
    } else {
        showQuizResults();
    }
}

function showQuizResults() {
    const quizQuestions = activeCapsule.quiz || [];
    const finalPercentage = Math.round((quizScore / quizQuestions.length) * 100);
    
    // Update best score and known cards
    updateProgressStats(activeCapsule.id, finalPercentage, Array.from(knownFlashcards));
    
    document.getElementById('finalScore').textContent = `${finalPercentage}%`;
    document.getElementById('performanceMessage').textContent = `You answered ${quizScore} out of ${quizQuestions.length} questions correctly.`;
    document.getElementById('quizResults').style.display = 'block';
    document.getElementById('nextQuestion').style.display = 'none';
    document.getElementById('restartQuiz').style.display = 'block';
    document.getElementById('quizProgressBar').style.width = '100%';
    document.getElementById('quizScore').textContent = `Score: ${finalPercentage}%`;
}

function restartQuiz() {
    showQuizMode();
}

// Progress System
function updateProgressStats(capsuleId, bestScore, knownFlashcards) {
    const progressKey = getProgressKey(capsuleId);
    let progress = JSON.parse(localStorage.getItem(progressKey)) || {
        bestScore: 0,
        knownFlashcards: [],
        scores: []
    };
    
    if (bestScore !== null && bestScore > progress.bestScore) {
        progress.bestScore = bestScore;
    }
    
    if (knownFlashcards !== null) {
        progress.knownFlashcards = knownFlashcards;
    }
    
    if (bestScore !== null) {
        progress.scores.push(bestScore);
        if (progress.scores.length > 10) {
            progress.scores = progress.scores.slice(-10);
        }
    }
    
    localStorage.setItem(progressKey, JSON.stringify(progress));
    quizProgress[capsuleId] = progress;
    
    updateQuizProgressDisplay(capsuleId);
}

function updateQuizProgressDisplay(capsuleId) {
    const progress = quizProgress[capsuleId];
    const progressBar = document.getElementById(`quizProgressBar-${capsuleId}`);
    const progressText = document.getElementById(`quizProgressText-${capsuleId}`);
    
    if (progress && progressBar && progressText) {
        const percentage = progress.bestScore;
        progressBar.style.width = `${percentage}%`;
        progressText.textContent = `${percentage}%`;
    }
}

// Schema Validation
function validateCapsuleSchema(capsuleData) {
    const requiredFields = [
        'schema',
        'meta',
        'meta.title'
    ];
    
    if (capsuleData.schema !== 'pocket-classroom/v1') {
        throw new Error('Invalid schema version. Expected: pocket-classroom/v1');
    }
    
    for (const field of requiredFields) {
        const value = field.split('.').reduce((obj, key) => obj && obj[key], capsuleData);
        if (!value) {
            throw new Error(`Missing required field: ${field}`);
        }
    }
    
    const hasContent = (capsuleData.notes && capsuleData.notes.length > 0) || 
                      (capsuleData.flashcards && capsuleData.flashcards.length > 0) || 
                      (capsuleData.quiz && capsuleData.quiz.length > 0);
    
    if (!hasContent) {
        throw new Error('Capsule must contain at least one of: notes, flashcards, or quiz');
    }
    
    return true;
}

// Capsule Selection Modal
function showCapsuleSelectModal() {
    const modal = document.getElementById('capsuleSelectModal');
    const list = document.getElementById('capsuleSelectList');
    list.innerHTML = '';
    
    if (capsules.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: var(--text-light);">No capsules available</p>';
    } else {
        capsules.forEach(capsule => {
            const fullCapsuleData = JSON.parse(localStorage.getItem(getCapsuleKey(capsule.id)));
            const capsuleItem = document.createElement('div');
            capsuleItem.className = 'capsule-card';
            capsuleItem.style.cursor = 'pointer';
            capsuleItem.style.padding = '0.8rem';
            capsuleItem.innerHTML = `
                <h4 style="margin-bottom: 0.3rem; color: var(--text); font-size: 1rem;">${capsule.title}</h4>
                <div style="display: flex; gap: 0.3rem; font-size: 0.7rem; color: var(--text-light);">
                    <span>${capsule.subject}</span>
                    <span>•</span>
                    <span class="level-badge">${capsule.level}</span>
                    <span>•</span>
                    <span>${fullCapsuleData.flashcards ? fullCapsuleData.flashcards.length : 0} cards</span>
                </div>
            `;
            capsuleItem.addEventListener('click', function() {
                activeCapsule = fullCapsuleData;
                updateLearnModeCapsuleInfo();
                refreshLearnMode();
                modal.style.display = 'none';
                showToast(`Switched to: ${capsule.title}`, 'success');
            });
            list.appendChild(capsuleItem);
        });
    }
    modal.style.display = 'flex';
}

function exportActiveCapsule() {
    if (!activeCapsule) {
        showToast('No capsule selected', 'error');
        return;
    }
    const jsonString = JSON.stringify(activeCapsule, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = activeCapsule.meta.title.toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') + '.json';
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Capsule "${activeCapsule.meta.title}" exported successfully!`, 'success');
}

function updateLearnModeCapsuleInfo() {
    if (activeCapsule) {
        document.getElementById('learnPlaceholder').style.display = 'none';
        document.getElementById('activeCapsuleInfo').style.display = 'block';
        document.getElementById('activeCapsuleTitle').textContent = activeCapsule.meta.title;
        document.getElementById('activeCapsuleSubject').textContent = activeCapsule.meta.subject;
        document.getElementById('activeCapsuleLevel').textContent = activeCapsule.meta.level;
    } else {
        document.getElementById('learnPlaceholder').style.display = 'block';
        document.getElementById('activeCapsuleInfo').style.display = 'none';
    }
}

// Refresh library display
function refreshLibrary() {
    const capsulesGrid = document.getElementById('capsulesGrid');
    capsulesGrid.innerHTML = '';
    
    if (capsules.length === 0) {
        capsulesGrid.innerHTML = `
            <div class="empty-state">
                <i class="bi bi-journal-plus"></i>
                <h3>No Capsules Yet</h3>
                <p>Create your first learning capsule to get started!</p>
            </div>
        `;
    } else {
        capsules.forEach(capsule => {
            const fullCapsuleData = JSON.parse(localStorage.getItem(getCapsuleKey(capsule.id)));
            const progress = quizProgress[capsule.id] || { bestScore: 0, knownFlashcards: [] };
            
            const capsuleCard = document.createElement('div');
            capsuleCard.className = 'capsule-card fade-in';
            capsuleCard.innerHTML = `
                <div class="capsule-header">
                    <div>
                        <h3 class="capsule-title">${capsule.title}</h3>
                        <div class="capsule-meta">
                            <span>${capsule.subject}</span>
                            <span>•</span>
                            <span>${new Date(capsule.updatedAt).toLocaleDateString()}</span>
                            <span class="level-badge">${capsule.level}</span>
                        </div>
                    </div>
                </div>
                
                <div class="progress-stats">
                    <div class="progress-stat">
                        <span class="progress-value">${progress.bestScore}%</span>
                        <span class="progress-label">Best Score</span>
                    </div>
                    <div class="progress-stat">
                        <span class="progress-value">${progress.knownFlashcards ? progress.knownFlashcards.length : 0}</span>
                        <span class="progress-label">Known Cards</span>
                    </div>
                </div>
                
                <div class="quiz-progress-line">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.3rem;">
                        <span style="font-size: 0.7rem; color: var(--text-light);">Quiz Progress</span>
                        <span style="font-size: 0.7rem; color: var(--primary); font-weight: 600;" id="quizProgressText-${capsule.id}">${progress.bestScore}%</span>
                    </div>
                    <div class="progress-container">
                        <div class="progress-bar" id="quizProgressBar-${capsule.id}" style="width: ${progress.bestScore}%;"></div>
                    </div>
                </div>
                
                <div class="stats-grid">
                    <div class="stat-item">
                        <div class="stat-value">${fullCapsuleData.flashcards ? fullCapsuleData.flashcards.length : 0}</div>
                        <div class="stat-label">Flashcards</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${fullCapsuleData.quiz ? fullCapsuleData.quiz.length : 0}</div>
                        <div class="stat-label">Quiz Questions</div>
                    </div>
                </div>
                <div class="action-grid">
                    <button class="action-btn btn-learn" data-capsule="${capsule.id}">
                        <i class="bi bi-mortarboard"></i> Learn
                    </button>
                    <button class="action-btn btn-edit" data-capsule="${capsule.id}">
                        <i class="bi bi-pencil"></i> Edit
                    </button>
                    <button class="action-btn btn-export" data-capsule="${capsule.id}">
                        <i class="bi bi-download"></i> Export
                    </button>
                </div>
                <button class="btn-delete" data-capsule="${capsule.id}">
                    <i class="bi bi-trash"></i> Delete
                </button>
            `;
            capsulesGrid.appendChild(capsuleCard);
        });
    }
}

// Get current capsule data - COMPLETELY FIXED QUIZ VERSION
function getCapsuleData() {
    // Get quiz questions with proper option handling
    const quizQuestions = Array.from(document.querySelectorAll('.quiz-question')).map(question => {
        const questionText = question.querySelector('.question-input').value.trim();
        const options = Array.from(question.querySelectorAll('.option-input')).map(input => 
            input.value.trim()
        );
        const correctAnswer = parseInt(question.querySelector('.correct-answer-select').value);
        const explanation = question.querySelector('.correct-answer-input').value.trim();
        
        console.log('📋 Processing quiz question:', {
            question: questionText,
            options: options,
            correctAnswer: correctAnswer,
            explanation: explanation
        });
        
        return { 
            question: questionText, 
            options: options, // Ensure options array is properly saved
            correctAnswer: correctAnswer,
            explanation: explanation
        };
    }).filter(q => q.question.trim() !== ''); // Only keep questions with actual content

    return {
        meta: {
            title: document.getElementById('metaTitle').value.trim(),
            subject: document.getElementById('metaSubject').value.trim(),
            level: selectedLevel,
            description: document.getElementById('metaDescription').value.trim()
        },
        notes: document.getElementById('notesContent').value.split('\n')
            .filter(line => line.trim())
            .map(line => line.trim()),
        flashcards: Array.from(document.querySelectorAll('.flashcard-row')).map(row => {
            const front = row.querySelector('.front-input').value.trim();
            const back = row.querySelector('.back-input').value.trim();
            return { front, back };
        }).filter(card => card.front.trim() !== '' || card.back.trim() !== ''),
        quiz: quizQuestions
    };
}

// Toast Notification System
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

// Debug function to check capsule data
function debugCapsule(capsuleId) {
    const capsuleData = JSON.parse(localStorage.getItem(getCapsuleKey(capsuleId)));
    console.log('🔍 Capsule Debug Info:', {
        title: capsuleData.meta.title,
        quizCount: capsuleData.quiz ? capsuleData.quiz.length : 0,
        quizQuestions: capsuleData.quiz ? capsuleData.quiz.map(q => ({
            question: q.question,
            options: q.options,
            optionsCount: q.options ? q.options.length : 0,
            correctAnswer: q.correctAnswer
        })) : 'No quiz'
    });
    return capsuleData;
}

// اضافه کردن این تابع برای دیباگ quiz
function debugQuiz() {
    console.log('=== 🎯 DEBUG QUIZ ===');
    
    // بررسی activeCapsule
    if (!activeCapsule) {
        console.log('❌ activeCapsule is null');
        return;
    }
    
    console.log('📦 Active Capsule:', activeCapsule.meta.title);
    console.log('❓ Quiz Questions:', activeCapsule.quiz);
    
    if (activeCapsule.quiz && activeCapsule.quiz.length > 0) {
        activeCapsule.quiz.forEach((q, i) => {
            console.log(`Question ${i + 1}:`, {
                question: q.question,
                options: q.options,
                optionsLength: q.options ? q.options.length : 0,
                correctAnswer: q.correctAnswer
            });
        });
    } else {
        console.log('❌ No quiz questions found');
    }
}