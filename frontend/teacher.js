const API_TEACHER = 'http://localhost:3005';
const API_GRADE = 'http://localhost:3008';
const userId = localStorage.getItem('userId');
const role = localStorage.getItem('role');
const teacherId = localStorage.getItem('teacherId');

if (role !== 'teacher') window.location.href = 'login.html';

const headers = {
    'X-User-Id': userId,
    'X-User-Role': role,
    'Content-Type': 'application/json'
};

// Global variable to store the currently selected course ID
let currentCourseId = null;

async function loadCourses() {
    const res = await fetch(`${API_TEACHER}/teacher/${teacherId}/courses`, { headers });
    const courses = await res.json();
    document.getElementById('coursesDiv').innerHTML = courses.map(c => `<div class="card">${c.name} (${c.code}) - ${c.year} ${c.semester}</div>`).join('');
}

async function loadStudentsGrouped() {
    const res = await fetch(`${API_TEACHER}/teacher/${teacherId}/students`, { headers });
    const groups = await res.json();
    const select = document.getElementById('courseGroupSelect');
    
    // Preserve selected course if any
    const previousValue = select.value;
    
    select.innerHTML = '<option value="">Select a course</option>' + 
        groups.map(g => `<option value="${g.courseId}" data-students='${JSON.stringify(g.students)}'>${g.courseName} (${g.year})</option>`).join('');
    
    // Restore previous selection if it still exists
    if (previousValue && [...select.options].some(opt => opt.value === previousValue)) {
        select.value = previousValue;
        currentCourseId = previousValue;
        renderStudentsForCourse(currentCourseId, groups);
    } else {
        currentCourseId = null;
        document.getElementById('studentsList').innerHTML = '';
    }
    
    // Attach change event
    select.onchange = () => {
        currentCourseId = select.value;
        if (!currentCourseId) {
            document.getElementById('studentsList').innerHTML = '';
            return;
        }
        renderStudentsForCourse(currentCourseId, groups);
    };
}

function renderStudentsForCourse(courseId, groups) {
    const group = groups.find(g => g.courseId == courseId);
    if (!group) return;
    const students = group.students;
    let html = `<table><thead><tr><th>ID</th><th>Name</th><th>Current Grade</th><th>Action</th></tr></thead><tbody>`;
    students.forEach(s => {
        html += `<tr>
                    <td>${s.studentId}</td>
                    <td>${s.studentName}</td>
                    <td>${s.grade}</td>
                    <td><button class="grade-btn" data-student-id="${s.studentId}">Assign Grade</button></td>
                 </tr>`;
    });
    html += `</tbody></table>`;
    document.getElementById('studentsList').innerHTML = html;
}

// Event delegation for grade buttons (works even after re-render)
document.getElementById('studentsList').addEventListener('click', async (e) => {
    const btn = e.target.closest('.grade-btn');
    if (!btn) return;
    
    const student_id = btn.dataset.studentId;
    const course_id = currentCourseId;
    const grade_letter = document.getElementById('gradeLetter').value;
    
    if (!course_id) {
        alert('Please select a course first');
        return;
    }
    
    try {
        const res = await fetch(`${API_GRADE}/grade`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ student_id, course_id, grade_letter })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Grade assignment failed');
        alert('✅ Grade assigned successfully');
        
        // Refresh the student list WITHOUT reloading the whole page
        await refreshCurrentCourse();
    } catch (err) {
        alert('❌ Error: ' + err.message);
        console.error(err);
    }
});

async function refreshCurrentCourse() {
    if (!currentCourseId) return;
    // Re-fetch groups from server
    const res = await fetch(`${API_TEACHER}/teacher/${teacherId}/students`, { headers });
    const groups = await res.json();
    renderStudentsForCourse(currentCourseId, groups);
}

document.getElementById('logoutBtn').onclick = () => {
    localStorage.clear();
    window.location.href = 'login.html';
};

loadCourses();
loadStudentsGrouped();