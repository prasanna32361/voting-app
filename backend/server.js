const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;
const db = {
  polls: []
};
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 4;

function formatPoll(poll) {
  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes, 0);

  return {
    id: poll.id,
    question: poll.question,
    options: poll.options.map((option) => ({
      text: option.text,
      votes: option.votes,
      percentage: totalVotes === 0 ? 0 : Number(((option.votes / totalVotes) * 100).toFixed(2))
    })),
    totalVotes,
    createdAt: poll.createdAt
  };
}

function sortPollsByLatestFirst(polls) {
  return [...polls].sort((leftPoll, rightPoll) => {
    return new Date(rightPoll.createdAt) - new Date(leftPoll.createdAt);
  });
}

function normalizePollInput(question, options) {
  return {
    question: typeof question === "string" ? question.trim() : "",
    options: Array.isArray(options)
      ? options.map((option) => (typeof option === "string" ? option.trim() : ""))
      : []
  };
}

function validatePollInput(question, options) {
  if (!question) {
    return "Question is required";
  }

  if (!Array.isArray(options) || options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
    return `Options must contain between ${MIN_OPTIONS} and ${MAX_OPTIONS} items`;
  }

  if (options.some((option) => !option)) {
    return "Option text cannot be empty";
  }

  return null;
}

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.send("Server running");
});

app.post("/polls", (req, res) => {
  const { question, options } = normalizePollInput(req.body.question, req.body.options);
  const validationError = validatePollInput(question, options);

  if (validationError) {
    return res.status(400).json({
      error: validationError
    });
  }

  const poll = {
    id: Date.now().toString(),
    question,
    options: options.map((text) => ({ text, votes: 0 })),
    createdAt: new Date().toISOString()
  };

  db.polls.push(poll);

  return res.status(201).json(formatPoll(poll));
});

app.get("/polls", (_req, res) => {
  const polls = sortPollsByLatestFirst(db.polls).map(formatPoll);

  res.json(polls);
});

app.post("/polls/:id/vote", (req, res) => {
  const { id } = req.params;
  const { optionIndex } = req.body;
  const poll = db.polls.find((item) => item.id === id);

  if (!poll) {
    return res.status(404).json({ error: "Poll not found" });
  }

  if (
    typeof optionIndex !== "number" ||
    !Number.isInteger(optionIndex) ||
    optionIndex < 0 ||
    optionIndex >= poll.options.length
  ) {
    return res.status(400).json({ error: "Invalid option index" });
  }

  poll.options[optionIndex].votes += 1;

  return res.json(formatPoll(poll));
});

app.delete("/polls/:id", (req, res) => {
  const { id } = req.params;
  const pollIndex = db.polls.findIndex((poll) => poll.id === id);

  if (pollIndex === -1) {
    return res.status(404).json({ error: "Poll not found" });
  }

  db.polls.splice(pollIndex, 1);

  return res.json({ message: "Poll deleted successfully" });
});

app.listen(PORT);
