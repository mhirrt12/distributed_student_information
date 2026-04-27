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
        waitForConnections: true,
        connectionLimit: 10
    });
})();

// POST /login
app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
    }

    try {
        const [rows] = await pool.query(
            `SELECT u.id, u.role, u.email,
                    s.id AS studentId, t.id AS teacherId
             FROM users u
             LEFT JOIN students s ON u.id = s.user_id
             LEFT JOIN teachers t ON u.id = t.user_id
             WHERE u.email = ? AND u.password = ?`,
            [email, password]
        );

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = rows[0];
        res.json({
            userId: user.id,
            role: user.role,
            studentId: user.studentId || null,
            teacherId: user.teacherId || null,
            email: user.email
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});
// Helper: check admin role
async function isAdmin(req, res, next) {
    const role = req.headers['x-user-role'];
    if (role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
}

// POST /admin/teacher - Create a new teacher
app.post('/admin/teacher', isAdmin, async (req, res) => {
    const { email, password, name, department } = req.body;
    if (!email || !password || !name) {
        return res.status(400).json({ error: 'Missing required fields: email, password, name' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        // Insert into users table
        const [userResult] = await connection.query(
            'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
            [email, password, 'teacher']
        );
        const userId = userResult.insertId;

        // Insert into teachers table
        await connection.query(
            'INSERT INTO teachers (user_id, name, department) VALUES (?, ?, ?)',
            [userId, name, department || null]
        );

        await connection.commit();
        res.status(201).json({ message: 'Teacher created', teacherId: userId });
    } catch (err) {
        await connection.rollback();
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Email already exists' });
        }
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        connection.release();
    }
});

// POST /admin/student - Create a new student
app.post('/admin/student', isAdmin, async (req, res) => {
    const { email, password, name, major, enrollment_year } = req.body;
    if (!email || !password || !name) {
        return res.status(400).json({ error: 'Missing required fields: email, password, name' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const [userResult] = await connection.query(
            'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
            [email, password, 'student']
        );
        const userId = userResult.insertId;

        await connection.query(
            'INSERT INTO students (user_id, name, major, enrollment_year) VALUES (?, ?, ?, ?)',
            [userId, name, major || null, enrollment_year || null]
        );

        await connection.commit();
        res.status(201).json({ message: 'Student created', studentId: userId });
    } catch (err) {
        await connection.rollback();
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Email already exists' });
        }
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        connection.release();
    }
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Auth service running on port ${PORT}`));