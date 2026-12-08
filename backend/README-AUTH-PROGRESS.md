# Authentication, Progress, Quiz and Certificate module

This folder is designed to be copied into the existing `backend/` directory.
It does not include or replace `app.js`, Course.js, Lesson.js, or database configuration.

## 1. Install dependencies

From the existing backend directory:

```bash
npm install bcryptjs jsonwebtoken pdfkit
```

Make sure your project already has `express` and `mongoose`.

## 2. Environment variables

Add these to your existing `.env` (do not delete existing variables):

```env
JWT_SECRET=replace_this_with_a_long_random_secret
JWT_EXPIRES_IN=7d
INSTRUCTOR_REGISTRATION_CODE=replace_with_a_private_invite_code
```

Never commit `.env` to GitHub.

## 3. Coordinate before integration

Do not edit app.js until Pranav approves integration. Then add these mounts to the existing app.js:

```js
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/progress", require("./routes/progressRoutes"));
app.use("/api/quizzes", require("./routes/quizRoutes"));
```

Do not replace the existing app.js. Add the mounts alongside the team's existing routes.

## 4. Important Course/Lesson compatibility check

The progress controller currently expects:
- `Course` model at `backend/models/Course.js`
- `Lesson` model at `backend/models/Lesson.js`
- each Lesson has a parent reference named `courseId` OR `course`

If your Lesson model uses a different field (for example `course_id`), update the two queries in `controllers/progressController.js` before integration. Confirm this with the teammate who owns Course/Lesson.

The Course model should be registered as `Course` and Lesson as `Lesson` (normal Mongoose model names).

## 5. API examples

### Register student
POST `/api/auth/register`
```json
{
  "name": "Test Student",
  "email": "student@example.com",
  "password": "Password123",
  "role": "student"
}
```

### Register instructor
POST `/api/auth/register`
```json
{
  "name": "Test Instructor",
  "email": "instructor@example.com",
  "password": "Password123",
  "role": "instructor",
  "instructorCode": "YOUR_PRIVATE_INVITE_CODE"
}
```

### Login
POST `/api/auth/login`
```json
{
  "email": "student@example.com",
  "password": "Password123"
}
```
Copy `token` from the response. For protected APIs use:
`Authorization: Bearer YOUR_TOKEN`

### Mark lesson completed
POST `/api/progress/complete`
```json
{
  "courseId": "YOUR_COURSE_OBJECT_ID",
  "lessonId": "YOUR_LESSON_OBJECT_ID"
}
```

### Get progress
GET `/api/progress/YOUR_COURSE_OBJECT_ID`

### Create quiz (instructor token)
POST `/api/quizzes`
```json
{
  "title": "JavaScript Basics",
  "courseId": "YOUR_COURSE_OBJECT_ID",
  "passPercentage": 60,
  "questions": [
    {
      "question": "Which keyword declares a block-scoped variable?",
      "options": [
        { "text": "var", "isCorrect": false },
        { "text": "let", "isCorrect": true },
        { "text": "print", "isCorrect": false }
      ]
    }
  ]
}
```

### Get quiz (student token)
GET `/api/quizzes/YOUR_QUIZ_ID`

### Submit quiz (student token)
POST `/api/quizzes/YOUR_QUIZ_ID/submit`
```json
{
  "answers": [
    {
      "questionId": "QUESTION_OBJECT_ID",
      "selectedOptionId": "OPTION_OBJECT_ID"
    }
  ]
}
```

### Get results
GET `/api/quizzes/results/YOUR_QUIZ_ID`

### Download certificate
GET `/api/progress/certificate/YOUR_COURSE_OBJECT_ID`

## 6. Postman testing order

1. Register student and save student token.
2. Login as student and test profile.
3. Register instructor using the invite code and save instructor token.
4. Create a quiz with instructor token.
5. Fetch quiz with student token and verify correct answers are not returned.
6. Submit quiz with student token.
7. Mark each course lesson complete with student token.
8. Fetch progress; verify percentage.
9. Download certificate only after progress reaches 100%.

## 7. Important notes / review before merge

- Logout is stateless: the client must delete its JWT. For immediate server-side revocation, implement a token blacklist or refresh-token rotation.
- Certificate generation returns a PDF stream; it is not saved permanently on the server.
- Instructor registration is protected by a private invite code. Do not expose this code in frontend code.
- This module does not implement course enrollment checks. Coordinate with Gaurav and add enrollment authorization before allowing a student to mark lessons complete or take a course quiz.
- Review the Course/Lesson relationship field and API response conventions with the team before merging.
- Run the existing backend test suite and test all endpoints in Postman. No existing project files are overwritten by this package.
