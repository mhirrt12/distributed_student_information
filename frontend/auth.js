document.getElementById('loginBtn').addEventListener('click', async () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('error');

    try {
        const res = await fetch('http://localhost:3006/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        localStorage.setItem('userId', data.userId);
        localStorage.setItem('role', data.role);
        localStorage.setItem('studentId', data.studentId || '');
        localStorage.setItem('teacherId', data.teacherId || '');
        localStorage.setItem('email', data.email);

        if (data.role === 'admin') window.location.href = 'admin.html';
        else if (data.role === 'teacher') window.location.href = 'teacher.html';
        else if (data.role === 'student') window.location.href = 'student.html';
    } catch (err) {
        errorDiv.innerText = err.message;
    }
});