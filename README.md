# Second Home Animal Shelter
 · CSC 448 Programming Assignment 2

Second Home is a fictional Kansas City shelter. React renders the website, Express provides the Node.js API, and MongoDB stores accounts, sessions, animal profiles, adoption applications, volunteer applications, and contact messages.

## Run locally

Install Node.js 22 or newer and start MongoDB Community Server locally. You can also use a MongoDB Atlas connection string. Run these commands from the folder containing this README.

```bash
npm ci
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env`. In `.env`, set an administrator email and password and update `MONGODB_URI` if needed. Keep `.env` private.

```bash
npm run seed
npm run dev
```

Open http://localhost:5173. Development mode uses API port 3000. If you change the API port, update the Vite proxy target too. The seed creates four example animals and the admin account. Rerunning the seed preserves edits to existing seed profiles and does not change the password of an existing administrator.

For a production build served by Express, stop the development server and run:

```bash
npm run build
npm start
```

Open http://localhost:3000.

## Use the website

- **Adopt** has the animal directory. Combine keyword search with type, breed, age, size, gender, and status filters. Open a profile for health, care, and adoption details.
- **My account** lets members update their contact information, see saved animals, and track submitted adoption applications. Sign in to save favorites and apply for an available animal.
- **Volunteer** lists opportunities and schedules and accepts volunteer applications.
- **Contact** lists sample shelter hours and contact details. Messages arrive in the admin inbox, with an animal attached when selected. Social links are placeholders for the fictional shelter.
- **Admin** appears after you sign in using the seeded administrator. Add, edit, and remove animal profiles. Review adoption applications, volunteer registrations, and messages in their respective tabs. Application decisions and the public animal status are updated independently so staff can handle multiple applicants per animal.

## Source overview

- `src/main.jsx` contains routing and the public and member pages.
- `src/ui.jsx` contains form controls, animal cards, and the API client.
- `src/admin.jsx` contains the administrator dashboard.
- `server/index.js` validates requests and enforces member and admin access.
- `server/db.js` initializes MongoDB and creates indexes for uniqueness and session expiry.
- `server/accounts.js` hashes passwords with scrypt and hashes session tokens before storing them.
- `server/seed.js` provisions the sample data and initial administrator account.

## Photos

We selected these example images from Unsplash for the fictional animal profiles. The shelter owns no real animal profiles or social accounts.

- [Maple](https://images.unsplash.com/photo-1552053831-71594a27632d)
- [Miso](https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba)
- [Olive](https://images.unsplash.com/photo-1543466835-00a7907e9de1)
- [Pepper](https://images.unsplash.com/photo-1533738363-b7f9aef128ce)

## Demonstration video

The accompanying `second-home-demo.mp4` is a silent screen recording using a disposable MongoDB database. It shows searching and filtering, animal care details, registration, adoption applications and favorites, volunteer registration, an animal-specific message, administrator workflows, and the applicant seeing the updated status.
