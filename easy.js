const boardList = document.querySelector('#easy-board-list');
const boardProgress = document.querySelector('#easy-progress');
const boardProgressLabel = document.querySelector('#easy-progress-label');
const easyQuestions = questions.filter(question => question.group === 'easy');
const easyLinks = new Map();

for (const question of easyQuestions) {
  const item = document.createElement('li');
  const link = createIndexLink(question, `index.html#${question.id}`, false);
  easyLinks.set(question.id, link);
  item.append(link);
  boardList.append(item);
}

function updateBoard() {
  const learned = readLearnedQuestions();
  let count = 0;
  for (const question of easyQuestions) {
    const isLearned = learned.has(question.id);
    if (isLearned) count++;
    updateIndexLink(easyLinks.get(question.id), question, isLearned);
  }
  boardProgress.max = easyQuestions.length;
  boardProgress.value = count;
  boardProgressLabel.textContent = `${count} из ${easyQuestions.length}`;
}

document.defaultView.addEventListener('pageshow', updateBoard);
document.defaultView.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) updateBoard();
});
updateBoard();
