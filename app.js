const template = document.querySelector('#card');
const cards = document.querySelector('#cards');
const query = document.querySelector('#query');
const unfinished = document.querySelector('#unfinished');
const results = document.querySelector('#results');
const progress = document.querySelector('#progress');
const progressLabel = document.querySelector('#progress-label');
const sectionTitle = document.querySelector('#section-title');
const tabs = { easy: document.querySelector('#easy-tab'), hard: document.querySelector('#hard-tab') };
const index = document.querySelector('.question-index');
const indexLists = { easy: document.querySelector('#easy-index'), hard: document.querySelector('#hard-index') };
const storageKey = 'linal-kollokvium-learned-v1';
const questionsById = new Map(questions.map(question => [question.id, question]));
const indexLinks = new Map();
let learned = new Set();
let group = 'easy';

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (Array.isArray(saved)) learned = new Set(saved.filter(id => questionsById.has(id)));
} catch {
  // Study controls still work in browsers that block local storage.
}

function norm(text) {
  return text.toLowerCase().replaceAll('ё', 'е').trim();
}

function updateProgress() {
  progress.max = questions.length;
  progress.value = learned.size;
  progressLabel.textContent = `${learned.size} из ${questions.length}`;
}

function updateIndexLink(question) {
  const { id, number, title } = question;
  const link = indexLinks.get(id);
  const isLearned = learned.has(id);
  const label = `№ ${number}. ${title}${isLearned ? ' (изучено)' : ''}`;
  link.classList.toggle('is-learned', isLearned);
  link.setAttribute('aria-label', label);
  link.title = label;
}

function setupDisclosure(button, panel, id, onOpen) {
  panel.id = id;
  button.setAttribute('aria-controls', id);
  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) onOpen?.();
  });
}

function renderProof(container, proof) {
  const blocks = proof.split(/^\$\$$/m);
  for (const [index, block] of blocks.entries()) {
    if (index % 2 === 1) {
      const formula = document.createElement('div');
      formula.className = 'proof-formula';
      katex.render(block.trim(), formula, { displayMode: true, strict: 'ignore' });
      container.append(formula);
      continue;
    }

    for (const line of block.trim().split('\n')) {
      if (!line) continue;
      const paragraph = document.createElement('p');
      const parts = line.split(/\\\((.+?)\\\)/g);
      for (const [partIndex, part] of parts.entries()) {
        if (partIndex % 2 === 0) {
          paragraph.append(part);
        } else {
          const formula = document.createElement('span');
          katex.render(part, formula, { strict: 'ignore' });
          paragraph.append(formula);
        }
      }
      container.append(paragraph);
    }
  }
}

function createProofFigure({ path, alt, caption }) {
  const figure = document.createElement('figure');
  figure.className = 'proof-figure';
  const image = document.createElement('img');
  image.src = path;
  image.alt = alt;
  image.width = 1136;
  image.height = 656;
  const description = document.createElement('figcaption');
  description.textContent = caption;
  figure.append(image, description);
  return figure;
}

function createCard(question) {
  const { id, number, title, weeks, hint, proof, pages, sourceNote, figure, seminars = [] } = question;
  const card = template.content.firstElementChild.cloneNode(true);
  card.id = id;
  card.querySelector('.number').textContent = `№ ${number}`;
  card.querySelector('.weeks').textContent = `Нед. ${weeks}`;
  card.querySelector('h3').textContent = title;
  const hintPanel = card.querySelector('.hint-panel');
  hintPanel.textContent = hint;
  setupDisclosure(card.querySelector('.hint-button'), hintPanel, `${id}-hint`);
  const proofText = card.querySelector('.proof-text');
  setupDisclosure(card.querySelector('.proof-button'), card.querySelector('.proof-panel'), id + '-proof', () => {
    if (proofText.hasChildNodes()) return;
    if (figure) proofText.append(createProofFigure(figure));
    renderProof(proofText, proof);
  });

  card.querySelector('.source-note').textContent = sourceNote;
  const sources = card.querySelector('.sources');
  for (const page of pages) {
    const link = document.createElement('a');
    link.href = `longread.pdf#page=${page}`;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = `Лонгрид, с. ${page}`;
    sources.append(link);
  }
  for (const seminar of seminars) {
    const link = document.createElement('a');
    link.href = seminar.path + '#page=' + seminar.page;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = seminar.label;
    sources.append(link);
  }

  const done = card.querySelector('.done-button');
  const setDoneLabel = () => done.setAttribute('aria-pressed', String(learned.has(id)));
  setDoneLabel();
  done.addEventListener('click', () => {
    if (learned.has(id)) learned.delete(id);
    else learned.add(id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...learned]));
    } catch {
      // The current page keeps the mark even when storage is unavailable.
    }
    setDoneLabel();
    updateIndexLink(question);
    updateProgress();
    if (unfinished.checked) {
      render();
      unfinished.focus();
    }
  });
  return card;
}

const cardElements = new Map(questions.map(question => [question.id, createCard(question)]));

function render() {
  const term = norm(query.value);
  const matches = questions.filter(question => {
    if (question.group !== group || (unfinished.checked && learned.has(question.id))) return false;
    if (/^\d+$/.test(term)) return question.number === Number(term);
    return norm(question.title).includes(term);
  });
  results.textContent = matches.length ? `Карточек в списке: ${matches.length}` : 'Карточек по этому запросу нет.';
  cards.replaceChildren(...matches.map(question => cardElements.get(question.id)));
}

function selectGroup(key) {
  if (key === group) return;
  group = key;
  for (const [tabGroup, tab] of Object.entries(tabs)) {
    tab.setAttribute('aria-pressed', String(tabGroup === group));
  }
  sectionTitle.textContent = group === 'easy' ? 'Лёгкие вопросы' : 'Содержательные вопросы';
  query.value = '';
}

function revealQuestion(question) {
  const card = cardElements.get(question.id);
  if (card.parentElement !== cards) {
    selectGroup(question.group);
    query.value = '';
    if (learned.has(question.id)) unfinished.checked = false;
    render();
  }
  return card;
}

for (const question of questions) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = `#${question.id}`;
  link.textContent = question.number;
  indexLinks.set(question.id, link);
  updateIndexLink(question);
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    revealQuestion(question).focus({ preventScroll: true });
  });
  item.append(link);
  indexLists[question.group].append(item);
}

for (const [key, tab] of Object.entries(tabs)) {
  tab.addEventListener('click', () => {
    if (key === group) return;
    selectGroup(key);
    render();
  });
}

const view = document.defaultView;
if (view.matchMedia?.('(max-width: 860px)').matches) index.open = false;

function openLinkedQuestion() {
  const question = questionsById.get(view.location?.hash.slice(1));
  if (question) revealQuestion(question).scrollIntoView();
}

query.addEventListener('input', render);
unfinished.addEventListener('change', render);
view.addEventListener('hashchange', openLinkedQuestion);
updateProgress();
render();
openLinkedQuestion();
