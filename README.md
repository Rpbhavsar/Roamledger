# RoamLedger ✈️

### Every journey has a story.

RoamLedger is a premium travel and personal finance management application designed to help users manage everyday expenses, travel budgets, transactions and shared expenses in one place.

## Features

- 🔐 Secure registration and login
- 👤 Role-based authorization (Admin and User)
- 💰 Income and expense tracking
- 📊 Interactive financial dashboard
- ✈️ Trip management and trip expenses
- 💳 Budget management
- 🤝 Shared expense management
- 📈 Financial analytics
- 🔒 User-specific data protection
- 📱 Responsive premium UI

## Technology Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS
- Lucide React
- Recharts

**Backend**
- Node.js
- Express.js
- JWT Authentication
- bcrypt

**Database**
- MySQL 9.6

## Project Structure

```text
RoamLedger/
├── backend/
│   ├── src/
│   ├── scripts/
│   └── package.json
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   └── utils/
├── public/
├── index.html
└── package.json
```

## Local Installation

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd RoamLedger
```

Install frontend dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
npm --prefix backend install
```

Configure your environment variables using the provided `.env.example` files.

Start the frontend:

```bash
npm run dev
```

Start the backend in another terminal:

```bash
npm --prefix backend start
```

## Environment Configuration

Configure the backend `.env` with your MySQL connection settings and JWT secret.

Never commit real credentials or private environment files.

## Deployment

- Frontend: Vercel
- Backend: Node.js hosting platform
- Database: MySQL cloud hosting

## Project Status

Actively developed.

## Author

Developed as RoamLedger – Trip & Personal Expense Studio.

**Every journey has a story.**
