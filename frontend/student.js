const API_STUDENT = 'http://localhost:3009';
const API_GRADE = 'http://localhost:3008';
const userId = localStorage.getItem('userId');
const role = localStorage.getItem('role');
const studentId = localStorage.getItem('studentId');
if (role !== 'student') window.location.href = 'login.html';

const headers = {
    'X-User-Id': userId,
    'X-User-Role': role
};

async function loadProfile() {
    const res = await fetch(`${API_STUDENT}/student/${studentId}`, { headers });
    const profile = await res.json();
    document.getElementById('profile').innerHTML = `<div class="card"><strong>${profile.name}</strong><br/>${profile.major} - ${profile.enrollment_year}<br/>${profile.email}</div>`;
}

async function loadGrades() {
    const res = await fetch(`${API_GRADE}/report/${studentId}`, { headers });
    const grades = await res.json();
    document.getElementById('gradesList').innerHTML = '<table><tr><th>Course</th><th>Grade</th></tr>' +
        grades.map(g => `<tr><td>${g.name} (${g.code})</td><td>${g.grade_letter || 'Not graded'}</td></tr>`).join('') + '</table>';
}

async function loadGPA() {
    const res = await fetch(`${API_GRADE}/gpa/${studentId}`, { headers });
    const data = await res.json();
    if (data.gpa !== null) document.getElementById('gpaDiv').innerHTML = `<strong>GPA: ${data.gpa}</strong> (based on ${data.gradedCourses} graded courses)`;
    else document.getElementById('gpaDiv').innerHTML = `<em>${data.message}</em>`;
}

document.getElementById('logoutBtn').onclick = () => { localStorage.clear(); window.location.href = 'login.html'; };
loadProfile();
loadGrades();
loadGPA();