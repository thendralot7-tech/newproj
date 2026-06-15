import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Shield, BarChart3, Clock, ArrowRight, Award } from 'lucide-react';

const LandingPage = () => {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#FFFFFF' }}>
      
      {/* Navigation Header */}
      <header style={{
        padding: '1.25rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid var(--border-color)',
        position: 'sticky',
        top: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(8px)',
        zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            backgroundColor: 'var(--primary)',
            color: '#fff',
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <BookOpen size={22} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '1.3rem', color: 'var(--primary)', letterSpacing: '-0.5px' }}>
            QuizGrad
          </span>
        </div>
        
        <nav style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <a href="#features" style={{ color: 'var(--text-color)', textDecoration: 'none', fontWeight: 500, fontSize: '0.95rem' }}>Features</a>
          <a href="#about" style={{ color: 'var(--text-color)', textDecoration: 'none', fontWeight: 500, fontSize: '0.95rem' }}>About</a>
          <Link to="/login/student" className="btn btn-secondary btn-sm" style={{ padding: '0.5rem 1rem' }}>
            Student Login
          </Link>
          <Link to="/login/admin" className="btn btn-primary btn-sm" style={{ padding: '0.5rem 1rem' }}>
            Admin Portal
          </Link>
        </nav>
      </header>

      {/* Main Content */}
      <main style={{ flexGrow: 1 }}>
        
        {/* Hero Section */}
        <section style={{
          padding: '5rem 2rem',
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1.2fr 0.8fr',
          alignItems: 'center',
          gap: '4rem'
        }} className="fade-in">
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              padding: '0.5rem 1rem',
              borderRadius: '50px',
              fontWeight: 600,
              fontSize: '0.85rem',
              marginBottom: '1.5rem'
            }}>
              <Award size={16} /> Premium Academic Assessments
            </div>
            
            <h1 style={{
              fontSize: '3.5rem',
              fontWeight: 800,
              lineHeight: 1.15,
              color: 'var(--text-color)',
              marginBottom: '1.5rem',
              letterSpacing: '-1.5px'
            }}>
              Master Knowledge. <br />
              <span style={{ color: 'var(--primary)' }}>Smarter Testing.</span>
            </h1>
            
            <p style={{
              fontSize: '1.15rem',
              color: 'var(--text-muted)',
              marginBottom: '2.5rem',
              maxWidth: '540px'
            }}>
              A state-of-the-art Quiz Management platform designed to create, coordinate, and calculate assessments instantly. Streamlined for instructors, optimized for students.
            </p>
            
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Link to="/login/student" className="btn btn-primary" style={{ padding: '0.9rem 2rem' }}>
                Join as Student <ArrowRight size={18} />
              </Link>
              <Link to="/login/admin" className="btn btn-secondary" style={{ padding: '0.9rem 2rem' }}>
                Instructor Dashboard
              </Link>
            </div>
          </div>
          
          {/* Aesthetic Hero Graphic */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{
              width: '100%',
              maxWidth: '380px',
              height: '380px',
              borderRadius: '30px',
              background: 'linear-gradient(135deg, #7C5DFA 0%, #B09EFC 100%)',
              boxShadow: '0 20px 50px rgba(124, 93, 250, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '3rem',
              color: '#fff',
              position: 'relative',
              overflow: 'hidden'
            }} className="scale-in">
              <div style={{
                position: 'absolute',
                top: '-20px',
                right: '-20px',
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.1)'
              }}></div>
              
              <h3 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '1rem', lineHeight: '1.3' }}>
                Empower your learning today.
              </h3>
              <p style={{ opacity: 0.9, fontSize: '0.95rem', marginBottom: '2rem' }}>
                Get real-time insights, automatic grading, and custom student reports.
              </p>
              
              <div style={{
                backgroundColor: 'rgba(255,255,255,0.15)',
                padding: '1rem',
                borderRadius: '15px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: '#fff',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold'
                }}>
                  98%
                </div>
                <div>
                  <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Average score rating</div>
                  <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>Across 1,200+ quizzes</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" style={{ backgroundColor: 'var(--bg-panel)', padding: '5rem 2rem' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
              <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-color)', marginBottom: '1rem' }}>
                Designed for Modern Education
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto' }}>
                Discover our advanced tools built to elevate learning experiences and simplify assessment coordination.
              </p>
            </div>
            
            <div className="grid-4">
              <div className="card shadow-card" style={{ padding: '2rem' }}>
                <div style={{ color: 'var(--primary)', marginBottom: '1.25rem' }}>
                  <Clock size={36} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Timed Sessions</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Custom durations and automated submission timer triggers help maintain examination integrity.
                </p>
              </div>
              
              <div className="card shadow-card" style={{ padding: '2rem' }}>
                <div style={{ color: 'var(--primary)', marginBottom: '1.25rem' }}>
                  <BarChart3 size={36} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Instant Analytics</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Auto-graded submissions provide immediate feedback. Dashboard charts trace score dynamics.
                </p>
              </div>
              
              <div className="card shadow-card" style={{ padding: '2rem' }}>
                <div style={{ color: 'var(--primary)', marginBottom: '1.25rem' }}>
                  <Shield size={36} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Role-based Auth</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Secure logins separate administrative tools from student panels to safeguard quiz keys.
                </p>
              </div>

              <div className="card shadow-card" style={{ padding: '2rem' }}>
                <div style={{ color: 'var(--primary)', marginBottom: '1.25rem' }}>
                  <BookOpen size={36} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Easy Management</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Instructors can build custom multiple-choice quizzes, manage student registries, and download reports.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" style={{ padding: '6rem 2rem', maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-color)', marginBottom: '1.5rem' }}>
            About the Platform
          </h2>
          <p style={{ fontSize: '1.15rem', color: 'var(--text-muted)', lineHeight: '1.8', marginBottom: '3rem' }}>
            QuizGrad was created with the singular objective of bridging the gap between traditional testing and modern digital convenience. Our responsive application ensures students can easily take timed examinations from any desktop, tablet, or smartphone device, while administrators manage grades through an elegant SaaS dashboard interface.
          </p>
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '3rem',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '3rem'
          }}>
            <div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--primary)' }}>100%</div>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}>Mobile Responsive</span>
            </div>
            <div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--primary)' }}>Real-time</div>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}>Score Calculation</span>
            </div>
            <div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--primary)' }}>No Setup</div>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}>Server Managed</span>
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer style={{
        backgroundColor: 'var(--text-color)',
        color: '#fff',
        padding: '3rem 2rem',
        borderTop: '1px solid var(--border-color)'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.5rem'
        }}>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fff', marginBottom: '0.5rem' }}>QuizGrad</div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>© 2026 QuizGrad. All rights reserved.</span>
          </div>
          <div style={{ display: 'flex', gap: '2rem' }}>
            <Link to="/login/student" style={{ color: '#fff', textDecoration: 'none', fontSize: '0.9rem' }}>Student Login</Link>
            <Link to="/login/admin" style={{ color: '#fff', textDecoration: 'none', fontSize: '0.9rem' }}>Admin Portal</Link>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default LandingPage;
