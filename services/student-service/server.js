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

// Middleware to validate identity (role + ownership)
async function authorizeStudent(req, res, next) {
    const userId = req.headers['x-user-id'];
    const role = req.headers['x-user-role'];
    const studentIdParam = parseInt(req.params.id);

    if (!userId || !role) {
        return res.status(401).json({ error: 'Missing authentication headers' });
    }

    try {
        if (role === 'admin') {
            return next();
        }

        if (role === 'student') {
            const [rows] = await pool.query(
                'SELECT id FROM students WHERE user_id = ?',
                [userId]
            );
            if (rows.length === 0 || rows[0].id !== studentIdParam) {
                return res.status(403).json({ error: 'Access denied: not your profile' });
            }
            return next();
        }

        return res.status(403).json({ error: 'Invalid role' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
}

// GET /student/:id
app.get('/student/:id', authorizeStudent, async (req, res) => {
    const studentId = req.params.id;
    try {
        const [rows] = await pool.query(
            `SELECT s.id, s.name, s.major, s.enrollment_year,
                    u.email
             FROM students s
             JOIN users u ON s.user_id = u.id
             WHERE s.id = ?`,
            [studentId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Student service running on port ${PORT}`));