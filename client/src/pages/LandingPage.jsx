import { Link } from 'react-router-dom';
import { HiArrowRight, HiOutlineClipboardCheck, HiOutlineSparkles, HiOutlineUserGroup, HiOutlineCalendar, HiOutlineChatAlt2, HiOutlineChartBar } from 'react-icons/hi';
import { motion } from 'framer-motion';
import './LandingPage.css';

const features = [
  { icon: HiOutlineClipboardCheck, title: 'Task Management', desc: 'Kanban boards, list views, subtasks, and smart filters to keep every project on track.' },
  { icon: HiOutlineSparkles, title: 'AI Assistance', desc: 'Get smart suggestions, task breakdowns, and daily briefs powered by AI.' },
  { icon: HiOutlineUserGroup, title: 'Team Collaboration', desc: 'Real-time workspace sharing, role management, and seamless teamwork.' },
  { icon: HiOutlineCalendar, title: 'Calendar & Scheduling', desc: 'Full calendar with events, task deadlines auto-sync, and recurring events.' },
  { icon: HiOutlineChatAlt2, title: 'Real-time Messaging', desc: 'Channels, DMs, typing indicators, and presence — all built-in.' },
  { icon: HiOutlineChartBar, title: 'Smart Dashboard', desc: 'Customizable widget dashboard with stats, activity feed, and progress tracking.' },
];

const testimonials = [
  { name: 'Sarah Johnson', role: 'Product Manager at TechCo', quote: 'Archivr transformed how our team collaborates. The AI features save us hours every week.' },
  { name: 'Mark Chen', role: 'CTO at StartupLab', quote: 'The kanban board and real-time messaging keep everyone aligned. Best tool we\'ve adopted.' },
  { name: 'Emily Rodriguez', role: 'Design Lead at Creative Studio', quote: 'Clean, intuitive, powerful. Archivr is exactly what we needed for our design sprints.' },
];

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-logo">
            <div className="logo-icon">A</div>
            <span>Archivr.</span>
          </Link>
          <div className="landing-nav-links">
            <a href="#features">Features</a>
            <a href="#testimonials">Testimonials</a>
            <Link to="/login" className="btn btn-ghost">Sign In</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero">
        <motion.div
          className="hero-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="hero-badge">Task Management</span>
          <h1 className="hero-title">
            Take Control of Your<br />Productivity with <span className="text-gradient">Archivr.</span>
          </h1>
          <p className="hero-subtitle">
            Work smarter, not harder. Archivr adjusts to your pace with AI-powered tools, so you can focus on what truly matters.
          </p>
          <div className="hero-cta">
            <Link to="/register" className="btn btn-primary btn-lg">
              Try Archivr Today <HiArrowRight />
            </Link>
            <p className="hero-trial">Free for 14 Days!</p>
          </div>
        </motion.div>

        <motion.div
          className="hero-preview"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <div className="dashboard-preview">
            <div className="preview-sidebar">
              <div className="preview-logo"><div className="preview-logo-icon">A</div><span>Archivr.</span></div>
              <div className="preview-nav-item active">Dashboard</div>
              <div className="preview-nav-item">Task</div>
              <div className="preview-nav-item">Calendar</div>
              <div className="preview-nav-item">Message</div>
              <div className="preview-nav-item">Settings</div>
            </div>
            <div className="preview-content">
              <div className="preview-header">Dashboard</div>
              <div className="preview-widgets">
                <div className="preview-widget task-widget">
                  <h4>Task Today</h4>
                  <p>Creating Company Profile</p>
                  <div className="preview-progress"><div className="preview-progress-fill" style={{ width: '90%' }} /></div>
                  <span className="preview-percent">90%</span>
                </div>
                <div className="preview-widget calendar-widget">
                  <h4>Nov 2024</h4>
                  <div className="preview-calendar-grid">
                    {['S','M','T','W','T','F','S'].map((d, i) => <span key={i} className="cal-header">{d}</span>)}
                    {[10,11,12,13,14,15,16].map((d) => (
                      <span key={d} className={`cal-day ${d === 14 ? 'today' : ''}`}>{d}</span>
                    ))}
                  </div>
                </div>
                <div className="preview-widget activity-widget">
                  <h4>Recent Activity</h4>
                  <div className="preview-activity-item"><span className="dot red" />Mark updated tasks</div>
                  <div className="preview-activity-item"><span className="dot green" />Niki changed info</div>
                  <div className="preview-activity-item"><span className="dot blue" />Karen commented</div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="features-section">
        <motion.div
          className="section-header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2>Powerful Features</h2>
          <p>Everything your team needs to stay productive and aligned.</p>
        </motion.div>
        <div className="features-grid">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              className="feature-card card"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <div className="feature-icon-wrapper">
                <f.icon className="feature-icon" />
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="testimonials-section">
        <div className="section-header">
          <h2>What Our Users Say</h2>
          <p>Join thousands of teams already using Archivr.</p>
        </div>
        <div className="testimonials-grid">
          {testimonials.map((t) => (
            <div key={t.name} className="testimonial-card card">
              <p className="testimonial-quote">"{t.quote}"</p>
              <div className="testimonial-author">
                <div className="avatar">{t.name.split(' ').map(n => n[0]).join('')}</div>
                <div>
                  <strong>{t.name}</strong>
                  <p>{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <h2>Ready to boost your productivity?</h2>
        <p>Start your free 14-day trial. No credit card required.</p>
        <Link to="/register" className="btn btn-primary btn-lg">
          Get Started Free <HiArrowRight />
        </Link>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <div className="landing-logo"><div className="logo-icon">A</div><span>Archivr.</span></div>
            <p>AI-powered productivity for modern teams.</p>
          </div>
          <div className="footer-links">
            <div><h4>Product</h4><a href="#features">Features</a><a href="#">Pricing</a><a href="#">Changelog</a></div>
            <div><h4>Company</h4><a href="#">About</a><a href="#">Blog</a><a href="#">Careers</a></div>
            <div><h4>Resources</h4><a href="#">Docs</a><a href="#">Support</a><a href="#">API</a></div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2024 Archivr. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
