import React from 'react';
import { BarChart3, Bell, CalendarCheck, Check, ClipboardList, LogOut, Menu, ReceiptText, Users, Umbrella, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

const baseNav = [
  { to: '/', labelKey: 'dashboard', icon: BarChart3 },
  { to: '/attendance', labelKey: 'attendance', icon: CalendarCheck },
  { to: '/tasks', labelKey: 'tasksKpi', icon: ClipboardList },
  { to: '/leaves', labelKey: 'leaveRequests', icon: Umbrella }
];

const adminNav = [
  { to: '/employees', labelKey: 'employees', icon: Users },
  { to: '/payroll', labelKey: 'payroll', icon: ReceiptText }
];

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [noticeTab, setNoticeTab] = useState('unread');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [actionToast, setActionToast] = useState(null);
  const lastNewestId = useRef(null);
  const navigate = useNavigate();
  const navItems = isAdmin ? [...baseNav, ...adminNav] : baseNav;

  function playNoticeSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.22);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.24);
    } catch {
      // Browsers may block audio before the first user interaction.
    }
  }

  async function loadNotifications(tab = noticeTab, announce = false) {
    if (!user) return;
    const { data } = await api.get(`/notifications?status=${tab}`);
    setNotifications(data.notifications);
    setUnreadCount(data.unreadCount);
    const newest = data.notifications[0];
    if (announce && newest && newest._id !== lastNewestId.current && !newest.readAt) {
      if (lastNewestId.current) {
        setToast(newest);
        playNoticeSound();
        window.setTimeout(() => setToast(null), 6000);
      }
      lastNewestId.current = newest._id;
    } else if (newest && !lastNewestId.current) {
      lastNewestId.current = newest._id;
    }
  }

  async function markRead(id) {
    await api.patch(`/notifications/${id}/read`);
    await loadNotifications(noticeTab);
  }

  async function markAllRead() {
    await api.patch('/notifications/read-all');
    await loadNotifications(noticeTab);
  }

  function notificationText(item) {
    const taskTitle = item.task?.title ? `"${item.task.title}"` : '';
    const actor = item.actor?.name || (language === 'vi' ? 'Người dùng' : 'User');
    const dictionary = {
      vi: {
        task_assigned: ['Có đầu việc mới', `Admin đã giao việc ${taskTitle}`],
        task_created: ['Nhân viên tạo đầu việc', `${actor} đã tạo đầu việc ${taskTitle}`],
        task_accepted: ['Nhân viên đã nhận việc', `${actor} đã nhận việc ${taskTitle}`],
        task_completed: ['Nhân viên hoàn thành việc', `${actor} đã hoàn thành ${taskTitle}`],
        task_reviewed: ['Admin đã review đầu việc', `Admin đã review ${taskTitle}`],
        kpi_assigned: ['Có KPI mới', 'Admin đã set KPI mới cho bạn'],
        leave_requested: ['Có đơn nghỉ phép / remote mới', 'Nhân viên vừa gửi đơn cần duyệt'],
        leave_reviewed: ['Đơn nghỉ phép / remote đã được review', 'Admin đã review đơn của bạn'],
        attendance_explanation_submitted: ['Có giải trình chấm công mới', 'Nhân viên vừa gửi giải trình cần duyệt'],
        attendance_explanation_reviewed: ['Giải trình chấm công đã được review', 'Admin đã review giải trình của bạn'],
        makeup_requested: ['Có request làm bù mới', 'Nhân viên vừa gửi request làm bù'],
        makeup_reviewed: ['Request làm bù đã được review', 'Admin đã review request làm bù của bạn']
      },
      en: {
        task_assigned: ['New task assigned', `Admin assigned ${taskTitle}`],
        task_created: ['Employee created a task', `${actor} created ${taskTitle}`],
        task_accepted: ['Employee accepted a task', `${actor} accepted ${taskTitle}`],
        task_completed: ['Employee completed a task', `${actor} completed ${taskTitle}`],
        task_reviewed: ['Task reviewed by admin', `Admin reviewed ${taskTitle}`],
        kpi_assigned: ['New KPI assigned', 'Admin assigned a new KPI target to you'],
        leave_requested: ['New leave / remote request', 'An employee submitted a request for review'],
        leave_reviewed: ['Leave / remote request reviewed', 'Admin reviewed your request'],
        attendance_explanation_submitted: ['New attendance explanation', 'An employee submitted an explanation for review'],
        attendance_explanation_reviewed: ['Attendance explanation reviewed', 'Admin reviewed your attendance explanation'],
        makeup_requested: ['New makeup work request', 'An employee submitted a makeup work request'],
        makeup_reviewed: ['Makeup work request reviewed', 'Admin reviewed your makeup work request']
      }
    };
    const fallback = [item.title, item.message];
    const translated = dictionary[language]?.[item.type] || fallback;
    return { title: translated[0], message: translated[1] };
  }

  function notificationRoute(item) {
    if (item.type?.startsWith('task_')) return `/tasks?notification=${item._id}${item.task?._id ? `&task=${item.task._id}` : ''}`;
    if (item.type === 'kpi_assigned') return `/tasks?notification=${item._id}&kpi=1`;
    if (item.type?.includes('leave')) return `/leaves?notification=${item._id}`;
    if (item.type?.includes('attendance') || item.type?.includes('makeup')) return `/attendance?notification=${item._id}`;
    return '/';
  }

  async function openNotification(item) {
    if (!item.readAt) await markRead(item._id);
    setNoticeOpen(false);
    navigate(notificationRoute(item));
  }

  useEffect(() => {
    loadNotifications(noticeTab);
  }, [noticeTab, user]);

  useEffect(() => {
    const timer = window.setInterval(() => loadNotifications(noticeTab, true), 12000);
    return () => window.clearInterval(timer);
  }, [noticeTab, user]);

  useEffect(() => {
    function handleActionNotice(event) {
      const { status, message } = event.detail || {};
      const text = {
        loading: {
          title: language === 'vi' ? 'Đang xử lý' : 'Processing',
          message: language === 'vi' ? 'Hệ thống đang thực hiện thao tác...' : 'The system is processing your action...'
        },
        success: {
          title: language === 'vi' ? 'Thành công' : 'Success',
          message: language === 'vi' ? 'Thao tác đã được lưu thành công.' : 'The action was saved successfully.'
        },
        error: {
          title: language === 'vi' ? 'Không thành công' : 'Failed',
          message: message || (language === 'vi' ? 'Có lỗi xảy ra, vui lòng kiểm tra lại.' : 'Something went wrong. Please check again.')
        }
      }[status];
      if (!text) return;
      setActionToast({ status, ...text });
      if (status !== 'loading') window.setTimeout(() => setActionToast(null), 4500);
    }
    window.addEventListener('managerhr:action', handleActionNotice);
    return () => window.removeEventListener('managerhr:action', handleActionNotice);
  }, [language]);

  return (
    <div className="min-h-screen bg-surface">
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-line bg-white transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <div>
            <p className="text-lg font-semibold text-ink">Manager HR</p>
            <p className="text-xs text-slate-500">E-commerce/POD Ops</p>
          </div>
          <button className="rounded-md p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation">
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-ink'}`
                }
              >
                <Icon size={18} />
                {t(item.labelKey)}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur md:px-6">
          <button className="rounded-md p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
            <Menu size={22} />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{user?.employee?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.employee?.positionTitle || user?.employee?.role} - {user?.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setNoticeOpen((value) => !value)}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-md border border-line text-slate-700 hover:bg-slate-100"
                aria-label={language === 'vi' ? 'Thông báo' : 'Notifications'}
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-coral px-1.5 py-0.5 text-[11px] font-bold text-white">{unreadCount}</span>}
              </button>
              {noticeOpen && (
                <div className="absolute right-0 top-12 z-50 w-[360px] rounded-md border border-line bg-white p-3 shadow-soft">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="font-semibold text-ink">{language === 'vi' ? 'Thông báo' : 'Notifications'}</p>
                    <button onClick={markAllRead} className="text-xs font-semibold text-brand hover:underline">{language === 'vi' ? 'Đánh dấu đã đọc' : 'Mark all read'}</button>
                  </div>
                  <div className="mb-3 grid grid-cols-3 rounded-md bg-slate-100 p-1 text-xs font-semibold">
                    {['unread', 'read', 'all'].map((tab) => (
                      <button key={tab} onClick={() => setNoticeTab(tab)} className={`rounded px-2 py-1.5 ${noticeTab === tab ? 'bg-white text-brand shadow-sm' : 'text-slate-600'}`}>
                        {tab === 'unread' ? (language === 'vi' ? 'Chưa đọc' : 'Unread') : tab === 'read' ? (language === 'vi' ? 'Đã đọc' : 'Read') : (language === 'vi' ? 'Tất cả' : 'All')}
                      </button>
                    ))}
                  </div>
                  <div className="max-h-96 space-y-2 overflow-y-auto">
                    {!notifications.length && <p className="py-6 text-center text-sm text-slate-500">{language === 'vi' ? 'Không có thông báo.' : 'No notifications.'}</p>}
                    {notifications.map((item) => (
                      <button
                        type="button"
                        key={item._id}
                        onClick={() => openNotification(item)}
                        className={`block w-full rounded-md border border-line p-3 text-left transition hover:border-brand hover:bg-brand/5 ${item.readAt ? 'bg-white' : 'bg-brand/5'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-ink">{notificationText(item).title}</p>
                            <p className="mt-1 text-xs text-slate-600">{notificationText(item).message}</p>
                            <p className="mt-2 text-[11px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</p>
                          </div>
                          {!item.readAt && <span
                              role="button"
                              tabIndex={0}
                              onClick={(event) => {
                                event.stopPropagation();
                                markRead(item._id);
                              }}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  markRead(item._id);
                                }
                              }}
                              className="rounded p-1 text-brand hover:bg-brand/10"
                              aria-label={language === 'vi' ? 'Đã đọc' : 'Read'}
                            >
                              <Check size={16} />
                            </span>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <select
              aria-label={t('language')}
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              className="rounded-md border border-line bg-white px-2 py-2 text-sm text-slate-700"
            >
              <option value="vi">VI</option>
              <option value="en">EN</option>
            </select>
            <button onClick={logout} className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              <LogOut size={16} />
              <span className="hidden sm:inline">{t('logout')}</span>
            </button>
          </div>
        </header>
        <main className="px-4 py-6 md:px-6">
          <Outlet />
        </main>
      </div>
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] w-80 rounded-md border border-line bg-white p-4 shadow-soft">
          <p className="text-sm font-semibold text-ink">{notificationText(toast).title}</p>
          <p className="mt-1 text-sm text-slate-600">{notificationText(toast).message}</p>
        </div>
      )}
      {actionToast && (
        <div className="fixed bottom-5 left-1/2 z-[70] w-80 -translate-x-1/2 rounded-md border border-line bg-white p-4 shadow-soft">
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 h-3 w-3 rounded-full ${actionToast.status === 'loading' ? 'animate-pulse bg-brand' : actionToast.status === 'success' ? 'bg-mint' : 'bg-coral'}`} />
            <div>
              <p className="text-sm font-semibold text-ink">{actionToast.title}</p>
              <p className="mt-1 text-sm text-slate-600">{actionToast.message}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

