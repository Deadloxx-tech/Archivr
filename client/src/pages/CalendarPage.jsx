import { useState } from 'react';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';
import './CalendarPage.css';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState('month');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToday = () => setCurrentDate(new Date());

  const isToday = (day) => today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;

  return (
    <div className="calendar-page fade-in">
      <div className="page-header">
        <h1>Calendar</h1>
        <div className="calendar-toolbar">
          <button className="btn btn-outline btn-sm" onClick={goToday}>Today</button>
          <div className="nav-arrows">
            <button className="btn btn-ghost btn-icon" onClick={prevMonth}><HiOutlineChevronLeft /></button>
            <span className="current-month">{MONTHS[month]} {year}</span>
            <button className="btn btn-ghost btn-icon" onClick={nextMonth}><HiOutlineChevronRight /></button>
          </div>
          <div className="view-toggle">
            <button className={`btn btn-ghost btn-sm ${view === 'month' ? 'active' : ''}`} onClick={() => setView('month')}>Month</button>
            <button className={`btn btn-ghost btn-sm ${view === 'week' ? 'active' : ''}`} onClick={() => setView('week')}>Week</button>
          </div>
        </div>
      </div>

      <div className="calendar-grid card">
        <div className="calendar-header-row">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="calendar-header-cell">{d}</div>
          ))}
        </div>
        <div className="calendar-body">
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`e-${i}`} className="calendar-cell empty" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => (
            <div key={i + 1} className={`calendar-cell ${isToday(i + 1) ? 'today' : ''}`}>
              <span className="cell-date">{i + 1}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
