import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3, Users, BookOpen, FileSpreadsheet, Settings, LogOut,
  Plus, Edit, Trash2, Eye, Download, Search, Check, X,
  Clock, AlertCircle, HelpCircle, ChevronRight, UserPlus
} from 'lucide-react';

const AdminDashboard = () => {
  const { user, logout, authFetch } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview'); // overview, students, quizzes, results, settings
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // States
  const [analytics, setAnalytics] = useState({ totalStudents: 0, totalQuizzes: 0, completedQuizzes: 0, avgScore: 0 });
  const [students, setStudents] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  
  // Search & Filter
  const [studentSearch, setStudentSearch] = useState('');

  // Modals & Panels
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null); // null for create
  const [viewingStudent, setViewingStudent] = useState(null);
  
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null); // null for create
  
  const [questionPanelQuiz, setQuestionPanelQuiz] = useState(null); // When open, shows question editor for this quiz
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null); // null for create

  // Form Fields
  const [studentForm, setStudentForm] = useState({ student_name: '', email: '', password: '', department: '', year: 1 });
  const [quizForm, setQuizForm] = useState({ quiz_title: '', description: '', time_limit: 30 });
  const [questionForm, setQuestionForm] = useState({ question: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_answer: 'A' });
  const [profileForm, setProfileForm] = useState({ name: '', email: '', current_password: '', new_password: '' });

  // Messages
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/login/admin');
      return;
    }
    fetchOverviewData();
  }, [user]);

  useEffect(() => {
    if (activeTab === 'overview') fetchOverviewData();
    if (activeTab === 'students') fetchStudents();
    if (activeTab === 'quizzes') fetchQuizzes();
    if (activeTab === 'results') fetchResults();
    if (activeTab === 'settings') {
      setProfileForm({ name: user.name, email: user.email, current_password: '', new_password: '' });
    }
    setErrorMsg('');
    setSuccessMsg('');
    setQuestionPanelQuiz(null);
  }, [activeTab]);

  const flashMessage = (success = '', error = '') => {
    setSuccessMsg(success);
    setErrorMsg(error);
    setTimeout(() => {
      setSuccessMsg('');
      setErrorMsg('');
    }, 4000);
  };

  // -------------------------------------------------------------
  // Data Fetching
  // -------------------------------------------------------------
  const fetchOverviewData = async () => {
    try {
      const res = await authFetch('admin/analytics');
      const data = await res.json();
      if (res.ok) setAnalytics(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await authFetch(`admin/students?search=${encodeURIComponent(studentSearch)}`);
      const data = await res.json();
      if (res.ok) setStudents(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'students') {
      fetchStudents();
    }
  }, [studentSearch]);

  const fetchQuizzes = async () => {
    try {
      const res = await authFetch('admin/quizzes');
      const data = await res.json();
      if (res.ok) setQuizzes(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchResults = async () => {
    try {
      const res = await authFetch('admin/results');
      const data = await res.json();
      if (res.ok) setResults(data);
    } catch (err) {
      console.error(err);
    }
  };

  // -------------------------------------------------------------
  // Student Handlers
  // -------------------------------------------------------------
  const openStudentCreate = () => {
    setEditingStudent(null);
    setStudentForm({ student_name: '', email: '', password: '', department: '', year: 1 });
    setStudentModalOpen(true);
  };

  const openStudentEdit = (student) => {
    setEditingStudent(student);
    setStudentForm({
      student_name: student.student_name,
      email: student.email,
      password: '', // blank password unless changing
      department: student.department,
      year: student.year
    });
    setStudentModalOpen(true);
  };

  const openStudentView = async (id) => {
    try {
      const res = await authFetch(`admin/students/${id}`);
      const data = await res.json();
      if (res.ok) {
        setViewingStudent(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    try {
      const isEdit = !!editingStudent;
      const url = isEdit ? `admin/students/${editingStudent.id}` : 'admin/students';
      const method = isEdit ? 'PUT' : 'POST';
      
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(studentForm)
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save student');
      }
      
      setStudentModalOpen(false);
      fetchStudents();
      flashMessage(isEdit ? 'Student updated successfully' : 'Student registered successfully');
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  const handleStudentDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student? All their quiz history will be erased.')) return;
    try {
      const res = await authFetch(`admin/students/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchStudents();
        flashMessage('Student deleted successfully');
      } else {
        const data = await res.json();
        throw new Error(data.error || 'Delete failed');
      }
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  // -------------------------------------------------------------
  // Quiz Handlers
  // -------------------------------------------------------------
  const openQuizCreate = () => {
    setEditingQuiz(null);
    setQuizForm({ quiz_title: '', description: '', time_limit: 30 });
    setQuizModalOpen(true);
  };

  const openQuizEdit = (quiz) => {
    setEditingQuiz(quiz);
    setQuizForm({
      quiz_title: quiz.quiz_title,
      description: quiz.description || '',
      time_limit: quiz.time_limit
    });
    setQuizModalOpen(true);
  };

  const handleQuizSubmit = async (e) => {
    e.preventDefault();
    try {
      const isEdit = !!editingQuiz;
      const url = isEdit ? `admin/quizzes/${editingQuiz.id}` : 'admin/quizzes';
      const method = isEdit ? 'PUT' : 'POST';
      
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(quizForm)
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save quiz');
      }
      
      setQuizModalOpen(false);
      fetchQuizzes();
      flashMessage(isEdit ? 'Quiz details updated' : 'Quiz created successfully');
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  const handleQuizDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this quiz? All questions and student scores will be permanently deleted.')) return;
    try {
      const res = await authFetch(`admin/quizzes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchQuizzes();
        flashMessage('Quiz deleted successfully');
      }
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  const handleQuizPublishToggle = async (quiz) => {
    const nextStatus = quiz.is_published ? 0 : 1;
    try {
      const res = await authFetch(`admin/quizzes/${quiz.id}/publish`, {
        method: 'POST',
        body: JSON.stringify({ is_published: nextStatus })
      });
      if (res.ok) {
        fetchQuizzes();
        flashMessage(nextStatus ? 'Quiz published successfully!' : 'Quiz unpublished');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // -------------------------------------------------------------
  // Question Handlers
  // -------------------------------------------------------------
  const openQuestionPanel = async (quiz) => {
    try {
      const res = await authFetch(`admin/quizzes/${quiz.id}`);
      const data = await res.json();
      if (res.ok) {
        setQuestionPanelQuiz(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openQuestionCreate = () => {
    setEditingQuestion(null);
    setQuestionForm({ question: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_answer: 'A' });
    setQuestionModalOpen(true);
  };

  const openQuestionEdit = (q) => {
    setEditingQuestion(q);
    setQuestionForm({
      question: q.question,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      correct_answer: q.correct_answer
    });
    setQuestionModalOpen(true);
  };

  const handleQuestionSubmit = async (e) => {
    e.preventDefault();
    try {
      const isEdit = !!editingQuestion;
      const url = isEdit ? `admin/questions/${editingQuestion.id}` : `admin/quizzes/${questionPanelQuiz.id}/questions`;
      const method = isEdit ? 'PUT' : 'POST';
      
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(questionForm)
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save question');
      }
      
      setQuestionModalOpen(false);
      // Reload panel details
      openQuestionPanel(questionPanelQuiz);
      flashMessage(isEdit ? 'Question updated' : 'Question added successfully');
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  const handleQuestionDelete = async (id) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      const res = await authFetch(`admin/questions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        openQuestionPanel(questionPanelQuiz);
        flashMessage('Question deleted successfully');
      }
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  // -------------------------------------------------------------
  // Results & Report Download
  // -------------------------------------------------------------
  const downloadCSVReport = () => {
    if (results.length === 0) return;
    
    // Create header row
    const headers = ['Student Name', 'Email', 'Department', 'Year', 'Quiz Title', 'Score (%)', 'Correct Answers', 'Total Questions', 'Submitted At'];
    
    // Create data rows
    const rows = results.map(r => [
      r.student_name,
      r.student_email,
      r.department,
      r.year,
      r.quiz_title,
      r.score,
      r.correct_answers,
      r.total_questions,
      r.submitted_at
    ]);
    
    // Format as CSV content
    const csvContent = [headers, ...rows]
      .map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
      .join('\n');
      
    // Create file blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Quiz_Performance_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // -------------------------------------------------------------
  // Profile Settings Handler
  // -------------------------------------------------------------
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await authFetch('admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }
      
      flashMessage('Profile updated successfully! Logout and login again to see changes.');
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login/admin');
  };

  return (
    <div className="dashboard-container">
      
      {/* Sidebar Panel */}
      <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div style={{
            backgroundColor: 'var(--primary)',
            color: '#fff',
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <BookOpen size={16} />
          </div>
          <span>QuizGrad Admin</span>
        </div>
        
        <ul className="sidebar-menu">
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'overview' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('overview'); }}>
              <BarChart3 size={18} /> Overview
            </a>
          </li>
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'students' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('students'); }}>
              <Users size={18} /> Students
            </a>
          </li>
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'quizzes' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('quizzes'); }}>
              <BookOpen size={18} /> Quizzes
            </a>
          </li>
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'results' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('results'); }}>
              <FileSpreadsheet size={18} /> Reports & Results
            </a>
          </li>
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'settings' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('settings'); }}>
              <Settings size={18} /> Profile Settings
            </a>
          </li>
        </ul>
        
        <div className="sidebar-footer">
          <button onClick={handleLogout} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'flex-start' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="main-content">
        
        {/* Mobile Toggle Navbar */}
        <div style={{ display: 'none', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }} className="mobile-navbar">
          <button className="btn btn-secondary" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            ☰ Menu
          </button>
          <span style={{ fontWeight: 'bold' }}>Admin Dashboard</span>
        </div>

        {/* Global Notifications */}
        {successMsg && (
          <div style={{
            backgroundColor: 'var(--success-light)',
            color: 'var(--success)',
            padding: '0.75rem 1.25rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.9rem',
            fontWeight: 500,
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }} className="fade-in">
            <Check size={18} /> {successMsg}
          </div>
        )}
        {errorMsg && (
          <div style={{
            backgroundColor: 'var(--danger-light)',
            color: 'var(--danger)',
            padding: '0.75rem 1.25rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.9rem',
            fontWeight: 500,
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }} className="fade-in">
            <AlertCircle size={18} /> {errorMsg}
          </div>
        )}

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>Welcome, {user?.name || 'Admin'}</h1>
                <p style={{ color: 'var(--text-muted)' }}>Here is an overview of platform performance.</p>
              </div>
            </div>
            
            {/* Stats Metrics Grid */}
            <div className="grid-4" style={{ marginBottom: '2rem' }}>
              <div className="card shadow-card">
                <div style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}><Users size={24} /></div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{analytics.totalStudents}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Total Students</div>
              </div>
              <div className="card shadow-card">
                <div style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}><BookOpen size={24} /></div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{analytics.totalQuizzes}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Total Quizzes</div>
              </div>
              <div className="card shadow-card">
                <div style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}><Check size={24} /></div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{analytics.completedQuizzes}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Quizzes Completed</div>
              </div>
              <div className="card shadow-card">
                <div style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}><FileSpreadsheet size={24} /></div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{analytics.avgScore}%</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Average Score</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Quick Actions</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <button onClick={() => setActiveTab('students')} className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                    <Users size={16} /> Manage Student Directory
                  </button>
                  <button onClick={() => setActiveTab('quizzes')} className="btn btn-primary" style={{ justifyContent: 'flex-start' }}>
                    <Plus size={16} /> Create New Quiz
                  </button>
                </div>
              </div>

              <div className="card">
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>System Status</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Database Server</span>
                    <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>Connected (Port 3307)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Security Token Engine</span>
                    <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>JWT HMAC-SHA256</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>App Version</span>
                    <span style={{ fontWeight: 'bold' }}>v1.0.0</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Students CRUD */}
        {activeTab === 'students' && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>Student Management</h1>
                <p style={{ color: 'var(--text-muted)' }}>Maintain the database registry of student accounts.</p>
              </div>
              <button onClick={openStudentCreate} className="btn btn-primary">
                <UserPlus size={18} /> Add Student
              </button>
            </div>

            {/* Filter Tools */}
            <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.5rem', padding: '1rem' }}>
              <Search size={18} style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search by student name, email, or department..."
                className="form-control"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', width: '100%' }}
              />
            </div>

            {/* Students Table */}
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Year</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length > 0 ? (
                    students.map(st => (
                      <tr key={st.id}>
                        <td style={{ fontWeight: 600 }}>{st.student_name}</td>
                        <td>{st.email}</td>
                        <td>{st.department}</td>
                        <td>Year {st.year}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                            <button onClick={() => openStudentView(st.id)} className="btn btn-secondary btn-sm" title="View Details">
                              <Eye size={14} />
                            </button>
                            <button onClick={() => openStudentEdit(st.id ? st : null)} className="btn btn-secondary btn-sm" title="Edit Student">
                              <Edit size={14} style={{ color: 'var(--primary)' }} />
                            </button>
                            <button onClick={() => handleStudentDelete(st.id)} className="btn btn-secondary btn-sm" title="Delete Student">
                              <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                        No students found matching current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Quiz Management */}
        {activeTab === 'quizzes' && !questionPanelQuiz && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>Quiz Management</h1>
                <p style={{ color: 'var(--text-muted)' }}>Build and publish assessments for student testing.</p>
              </div>
              <button onClick={openQuizCreate} className="btn btn-primary">
                <Plus size={18} /> Create Quiz
              </button>
            </div>

            {/* Quiz Cards List */}
            <div className="grid-3">
              {quizzes.length > 0 ? (
                quizzes.map(qz => (
                  <div key={qz.id} className="card shadow-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '220px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                        <span className={`badge ${qz.is_published ? 'badge-success' : 'badge-warning'}`}>
                          {qz.is_published ? 'Published' : 'Draft'}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          <Clock size={14} /> {qz.time_limit} mins
                        </div>
                      </div>
                      
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-color)' }}>
                        {qz.quiz_title}
                      </h3>
                      
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {qz.description || 'No description provided.'}
                      </p>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>
                          {qz.question_count} Questions
                        </span>
                        
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <button onClick={() => openQuestionPanel(qz)} className="btn btn-primary btn-sm" title="Questions Builder">
                            Build
                          </button>
                          <button onClick={() => openQuizEdit(qz)} className="btn btn-secondary btn-sm" title="Edit Quiz Settings">
                            <Edit size={14} />
                          </button>
                          <button onClick={() => handleQuizPublishToggle(qz)} className="btn btn-secondary btn-sm" title={qz.is_published ? 'Unpublish' : 'Publish'}>
                            {qz.is_published ? <X size={14} /> : <Check size={14} />}
                          </button>
                          <button onClick={() => handleQuizDelete(qz.id)} className="btn btn-secondary btn-sm" title="Delete Quiz">
                            <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  No quizzes configured. Click "Create Quiz" to begin.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3 Subview: Question Panel (Build Quiz Questions) */}
        {activeTab === 'quizzes' && questionPanelQuiz && (
          <div className="fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <a href="#" onClick={(e) => { e.preventDefault(); setQuestionPanelQuiz(null); }} style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
                Quizzes
              </a>
              <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
              <span style={{ color: 'var(--text-color)', fontWeight: 'bold' }}>{questionPanelQuiz.quiz_title} Builder</span>
            </div>

            <div className="top-navbar">
              <div>
                <h1>Questions Editor</h1>
                <p style={{ color: 'var(--text-muted)' }}>Add, edit, or remove multiple-choice questions for this quiz.</p>
              </div>
              <button onClick={openQuestionCreate} className="btn btn-primary">
                <Plus size={18} /> Add MCQ Question
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {questionPanelQuiz.questions && questionPanelQuiz.questions.length > 0 ? (
                questionPanelQuiz.questions.map((q, idx) => (
                  <div key={q.id} className="card" style={{ position: 'relative' }}>
                    <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                      <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>Question #{idx + 1}</span>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button onClick={() => openQuestionEdit(q)} className="btn btn-secondary btn-sm">
                          <Edit size={14} /> Edit
                        </button>
                        <button onClick={() => handleQuestionDelete(q.id)} className="btn btn-secondary btn-sm">
                          <Trash2 size={14} style={{ color: 'var(--danger)' }} /> Delete
                        </button>
                      </div>
                    </div>
                    
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.25rem' }}>
                      {q.question}
                    </h3>
                    
                    <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                      <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: q.correct_answer === 'A' ? 'var(--success-light)' : 'transparent', color: q.correct_answer === 'A' ? 'var(--success)' : 'inherit', fontWeight: q.correct_answer === 'A' ? 600 : 'normal' }}>
                        A. {q.option_a}
                      </div>
                      <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: q.correct_answer === 'B' ? 'var(--success-light)' : 'transparent', color: q.correct_answer === 'B' ? 'var(--success)' : 'inherit', fontWeight: q.correct_answer === 'B' ? 600 : 'normal' }}>
                        B. {q.option_b}
                      </div>
                      <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: q.correct_answer === 'C' ? 'var(--success-light)' : 'transparent', color: q.correct_answer === 'C' ? 'var(--success)' : 'inherit', fontWeight: q.correct_answer === 'C' ? 600 : 'normal' }}>
                        C. {q.option_c}
                      </div>
                      <div style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: q.correct_answer === 'D' ? 'var(--success-light)' : 'transparent', color: q.correct_answer === 'D' ? 'var(--success)' : 'inherit', fontWeight: q.correct_answer === 'D' ? 600 : 'normal' }}>
                        D. {q.option_d}
                      </div>
                    </div>
                    
                    <div style={{ fontSize: '0.85rem', color: 'var(--success)', fontWeight: 700 }}>
                      ✓ Correct Answer: Option {q.correct_answer}
                    </div>
                  </div>
                ))
              ) : (
                <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  This quiz has no questions. Click "Add MCQ Question" to create questions.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Results Reports */}
        {activeTab === 'results' && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>Results & Reports</h1>
                <p style={{ color: 'var(--text-muted)' }}>View and download class performance metrics.</p>
              </div>
              <button onClick={downloadCSVReport} className="btn btn-secondary" disabled={results.length === 0}>
                <Download size={18} /> Export CSV Report
              </button>
            </div>

            {/* Results Table */}
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Department</th>
                    <th>Quiz Title</th>
                    <th>Score</th>
                    <th>Correct / Total</th>
                    <th>Submission Date</th>
                  </tr>
                </thead>
                <tbody>
                  {results.length > 0 ? (
                    results.map(r => (
                      <tr key={r.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{r.student_name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.student_email}</div>
                        </td>
                        <td>{r.department} (Yr {r.year})</td>
                        <td style={{ fontWeight: 600 }}>{r.quiz_title}</td>
                        <td>
                          <span style={{
                            color: r.score >= 70 ? 'var(--success)' : (r.score >= 50 ? 'var(--warning)' : 'var(--danger)'),
                            fontWeight: 'bold'
                          }}>
                            {r.score}%
                          </span>
                        </td>
                        <td>{r.correct_answers} / {r.total_questions}</td>
                        <td style={{ fontSize: '0.85rem' }}>{new Date(r.submitted_at).toLocaleString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                        No results logged in database yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 5: Profile Settings */}
        {activeTab === 'settings' && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>Profile Settings</h1>
                <p style={{ color: 'var(--text-muted)' }}>Modify your administrator account info.</p>
              </div>
            </div>

            <div className="card" style={{ maxWidth: '600px' }}>
              <form onSubmit={handleProfileSubmit}>
                <div className="form-group">
                  <label htmlFor="adminName">Admin Name</label>
                  <input
                    id="adminName"
                    type="text"
                    className="form-control"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="adminEmail">Email Address</label>
                  <input
                    id="adminEmail"
                    type="email"
                    className="form-control"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    required
                  />
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', margin: '2rem 0 1.5rem', paddingTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-muted)' }}>Change Password</h3>
                  
                  <div className="form-group">
                    <label htmlFor="currPass">Current Password</label>
                    <input
                      id="currPass"
                      type="password"
                      className="form-control"
                      placeholder="Leave blank to keep current password"
                      value={profileForm.current_password}
                      onChange={(e) => setProfileForm({ ...profileForm, current_password: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="newPass">New Password</label>
                    <input
                      id="newPass"
                      type="password"
                      className="form-control"
                      placeholder="New security key"
                      value={profileForm.new_password}
                      onChange={(e) => setProfileForm({ ...profileForm, new_password: e.target.value })}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Save Configuration Profile
                </button>
              </form>
            </div>
          </div>
        )}

      </main>

      {/* -------------------------------------------------------------
          MODALS SECTION
          ------------------------------------------------------------- */}

      {/* Modal: Student Form */}
      {studentModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            <div className="modal-header">
              <h2>{editingStudent ? 'Edit Student Details' : 'Register New Student'}</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => setStudentModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleStudentSubmit}>
              <div className="form-group">
                <label>Student Name</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={studentForm.student_name}
                  onChange={(e) => setStudentForm({ ...studentForm, student_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  required
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Password {editingStudent && '(leave blank to keep current)'}</label>
                <input
                  type="password"
                  className="form-control"
                  required={!editingStudent}
                  placeholder={editingStudent ? '••••••••' : 'Password credential'}
                  value={studentForm.password}
                  onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label>Department</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Computer Science"
                    required
                    value={studentForm.department}
                    onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Year</label>
                  <select
                    className="form-control"
                    value={studentForm.year}
                    onChange={(e) => setStudentForm({ ...studentForm, year: parseInt(e.target.value) })}
                  >
                    <option value={1}>Year 1</option>
                    <option value={2}>Year 2</option>
                    <option value={3}>Year 3</option>
                    <option value={4}>Year 4</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setStudentModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: View Student */}
      {viewingStudent && (
        <div className="modal-overlay">
          <div className="modal-content fade-in" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <h2>Student Record File</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => setViewingStudent(null)}>
                ✕
              </button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', backgroundColor: 'var(--bg-panel)', padding: '1rem', borderRadius: '8px' }}>
              <div><strong>Name:</strong> {viewingStudent.student_name}</div>
              <div><strong>Email:</strong> {viewingStudent.email}</div>
              <div><strong>Department:</strong> {viewingStudent.department}</div>
              <div><strong>Academic Level:</strong> Year {viewingStudent.year}</div>
            </div>

            <h3>Quiz History</h3>
            <div style={{ maxHeight: '250px', overflowY: 'auto', marginTop: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
              {viewingStudent.results && viewingStudent.results.length > 0 ? (
                <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th>Quiz</th>
                      <th>Score</th>
                      <th>Submission Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewingStudent.results.map(r => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 'bold' }}>{r.quiz_title}</td>
                        <td>
                          <span style={{ fontWeight: 'bold', color: r.score >= 70 ? 'var(--success)' : (r.score >= 50 ? 'var(--warning)' : 'var(--danger)') }}>
                            {r.score}%
                          </span> ({r.correct_answers}/{r.total_questions})
                        </td>
                        <td>{new Date(r.submitted_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  No quiz history found for this student.
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setViewingStudent(null)}>
                Close file
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Quiz Settings */}
      {quizModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            <div className="modal-header">
              <h2>{editingQuiz ? 'Edit Quiz Parameters' : 'Create Assessment Quiz'}</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => setQuizModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleQuizSubmit}>
              <div className="form-group">
                <label>Quiz Title</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. JavaScript Logic Gates"
                  value={quizForm.quiz_title}
                  onChange={(e) => setQuizForm({ ...quizForm, quiz_title: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Describe the exam topic or prerequisites..."
                  value={quizForm.description}
                  onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Time Limit (minutes)</label>
                <input
                  type="number"
                  className="form-control"
                  required
                  min="1"
                  max="300"
                  value={quizForm.time_limit}
                  onChange={(e) => setQuizForm({ ...quizForm, time_limit: parseInt(e.target.value) })}
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setQuizModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Quiz Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: MCQ Question Form */}
      {questionModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content fade-in" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>{editingQuestion ? 'Edit MCQ Question' : 'Add MCQ Question'}</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => setQuestionModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleQuestionSubmit}>
              <div className="form-group">
                <label>Question Prompt</label>
                <textarea
                  className="form-control"
                  rows="3"
                  required
                  placeholder="Write the question prompt..."
                  value={questionForm.question}
                  onChange={(e) => setQuestionForm({ ...questionForm, question: e.target.value })}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label>Option A</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={questionForm.option_a}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_a: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Option B</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={questionForm.option_b}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_b: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label>Option C</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={questionForm.option_c}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_c: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Option D</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={questionForm.option_d}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_d: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Correct Choice</label>
                <select
                  className="form-control"
                  value={questionForm.correct_answer}
                  onChange={(e) => setQuestionForm({ ...questionForm, correct_answer: e.target.value })}
                >
                  <option value="A">Option A</option>
                  <option value="B">Option B</option>
                  <option value="C">Option C</option>
                  <option value="D">Option D</option>
                </select>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setQuestionModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save MCQ Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
