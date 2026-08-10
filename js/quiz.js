/**
 * ============================================
 * QUIZ CLASS
 * ============================================
 * 
 * This class manages the entire quiz game state.
 */

export default class Quiz {
  /**
   * Constructor for Quiz
   * @param {string} category - Selected category ID or empty for random
   * @param {string} difficulty - Selected difficulty ('easy', 'medium', 'hard')
   * @param {number} numberOfQuestions - Number of questions
   * @param {string} playerName - Player's name
   */
  constructor(category = '', difficulty = 'easy', numberOfQuestions = 10, playerName = 'Player') {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = parseInt(numberOfQuestions, 10) || 10;
    this.playerName = playerName.trim() || 'Player';
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  /**
   * Build OpenTDB API URL with parameters
   * @returns {string} API URL
   */
  buildApiUrl() {
    const params = new URLSearchParams();
    params.append('amount', this.numberOfQuestions);
    
    if (this.category) {
      params.append('category', this.category);
    }
    
    if (this.difficulty) {
      params.append('difficulty', this.difficulty);
    }
    
    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  /**
   * Fetch questions from OpenTDB API
   * @returns {Promise<Array>} List of question objects
   */
  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP Error! Status: ${response.status}`);
    }

    const data = await response.json();

    if (data.response_code !== 0) {
      throw new Error('Not enough questions available for the selected settings. Try changing category or difficulty.');
    }

    this.questions = data.results;
    return this.questions;
  }

  /**
   * Increment user score
   */
  incrementScore() {
    this.score += 1;
  }

  /**
   * Get current question object
   * @returns {Object|null}
   */
  getCurrentQuestion() {
    if (this.currentQuestionIndex < 0 || this.currentQuestionIndex >= this.questions.length) {
      return null;
    }
    return this.questions[this.currentQuestionIndex];
  }

  /**
   * Advance to next question
   * @returns {boolean} True if more questions remain, false if finished
   */
  nextQuestion() {
    this.currentQuestionIndex += 1;
    return this.currentQuestionIndex < this.questions.length;
  }

  /**
   * Check if quiz is complete
   * @returns {boolean}
   */
  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  /**
   * Calculate score percentage (0-100)
   * @returns {number}
   */
  getScorePercentage() {
    if (this.numberOfQuestions === 0) return 0;
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  /**
   * Retrieve high scores array from localStorage
   * @returns {Array} List of high scores
   */
  getHighScores() {
    try {
      const saved = localStorage.getItem('quizHighScores');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  }

  /**
   * Check if current score qualifies as a high score
   * @returns {boolean}
   */
  isHighScore() {
    const scores = this.getHighScores();
    if (scores.length < 10) return true;

    const currentPct = this.getScorePercentage();
    const lowestPct = scores[scores.length - 1].percentage;
    return currentPct > lowestPct;
  }

  /**
   * Save current score to localStorage high scores table
   */
  saveHighScore() {
    const scores = this.getHighScores();
    const newEntry = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString()
    };

    scores.push(newEntry);
    scores.sort((a, b) => b.percentage - a.percentage || b.score - a.score);
    const top10 = scores.slice(0, 10);

    try {
      localStorage.setItem('quizHighScores', JSON.stringify(top10));
    } catch (e) {
      console.warn('Failed to save high score:', e);
    }
  }

  /**
   * End quiz and generate results screen HTML
   * @returns {string} HTML string for results card
   */
  endQuiz() {
    const percentage = this.getScorePercentage();
    const isRecord = this.isHighScore();

    if (isRecord) {
      this.saveHighScore();
    }

    const highScores = this.getHighScores();

    const leaderboardItemsHtml = highScores.length > 0
      ? highScores.map((item, index) => {
          const rankClass = index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : '';
          return `
            <li class="leaderboard-item ${rankClass}">
              <span class="leaderboard-rank">#${index + 1}</span>
              <span class="leaderboard-name">${item.name}</span>
              <span class="leaderboard-score">${item.percentage}%</span>
            </li>
          `;
        }).join('')
      : '<li class="leaderboard-item"><span class="leaderboard-name">No high scores yet!</span></li>';

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>
        
        ${isRecord ? `
        <div class="new-record-badge">
          <i class="fa-solid fa-star"></i> New High Score!
        </div>` : ''}
        
        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${leaderboardItemsHtml}
          </ul>
        </div>
        
        <div class="action-buttons">
          <button class="btn-restart" id="playAgainBtn">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
