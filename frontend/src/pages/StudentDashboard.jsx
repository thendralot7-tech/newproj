import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Clock, Award, FileText, User, LogOut,
  ChevronRight, CheckCircle2, XCircle, AlertTriangle, ArrowRight,
  TrendingUp, AwardIcon, Check, ShieldAlert
} from 'lucide-react';

const StudentDashboard = () => {
  const { user, logout, authFetch, updateProfileInState } = useAuth();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('overview'); // overview, quizzes, results, profile
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // States
  const [stats, setStats] = useState({ completed: 0, avgScore: 0, available: 0, recentScores: [] });
  const [quizzes, setQuizzes] = useState([]);
  const [history, setHistory] = useState([]);

  // Profile Form
  const [profileForm, setProfileForm] = useState({ student_name: '', email: '', department: '', year: 1, current_password: '', new_password: '' });

  // Quiz Taking States
  const [activeQuiz, setActiveQuiz] = useState(null); // Full quiz object with questions
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { questionId: 'A' }
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [quizFinishedResult, setQuizFinishedResult] = useState(null); // Result data from server
  const [isSubmitting, setIsSubmitting] = useState(false);

  const timerRef = useRef(null);

  // Notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'student') {
      navigate('/login/student');
      return;
    }
    fetchDashboardStats();
  }, [user]);

  useEffect(() => {
    if (activeTab === 'overview') fetchDashboardStats();
    if (activeTab === 'quizzes') fetchQuizzes();
    if (activeTab === 'results') fetchHistory();
    if (activeTab === 'profile') {
      setProfileForm({
        student_name: user.name,
        email: user.email,
        department: user.department || '',
        year: user.year || 1,
        current_password: '',
        new_password: ''
      });
    }
    setErrorMsg('');
    setSuccessMsg('');
    // Clear any active quiz if navigating tabs
    if (activeTab !== 'quizzes') {
      stopTimer();
      setActiveQuiz(null);
      setQuizFinishedResult(null);
    }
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
  const fetchDashboardStats = async () => {
    try {
      const res = await authFetch('student/dashboard');
      const data = await res.json();
      if (res.ok) setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchQuizzes = async () => {
    try {
      const res = await authFetch('student/quizzes');
      const data = await res.json();
      if (res.ok) setQuizzes(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await authFetch('student/results');
      const data = await res.json();
      if (res.ok) setHistory(data);
    } catch (err) {
      console.error(err);
    }
  };

  // -------------------------------------------------------------
  // Quiz Timer Handlers
  // -------------------------------------------------------------
  const startTimer = (durationMinutes) => {
    stopTimer();
    const durationSeconds = durationMinutes * 60;
    setTimeLeft(durationSeconds);
    
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stopTimer();
          // Auto submit quiz
          handleQuizSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopTimer();
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // -------------------------------------------------------------
  // Quiz Interaction Handlers
  // -------------------------------------------------------------
  const handleStartQuiz = async (quiz) => {
    if (!window.confirm(`Start the quiz: "${quiz.quiz_title}"? You will have ${quiz.time_limit} minutes to complete it.`)) return;
    
    try {
      const res = await authFetch(`student/quizzes/${quiz.id}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to start quiz');
      }
      
      setActiveQuiz(data);
      setSelectedAnswers({});
      setCurrentQuestionIdx(0);
      setQuizFinishedResult(null);
      startTimer(data.time_limit);
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  const handleSelectAnswer = (qId, option) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [qId]: option
    });
  };

  const handleQuizSubmit = async (isAuto = false) => {
    if (!activeQuiz) return;
    if (!isAuto && !window.confirm('Are you sure you want to submit your answers?')) return;
    
    stopTimer();
    setIsSubmitting(true);
    try {
      const res = await authFetch(`student/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: selectedAnswers })
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit quiz');
      }
      
      setQuizFinishedResult(data);
      if (isAuto) {
        alert('Time ran out! Your quiz answers were submitted automatically.');
      }
    } catch (err) {
      flashMessage('', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Profile Update
  // -------------------------------------------------------------
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await authFetch('student/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }
      
      updateProfileInState({
        name: profileForm.student_name,
        email: profileForm.email,
        department: profileForm.department,
        year: profileForm.year
      });
      
      flashMessage('Profile credentials updated successfully!');
    } catch (err) {
      flashMessage('', err.message);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login/student');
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
          <span>QuizGrad Student</span>
        </div>
        
        <ul className="sidebar-menu">
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'overview' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('overview'); }}>
              <TrendingUp size={18} /> Overview
            </a>
          </li>
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'quizzes' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('quizzes'); }}>
              <BookOpen size={18} /> Available Quizzes
            </a>
          </li>
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'results' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('results'); }}>
              <FileText size={18} /> Performance History
            </a>
          </li>
          <li className="sidebar-item">
            <a href="#" className={`sidebar-link ${activeTab === 'profile' ? 'active' : ''}`}
               onClick={(e) => { e.preventDefault(); setActiveTab('profile'); }}>
              <User size={18} /> My Profile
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
          <span style={{ fontWeight: 'bold' }}>Student Dashboard</span>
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
            <ShieldAlert size={18} /> {errorMsg}
          </div>
        )}

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>Welcome back, {user?.name || 'Student'}!</h1>
                <p style={{ color: 'var(--text-muted)' }}>Here is your dashboard overview and recent grade records.</p>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid-3" style={{ marginBottom: '2rem' }}>
              <div className="card shadow-card" style={{ background: 'linear-gradient(135deg, #7C5DFA 0%, #B09EFC 100%)', color: '#fff', border: 'none' }}>
                <div style={{ color: 'rgba(255,255,255,0.8)', marginBottom: '0.5rem' }}><AwardIcon size={24} /></div>
                <div style={{ fontSize: '2rem', fontWeight: 800 }}>{stats.avgScore}%</div>
                <div style={{ fontSize: '0.85rem', opacity: 0.9, fontWeight: 600 }}>Cumulative Average</div>
              </div>
              
              <div className="card shadow-card">
                <div style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}><CheckCircle2 size={24} /></div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{stats.completed}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Quizzes Completed</div>
              </div>

              <div className="card shadow-card">
                <div style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}><BookOpen size={24} /></div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{stats.available}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Available Assessments</div>
              </div>
            </div>

            <div className="grid-2">
              {/* Quick Available Quizzes */}
              <div className="card">
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem' }}>Upcoming Quizzes</h3>
                <button onClick={() => setActiveTab('quizzes')} className="btn btn-primary" style={{ width: '100%' }}>
                  Browse Assessment Catalog <ArrowRight size={16} />
                </button>
              </div>

              {/* Recent Grades */}
              <div className="card">
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Recent Quiz Performance</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {stats.recentScores && stats.recentScores.length > 0 ? (
                    stats.recentScores.map(score => (
                      <div key={score.id} style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{score.quiz_title}</div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(score.submitted_at).toLocaleDateString()}</span>
                        </div>
                        <div style={{
                          fontWeight: 'bold',
                          color: score.score >= 70 ? 'var(--success)' : (score.score >= 50 ? 'var(--warning)' : 'var(--danger)')
                        }}>
                          {score.score}%
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '1rem' }}>
                      No assessment attempts logged yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Available Quizzes & Quiz Player */}
        {activeTab === 'quizzes' && !activeQuiz && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>Assessment Catalog</h1>
                <p style={{ color: 'var(--text-muted)' }}>Select a quiz from the active curriculum below to begin.</p>
              </div>
            </div>

            <div className="grid-3">
              {quizzes.length > 0 ? (
                quizzes.map(qz => (
                  <div key={qz.id} className="card shadow-card" style={{ display: 'flex', flexDirection: 'column', justifyItems: 'center', justifyContent: 'space-between', minHeight: '220px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <span className={`badge ${qz.taken ? 'badge-success' : 'badge-warning'}`}>
                          {qz.taken ? 'Completed' : 'Pending'}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          <Clock size={14} /> {qz.time_limit} mins
                        </div>
                      </div>

                      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-color)' }}>
                        {qz.quiz_title}
                      </h3>
                      
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {qz.description || 'No description available for this assessment.'}
                      </p>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                      {qz.taken ? (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Score: <strong>{qz.score}%</strong></span>
                          <span style={{ color: 'var(--success)', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <CheckCircle2 size={14} /> Logged
                          </span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{qz.question_count} Questions</span>
                          <button onClick={() => handleStartQuiz(qz)} className="btn btn-primary btn-sm">
                            Start Quiz <ChevronRight size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  No published quizzes are currently available.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Live Quiz Player Mode */}
        {activeTab === 'quizzes' && activeQuiz && !quizFinishedResult && (
          <div className="fade-in" style={{ maxWidth: '750px', margin: '0 auto' }}>
            
            {/* Header: Title & Countdown Timer */}
            <div className="card shadow-card" style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', padding: '1rem 1.5rem', borderLeft: '4px solid var(--primary)' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{activeQuiz.quiz_title}</h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Question {currentQuestionIdx + 1} of {activeQuiz.questions.length}</span>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: timeLeft <= 60 ? 'var(--danger-light)' : 'var(--primary-light)',
                color: timeLeft <= 60 ? 'var(--danger)' : 'var(--primary)',
                padding: '0.5rem 1rem',
                borderRadius: '50px',
                fontWeight: 800,
                fontSize: '1.1rem'
              }}>
                <Clock size={18} /> {formatTime(timeLeft)}
              </div>
            </div>

            {/* Question Card */}
            {activeQuiz.questions && activeQuiz.questions.length > 0 ? (
              (() => {
                const currentQuestion = activeQuiz.questions[currentQuestionIdx];
                return (
                  <div className="card fade-in" style={{ marginBottom: '1.5rem', padding: '2rem' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem', lineHeight: '1.5' }}>
                      {currentQuestion.question}
                    </h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {['A', 'B', 'C', 'D'].map(option => {
                        const optKey = `option_${option.toLowerCase()}`;
                        const isSelected = selectedAnswers[currentQuestion.id] === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => handleSelectAnswer(currentQuestion.id, option)}
                            className="btn"
                            style={{
                              justifyContent: 'flex-start',
                              padding: '1rem 1.5rem',
                              border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                              backgroundColor: isSelected ? 'var(--primary-light)' : '#fff',
                              color: 'var(--text-color)',
                              textAlign: 'left',
                              fontSize: '0.95rem'
                            }}
                          >
                            <span style={{
                              fontWeight: 800,
                              marginRight: '1rem',
                              color: isSelected ? 'var(--primary)' : 'var(--text-muted)'
                            }}>
                              {option}.
                            </span>
                            {currentQuestion[optKey]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()
            ) : null}

            {/* Navigation Panel */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={currentQuestionIdx === 0}
                onClick={() => setCurrentQuestionIdx(currentQuestionIdx - 1)}
              >
                Previous Question
              </button>

              {currentQuestionIdx < activeQuiz.questions.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setCurrentQuestionIdx(currentQuestionIdx + 1)}
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                  onClick={() => handleQuizSubmit(false)}
                  style={{ backgroundColor: 'var(--success)' }}
                >
                  {isSubmitting ? 'Submitting...' : 'Finish & Submit Quiz'}
                </button>
              )}
            </div>

          </div>
        )}

        {/* Tab 2: Quiz Score & Review Feedback */}
        {activeTab === 'quizzes' && quizFinishedResult && (
          <div className="fade-in" style={{ maxWidth: '750px', margin: '0 auto' }}>
            
            {/* Score Summary Box */}
            <div className="card shadow-card" style={{ textAlign: 'center', padding: '3rem 2rem', marginBottom: '2rem' }}>
              <div style={{
                width: '90px',
                height: '90px',
                borderRadius: '50%',
                backgroundColor: quizFinishedResult.score >= 50 ? 'var(--success-light)' : 'var(--danger-light)',
                color: quizFinishedResult.score >= 50 ? 'var(--success)' : 'var(--danger)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.5rem'
              }}>
                <Award size={48} />
              </div>
              
              <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>Assessment Completed</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Your quiz score has been logged in your curriculum files.</p>
              
              <div style={{
                display: 'inline-flex',
                gap: '3rem',
                backgroundColor: 'var(--bg-panel)',
                padding: '1.5rem 3rem',
                borderRadius: '16px',
                border: '1px solid var(--border-color)'
              }}>
                <div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--primary)' }}>{quizFinishedResult.score}%</div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Final Grade</span>
                </div>
                <div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>
                    {quizFinishedResult.correct_answers} / {quizFinishedResult.total_questions}
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Correct Options</span>
                </div>
              </div>

              <div style={{ marginTop: '2rem' }}>
                <button onClick={() => { setQuizFinishedResult(null); setActiveQuiz(null); fetchQuizzes(); }} className="btn btn-primary">
                  Back to Assessments
                </button>
              </div>
            </div>

            {/* Questions Review list */}
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Review Quiz Key</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {activeQuiz.questions.map((q, idx) => {
                const review = quizFinishedResult.details[q.id] || { correct: '', submitted: '', is_correct: false };
                return (
                  <div key={q.id} className="card" style={{ borderLeft: `4px solid ${review.is_correct ? 'var(--success)' : 'var(--danger)'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <span style={{ fontWeight: 'bold' }}>Question #{idx + 1}</span>
                      <span className={`badge ${review.is_correct ? 'badge-success' : 'badge-danger'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        {review.is_correct ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {review.is_correct ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>

                    <h4 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem' }}>{q.question}</h4>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.9rem' }}>
                      <div style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: review.submitted === 'A' ? (review.is_correct ? 'var(--success-light)' : 'var(--danger-light)') : 'transparent' }}>
                        A. {q.option_a}
                      </div>
                      <div style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: review.submitted === 'B' ? (review.is_correct ? 'var(--success-light)' : 'var(--danger-light)') : 'transparent' }}>
                        B. {q.option_b}
                      </div>
                      <div style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: review.submitted === 'C' ? (review.is_correct ? 'var(--success-light)' : 'var(--danger-light)') : 'transparent' }}>
                        C. {q.option_c}
                      </div>
                      <div style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: review.submitted === 'D' ? (review.is_correct ? 'var(--success-light)' : 'var(--danger-light)') : 'transparent' }}>
                        D. {q.option_d}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem', padding: '0.5rem 1rem', backgroundColor: 'var(--bg-panel)', borderRadius: '8px', fontSize: '0.85rem' }}>
                      <div>Your Choice: <strong style={{ color: review.is_correct ? 'var(--success)' : 'var(--danger)' }}>Option {review.submitted || 'None'}</strong></div>
                      <div>Correct Answer: <strong style={{ color: 'var(--success)' }}>Option {review.correct}</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Performance History */}
        {activeTab === 'results' && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>Performance History</h1>
                <p style={{ color: 'var(--text-muted)' }}>Review your comprehensive score logs and historical analytics.</p>
              </div>
            </div>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Quiz Title</th>
                    <th>Description</th>
                    <th>Grade Score</th>
                    <th>Correct Answers</th>
                    <th>Completion Date</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length > 0 ? (
                    history.map(item => (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 'bold' }}>{item.quiz_title}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: '300px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {item.description || 'No description provided.'}
                        </td>
                        <td>
                          <span style={{
                            fontWeight: 'bold',
                            color: item.score >= 70 ? 'var(--success)' : (item.score >= 50 ? 'var(--warning)' : 'var(--danger)')
                          }}>
                            {item.score}%
                          </span>
                        </td>
                        <td>{item.correct_answers} / {item.total_questions}</td>
                        <td style={{ fontSize: '0.85rem' }}>{new Date(item.submitted_at).toLocaleString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                        No quiz histories found. Select a quiz from available catalog to test your knowledge!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: Student Profile Settings */}
        {activeTab === 'profile' && (
          <div className="fade-in">
            <div className="top-navbar">
              <div>
                <h1>My Profile Credentials</h1>
                <p style={{ color: 'var(--text-muted)' }}>Configure your curriculum registrations and password settings.</p>
              </div>
            </div>

            <div className="card" style={{ maxWidth: '600px' }}>
              <form onSubmit={handleProfileSubmit}>
                <div className="form-group">
                  <label htmlFor="stuName">Student Name</label>
                  <input
                    id="stuName"
                    type="text"
                    className="form-control"
                    required
                    value={profileForm.student_name}
                    onChange={(e) => setProfileForm({ ...profileForm, student_name: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="stuEmail">Email Address</label>
                  <input
                    id="stuEmail"
                    type="email"
                    className="form-control"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  />
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="stuDept">Department</label>
                    <input
                      id="stuDept"
                      type="text"
                      className="form-control"
                      required
                      value={profileForm.department}
                      onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="stuYear">Academic Year</label>
                    <select
                      id="stuYear"
                      className="form-control"
                      value={profileForm.year}
                      onChange={(e) => setProfileForm({ ...profileForm, year: parseInt(e.target.value) })}
                    >
                      <option value={1}>Year 1</option>
                      <option value={2}>Year 2</option>
                      <option value={3}>Year 3</option>
                      <option value={4}>Year 4</option>
                    </select>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', margin: '2rem 0 1.5rem', paddingTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-muted)' }}>Change Password</h3>
                  
                  <div className="form-group">
                    <label htmlFor="stuCurrPass">Current Password</label>
                    <input
                      id="stuCurrPass"
                      type="password"
                      className="form-control"
                      placeholder="Required to change password"
                      value={profileForm.current_password}
                      onChange={(e) => setProfileForm({ ...profileForm, current_password: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="stuNewPass">New Password</label>
                    <input
                      id="stuNewPass"
                      type="password"
                      className="form-control"
                      placeholder="New security key"
                      value={profileForm.new_password}
                      onChange={(e) => setProfileForm({ ...profileForm, new_password: e.target.value })}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Update Profile Details
                </button>
              </form>
            </div>
          </div>
        )}

      </main>

    </div>
  );
};

export default StudentDashboard;
