import { seededRandom } from '../generator';
import type { RandomSource } from '../generator';
import { getTaskView } from '../tasks';
import type { TaskCategory, TaskView } from '../tasks';
import { getSolution } from '../assessment';
import type { TaskSolution } from '../assessment';
import { renderCircuitSvg } from '../renderer';
import { changeAnswer, checkAnswer, chooseCategory, chooseTopology, chooseProfile, profileChoices, initialState, nextTask, toggleSolution, topologyChoices } from './state';
import type { PracticeState, TopologyChoice } from './state';
import { escapeHtml as html, feedbackText, measurementText, notationMarkup as notation, presentSolution, quantityLabel } from './format';

const categories: readonly { id: TaskCategory; title: string; detail: string }[] = [
  { id: 'knowledge', title: 'Grundwissen', detail: 'Grössen, Einheiten und Formeln' },
  { id: 'basic-calculation', title: 'Grundberechnungen', detail: 'Ohmsches Gesetz und Leistung' },
  { id: 'circuit-calculation', title: 'Schaltungsberechnungen', detail: 'Gesamt- und Teilgrössen' },
];
function answerMarkup(view: TaskView): string {
  if (view.format === 'choice') return `<fieldset id="choice-group" class="choice-list" aria-describedby="feedback"><legend>Wählen Sie eine Antwort.</legend>${view.options.map((option) =>
    `<label class="choice-option"><input type="radio" name="answer-option" value="${html(option.id)}" data-answer/><span>${notation(option.text)}</span></label>`).join('')}</fieldset>`;
  return `<label class="answer-label" for="answer-value">Ihre Antwort für ${notation(quantityLabel(view.target, view.category))}<span class="sr-only"> in ${html(view.target.unit)}</span></label>
    <div class="number-entry"><input id="answer-value" name="answer-value" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" aria-describedby="answer-help feedback" data-answer/><span aria-hidden="true">${html(view.target.unit)}</span></div>
    <p id="answer-help" class="input-help">Dezimalpunkt oder Dezimalkomma möglich. Geben Sie nur den Zahlenwert ein.</p>`;
}
function taskMarkup(view: TaskView): string {
  let circuit = '';
  if (view.format === 'numeric' && view.circuit) {
    const drawing = renderCircuitSvg(view.circuit, { idPrefix: 'task-circuit' });
    circuit = drawing.ok ? `<figure class="circuit-figure" style="--diagram-min-width:${Math.ceil(drawing.layout.width * 0.75)}px"><div class="circuit-scroll" role="region" tabindex="0" aria-label="Schaltbild" aria-describedby="circuit-help">${drawing.svg}</div><figcaption>Gegebene Schaltung<span id="circuit-help" class="scroll-hint"> · Bei Bedarf horizontal verschieben. Mit der Tastatur: Links- und Rechtspfeil.</span></figcaption></figure>`
      : '<p role="alert">Für diese Schaltung ist keine Darstellung verfügbar.</p>';
  }
  const category = categories.find((item) => item.id === view.category)!;
  const givens = view.format === 'numeric' && view.givens.length ? `<section class="givens" aria-label="Gegebene Werte"><h2>${view.circuit ? 'Zusätzlich gegeben' : 'Gegeben'}</h2><dl>${view.givens.map((given) =>
    `<div><dt>${notation(quantityLabel(given, view.category))}</dt><dd>${html(measurementText(given))}</dd></div>`).join('')}</dl></section>` : '';
  return `<section class="task-card" aria-labelledby="task-heading"><header class="task-header"><p class="eyebrow">${html(category.title)}</p><h1 id="task-heading" tabindex="-1">${notation(view.prompt)}</h1></header>
    <div class="task-workspace ${circuit ? 'with-circuit' : 'without-circuit'}">${circuit}<div class="answer-panel">${givens}
      <form id="answer-form" novalidate>${answerMarkup(view)}<div class="task-actions"><button class="button primary" type="submit">Antwort prüfen</button><button class="button secondary" type="button" data-action="solution" aria-expanded="false" aria-controls="solution">${view.format === 'choice' ? 'Erklärung anzeigen' : 'Lösungsweg anzeigen'}</button></div></form>
      <div id="feedback" class="feedback" role="status" aria-live="polite" aria-atomic="true"></div>
    </div></div><section id="solution" class="solution" aria-labelledby="solution-heading" hidden></section></section>`;
}
function solutionMarkup(solution: TaskSolution, view: TaskView): string {
  if (solution.format === 'choice') return `<h2 id="solution-heading">Erklärung</h2><p>${html(solution.explanation)}</p>`;
  return `<h2 id="solution-heading">Lösungsweg</h2>${presentSolution(solution, view.category).map((step, index) => `<div class="solution-step"><h3>Schritt ${index + 1}</h3>${step.explanation ? `<p>${notation(step.explanation)}</p>` : ''}<p class="formula">${notation(step.rule)}</p>${step.substitution !== step.result ? `<p>${notation(step.substitution)}</p>` : ''}<p class="solution-result">${notation(step.result)}</p></div>`).join('')}`;
}

/** Full tasks stay here; task markup receives only getTaskView(). */
export function mountApp(root: HTMLElement, random: RandomSource = seededRandom(crypto.getRandomValues(new Uint32Array(1))[0])): void {
  let state: PracticeState = nextTask(initialState(), random);
  function render(focus: false | 'heading' | 'topology' | 'profile' = false): void {
    const view = state.task ? getTaskView(state.task) : null;
    root.innerHTML = `<header class="site-header"><div class="brand"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M2 16h6m16 0h6M8 10h16v12H8z" stroke="currentColor" stroke-width="2.5"/></svg></span><span>ElectroLab</span></div><p>Grundlagen der Elektrotechnik</p></header>
      <main class="page-shell"><section class="practice-controls" aria-label="Aufgabenauswahl"><div class="controls-heading"><div><p class="eyebrow">Üben und verstehen</p><h2>Wählen Sie Ihren Übungsbereich.</h2></div><button type="button" class="button new-task" data-action="next"><span aria-hidden="true">↻</span> Neue Aufgabe</button></div>
      <div class="category-options" role="group" aria-label="Aufgabenkategorie">${categories.map((item) => `<button type="button" class="category-button" data-category="${item.id}" aria-pressed="${state.category === item.id}"><span>${item.title}</span><small>${item.detail}</small></button>`).join('')}</div>
      ${state.category === 'circuit-calculation' ? `<div class="circuit-controls"><div class="topology-control"><label for="topology-select">Schaltung</label><select id="topology-select"><option value="random" ${state.topology === 'random' ? 'selected' : ''}>Zufall · alle Schaltungen</option>${topologyChoices.map((item) => `<option value="${item.id}" ${state.topology === item.id ? 'selected' : ''}>${item.label}</option>`).join('')}</select></div><div class="topology-control"><label for="profile-select">Übungsprofil</label><select id="profile-select" aria-describedby="profile-help">${profileChoices.map((item) => `<option value="${item.id}" ${state.profile === item.id ? 'selected' : ''}>${item.label}</option>`).join('')}</select></div></div><p id="profile-help" class="profile-help">${profileChoices.find((item) => item.id === state.profile)!.detail}</p>` : ''}</section>
      ${view ? taskMarkup(view) : `<section class="task-card error-card" role="alert"><h1>Keine Aufgabe verfügbar</h1><p>${html(state.error ?? 'Wählen Sie eine neue Aufgabe.')}</p></section>`}
      <footer class="site-footer">ElectroLab · Elektrotechnische Grundlagen üben</footer></main>`;
    const selector = focus === 'heading' ? '#task-heading' : focus === 'topology' ? '#topology-select' : focus === 'profile' ? '#profile-select' : '';
    if (selector) root.querySelector<HTMLElement>(selector)?.focus();
  }
  function updateFeedback(): void {
    const region = root.querySelector<HTMLElement>('#feedback');
    if (!region) return;
    if (!state.feedback || !state.task) { region.innerHTML = ''; region.removeAttribute('data-status'); }
    else {
      const message = feedbackText(state.feedback, state.task.format);
      region.dataset.status = state.feedback.status;
      region.innerHTML = `<strong>${html(message.title)}</strong><p>${html(message.detail)}</p>`;
    }
    root.querySelector('#answer-value')?.setAttribute('aria-invalid', String(state.feedback?.status === 'invalid'));
  }
  root.addEventListener('input', (event) => {
    const input = event.target;
    if (input instanceof HTMLInputElement && input.id === 'answer-value') {
      state = changeAnswer(state, { format: 'numeric', text: input.value }); updateFeedback();
    }
  });
  root.addEventListener('change', (event) => {
    const element = event.target;
    if (element instanceof HTMLSelectElement && element.id === 'topology-select') {
      if (element.value === 'random' || topologyChoices.some((item) => item.id === element.value)) {
        state = chooseTopology(state, element.value as TopologyChoice, random); render('topology');
      }
    } else if (element instanceof HTMLSelectElement && element.id === 'profile-select') {
      const profile = profileChoices.find((item) => item.id === element.value);
      if (profile) { state = chooseProfile(state, profile.id, random); render('profile'); }
    } else if (element instanceof HTMLInputElement && element.name === 'answer-option') {
      state = changeAnswer(state, { format: 'choice', optionId: element.value }); updateFeedback();
    }
  });
  root.addEventListener('submit', (event) => {
    if (!(event.target instanceof HTMLFormElement) || event.target.id !== 'answer-form') return;
    event.preventDefault(); state = checkAnswer(state); updateFeedback();
  });
  root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button');
    if (!button) return;
    const category = categories.find((item) => item.id === button.dataset.category);
    if (category) { state = chooseCategory(state, category.id, random); render('heading'); return; }
    if (button.dataset.action === 'next') { state = nextTask(state, random); render('heading'); return; }
    if (button.dataset.action === 'solution' && state.task) {
      const task = state.task;
      state = toggleSolution(state);
      const region = root.querySelector<HTMLElement>('#solution')!;
      region.hidden = !state.solutionVisible;
      region.innerHTML = state.solutionVisible ? solutionMarkup(getSolution(task), getTaskView(task)) : '';
      button.setAttribute('aria-expanded', String(state.solutionVisible));
      button.textContent = state.solutionVisible ? 'Lösung ausblenden' : task.format === 'choice' ? 'Erklärung anzeigen' : 'Lösungsweg anzeigen';
    }
  });
  render();
}
