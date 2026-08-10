/**
 * ============================================
 * QUESTION CLASS
 * ============================================
 * 
 * This class handles displaying and interacting with a single question.
 */

import SoundEffects from './sound.js';

export default class Question {
  /**
   * Constructor for Question
   * @param {Quiz} quiz - Reference to Quiz instance
   * @param {HTMLElement} container - Container element to render question into
   * @param {Function} onQuizEnd - Callback when quiz finishes / resets
   */
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.difficulty = this.questionData.difficulty || quiz.difficulty;
    this.wrongAnswers = (this.questionData.incorrect_answers || []).map(ans => this.decodeHtml(ans));

    this.allAnswers = this.shuffleAnswers();
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15; // 15 seconds timer per question requirement

    this.handleKeydown = this.handleKeydown.bind(this);
  }

  /**
   * Decode HTML entities using DOMParser
   * @param {string} html 
   * @returns {string} Decoded plain text
   */
  decodeHtml(html) {
    if (!html) return '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }

  /**
   * Combine correct & wrong answers and shuffle
   * @returns {Array<string>} Shuffled answers
   */
  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];

    // Keep True/False in standard order if boolean question
    if (answers.length === 2 && answers.includes('True') && answers.includes('False')) {
      return ['True', 'False'];
    }

    // Fisher-Yates Shuffle
    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }

    return answers;
  }

  /**
   * Calculate progress percentage
   * @returns {number}
   */
  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  /**
   * Render question card HTML into container
   */
  displayQuestion() {
    const progressPct = this.getProgress();
    const difficultyClass = this.difficulty.toLowerCase();

    const answersHtml = this.allAnswers.map((ans, idx) => `
      <button class="answer-btn" data-answer="${ans.replace(/"/g, '&quot;')}">
        <span class="answer-key">${idx + 1}</span>
        <span class="answer-text">${ans}</span>
      </button>
    `).join('');

    const cardHtml = `
      <div class="game-card question-card">
        
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progressPct}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.category}</span>
          </div>
          <div class="stat-badge difficulty ${difficultyClass}">
            <i class="fa-solid ${difficultyClass === 'easy' ? 'fa-face-smile' : difficultyClass === 'medium' ? 'fa-face-meh' : 'fa-skull'}"></i>
            <span>${this.difficulty}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${this.question}</h2>

        <div class="answers-grid">
          ${answersHtml}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value" id="currentScoreValue">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.container.innerHTML = cardHtml;
    this.addEventListeners();
    this.startTimer();
  }

  /**
   * Attach click and keyboard event listeners
   */
  addEventListeners() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(button => {
      button.addEventListener('click', () => this.checkAnswer(button));
    });

    document.addEventListener('keydown', this.handleKeydown);
  }

  /**
   * Handle keyboard events (press key 1-4)
   * @param {KeyboardEvent} e 
   */
  handleKeydown(e) {
    if (this.answered) return;
    const keyNum = parseInt(e.key, 10);
    if (!isNaN(keyNum) && keyNum >= 1 && keyNum <= this.allAnswers.length) {
      const buttons = this.container.querySelectorAll('.answer-btn');
      if (buttons[keyNum - 1]) {
        this.checkAnswer(buttons[keyNum - 1]);
      }
    }
  }

  /**
   * Remove keyboard listeners
   */
  removeEventListeners() {
    document.removeEventListener('keydown', this.handleKeydown);
  }

  /**
   * Start 15-second timer countdown
   */
  startTimer() {
    const timerBadge = this.container.querySelector('.stat-badge.timer');
    const timerValue = this.container.querySelector('.timer-value');

    this.stopTimer();

    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;
      if (timerValue) {
        timerValue.textContent = this.timeRemaining;
      }

      if (this.timeRemaining <= 5 && timerBadge) {
        timerBadge.classList.add('warning');
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  /**
   * Stop timer interval
   */
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /**
   * Handle timer expiry
   */
  handleTimeUp() {
    if (this.answered) return;
    this.answered = true;
    this.removeEventListeners();

    SoundEffects.playWrong();

    this.highlightCorrectAnswer();

    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => btn.classList.add('disabled'));

    const questionCard = this.container.querySelector('.question-card');
    const scorePanel = this.container.querySelector('.score-panel');
    if (questionCard && scorePanel) {
      const timeUpDiv = document.createElement('div');
      timeUpDiv.className = 'time-up-message';
      timeUpDiv.innerHTML = '<i class="fa-solid fa-clock"></i> TIME\'S UP!';
      questionCard.insertBefore(timeUpDiv, scorePanel);
    }

    this.animateQuestion(1500);
  }

  /**
   * Check selected answer against correct answer
   * @param {HTMLElement} choiceElement - Clicked/Selected button
   */
  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect = selectedAnswer.trim().toLowerCase() === this.correctAnswer.trim().toLowerCase();

    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
      if (btn !== choiceElement) {
        btn.classList.add('disabled');
      }
    });

    if (isCorrect) {
      choiceElement.classList.add('correct');
      SoundEffects.playCorrect();
      this.quiz.incrementScore();
      const scoreVal = this.container.querySelector('#currentScoreValue');
      if (scoreVal) {
        scoreVal.textContent = this.quiz.score;
      }
    } else {
      choiceElement.classList.add('wrong');
      SoundEffects.playWrong();
      this.highlightCorrectAnswer();
    }

    this.animateQuestion(1500);
  }

  /**
   * Highlight the correct answer button
   */
  highlightCorrectAnswer() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
      if (btn.dataset.answer.trim().toLowerCase() === this.correctAnswer.trim().toLowerCase()) {
        btn.classList.add('correct-reveal');
      }
    });
  }

  /**
   * Transition to next question or show results
   */
  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      const nextQ = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQ.displayQuestion();
    } else {
      const resultsHtml = this.quiz.endQuiz();
      this.container.innerHTML = resultsHtml;
      const playAgainBtn = this.container.querySelector('#playAgainBtn');
      if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
          if (typeof this.onQuizEnd === 'function') {
            this.onQuizEnd();
          }
        });
      }
    }
  }

  /**
   * Animate exit transition before moving to next question
   * @param {number} duration 
   */
  animateQuestion(duration = 1500) {
    setTimeout(() => {
      const card = this.container.querySelector('.question-card');
      if (card) {
        card.classList.add('exit');
      }
      setTimeout(() => {
        this.getNextQuestion();
      }, 400);
    }, duration);
  }
}
