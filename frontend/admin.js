const API_BASE_COURSE = 'http://localhost:3007';
const API_BASE_TEACHER = 'http://localhost:3005';
const userId = localStorage.getItem('userId');
const role = localStorage.getItem('role');

if (role !== 'admin') window.location.href = 'login.html';

const headers = {
    'Content-Type': 'application/json',
    'X-User-Id': userId,
    'X-User-Role': role
};

async function loadCourses() {
    const res = await fetch(`${API_BASE_COURSE}/courses`, { headers });
    const courses = await res.json();
    const container = document.getElementById('coursesList');
    container.innerHTML = '<table><tr><th>ID</th><th>Name</th><th>Code</th><th>Teacher</th></tr>' +
        courses.map(c => `<tr><td>${c.id}</td><td>${c.name}</td><td>${c.code}</td><td>${c.teacher_name || 'None'}</td></tr>`).join('') + '</table>';
    
    const courseSelect = document.getElementById('courseSelect');
    courseSelect.innerHTML = courses.map(c => `<option value="${c.id}">${c.name} (${c.code})</option>`).join('');
}

async function loadTeachers() {
    const res = await fetch(`${API_BASE_TEACHER}/teachers`, { headers });
    const teachers = await res.json();
    const teacherSelect = document.getElementById('teacherSelect');
    teacherSelect.innerHTML = teachers.map(t => `<option value="${t.id}">${t.name} (${t.department})</option>`).join('');
}

document.getElementById('addCourseBtn').onclick = async () => {
    const name = document.getElementById('courseName').value;
    const code = document.getElementById('courseCode').value;
    const year = document.getElementById('courseYear').value;
    const semester = document.getElementById('courseSemester').value;
    await fetch(`${API_BASE_COURSE}/course`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name, code, year, semester })
    });
    alert('Course added');
    loadCourses();
};

document.getElementById('assignTeacherBtn').onclick = async () => {
    const courseId = document.getElementById('courseSelect').value;
    const teacherId = document.getElementById('teacherSelect').value;
    await fetch(`${API_BASE_COURSE}/course/${courseId}/assign/${teacherId}`, {
        method: 'POST',
        headers
    });
    alert('Assigned');
    loadCourses();
};

document.getElementById('logoutBtn').onclick = () => {
    localStorage.clear();
    window.location.href = 'login.html';
};
// Register teacher
document.getElementById('registerTeacherBtn').onclick = async () => {
    const email = document.getElementById('teacherEmail').value;
    const password = document.getElementById('teacherPassword').value;
    const name = document.getElementById('teacherName').value;
    const department = document.getElementById('teacherDept').value;

    const res = await fetch('http://localhost:3006/admin/teacher', {
        method: 'POST',
        headers,
        body: JSON.stringify({ email, password, name, department })
    });
    const data = await res.json();
    const resultDiv = document.getElementById('teacherResult');
    if (res.ok) {
        resultDiv.innerHTML = `<span style="color:green;">✅ ${data.message}</span>`;
        // optionally clear form
    } else {
        resultDiv.innerHTML = `<span style="color:red;">❌ ${data.error}</span>`;
    }
};

// Register student
document.getElementById('registerStudentBtn').onclick = async () => {
    const email = document.getElementById('studentEmail').value;
    const password = document.getElementById('studentPassword').value;
    const name = document.getElementById('studentName').value;
    const major = document.getElementById('studentMajor').value;
    const enrollment_year = document.getElementById('studentYear').value;

    const res = await fetch('http://localhost:3006/admin/student', {
        method: 'POST',
        headers,
        body: JSON.stringify({ email, password, name, major, enrollment_year: enrollment_year || null })
    });
    const data = await res.json();
    const resultDiv = document.getElementById('studentResult');
    if (res.ok) {
        resultDiv.innerHTML = `<span style="color:green;">✅ ${data.message}</span>`;
    } else {
        resultDiv.innerHTML = `<span style="color:red;">❌ ${data.error}</span>`;
    }
};
loadCourses();
loadTeachers();