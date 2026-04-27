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

// Admin only middleware
async function adminOnly(req, res, next) {
    const role = req.headers['x-user-role'];
    if (role !== 'admin') return res.status(403).json({ error: 'Admin required' });
    next();
}

// POST /course (admin)
app.post('/course', adminOnly, async (req, res) => {
    const { name, code, year, semester, teacher_id } = req.body;
    if (!name || !code) {
        return res.status(400).json({ error: 'Name and code required' });
    }
    try {
        const [result] = await pool.query(
            `INSERT INTO courses (name, code, year, semester, teacher_id)
             VALUES (?, ?, ?, ?, ?)`,
            [name, code, year || null, semester || null, teacher_id || null]
        );
        res.status(201).json({ id: result.insertId, message: 'Course created' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Course code already exists' });
        }
        res.status(500).json({ error: 'DB error' });
    }
});

// GET /courses (all, for any role)
app.get('/courses', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT c.*, t.name AS teacher_name
             FROM courses c
             LEFT JOIN teachers t ON c.teacher_id = t.id`
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'DB error' });
    }
});

// POST /course/:courseId/assign/:teacherId (admin)
app.post('/course/:courseId/assign/:teacherId', adminOnly, async (req, res) => {
    const { courseId, teacherId } = req.params;
    try {
        await pool.query('UPDATE courses SET teacher_id = ? WHERE id = ?', [teacherId, courseId]);
        res.json({ message: 'Teacher assigned' });
    } catch (err) {
        res.status(500).json({ error: 'DB error' });
    }
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => console.log(`Course service on port ${PORT}`));