# Neox

A modern, responsive website featuring the **QuickTap** minigame with a persistent score leaderboard backed by Microsoft SQL Server.

## Features

- **QuickTap Game** — Click targets as fast as you can. Lives, score tracking, and localStorage high score.
- **Leaderboard** — Top 100 high scores with rank badges (gold/silver/bronze), auto-refresh, loading/error states.
- **SQL Server Backend** — Scores stored in LocalDB with validated POST/GET API.
- **Dark Theme** — Toggle button with `localStorage` persistence.
- **Responsive Design** — Mobile-friendly layout with hamburger navigation.
- **Public Tunnel** — Integrates with ngrok for sharing your site over the internet.

## Technologies

- **Backend:** Node.js, Express
- **Database:** Microsoft SQL Server (LocalDB)
- **Frontend:** HTML5, CSS3, JavaScript (vanilla)
- **Connectivity:** ngrok (public tunnel)

## Prerequisites

- [Node.js](https://nodejs.org/) (v16+)
- [Microsoft SQL Server LocalDB](https://docs.microsoft.com/en-us/sql/database-engine/configure-windows/sql-server-express-localdb) (installed with SQL Server Express)
- npm (ships with Node.js)

## Installation

```bash
git clone https://github.com/<your-username>/neox.git
cd neox
npm install
```

## Database Setup

Run the setup script to create the `ModernSiteDB` database and `Scores` table:

```bash
sqlcmd -S "(localdb)\MSSQLLocalDB" -i sql\setup.sql
```

Or run the commands manually:

```sql
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'ModernSiteDB')
BEGIN
    CREATE DATABASE ModernSiteDB;
END
GO

USE ModernSiteDB;
GO

CREATE TABLE dbo.Scores (
    Id            INT          IDENTITY(1,1) PRIMARY KEY,
    Username      NVARCHAR(50) NOT NULL,
    CurrentScore  INT          NOT NULL,
    HighScore     INT          NOT NULL,
    CreatedAt     DATETIME2    DEFAULT GETDATE()
);
GO

CREATE NONCLUSTERED INDEX IX_Scores_HighScore
    ON dbo.Scores (HighScore DESC, CreatedAt ASC);
GO
```

## Localhost Setup

```bash
npm start
```

The server starts on `http://localhost:3000`. It auto-detects your LAN IP and logs it.

### Public Tunnel (optional)

```bash
npm run public
```

This starts the server and an ngrok tunnel. Requires an ngrok authtoken:

```bash
npx ngrok config add-authtoken YOUR_AUTH_TOKEN
```

## Usage

1. Open `http://localhost:3000` in your browser.
2. Enter a username and click **Start Game**.
3. Click the colored targets before they disappear.
4. You have 3 lives — miss a target or let it expire to lose one.
5. After game over, your score is submitted to the leaderboard.
6. Visit **Leaderboard** via the navigation to see the top 100 scores.

## Folder Structure

```
neox/
├── public/
│   ├── css/
│   │   ├── style.css          # Base styles, dark theme variables
│   │   ├── game.css           # QuickTap game styles + dark overrides
│   │   └── leaderboard.css    # Leaderboard page styles + dark overrides
│   ├── js/
│   │   ├── main.js            # Nav toggle, theme toggle
│   │   ├── game.js            # QuickTap game logic, score submission
│   │   └── leaderboard.js     # Leaderboard fetch, auto-refresh
│   ├── index.html             # Homepage with game section
│   └── leaderboard.html       # Dedicated leaderboard page
├── src/
│   ├── db.js                  # LocalDB connector, auto-start, connection pool
│   └── scores.js              # Score API routes (POST, GET, GET/:username)
├── sql/
│   └── setup.sql              # Database and table creation script
├── server.js                  # Express server entry point
├── public.js                  # ngrok tunnel launcher
├── package.json
└── .gitignore
```

## API Endpoints

| Method | Endpoint                 | Description                     |
|--------|--------------------------|---------------------------------|
| POST   | `/api/scores`            | Submit a score                  |
| GET    | `/api/scores?top=N`      | Get top N scores (max 100)      |
| GET    | `/api/scores/:username`  | Get best score for a user       |

### POST `/api/scores`

```json
{
  "username": "player1",
  "currentScore": 42,
  "highScore": 42
}
```

## Future Improvements

- User authentication and registration
- Persistent best score per user (upsert rather than insert)
- Additional game modes (timed, endless, multiplayer)
- Admin dashboard for score moderation
- Docker-compose for one-command setup
- CI/CD pipeline

## License

MIT
