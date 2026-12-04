# StudySpace – Student Task Management System

## 1. Project Description

StudySpace is a web-based student task management application developed using React, Vite and Supabase. It helps students organise academic tasks, manage subjects, track daily study goals and improve their productivity.

## 2. Technologies Used

- React + Vite – Frontend
- Supabase Authentication – User registration and login
- Supabase PostgreSQL – Database
- Supabase Edge Functions – Backend task operations
- Supabase Realtime – Real-time updates
- Vercel – Frontend deployment

## 3. Main Features

- User Registration and Login
- Task Management (Create, Read, Update and Delete)
- Subject Management
- Task Categories and Due Dates
- Calendar View
- Pomodoro Study Timer
- Study Goals and Daily Streak

## 4. Installation and Setup

### Prerequisites
- Node.js and npm
- Git
- Supabase account

### Step 1: Clone the Repository

```bash
git clone https://github.com/zulaikha-source/SSE3308.git
cd SSE3308/SSE3308
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Replace the placeholder values with your Supabase Project URL and Publishable Key.

### Step 4: Run the Application

```bash
npm run dev
```

Open the local URL displayed in the terminal.

## 5. Backend Setup

StudySpace uses Supabase for authentication, PostgreSQL database storage, realtime updates and backend operations.

The deployed Supabase Edge Functions are:
- create-task
- edit-task
- toggle-task
- delete-task

The database uses Row Level Security (RLS) policies to protect user data.

## 6. Deployment

The frontend application is deployed using Vercel.

Live Website: https://studyspace-cyan-nu.vercel.app/

The frontend connects to the Supabase backend using the configured environment variables.