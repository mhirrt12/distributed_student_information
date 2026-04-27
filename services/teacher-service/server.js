require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

let pool;
(async () => {
    pool = await mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        connectionLimit: 10
    });
})();

// Middleware: check teacher ownership or admin
async function authorizeTeacher(req, res, next) {
    const userId = req.headers['x-user-id'];
    const role = req.headers['x-user-role'];
    const teacherIdParam = parseInt(req.params.id);

    if (!userId || !role) return res.status(401).json({ error: 'Missing headers' });

    if (role === 'admin') return next();

    if (role === 'teacher') {
        const [rows] = await pool.query(
            'SELECT id FROM teachers WHERE user_id = ?',
            [userId]
        );
        if (rows.length && rows[0].id === teacherIdParam) return next();
    }
    return res.status(403).json({ error: 'Access denied' });
}

// GET /teacher/:id/courses
app.get('/teacher/:id/courses', authorizeTeacher, async (req, res) => {
    const teacherId = req.params.id;
    try {
        const [rows] = await pool.query(
            `SELECT c.id, c.name, c.code, c.year, c.semester
             FROM courses c
             WHERE c.teacher_id = ?`,
            [teacherId]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'DB error' });
    }
});

// GET /teacher/:id/students   (grouped by course + year)
app.get('/teacher/:id/students', authorizeTeacher, async (req, res) => {
    const teacherId = req.params.id;
    try {
        const [rows] = await pool.query(
            `SELECT 
                c.id AS course_id, 
                c.name AS course_name, 
                c.year,
                s.id AS student_id,
                s.name AS student_name,
                e.grade_letter
             FROM courses c
             JOIN enrollments e ON c.id = e.course_id
             JOIN students s ON e.student_id = s.id
             WHERE c.teacher_id = ?
             ORDER BY c.year DESC, c.name, s.name`,
            [teacherId]
        );

        const grouped = {};
        rows.forEach(row => {
            const key = `${row.course_id}-${row.year}`;
            if (!grouped[key]) {
                grouped[key] = {
                    courseId: row.course_id,
                    courseName: row.course_name,
                    year: row.year,
                    students: []
                };
            }
            grouped[key].students.push({
                studentId: row.student_id,
                studentName: row.student_name,
                grade: row.grade_letter || 'Not graded'
            });
        });
        res.json(Object.values(grouped));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'DB error' });
    }
});

// GET /teachers (admin only)
app.get('/teachers', async (req, res) => {
    const role = req.headers['x-user-role'];
    if (role !== 'admin') return res.status(403).json({ error: 'Admin only' });

    try {
        const [rows] = await pool.query(
            `SELECT t.id, t.name, t.department, u.email
             FROM teachers t JOIN users u ON t.user_id = u.id`
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'DB error' });
    }
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log(`Teacher service on port ${PORT}`));