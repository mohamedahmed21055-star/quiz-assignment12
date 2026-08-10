/**
 * ============================================
 * MAIN ENTRY POINT (index.js)
 * ============================================
 * 
 * Main module linking Quiz, Question, and UI logic.
 */

import Quiz from './quiz.js';
import Question from './question.js';

// DOM Element References
const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyOptionsInput = document.getElementById('difficultyOptions');
const questionsNumberInput = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.getElementById('questionsContainer');

// Variable to store current quiz instance
let currentQuiz = null;

/**
 * Display loading spinner overlay in questionsContainer
 */
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const loadingOverlay = questionsContainer.querySelector('.loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.remove();
  }
}

/**
 * Display error card in questionsContainer
 * @param {string} message 
 */
function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message || 'Failed to load questions. Please try again.'}</p>
      <button class="btn-play retry-btn" id="retryBtn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;

  const retryBtn = document.getElementById('retryBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', resetToStart);
  }
}

/**
 * Validate setup form inputs
 * @returns {Object} { isValid: boolean, error: string | null }
 */
function validateForm() {
  const countVal = questionsNumberInput.value.trim();
  if (!countVal) {
    return { isValid: false, error: 'Please enter the number of questions.' };
  }

  const count = parseInt(countVal, 10);
  if (isNaN(count) || count < 1 || count > 50) {
    return { isValid: false, error: 'Please enter a valid number of questions between 1 and 50.' };
  }

  return { isValid: true, error: null };
}

/**
 * Display inline validation error message on setup form
 * @param {string} message 
 */
function showFormError(message) {
  const existingError = quizOptionsForm.querySelector('.form-error');
  if (existingError) {
    existingError.remove();
  }

  const errorDiv = document.createElement('div');
  errorDiv.className = 'form-error';
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;

  quizOptionsForm.insertBefore(errorDiv, startQuizBtn);

  setTimeout(() => {
    errorDiv.style.opacity = '0';
    errorDiv.style.transition = 'opacity 0.5s ease';
    setTimeout(() => errorDiv.remove(), 500);
  }, 3000);
}

/**
 * Reset application state back to setup screen
 */
function resetToStart() {
  questionsContainer.innerHTML = '';
  quizOptionsForm.classList.remove('hidden');
  currentQuiz = null;
}

/**
 * Main handler to initialize and start the quiz
 */
async function startQuiz() {
  const validation = validateForm();
  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }

  const playerName = playerNameInput.value.trim() || 'Player';
  const category = categoryInput ? categoryInput.value : '';
  const difficulty = difficultyOptionsInput ? difficultyOptionsInput.value : 'easy';
  const numberOfQuestions = parseInt(questionsNumberInput.value, 10) || 10;

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  quizOptionsForm.classList.add('hidden');
  showLoading();

  try {
    const questions = await currentQuiz.getQuestions();
    hideLoading();

    if (!questions || questions.length === 0) {
      showError('No questions found for your selection. Please try different options.');
      return;
    }

    const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
    firstQuestion.displayQuestion();
  } catch (error) {
    hideLoading();
    showError(error.message || 'Failed to fetch questions. Please check your connection and try again.');
  }
}

// Event Listeners
if (startQuizBtn) {
  startQuizBtn.addEventListener('click', startQuiz);
}

if (questionsNumberInput) {
  questionsNumberInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      startQuiz();
    }
  });
}
