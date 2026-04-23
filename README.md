# Poll App

Poll App is a simple full-stack voting application built with an Express backend and a vanilla HTML, CSS, and JavaScript frontend. It lets users create polls, vote on options, view live results with percentages and progress bars, and delete polls.

## Features

- Create polls with 2 to 4 options
- View all polls in latest-first order
- Vote on a poll option
- Show total votes and percentage for each option
- Prevent repeat voting in the same browser using `localStorage`
- Delete polls
- Display loading, error, and empty states

## Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express
- Middleware: CORS, Express JSON parsing
- Storage: In-memory JavaScript object
- Client state: `localStorage`

## Project Structure

```text
project/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js
└── README.md
```

## Getting Started

### Run the Backend

1. Open a terminal in `project/backend`
2. Install dependencies:

```bash
npm install
```

3. Start the server:

```bash
npm start
```

4. The API will run at `http://localhost:3000`

### Open the Frontend

1. Open the `project/frontend` folder
2. Open `index.html` in a browser
3. Make sure the backend is already running on `http://localhost:3000`

## API Endpoints

### `GET /`

Health check route.

Response:

```text
Server running
```

### `POST /polls`

Create a new poll.

Request body:

```json
{
  "question": "What is your favorite language?",
  "options": ["JavaScript", "Python"]
}
```

Validation rules:

- `question` is required
- `options` must contain at least 2 items
- `options` can contain at most 4 items
- option text cannot be empty

Success response:

```json
{
  "id": "1712345678901",
  "question": "What is your favorite language?",
  "options": [
    { "text": "JavaScript", "votes": 0, "percentage": 0 },
    { "text": "Python", "votes": 0, "percentage": 0 }
  ],
  "totalVotes": 0,
  "createdAt": "2026-04-22T10:00:00.000Z"
}
```

Error response:

```json
{
  "error": "Question is required"
}
```

### `GET /polls`

Return all polls in latest-first order.

Each poll includes:

- `id`
- `question`
- `options`
- `totalVotes`
- `createdAt`

Each option includes:

- `text`
- `votes`
- `percentage`

### `POST /polls/:id/vote`

Vote for an option in a poll.

Request body:

```json
{
  "optionIndex": 0
}
```

Success response:

```json
{
  "id": "1712345678901",
  "question": "What is your favorite language?",
  "options": [
    { "text": "JavaScript", "votes": 1, "percentage": 100 },
    { "text": "Python", "votes": 0, "percentage": 0 }
  ],
  "totalVotes": 1,
  "createdAt": "2026-04-22T10:00:00.000Z"
}
```

### `DELETE /polls/:id`

Delete a poll by id.

Success response:

```json
{
  "message": "Poll deleted successfully"
}
```

## Notes

- Poll data is stored in memory, so restarting the backend clears all polls
- Vote restriction is browser-based and stored with `localStorage`
