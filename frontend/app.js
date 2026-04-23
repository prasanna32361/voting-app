const API_URL = "http://localhost:3000";
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 4;

const pollForm = document.getElementById("poll-form");
const questionInput = document.getElementById("question");
const optionsContainer = document.getElementById("options-container");
const addOptionButton = document.getElementById("add-option-btn");
const pollsList = document.getElementById("polls-list");
const formStatus = document.getElementById("form-status");
const pollsStatus = document.getElementById("polls-status");

function getOptionRows() {
  return Array.from(optionsContainer.children);
}

function getOptionInputs() {
  return Array.from(optionsContainer.querySelectorAll('input[name="option"]'));
}

function getVoteStorageKey(pollId) {
  return `voted_${pollId}`;
}

function hasUserVoted(pollId) {
  return localStorage.getItem(getVoteStorageKey(pollId)) === "true";
}

function markPollAsVoted(pollId) {
  localStorage.setItem(getVoteStorageKey(pollId), "true");
}

function clearPollVoteState(pollId) {
  localStorage.removeItem(getVoteStorageKey(pollId));
}

function setStatusMessage(element, message, type = "") {
  element.textContent = message;
  element.className = `status-message ${type}`.trim();
}

function setFormStatus(message, type = "") {
  setStatusMessage(formStatus, message, type);
}

function setPollsStatus(message, type = "") {
  setStatusMessage(pollsStatus, message, type);
}

function createOptionInput(optionNumber, value = "") {
  const input = document.createElement("input");
  input.type = "text";
  input.name = "option";
  input.placeholder = `Option ${optionNumber}`;
  input.required = true;
  input.value = value;
  return input;
}

function createRemoveOptionButton(onRemove) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Remove";
  button.addEventListener("click", onRemove);
  return button;
}

function createOptionRow(value = "") {
  const row = document.createElement("div");
  const nextOptionNumber = getOptionRows().length + 1;

  row.className = "option-row";

  const input = createOptionInput(nextOptionNumber, value);
  const removeButton = createRemoveOptionButton(() => removeOptionRow(row));

  row.append(input, removeButton);
  return row;
}

function updateOptionRowState() {
  const optionRows = getOptionRows();
  const canRemove = optionRows.length > MIN_OPTIONS;

  optionRows.forEach((row, index) => {
    const input = row.querySelector('input[name="option"]');
    const removeButton = row.querySelector("button");

    input.placeholder = `Option ${index + 1}`;
    removeButton.disabled = !canRemove;
  });

  addOptionButton.disabled = optionRows.length >= MAX_OPTIONS;
}

function addOptionRow(value = "") {
  if (getOptionRows().length >= MAX_OPTIONS) {
    return;
  }

  optionsContainer.appendChild(createOptionRow(value));
  updateOptionRowState();
}

function removeOptionRow(row) {
  if (getOptionRows().length <= MIN_OPTIONS) {
    return;
  }

  row.remove();
  updateOptionRowState();
}

function rebuildInitialOptionRows() {
  const existingValues = getOptionInputs().map((input) => input.value);

  optionsContainer.innerHTML = "";
  existingValues.forEach((value) => addOptionRow(value));
  updateOptionRowState();
}

function resetPollForm() {
  questionInput.value = "";
  optionsContainer.innerHTML = "";

  for (let index = 0; index < MIN_OPTIONS; index += 1) {
    addOptionRow();
  }

  updateOptionRowState();
}

function setPollFormLoading(isLoading) {
  const submitButton = pollForm.querySelector('button[type="submit"]');
  const optionRows = getOptionRows();
  const canRemove = optionRows.length > MIN_OPTIONS;

  submitButton.disabled = isLoading;
  addOptionButton.disabled = isLoading || optionRows.length >= MAX_OPTIONS;
  questionInput.disabled = isLoading;

  optionRows.forEach((row) => {
    const input = row.querySelector('input[name="option"]');
    const removeButton = row.querySelector("button");

    input.disabled = isLoading;
    removeButton.disabled = isLoading || !canRemove;
  });
}

function getPollFormPayload() {
  return {
    question: questionInput.value.trim(),
    options: getOptionInputs()
      .map((input) => input.value.trim())
      .filter(Boolean)
  };
}

function createResultsMarkup(options) {
  return options
    .map(
      (option) => `
        <div class="result-row">
          <div class="result-header">
            <span>${option.text}</span>
            <span>${option.percentage}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${option.percentage}%"></div>
          </div>
          <p class="vote-count">${option.votes} votes</p>
        </div>
      `
    )
    .join("");
}

function createOptionButtonsMarkup(poll) {
  const isVotingDisabled = hasUserVoted(poll.id);

  return poll.options
    .map(
      (option, index) => `
        <button
          type="button"
          class="option-button"
          data-poll-id="${poll.id}"
          data-option-index="${index}"
          ${isVotingDisabled ? "disabled" : ""}
        >
          ${option.text}
        </button>
      `
    )
    .join("");
}

function createPollCardMarkup(poll, showResults = false) {
  const shouldShowResults = showResults || hasUserVoted(poll.id);

  return `
    <article class="poll-card" data-poll-id="${poll.id}">
      <div class="poll-card-header">
        <h3>${poll.question}</h3>
        <button type="button" class="delete-button" data-delete-poll-id="${poll.id}">Delete</button>
      </div>
      ${
        shouldShowResults
          ? `
            <p class="poll-total-votes">Total votes: ${poll.totalVotes}</p>
            <div class="poll-results">${createResultsMarkup(poll.options)}</div>
          `
          : `
            <div class="poll-options">${createOptionButtonsMarkup(poll)}</div>
          `
      }
    </article>
  `;
}

function renderEmptyState() {
  setPollsStatus("");
  pollsList.innerHTML = `
    <div class="empty-state">
      <h3>No polls yet</h3>
      <p>Create the first poll to start collecting votes.</p>
    </div>
  `;
}

function renderPolls(polls) {
  if (!polls.length) {
    renderEmptyState();
    return;
  }

  const sortedPolls = [...polls].sort((leftPoll, rightPoll) => {
    return new Date(rightPoll.createdAt) - new Date(leftPoll.createdAt);
  });

  pollsList.innerHTML = sortedPolls.map((poll) => createPollCardMarkup(poll)).join("");
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

async function sendRequest(url, options = {}) {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response;
}

async function loadPolls() {
  setPollsStatus("Loading polls...", "is-loading");
  pollsList.innerHTML = "";

  try {
    const polls = await fetchJson(`${API_URL}/polls`);
    setPollsStatus("");
    renderPolls(polls);
  } catch (_error) {
    setPollsStatus("Unable to load polls right now.", "is-error");
    pollsList.innerHTML = "";
  }
}

async function submitPollForm(event) {
  event.preventDefault();
  setFormStatus("");
  setPollFormLoading(true);

  try {
    await fetchJson(`${API_URL}/polls`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(getPollFormPayload())
    });

    resetPollForm();
    setFormStatus("Poll created successfully.", "is-success");
    await loadPolls();
  } catch (_error) {
    setFormStatus("Unable to create poll. Please check your inputs and try again.", "is-error");
  } finally {
    setPollFormLoading(false);
  }
}

function disableVoteButtons(buttons, isDisabled) {
  buttons.forEach((button) => {
    button.disabled = isDisabled;
  });
}

async function deletePoll(pollId, deleteButton) {
  deleteButton.disabled = true;
  setPollsStatus("");

  try {
    await sendRequest(`${API_URL}/polls/${pollId}`, {
      method: "DELETE"
    });

    clearPollVoteState(pollId);
    await loadPolls();
  } catch (_error) {
    deleteButton.disabled = false;
    setPollsStatus("Unable to delete poll right now.", "is-error");
  }
}

async function submitVote(button) {
  const pollId = button.dataset.pollId;
  const optionIndex = Number(button.dataset.optionIndex);
  const card = button.closest(".poll-card");
  const voteButtons = Array.from(card.querySelectorAll(".option-button"));

  disableVoteButtons(voteButtons, true);
  setPollsStatus("");

  try {
    const updatedPoll = await fetchJson(`${API_URL}/polls/${pollId}/vote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ optionIndex })
    });

    markPollAsVoted(pollId);
    card.outerHTML = createPollCardMarkup(updatedPoll, true);
  } catch (_error) {
    disableVoteButtons(voteButtons, false);
    setPollsStatus("Unable to submit vote right now.", "is-error");
  }
}

function handleAddOptionClick() {
  addOptionRow();
}

async function handlePollListClick(event) {
  const deleteButton = event.target.closest(".delete-button");

  if (deleteButton) {
    await deletePoll(deleteButton.dataset.deletePollId, deleteButton);
    return;
  }

  const voteButton = event.target.closest(".option-button");

  if (voteButton) {
    await submitVote(voteButton);
  }
}

function initializeOptionRows() {
  rebuildInitialOptionRows();
}

function initializeApp() {
  addOptionButton.addEventListener("click", handleAddOptionClick);
  pollForm.addEventListener("submit", submitPollForm);
  pollsList.addEventListener("click", handlePollListClick);

  initializeOptionRows();
  loadPolls();
}

initializeApp();
