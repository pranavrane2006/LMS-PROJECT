const courses = [
  {
    id: 1,
    title: "React JS",
    instructor: "Pranav",
    category: "Frontend",
    level: "Beginner",
    duration: "4 Weeks",
    description: "Learn components, props, hooks and state management.",
    lessons: [
      {
        id: "1-1",
        course: 1,
        order: 1,
        title: "Introduction to React & JSX",
        description: "Understand why React exists, how the Virtual DOM works, and how JSX compiles to JavaScript.",
        duration: 15,
        content:
          "React is a declarative JavaScript library for building interactive user interfaces out of small, reusable building blocks called components.\n\nKey concepts in this lesson:\n- JSX lets you write HTML-like syntax directly inside JavaScript files.\n- Every JSX expression must return a single parent element (or a Fragment <>...</>).\n- Use curly braces {} inside JSX to embed JavaScript expressions such as variables, function calls, and conditional rendering.\n\nInstead of manually mutating the DOM, React describes what the UI should look like for a given state and efficiently updates only the parts of the DOM that changed."
      },
      {
        id: "1-2",
        course: 1,
        order: 2,
        title: "Components and Props",
        description: "Build reusable functional components and pass read-only data down with props.",
        duration: 20,
        content:
          "Functional components are plain JavaScript functions whose names start with a capital letter and return JSX.\n\nHow Props work:\n- Props (properties) pass data from a parent component down to a child component.\n- Props are strictly read-only: a child component must never mutate the props it receives.\n- Destructuring props in the function signature — e.g. function CourseCard({ title, instructor }) — keeps components clean and readable.\n\nYou can also pass children between opening and closing component tags using the special children prop for flexible layouts."
      },
      {
        id: "1-3",
        course: 1,
        order: 3,
        title: "State and Event Handling with useState",
        description: "Manage interactive component data and respond to user clicks, inputs, and form submissions.",
        duration: 22,
        content:
          "While props flow downward from parent to child, state represents data managed inside a component that changes over time.\n\nUsing useState:\n- Call const [count, setCount] = useState(0) at the top level of your component.\n- Always update state using the setter function (never mutate state objects or arrays directly).\n- When updating state based on the previous value, pass an updater callback: setCount(prev => prev + 1).\n\nReact event handlers use camelCase names like onClick and onChange and receive a synthetic event object."
      },
      {
        id: "1-4",
        course: 1,
        order: 4,
        title: "Side Effects and Data Fetching with useEffect",
        description: "Synchronize components with external APIs, timers, and browser storage safely.",
        duration: 25,
        content:
          "The useEffect hook lets your component synchronize with systems outside React, such as REST APIs, event listeners, or localStorage.\n\nBest practices:\n- Always include an accurate dependency array so the effect runs only when relevant values change.\n- Return a cleanup function from useEffect to remove listeners, clear timers, or abort in-flight fetch requests with AbortController.\n- Keep pure derived calculations out of useEffect — compute them directly or with useMemo during render."
      },
      {
        id: "1-5",
        course: 1,
        order: 5,
        title: "Context API & Application Architecture",
        description: "Share student state cleanly across pages without prop drilling using React Context.",
        duration: 20,
        content:
          "As an application grows, passing props through many intermediate components (prop drilling) becomes hard to maintain.\n\nReact Context solves this by creating a shared provider:\n1. Define a context with createContext().\n2. Wrap your application tree in a Provider component holding the shared state and actions.\n3. Read the context anywhere below using useContext() or a custom hook.\n\nCombining Context with clean service modules keeps UI components focused on presentation."
      }
    ]
  },
  {
    id: 2,
    title: "Node JS",
    instructor: "Disha",
    category: "Backend",
    level: "Intermediate",
    duration: "5 Weeks",
    description: "Learn server-side JavaScript and backend development.",
    lessons: [
      {
        id: "2-1",
        course: 2,
        order: 1,
        title: "Node.js Runtime & Event Loop",
        description: "Explore how V8, libuv, and non-blocking I/O power scalable server applications.",
        duration: 18,
        content:
          "Node.js executes JavaScript outside the browser using Google's V8 engine combined with the libuv library for asynchronous I/O.\n\nCore takeaways:\n- Node.js runs JavaScript on a single main event loop thread.\n- Slow I/O operations (files, network calls, database queries) are offloaded asynchronously so the server remains responsive.\n- Avoid blocking the event loop with heavy synchronous computation or synchronous fs calls in request handlers."
      },
      {
        id: "2-2",
        course: 2,
        order: 2,
        title: "Modules, npm & Environment Config",
        description: "Organize backend code with CommonJS/ESM modules and protect secrets with dotenv.",
        duration: 16,
        content:
          "Well-structured Node.js projects separate configuration, routes, controllers, and models into dedicated modules.\n\nEssentials:\n- package.json tracks project metadata, scripts, and dependencies.\n- Use process.env with dotenv to load PORT, database URIs, and JWT secrets without committing credentials to Git.\n- Keep .env files listed in .gitignore."
      },
      {
        id: "2-3",
        course: 2,
        order: 3,
        title: "Asynchronous JavaScript: Promises & Async/Await",
        description: "Write clean, readable asynchronous backend code with structured error handling.",
        duration: 22,
        content:
          "Modern Node.js APIs rely heavily on Promises and async/await.\n\nGuidelines:\n- Wrap awaited database or network calls in try/catch blocks so rejections are handled gracefully.\n- Use Promise.all() when independent asynchronous tasks can execute concurrently.\n- Always return meaningful HTTP status codes and error messages when an async operation fails."
      },
      {
        id: "2-4",
        course: 2,
        order: 4,
        title: "Building HTTP Servers & REST Principles",
        description: "Understand HTTP methods, status codes, headers, and stateless REST API design.",
        duration: 24,
        content:
          "RESTful APIs expose resources using consistent URLs and standard HTTP verbs:\n- GET: Read a resource or collection (200 OK).\n- POST: Create a new resource (201 Created).\n- PUT / PATCH: Update an existing resource (200 OK).\n- DELETE: Remove a resource (200 OK or 204 No Content).\n\nAlways validate incoming payloads and return 400 Bad Request or 404 Not Found with clear JSON responses."
      },
      {
        id: "2-5",
        course: 2,
        order: 5,
        title: "File System, Streams & Production Readiness",
        description: "Process large payloads with streams and structure reliable server startup and shutdown.",
        duration: 20,
        content:
          "Streams allow Node.js to read or write data chunk-by-chunk instead of loading entire files into memory.\n\nProduction checklist:\n- Connect to your database before calling app.listen().\n- Exit cleanly with process.exit(1) if critical startup dependencies fail.\n- Log clear startup diagnostics without leaking sensitive connection strings."
      }
    ]
  },
  {
    id: 3,
    title: "MongoDB",
    instructor: "Gaurav",
    category: "Database",
    level: "Beginner",
    duration: "3 Weeks",
    description: "Learn database management and MongoDB queries.",
    lessons: [
      {
        id: "3-1",
        course: 3,
        order: 1,
        title: "NoSQL & Document Model Fundamentals",
        description: "Compare relational tables with MongoDB databases, collections, and BSON documents.",
        duration: 15,
        content:
          "MongoDB is a document-oriented NoSQL database that stores records as flexible JSON-like BSON documents inside collections.\n\nKey concepts:\n- A Database holds Collections (similar to tables).\n- A Collection holds Documents (similar to rows, stored as key-value pairs).\n- Every document automatically receives a unique _id ObjectId field unless you provide one."
      },
      {
        id: "3-2",
        course: 3,
        order: 2,
        title: "CRUD Operations in MongoDB",
        description: "Insert, query, update, and delete documents using filter criteria and operators.",
        duration: 20,
        content:
          "Master the four core database operations:\n- Create: insertOne() and insertMany()\n- Read: find(filter), findOne(filter), sort(), and limit()\n- Update: updateOne() and updateMany() with atomic operators like $set and $inc\n- Delete: deleteOne() and deleteMany()\n\nUse query operators such as $gt, $lt, $in, and $eq to filter documents precisely."
      },
      {
        id: "3-3",
        course: 3,
        order: 3,
        title: "Schema Design & Mongoose Models",
        description: "Define structured schemas, validation rules, timestamps, and ObjectId references.",
        duration: 24,
        content:
          "Mongoose adds application-level schemas and validation on top of MongoDB.\n\nIn an LMS database:\n- A Course schema defines title, description, price, thumbnail, and isPublished.\n- A Lesson schema references its parent Course using type: mongoose.Schema.Types.ObjectId with ref: 'Course'.\n- Enabling { timestamps: true } automatically tracks createdAt and updatedAt."
      },
      {
        id: "3-4",
        course: 3,
        order: 4,
        title: "Indexing & Query Performance",
        description: "Speed up common queries with single-field and compound indexes.",
        duration: 18,
        content:
          "Without indexes, MongoDB performs a full collection scan (COLLSCAN) to find matching documents.\n\nWhen to add indexes:\n- Fields frequently used in filters, such as Lesson.course when fetching lessons for a course.\n- Fields used for sorting, like Lesson.order.\n- Unique constraints such as user email addresses.\n\nBalance read speed against write overhead by indexing only queries your application runs regularly."
      }
    ]
  },
  {
    id: 4,
    title: "JavaScript",
    instructor: "Pranav",
    category: "Frontend",
    level: "Beginner",
    duration: "4 Weeks",
    description: "Learn JavaScript fundamentals and ES6 features.",
    lessons: [
      {
        id: "4-1",
        course: 4,
        order: 1,
        title: "Variables, Scope & Data Types",
        description: "Use let, const, primitive types, and block scoping correctly in modern JavaScript.",
        duration: 14,
        content:
          "Modern JavaScript replaces var with block-scoped let and const.\n\nRules of thumb:\n- Default to const for variables that won't be reassigned.\n- Use let only when reassignment is genuinely needed (such as loop counters).\n- Understand primitives (string, number, boolean, null, undefined, symbol) versus reference types (objects and arrays)."
      },
      {
        id: "4-2",
        course: 4,
        order: 2,
        title: "Functions, Arrow Functions & Closures",
        description: "Write concise arrow functions and understand lexical scope and closures.",
        duration: 18,
        content:
          "Functions are first-class values in JavaScript — they can be stored in variables, passed as arguments, and returned from other functions.\n\nArrow functions (const add = (a, b) => a + b) provide concise syntax and lexical this binding, making them ideal for React callbacks and array transformations.\n\nA closure occurs when an inner function remembers variables from its outer lexical scope even after the outer function has returned."
      },
      {
        id: "4-3",
        course: 4,
        order: 3,
        title: "Array Methods: map, filter & reduce",
        description: "Transform, filter, and aggregate collections immutably without mutating original arrays.",
        duration: 22,
        content:
          "Functional array methods are used everywhere in React and Node.js:\n- .map(): Transforms every item into a new array of the same length (great for rendering lists in JSX).\n- .filter(): Keeps only items matching a predicate condition.\n- .find() / .some(): Locates a single matching item or checks whether any item matches.\n- .reduce(): Aggregates an array into a single number, object, or summary."
      },
      {
        id: "4-4",
        course: 4,
        order: 4,
        title: "ES6+ Destructuring, Spread & Modules",
        description: "Simplify object/array access and share code cleanly across files with import/export.",
        duration: 16,
        content:
          "ES6 syntax makes data handling concise and expressive:\n- Object destructuring: const { title, instructor } = course;\n- Spread operator: [...enrolledCourses, newCourse] creates a new array without mutating the original.\n- Optional chaining (?.) and nullish coalescing (??) safely handle missing properties.\n- ES Modules use export and import to split applications into maintainable files."
      },
      {
        id: "4-5",
        course: 4,
        order: 5,
        title: "Fetch API & Working with JSON",
        description: "Make HTTP requests from the browser, parse JSON safely, and handle network failures.",
        duration: 20,
        content:
          "The browser Fetch API returns a Promise that resolves to a Response object.\n\nImportant detail:\n- fetch() only rejects on network errors (such as being offline), NOT on HTTP 404 or 500 responses.\n- Always check response.ok before treating a request as successful.\n- Parse JSON with await response.json() and wrap requests in try/catch for resilient UI error states."
      }
    ]
  },
  {
    id: 5,
    title: "Express JS",
    instructor: "Disha",
    category: "Backend",
    level: "Intermediate",
    duration: "3 Weeks",
    description: "Build web applications and APIs using Express.",
    lessons: [
      {
        id: "5-1",
        course: 5,
        order: 1,
        title: "Express App Setup & Routing",
        description: "Initialize an Express server and organize modular routers for clean API endpoints.",
        duration: 16,
        content:
          "Express is a minimalist web framework for Node.js that simplifies routing, middleware, and HTTP handling.\n\nUsing express.Router():\n- Group related endpoints in dedicated route files (for example courseRoutes.js and lessonRoutes.js).\n- Mount routers onto base paths in app.js with app.use('/api/courses', courseRoutes).\n- Use route parameters like /:id and access them via req.params.id."
      },
      {
        id: "5-2",
        course: 5,
        order: 2,
        title: "Middleware & CORS Configuration",
        description: "Understand the request-response middleware pipeline, JSON parsing, and cross-origin access.",
        duration: 18,
        content:
          "Middleware functions have access to req, res, and the next() function.\n\nCommon middleware:\n- express.json() parses incoming JSON request bodies into req.body.\n- cors() sets Cross-Origin Resource Sharing headers so a Vite frontend on localhost:5173 can communicate with an Express API on localhost:5000.\n- Custom middleware handles authentication checks, request logging, and centralized error formatting."
      },
      {
        id: "5-3",
        course: 5,
        order: 3,
        title: "MVC Controllers & Validation",
        description: "Separate routing from business logic using controller functions and Mongoose validation.",
        duration: 22,
        content:
          "Keeping route definitions thin and placing database logic in controllers improves readability and testability.\n\nController checklist:\n- Extract request parameters and body fields explicitly.\n- Verify referenced parent records exist (for example checking Course.findById before creating a Lesson).\n- Return consistent JSON envelopes such as { success: true, count, courses } or { success: false, message }."
      },
      {
        id: "5-4",
        course: 5,
        order: 4,
        title: "Error Handling & API Security Basics",
        description: "Handle 404s, malformed IDs, and unexpected server errors consistently.",
        duration: 18,
        content:
          "Reliable APIs handle failure paths as carefully as success paths.\n\nKey practices:\n- Return 404 when a requested document ID does not exist.\n- Validate ObjectIds or catch CastError cleanly so invalid URLs return helpful client errors.\n- Never expose stack traces or database credentials in production error responses."
      }
    ]
  },
  {
    id: 6,
    title: "MySQL",
    instructor: "Gaurav",
    category: "Database",
    level: "Beginner",
    duration: "3 Weeks",
    description: "Learn SQL queries and relational database concepts.",
    lessons: [
      {
        id: "6-1",
        course: 6,
        order: 1,
        title: "Relational Database Concepts & Keys",
        description: "Understand tables, rows, columns, primary keys, and foreign key relationships.",
        duration: 16,
        content:
          "Relational databases store structured data in tables connected through keys.\n\nCore definitions:\n- Primary Key (PK): Uniquely identifies each row in a table (e.g., student_id or course_id).\n- Foreign Key (FK): References a primary key in another table to model relationships such as enrollments.\n- Normalization reduces duplicate data and prevents update anomalies."
      },
      {
        id: "6-2",
        course: 6,
        order: 2,
        title: "SELECT, WHERE, ORDER BY & Filtering",
        description: "Query specific columns, filter records, and sort result sets accurately.",
        duration: 18,
        content:
          "The SELECT statement is the foundation of SQL querying:\n- Specify explicit columns instead of SELECT * in production queries.\n- Filter rows with WHERE using =, !=, IN, BETWEEN, and LIKE.\n- Sort results with ORDER BY column ASC|DESC and paginate with LIMIT and OFFSET."
      },
      {
        id: "6-3",
        course: 6,
        order: 3,
        title: "JOINs Across Related Tables",
        description: "Combine student, course, and enrollment tables with INNER JOIN and LEFT JOIN.",
        duration: 24,
        content:
          "JOIN clauses combine rows from multiple tables based on matching key columns:\n- INNER JOIN returns only rows with matching records in both tables.\n- LEFT JOIN returns all rows from the left table and matching rows from the right table (or NULL if none exist).\n\nFor example, joining courses with lessons lets you calculate lesson counts per course in a single query."
      },
      {
        id: "6-4",
        course: 6,
        order: 4,
        title: "Aggregations: COUNT, SUM, AVG & GROUP BY",
        description: "Summarize learning analytics using aggregate functions and HAVING filters.",
        duration: 20,
        content:
          "SQL aggregate functions summarize groups of rows:\n- COUNT(*): Counts matching records.\n- SUM() / AVG(): Computes totals and averages (such as total lesson duration).\n- GROUP BY groups rows by category or course before aggregating.\n- HAVING filters grouped results after aggregation, unlike WHERE which filters individual rows before grouping."
      }
    ]
  }
];

export default courses;
