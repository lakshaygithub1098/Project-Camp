import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  CircleDashed,
  Hash,
  Layers3,
  Search,
  LayoutDashboard,
  NotebookPen,
  PanelsTopLeft,
  Users,
  ArrowRight,
  Inbox,
  MessageSquare,
  Paperclip,
  SendHorizontal,
} from 'lucide-react';

const views = ['Board', 'Chat', 'Notes'];
const columns = [
  {
    name: 'To do',
    icon: Circle,
    color: '#858ba1',
    tasks: [
      ['Create onboarding screens', 'Design', 'AS', 2],
      ['Connect payment gateway', 'Engineering', 'KR', 3],
    ],
  },
  {
    name: 'In progress',
    icon: CircleDashed,
    color: '#d88b28',
    tasks: [
      ['Build the pricing page', 'Engineering', 'KR', 4],
      ['Write launch email', 'Marketing', 'MJ', 1],
    ],
  },
  {
    name: 'Done',
    icon: CheckCircle2,
    color: '#0b9874',
    tasks: [
      ['Review brand guidelines', 'Design', 'AS', 5],
      ['Set up analytics', 'Marketing', 'MJ', 2],
    ],
  },
];
const colors = {
  Design: 'bg-violet-100 text-violet-700',
  Engineering: 'bg-sky-100 text-sky-800',
  Marketing: 'bg-orange-100 text-orange-800',
};
export function WorkspacePreview() {
  const [view, setView] = useState('Chat');
  const [chat, setChat] = useState([
    'The new pricing page is ready for review. Can someone check it on mobile?',
    'Looks great on my phone! I’ll add the link to the launch email. 🚀',
    'Thanks! I’ll move the task to Done.',
  ]);
  const [draft, setDraft] = useState('');
  const conversation = useRef(null);
  useEffect(() => {
    if (conversation.current && chat.length > 3) {
      conversation.current.scrollTop = conversation.current.scrollHeight;
    }
  }, [chat, view]);
  return (
    <div
      className="preview-frame text-left"
      id="preview"
      aria-label="Interactive example workspace"
    >
      <div className="flex h-10 items-center justify-between gap-2 bg-bar px-3 text-xs text-white">
        <div className="flex items-center gap-2 font-bold sm:text-sm">
          <img src="/favicon.svg" width="22" alt="" />
          ProjectCamp
        </div>
        <div
          aria-hidden
          className="hidden w-5/12 items-center gap-2 rounded bg-white/20 px-3 py-1 text-white/90 sm:flex"
        >
          <Search size={13} />
          Search ProjectCamp
        </div>
        <span className="text-white/80 max-[360px]:text-[10px]">Example workspace</span>
      </div>
      <div className="flex min-h-[478px] bg-sidebar text-fg sm:min-h-[420px]">
        <div className="hidden w-[21%] shrink-0 p-4 text-sm text-white/85 md:block">
          <div className="mb-3 text-xs font-semibold text-white/75">Workspace</div>
          {[
            [LayoutDashboard, 'Dashboard'],
            [Inbox, 'Inbox'],
            [Layers3, 'Projects'],
            [Users, 'Members'],
          ].map(([Icon, name]) => (
            <div key={name} className="mb-3 flex items-center gap-2.5">
              <Icon size={15} />
              {name}
            </div>
          ))}
          <div className="mb-2 mt-5 border-t border-white/15 pt-4 text-xs font-semibold text-white/75">
            Your projects
          </div>
          {['product-launch', 'design-system', 'marketing'].map((p, i) => (
            <div
              key={p}
              className={
                '-mx-2 flex items-center gap-2 rounded-md px-2 py-2 ' +
                (!i ? 'bg-white font-semibold text-sidebar' : '')
              }
            >
              <Hash size={15} />
              {p}
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col bg-surface md:rounded-tl-lg">
          <div className="flex items-center justify-between px-4 pt-4 sm:px-6">
            <h2 className="flex items-center gap-1 text-lg font-bold sm:text-xl">
              <Hash size={20} strokeWidth={2.5} />
              product-launch
            </h2>
            <div className="flex -space-x-1">
              {['AS', 'KR', 'MJ'].map((name, i) => (
                <span
                  key={name}
                  className={
                    'grid size-7 place-content-center rounded-md border-2 border-surface text-[10px] font-bold ' +
                    Object.values(colors)[i]
                  }
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
          <div className="mb-3 px-4 sm:px-6">
            <div className="flex gap-4 border-b pt-1">
              {views.map((name, i) => {
                const Icon = [PanelsTopLeft, MessageSquare, NotebookPen][i];
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={view === name}
                    onClick={() => setView(name)}
                    className={
                      'flex items-center gap-1.5 border-b-2 px-1 py-2 text-sm font-semibold ' +
                      (name === view
                        ? 'border-brand text-fg'
                        : 'border-transparent text-muted hover:bg-elevated')
                    }
                  >
                    <Icon size={15} />
                    {name}
                  </button>
                );
              })}
            </div>
          </div>
          {view === 'Board' && (
            <div className="scrollbar-thin flex flex-1 gap-3 overflow-x-auto px-4 pb-5 sm:px-6">
              {columns.map(({ name, icon: Icon, color, tasks }) => (
                <div key={name} className="min-w-[184px] flex-1 rounded-xl bg-elevated p-2.5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold">
                    <Icon color={color} size={15} />
                    {name} <span className="font-normal text-muted">2</span>
                  </div>
                  {tasks.map(([title, tag, initials, count]) => (
                    <div
                      key={title}
                      className="mb-2 rounded-lg border border-border bg-surface p-3 shadow-sm"
                    >
                      <span
                        className={'rounded px-1.5 py-0.5 text-[10px] font-medium ' + colors[tag]}
                      >
                        {tag}
                      </span>
                      <div className="mb-4 mt-2 text-[13px] font-semibold">{title}</div>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted">
                        <MessageSquare size={12} />
                        {count}
                        <Paperclip className="ml-1" size={12} />1
                        <span
                          className={
                            'ml-auto grid size-6 place-items-center rounded-full text-[10px] font-semibold ' +
                            colors[tag]
                          }
                        >
                          {initials}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
          {view === 'Chat' && (
            <div className="flex flex-1 flex-col px-5 pb-5 text-sm">
              <div
                ref={conversation}
                className="scrollbar-thin mb-4 max-h-56 space-y-4 overflow-y-auto py-1"
              >
                {chat.map((msg, i) => (
                  <div className="flex gap-3" key={i}>
                    <span
                      className={
                        'grid size-9 shrink-0 place-items-center rounded-md text-xs font-bold ' +
                        (i > 2 ? colors.Design : i === 1 ? colors.Marketing : colors.Engineering)
                      }
                    >
                      {['KR', 'MJ', 'KR'][i] || 'Y'}
                    </span>
                    <div>
                      <b>{['Kabir Rao', 'Maya Jain', 'Kabir Rao'][i] || 'You'}</b>
                      <span className="ml-2 text-xs text-subtle">
                        {['10:02 AM', '10:05 AM', '10:06 AM'][i]}
                      </span>
                      <p>{msg}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form
                className="mt-auto flex items-center rounded-lg border border-border-strong bg-surface p-2 pl-3 focus-within:border-fg"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (draft.trim()) {
                    setChat([...chat, draft.trim()]);
                    setDraft('');
                  }
                }}
              >
                <input
                  aria-label="Example message"
                  placeholder="Try a message in this demo"
                  value={draft}
                  maxLength={150}
                  onChange={(e) => setDraft(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent placeholder:text-subtle focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                <button
                  aria-label="Send example"
                  disabled={!draft.trim()}
                  className="rounded bg-action p-2 text-white disabled:opacity-50"
                >
                  <SendHorizontal size={16} />
                </button>
              </form>
            </div>
          )}
          {view === 'Notes' && (
            <div className="mx-5 mb-6 flex-1 rounded-xl border border-border bg-surface p-6">
              <h3 className="mb-4 flex items-center gap-2 font-semibold">
                <NotebookPen size={18} />
                Launch checklist
              </h3>
              {[
                'Confirm pricing with the team',
                'Review mobile layouts',
                'Schedule the announcement',
              ].map((note, i) => (
                <label key={note} className="mb-3 flex items-center gap-2 text-sm">
                  <input type="checkbox" defaultChecked={!i} className="accent-action" />
                  {note}
                </label>
              ))}
              <p className="mt-6 flex items-center gap-2 text-xs text-muted">
                <ArrowRight size={14} />
                Next review on Friday
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
