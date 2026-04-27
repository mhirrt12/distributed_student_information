

```markdown
# 🏫 CampusFlow – Distributed Student Information System (SIS)

A **production‑style** microservices‑based Student Information System built with **Node.js, Express, and MySQL**. Supports role‑based access (admin, teacher, student), course management, enrollment, grade assignment, and automated GPA calculation.

## ✨ Features

- ✅ **Microservices architecture** – 5 independent services (Auth, Student, Teacher, Course, Grade)
- ✅ **Role‑based access control** – Admin, Teacher, Student with strict backend filtering
- ✅ **Grade management** – Letter grades (A, B+, B, C+, C, D, F) with automatic GPA computation
- ✅ **Course & enrollment handling** – Create courses, assign teachers, enroll students
- ✅ **Full frontend** – HTML/CSS/JS dashboards for each role
- ✅ **Distributed by design** – Services communicate via REST over HTTP, can be deployed separately

## 🧱 Architecture

```
campusflow-sis/
├── database/
│   ├── schema.sql
│   └── seed.sql
├── services/
│   ├── auth-service/      (Port 3000)
│   ├── student-service/   (Port 3001)
│   ├── teacher-service/   (Port 3002)
│   ├── course-service/    (Port 3003)
│   └── grade-service/     (Port 3004)
└── frontend/
    ├── *.html, *.js, style.css
```

**Communication flow:**

- Frontend → Auth service → role‑specific dashboard
- Teacher dashboard → Teacher service + Grade service
- Student dashboard → Student service + Grade service
- Admin dashboard → Auth service + Course service + Teacher service

## 🗄️ Database Schema

- `users` – authentication and roles
- `students` – student profiles (linked to users)
- `teachers` – teacher profiles
- `courses` – course details + teacher assignment
- `enrollments` – student–course mapping with grade_letter

See `database/schema.sql` for full DDL.

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- MySQL (v8+)
- npm

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/campusflow-sis.git
cd campusflow-sis
```

### 2. Set up the database

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 3. Configure environment variables

Create a `.env` file in **each service folder** (auth-service, student-service, etc.):

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campusflow
PORT=3000   # change per service (3001,3002,3003,3004)
```

### 4. Install dependencies & start services

Open five terminal windows (or one with background processes). For each service:

```bash
cd services/auth-service
npm install express mysql2 cors dotenv
node server.js
```

Repeat for:

- `student-service` (port 3001)
- `teacher-service` (port 3002)
- `course-service` (port 3003)
- `grade-service` (port 3004)

### 5. Serve the frontend

```bash
cd frontend
npx live-server --port=5500
```

Now open `http://localhost:5500/login.html`

## 🔐 Default Credentials

| Role      | Email                         | Password    |
|-----------|-------------------------------|-------------|
| Admin     | admin@campusflow.com          | admin123    |
| Teacher   | jane.smith@campusflow.com     | teacher123  |
| Teacher   | robert.brown@campusflow.com   | teacher123  |
| Student   | alice.johnson@campusflow.com  | student123  |
| Student   | bob.williams@campusflow.com   | student123  |

## 📡 API Endpoints (Microservices)

### Auth Service (3000)
- `POST /login` – authenticate, returns role & IDs

### Student Service (3001)
- `GET /student/:id` – student profile (role‑protected)

### Teacher Service (3002)
- `GET /teacher/:id/courses` – courses taught by teacher
- `GET /teacher/:id/students` – students grouped by course
- `GET /teachers` – list all teachers (admin only)

### Course Service (3003)
- `GET /courses` – all courses
- `POST /course` – create course (admin)
- `POST /course/:courseId/assign/:teacherId` – assign teacher (admin)

### Grade Service (3004)
- `POST /enroll` – enroll student in course
- `POST /grade` – assign/update grade
- `GET /report/:student_id` – all grades of a student
- `GET /gpa/:student_id` – calculated GPA

All endpoints (except login) require headers:
```
X-User-Id: <user_id_from_login>
X-User-Role: <admin|teacher|student>
```

## 🧪 Testing the Distributed Nature

- Start only some services (e.g., stop grade service) – login and course listing still work.
- Run multiple instances of a service behind a load balancer (stateless, except DB).
- Change service ports and update frontend constants – still functional.

## 📸 Screenshots

| Admin Dashboard | Teacher View |
|----------------|--------------|
| *(add your images here)* | *(add your images here)* |

## 🛠️ Built With

- [Node.js](https://nodejs.org/) – JavaScript runtime
- [Express](https://expressjs.com/) – web framework
- [MySQL](https://www.mysql.com/) – relational database
- [MySQL2](https://www.npmjs.com/package/mysql2) – async database driver
- [CORS](https://www.npmjs.com/package/cors) – cross‑origin resource sharing

## 📚 What Makes This a Distributed System?

- **Multiple independent processes** – each service runs in its own OS process.
- **Network communication** – services talk via HTTP REST calls.
- **Failure isolation** – crash of one service does not bring down the whole system.
- **Independent scalability** – you can scale the grade service without touching the auth service.
- **Heterogeneity** – services could be deployed on different machines or clouds.

## 📝 Future Improvements

- Add JWT authentication instead of plain text passwords
- Introduce API gateway (e.g., Express gateway, Nginx)
- Use service discovery (Consul, etcd)
- Implement distributed tracing (Jaeger, Zipkin)
- Containerize with Docker + orchestrate with Kubernetes
- Add database per service to eliminate shared database

## 👥 Authors

- Your Name – *Initial work*

## 📄 License

This project is licensed under the MIT License – see the [LICENSE](LICENSE) file for details.
```

---

## 📌 How to use

1. Copy the above content into a file named `README.md` at the root of your `campusflow-sis` folder.
2. Replace `yourusername` in the clone URL with your actual GitHub username.
3. Add screenshots if desired (optional).
4. Commit and push to GitHub.

The README is clear, complete, and highlights the distributed nature of the project – perfect for your portfolio or academic submission.
