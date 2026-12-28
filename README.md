# Instant Chat

A one-to-one chat website. A message reaches the other person the moment it is sent, without refreshing the page.

**Live site:** https://instant-chat-frontend-side.vercel.app/

You can test it without an account: press **Try demo**, and a bot answers your messages.

**Video of the first version:** https://drive.google.com/file/d/13scE17wpIXxGR5eGrWZ2UMwdS0512GYI/view

![Login page](client/public/preview.png)

## What it does

- Create an account and login. Passwords are saved only as a bcrypt hash.
- Send text and photos, and get them live.
- See who is online, when a person was last seen, and when he is typing.
- See how many messages are unread, for each person and in the browser tab.
- One tick when a message is saved, two gold ticks when it is seen.
- Change your name, photo and bio.
- Guest demo. Guest accounts are deleted after one day.
- Works on phones and laptops.

## How one message travels

```
Sender's browser (React)
   |  POST /api/messages/send/:id   with the login token
   v
Server (Node.js, Express)
   |  1. checks the token
   |  2. saves the message in MongoDB   (a photo goes to Cloudinary, MongoDB keeps its link)
   |  3. sends it to the receiver through Socket.IO
   v
Receiver's browser shows it at once
```

The live connection can break, for example when the internet changes. So the browser also asks the database again after it connects, and every few seconds while the connection is off. No message is lost.

## Built with

- **Frontend:** React, React Router, Tailwind CSS, Vite
- **Backend:** Node.js, Express, Socket.IO
- **Database:** MongoDB with Mongoose
- **Login:** JWT and bcrypt
- **Photos:** Cloudinary
- **Hosting:** Vercel

## Folders

```
client/src
  context/        AuthContext (login, live connection), ChatContext (people, messages, live events)
  components/     ChatSidebar, ChatContainer, MessageBox, Bubble, RightSidebar...
  pages/          LoginPage, HomePage, ProfilePage
  lib/            server calls, token, photo and time helpers

server
  server.js       starts Express and joins everything
  lib/socket.js   live connection: who is online, new message, typing, seen
  lib/demo.js     guest login and the demo bot
  lib/db.js       MongoDB connection
  lib/settings.js names of the settings and keys
  models/         User and Message
  controllers/    login, profile, people list, messages, health check
  middleware/     auth.js (checks the token), error.js (all errors come here)
```

## Run it on your computer

You need Node.js 22, a MongoDB database (MongoDB Atlas has a free one) and a free Cloudinary account.

1. Get the code.

   ```bash
   git clone https://github.com/DHANDEAJAYKUMAR/INSTANT_CHAT.git
   cd INSTANT_CHAT
   ```

2. Start the server.

   ```bash
   cd server
   npm install
   cp .env.example .env     # then fill your own values in .env
   npm run dev
   ```

3. Start the website in a second terminal.

   ```bash
   cd client
   npm install
   npm run dev
   ```

Open http://localhost:5173. To check that the database and the photo keys are working, open http://localhost:5000/api/health.

## API

| Method | Address | Work |
| --- | --- | --- |
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/demo` | Enter as a guest |
| GET | `/api/auth/check` | Who am I (uses the saved token) |
| PUT | `/api/auth/update-profile` | Change name, bio, photo |
| GET | `/api/messages/users` | People, with last message and unread count |
| GET | `/api/messages/:id` | Messages with one person |
| POST | `/api/messages/send/:id` | Send text or a photo |
| PUT | `/api/messages/seen/:id` | Mark messages as seen |
| GET | `/api/health` | Shows what is working |

Live events (Socket.IO): `newMessage`, `messagesSeen`, `typing`, `getOnlineUsers`.

## Author

Ajay Kumar Dhande, https://github.com/DHANDEAJAYKUMAR
