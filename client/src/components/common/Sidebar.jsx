import { createPortal } from 'react-dom';
import { NavLink, Link } from 'react-router-dom';
import {
  FolderKanban,
  LayoutDashboard,
  Settings,
  Users,
  X,
  Inbox,
  Hash,
  MessageSquare,
  ChevronDown,
  Search,
  ArrowUpRight,
} from 'lucide-react';
import { Logo } from './Logo';
import { useNotifications } from '@/hooks/useNotifications';
import { useState, useEffect, useRef } from 'react';
const pages = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/notifications', 'Inbox', Inbox],
  ['/projects', 'Projects', FolderKanban],
  ['/members', 'Members', Users],
];
const linkStyle = ({ isActive }) =>
  'flex items-center gap-2.5 px-3 py-1.5 rounded-md text-[15px] ' +
  (isActive
    ? 'bg-white font-semibold text-sidebar'
    : 'text-white/85 hover:text-white hover:bg-white/10');

export function JumpMenu({ projects, onClose }) {
  const dialog = useRef(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const panel = dialog.current;
    function open(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!panel.open && !document.querySelector('[aria-modal="true"]')) panel.showModal();
      }
    }
    window.addEventListener('keydown', open);
    return () => window.removeEventListener('keydown', open);
  }, []);
  const matches = [
    ...pages,
    ['/settings', 'Settings', Settings],
    ...projects.flatMap(({ project }) => [
      ['/projects/' + project._id, project.name, FolderKanban],
      ['/projects/' + project._id + '/chat', project.name + ' · Chat', Hash],
    ]),
  ].filter(([, label]) => label.toLowerCase().includes(query.trim().toLowerCase()));
  function move(e) {
    if (!matches.length) return;
    if (e.key === 'Enter') return dialog.current.querySelector('[data-current=true]')?.click();
    if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
    setIndex(next);
    dialog.current.querySelectorAll('a')[next].scrollIntoView({ block: 'nearest' });
  }
  return (
    <>
      <button
        onClick={() => dialog.current.showModal()}
        aria-label="Jump to a page, project or chat"
        className="mx-auto flex h-8 w-full min-w-0 max-w-[670px] flex-1 items-center gap-2 rounded-md bg-white/20 px-3 text-sm text-white/90 hover:bg-white/25"
      >
        <Search size={16} className="shrink-0" />
        <span className="truncate">
          Search<span className="hidden sm:inline"> ProjectCamp</span>
        </span>
        <kbd className="ml-auto hidden font-sans text-xs text-white/75 sm:block">Ctrl K</kbd>
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          aria-label="Jump to page"
          onClick={(e) => {
            if (e.target === dialog.current) dialog.current.close();
          }}
          onClose={() => {
            setQuery('');
            setIndex(0);
          }}
          className="mx-auto mt-[14vh] w-[min(92vw,500px)] rounded-2xl bg-surface text-fg shadow-2xl backdrop:bg-slate-950/50"
        >
          <div className="flex items-center gap-3 border-b p-4">
            <Search size={18} />
            <input
              aria-label="Find a page or project"
              className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted focus-visible:ring-0 focus-visible:ring-offset-0"
              placeholder="Find a page, project or chat…"
              value={query}
              onKeyDown={move}
              onChange={(e) => {
                setQuery(e.target.value);
                setIndex(0);
              }}
            />
            <button aria-label="Close search" onClick={() => dialog.current.close()}>
              <X size={18} />
            </button>
          </div>
          <div className="max-h-[52vh] overflow-y-auto p-2">
            {matches.map(([to, label, Icon], i) => (
              <Link
                key={to}
                to={to}
                data-current={index === i}
                onClick={() => {
                  dialog.current.close();
                  onClose();
                }}
                className="flex items-center gap-3 rounded-lg p-3 text-sm hover:bg-elevated data-[current=true]:bg-brand-subtle data-[current=true]:text-brand"
              >
                <Icon size={17} />
                <span className="truncate">{label}</span>
                <ArrowUpRight size={14} className="ml-auto" />
              </Link>
            ))}
            {!matches.length && (
              <p className="p-5 text-sm text-muted">No matching pages or projects</p>
            )}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
export function Sidebar({ projects, isOpen, onClose }) {
  const { unread } = useNotifications();
  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} aria-hidden />
      )}
      <aside
        aria-label="Main navigation"
        className={
          'fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col bg-sidebar text-white lg:top-12 ' +
          (isOpen ? '' : 'invisible lg:visible')
        }
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/15 px-5 lg:hidden">
          <Logo to="/dashboard" />
          <button className="lg:hidden" onClick={onClose} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>
        <nav className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-4">
          <h2 className="nav-heading">Workspace</h2>
          {pages.map(([to, label, Icon]) => (
            <NavLink key={to} end to={to} onClick={onClose} className={linkStyle}>
              <Icon size={17} />
              {label}
              {label === 'Inbox' && unread > 0 && (
                <span className="ml-auto rounded-full bg-[#e01e5a] px-2 text-xs font-bold text-white">
                  {unread}
                </span>
              )}
            </NavLink>
          ))}
          {projects.length > 0 && (
            <details open className="group/projects !mt-4 border-t border-white/15 pt-2">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-semibold text-white/75 hover:bg-white/10 [&::-webkit-details-marker]:hidden">
                <ChevronDown size={15} className="-rotate-90 group-open/projects:rotate-0" />
                Your projects
              </summary>
              {projects.map(({ project }) => (
                <div key={project._id} className="mb-0.5 flex items-center gap-0.5">
                  <NavLink
                    to={'/projects/' + project._id}
                    className={(state) => linkStyle(state) + ' min-w-0 flex-1'}
                    onClick={onClose}
                  >
                    <Hash size={17} className="shrink-0" />
                    <span className="truncate">{project.name}</span>
                  </NavLink>
                  <NavLink
                    to={'/projects/' + project._id + '/chat'}
                    aria-label={'Open chat for ' + project.name}
                    title="Project chat"
                    className={({ isActive }) =>
                      'grid size-8 shrink-0 place-items-center rounded-md hover:bg-white/15 ' +
                      (isActive ? 'bg-white/20 text-white' : 'text-white/70')
                    }
                    onClick={onClose}
                  >
                    <MessageSquare size={16} />
                  </NavLink>
                </div>
              ))}
            </details>
          )}
        </nav>
        <div className="border-t border-white/10 p-3">
          <NavLink to="/settings" onClick={onClose} className={linkStyle}>
            <Settings size={17} />
            Settings
          </NavLink>
        </div>
      </aside>
    </>
  );
}
