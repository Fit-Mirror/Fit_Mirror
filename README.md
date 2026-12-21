# Fit Mirror

Fit Mirror is a social fitness application where users can replicate workouts created by others and receive feedback based on performance. The system is designed to compare user movement against a reference and reward successful attempts.

---

## Project Overview

This project demonstrates a full application flow for a fitness platform that combines user interaction, scoring logic, and a reward system.

Users can:
- Browse workouts created by others  
- Attempt to replicate movements  
- Receive a similarity score  
- Earn rewards based on performance  

The current version focuses on delivering a functional MVP with a clear architecture for future expansion.

---

## Tech Stack

Frontend  
- React  

Backend / Data  
- Supabase  

Blockchain Integration  
- Solana  
- Phantom Wallet  

---

## Current Functionality

- Workout browsing interface  
- Workout detail view  
- Simulated attempt flow  
- Basic scoring system  
- Reward logic integration (mocked / partial)  

---

## Installation

### Prerequisites

Make sure you have the following installed:
- Node.js (v16 or higher recommended)
- npm (comes with Node)

---

### 1. Clone the repository

```bash
git clone https://github.com/kurayamidesu6/Fit_Mirror.git
cd Fit_Mirror

## Account signup

The web app uses the Fit Mirror Fastify API for signup, code verification, and
sign-in. It defaults to the production API. Set `VITE_FIT_MIRROR_API_URL` if
you need another API environment, and allow the web origin on that backend.
Keep the frontend and backend pointed at the same Supabase project.

In Supabase Auth, keep email confirmation enabled and include
`{{ .Token }}` in the **Confirm sign up** email template. Configure custom SMTP
or a Send Email hook to deliver codes to users outside the project team.
