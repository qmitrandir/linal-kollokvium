const storageKey = 'linal-kollokvium-learned-v1';
const questionsById = new Map(questions.map(question => [question.id, question]));

function readLearnedQuestions() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (Array.isArray(saved)) return new Set(saved.filter(id => questionsById.has(id)));
  } catch {
    // The question index is still available when storage is blocked.
  }
  return new Set();
}

function updateIndexLink(link, { number, title }, isLearned) {
  const label = `№ ${number}. ${title}${isLearned ? ' (изучено)' : ''}`;
  link.classList.toggle('is-learned', isLearned);
  link.setAttribute('aria-label', label);
  link.title = label;
}

function createIndexLink(question, href, isLearned) {
  const link = document.createElement('a');
  link.href = href;
  link.textContent = question.number;
  updateIndexLink(link, question, isLearned);
  return link;
}
