# WHODUNNIT404

This project is developed with Node.js, Express, and TypeScript to manage a murder mystery game.

---

## Development Team

- **Valeria Martín** - [@Val-264](https://github.com/Val-264)
- **José Gibrán** - [@fvsjxsee](https://github.com/fvsjxsee)

---

## Technologies Used

- **Execution Environment:** Node.js
- **Frontend:** HTML, CSS, JavaScript
- **Backend:** TypeScript
- **Web Framework:** Express
- **Database:** MongoDB (Mongoose)
- **Testing:** Vitest
- **Version Control:** Git / GitHub (Gitflow)

---

## Project Structure

```text
WHODUNNIT404/
├── backend/
│   ├── src/
│   │   ├── config/          # Database and environment configuration
│   │   ├── controllers/     # Request handlers (HTTP)
│   │   ├── dtos/            # Data Transfer Objects for validation and responses
│   │   ├── middlewares/     # Custom Express middlewares (JWT auth, validation, errors)
│   │   ├── models/          # Mongoose schemas and models
│   │   ├── routes/          # API endpoint definitions
│   │   ├── seeders/         # Initial game data and dialogue seeders
│   │   ├── services/        # Business logic
│   │   ├── types/           # TypeScript custom definitions and interfaces
│   │   ├── utils/           # Reusable validation helpers
│   │   ├── app.ts           # Express application setup
│   │   └── server.ts        # HTTP server entry point
│   ├── tests/               # Automated unit test suite (Vitest)
│   │   ├── controllers/     # Controller unit tests
│   │   ├── dtos/            # DTO unit tests
│   │   ├── middlewares/     # Auth middleware unit tests
│   │   ├── services/        # Business logic unit tests
│   │   ├── app.test.ts      # Basic app health tests
│   │   └── tsconfig.json    # TypeScript config for tests
│   ├── .env.example         # Template for environment variables
│   ├── .env.test.example    # Template for test environment variables
│   ├── package.json         # Backend dependencies and scripts
│   ├── tsconfig.json        # TypeScript compiler configuration
│   └── vitest.config.mts    # Vitest configuration file
└── frontend/
    ├── css/                 # View-specific and layout stylesheets
    ├── js/                  # Client-side logic, API calls, and board state
    └── pages/               # HTML views (login, register, menu, map, scene, board, accuse, profile)
```
