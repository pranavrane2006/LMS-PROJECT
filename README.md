# LMS Enrollment Backend

A backend module for a Learning Management System (LMS), built using Node.js, Express.js, and MongoDB.

## Features

- Student enrollment in courses
- Prevent duplicate course enrollment
- Fetch all enrolled courses of a student
- Check enrollment status
- JWT-based authentication
- Input validation and error handling
- MongoDB database integration

## Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- Postman

## Project Structure

```text
LMS-Enrollment-Module/
├── src/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── server.js
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Installation

1. Clone the repository:

```bash
git clone https://github.com/Gaurav7785/LMS-Enrollment-Module.git
```

2. Open the project directory:

```bash
cd LMS-Enrollment-Module
```

3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file in the root directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

5. Start the development server:

```bash
npm run dev
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/test-login` | Generate a temporary test token |
| POST | `/api/enrollments/:courseId` | Enroll student in a course |
| GET | `/api/enrollments/my-courses` | Fetch student's enrolled courses |
| GET | `/api/enrollments/check/:courseId` | Check enrollment status |

All enrollment endpoints require a Bearer Token.

**Note:** The test-login endpoint is intended only for local development and must be removed or replaced with real authentication before production deployment.

## Testing

APIs have been tested using Postman, including:

- Successful enrollment
- Duplicate enrollment prevention
- Fetch enrolled courses
- Enrollment status checking
- Invalid course ID validation
- Course not found handling
- Unauthorized access prevention

## Author

Gaurav7785

GitHub: https://github.com/Gaurav7785
