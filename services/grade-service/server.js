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

// Grade mapping
const gradePoints = {
    'A': 4.0, 'B+': 3.5, 'B': 3.0,
    'C+': 2.5, 'C': 2.0, 'D': 1.0, 'F': 0.0
};

// Helper: get teacher's courses
async function getTeacherCourses(teacherId) {
    const [rows] = await pool.query('SELECT id FROM courses WHERE teacher_id = ?', [teacherId]);
    return rows.map(r => r.id);
}

// Authorization for grade operations
async function canManageGrade(req, res, next) {
    const role = req.headers['x-user-role'];
    const userId = req.headers['x-user-id'];
    const { student_id, course_id } = req.body;

    if (role === 'admin') return next();

    if (role === 'teacher') {
        const [teacherRows] = await pool.query(
            'SELECT id FROM teachers WHERE user_id = ?',
            [userId]
        );
        if (teacherRows.length === 0) return res.status(403).json({ error: 'Teacher not found' });
        const teacherId = teacherRows[0].id;
        const teacherCourses = await getTeacherCourses(teacherId);
        if (course_id && !teacherCourses.includes(parseInt(course_id))) {
            return res.status(403).json({ error: 'You do not teach this course' });
        }
        if (student_id && course_id) {
            const [enroll] = await pool.query(
                'SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?',
                [student_id, course_id]
            );
            if (enroll.length === 0) {
                return res.status(400).json({ error: 'Student not enrolled in this course' });
            }
        }
        return next();
    }
    return res.status(403).json({ error: 'Unauthorized' });
}

// POST /enroll (teacher or admin)
app.post('/enroll', canManageGrade, async (req, res) => {
    const { student_id, course_id } = req.body;
    if (!student_id || !course_id) {
        return res.status(400).json({ error: 'student_id and course_id required' });
    }
    try {
        await pool.query(
            'INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)',
            [student_id, course_id]
        );
        res.status(201).json({ message: 'Student enrolled' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Already enrolled' });
        }
        res.status(500).json({ error: 'DB error' });
    }
});

// POST /grade (assign/update grade)
app.post('/grade', canManageGrade, async (req, res) => {
    const { student_id, course_id, grade_letter } = req.body;
    if (!student_id || !course_id || !grade_letter) {
        return res.status(400).json({ error: 'Missing fields' });
    }
    if (!gradePoints[grade_letter]) {
        return res.status(400).json({ error: 'Invalid grade letter' });
    }
    try {
        await pool.query(
            `UPDATE enrollments SET grade_letter = ?
             WHERE student_id = ? AND course_id = ?`,
            [grade_letter, student_id, course_id]
        );
        res.json({ message: 'Grade assigned' });
    } catch (err) {
        res.status(500).json({ error: 'DB error' });
    }
});

// Helper: check student report access
async function canViewReport(req, res, next) {
    const role = req.headers['x-user-role'];
    const userId = req.headers['x-user-id'];
    const studentId = parseInt(req.params.student_id);

    if (role === 'admin') return next();
    if (role === 'student') {
        const [rows] = await pool.query(
            'SELECT id FROM students WHERE user_id = ?',
            [userId]
        );
        if (rows.length && rows[0].id === studentId) return next();
        return res.status(403).json({ error: 'Access denied' });
    }
    if (role === 'teacher') {
        // teacher can only see students in their courses
        const [teacherRows] = await pool.query(
            'SELECT id FROM teachers WHERE user_id = ?',
            [userId]
        );
        if (teacherRows.length === 0) return res.status(403).json({ error: 'Invalid teacher' });
        const teacherId = teacherRows[0].id;
        const [courses] = await pool.query(
            `SELECT 1 FROM enrollments e
             JOIN courses c ON e.course_id = c.id
             WHERE e.student_id = ? AND c.teacher_id = ? LIMIT 1`,
            [studentId, teacherId]
        );
        if (courses.length > 0) return next();
        return res.status(403).json({ error: 'Student not in your courses' });
    }
    return res.status(403).json({ error: 'Unauthorized' });
}

// GET /report/:student_id
app.get('/report/:student_id', canViewReport, async (req, res) => {
    const studentId = req.params.student_id;
    try {
        const [rows] = await pool.query(
            `SELECT c.id, c.name, c.code, e.grade_letter
             FROM enrollments e
             JOIN courses c ON e.course_id = c.id
             WHERE e.student_id = ?`,
            [studentId]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'DB error' });
    }
});

// GET /gpa/:student_id
app.get('/gpa/:student_id', canViewReport, async (req, res) => {
    const studentId = req.params.student_id;
    try {
        const [rows] = await pool.query(
            `SELECT grade_letter FROM enrollments
             WHERE student_id = ? AND grade_letter IS NOT NULL`,
            [studentId]
        );
        if (rows.length === 0) {
            return res.json({ message: 'No grades available yet', gpa: null });
        }
        let total = 0;
        for (const row of rows) {
            total += gradePoints[row.grade_letter];
        }
        const gpa = total / rows.length;
        res.json({ gpa: parseFloat(gpa.toFixed(2)), gradedCourses: rows.length });
    } catch (err) {
        res.status(500).json({ error: 'DB error' });
    }
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => console.log(`Grade service on port ${PORT}`));