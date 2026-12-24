import { useLayoutEffect, useRef, useState } from 'react';
import { format, isSameDay, isToday, isYesterday } from 'date-fns';
import { Hash, Paperclip, SendHorizontal, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { useProjectContext } from '@/hooks/useProjectContext';
import { useProjectChat } from '@/hooks/useProjectChat';
import { chatService } from '@/services/chat.service';
import { Avatar, Button, ConfirmDialog, Textarea } from '@/components/ui';
import { displayName, formatBytes } from '@/lib/format';
import { MAX_ATTACHMENTS } from '@/lib/constants';
import { AttachmentList } from '@/components/tasks/AttachmentList';
import { normalizeApiError } from '@/lib/api-error';

function dayLabel(date) {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'EEEE, MMMM d, yyyy');
}

export default function ProjectChat() {
  const { projectId, projectName } = useProjectContext();
  const { user } = useAuth();
  return (
    <ChatRoom
      key={projectId + user._id}
      projectId={projectId}
      projectName={projectName}
      userId={user._id}
    />
  );
}

function ChatRoom({ projectId, projectName, userId }) {
  const { members, typing, messages, status, hasOlder, loadingOlder, loadOlder, retry } =
    useProjectChat(projectId);
  const writers = members.filter((person) => person.typing && person.userId !== userId);
  const [draft, setDraft] = useState('');
  const [files, setFiles] = useState([]);
  const picker = useRef(null);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selected, setSelected] = useState(null);
  const list = useRef(null);
  const input = useRef(null);
  const follow = useRef(true);
  const connected = status === 'Connected';
  const canSend = connected && !sending && Boolean(draft.trim() || files.length);
  const latest = messages.at(-1)?._id;

  useLayoutEffect(() => {
    if (follow.current) list.current.scrollTop = list.current.scrollHeight;
  }, [latest, connected, files]);

  function chooseFiles(event) {
    const next = [...files, ...event.target.files];
    event.target.value = '';
    if (next.length > MAX_ATTACHMENTS) return toast.error('Choose up to five files per message');
    if (next.reduce((sum, file) => sum + file.size, 0) > 4 * 1024 * 1024)
      return toast.error('Choose up to 4 MB of files per message');
    setFiles(next);
    input.current?.focus();
  }

  async function send(event) {
    event.preventDefault();
    if (!canSend) return;
    setSending(true);
    typing(false);
    follow.current = true;
    try {
      await chatService.send(projectId, draft.trim(), files);
      setDraft('');
      setFiles([]);
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setSending(false);
      input.current?.focus();
    }
  }
  async function remove() {
    setDeleting(true);
    try {
      await chatService.remove(projectId, selected);
      setSelected(null);
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section aria-label="Project chat" className="flex min-h-[21rem] flex-1 flex-col">
      <header className="flex items-center gap-3 text-xs">
        {members.length > 0 && (
          <>
            <span className="shrink-0 font-semibold text-success">{members.length} online</span>
            <div className="scrollbar-thin flex gap-3 overflow-x-auto text-muted">
              {members.map((person) => (
                <span className="shrink-0" key={person.userId}>
                  {person.name}
                  {person.userId === userId && ' (you)'}
                </span>
              ))}
            </div>
          </>
        )}
        <span role="status" className="ml-auto flex min-w-0 items-center gap-1.5 text-muted">
          <span className={'h-2 w-2 rounded-full ' + (connected ? 'bg-success' : 'bg-warning')} />
          {status}
        </span>
        {!connected && !status.endsWith('…') && (
          <Button size="sm" variant="secondary" onClick={retry}>
            Retry
          </Button>
        )}
      </header>
      <div
        ref={list}
        role="log"
        aria-label="Project messages"
        className="scrollbar-thin -mx-4 my-3 h-0 flex-auto overflow-y-auto sm:-mx-7"
        onScroll={(event) => {
          const box = event.currentTarget;
          follow.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
        }}
      >
        <div className="flex min-h-full flex-col">
          <div className="mt-auto" />
          {hasOlder && connected && (
            <div className="text-center">
              <Button
                size="sm"
                variant="ghost"
                isLoading={loadingOlder}
                onClick={() =>
                  loadOlder().catch(() => toast.error('Could not load earlier messages'))
                }
              >
                Load earlier messages
              </Button>
            </div>
          )}
          {connected && !messages.length && (
            <div className="px-5 pb-4 sm:px-7">
              <Hash className="mb-3 rounded-xl bg-brand-subtle p-2 text-brand" size={46} />
              <h2 className="text-xl font-bold">Welcome to #{projectName}</h2>
              <p className="mt-1 text-sm text-muted">
                Start the conversation with a question or a project update.
              </p>
            </div>
          )}
          {messages.map((message, index) => {
            const date = new Date(message.createdAt);
            const newDay = index === 0 || !isSameDay(date, new Date(messages[index - 1].createdAt));
            const own = message.sender?._id === userId;
            const name = message.sender ? displayName(message.sender) : 'Former user';
            return (
              <div key={message._id}>
                {newDay && (
                  <div className="my-3 flex items-center before:flex-1 before:border-t after:flex-1 after:border-t">
                    <span className="rounded-full border bg-surface px-4 py-1 text-xs font-bold shadow-sm">
                      {dayLabel(date)}
                    </span>
                  </div>
                )}
                <article className="group flex items-start gap-3 px-4 py-1.5 hover:bg-elevated sm:px-7">
                  <Avatar size="md" name={name} src={message.sender?.avatar?.url} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="break-words text-[15px] font-bold leading-5 text-fg">
                        {name}
                        {own && (
                          <span className="ml-2 rounded bg-brand-subtle px-1.5 py-0.5 text-[11px] font-medium text-brand">
                            You
                          </span>
                        )}
                      </span>
                      <time dateTime={message.createdAt} className="text-xs text-subtle">
                        {format(date, 'h:mm a')}
                      </time>
                      {own && connected && (
                        <button
                          className="message-delete ml-auto rounded p-1 text-subtle hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                          aria-label="Delete message"
                          onClick={() => setSelected(message._id)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap break-words text-[15px] leading-[1.45] text-fg empty:hidden">
                      {message.content}
                    </p>
                    {message.attachments?.length > 0 && (
                      <div className="mt-1 max-w-sm">
                        <AttachmentList attachments={message.attachments} />
                      </div>
                    )}
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>
      <form
        onSubmit={send}
        className="rounded-xl border border-border-strong bg-surface px-3 pb-2 pt-3 shadow-sm focus-within:border-fg"
      >
        <p className="mb-1 empty:hidden truncate text-xs text-muted" role="status">
          {writers.length > 0 &&
            writers.map((person) => person.name).join(', ') +
              (writers.length === 1 ? ' is typing…' : ' are typing…')}
        </p>
        <Textarea
          ref={input}
          rows={2}
          className="block min-h-0 resize-none border-0 p-0 text-[15px] shadow-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0"
          aria-label="Message"
          placeholder={`Message #${projectName}`}
          value={draft}
          maxLength={2000}
          readOnly={sending}
          onChange={(event) => {
            setDraft(event.target.value);
            typing(Boolean(event.target.value.trim()));
          }}
          onBlur={() => typing(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }}
        />
        {files.length > 0 && (
          <>
            <ul className="my-2 flex max-h-24 flex-wrap gap-2 overflow-y-auto">
              {files.map((file, index) => (
                <li key={index} className="flex min-w-0 max-w-full items-center gap-2 rounded-lg border bg-elevated pl-2 text-xs">
                  <span className="truncate" title={file.name}>{file.name}</span>
                  <span className="shrink-0 text-muted">{formatBytes(file.size)}</span>
                  <button type="button" className="p-2 hover:text-danger" disabled={sending}
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setFiles(files.filter((_, i) => i !== index))}>
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">4 MB total per message. Anyone with the file link can open it.</p>
          </>
        )}
        <div className="mt-2 flex items-center gap-2">
          <input hidden type="file" multiple ref={picker} onChange={chooseFiles} />
          <Button variant="ghost" size="sm" className="px-2" aria-label="Attach files"
            title="Attach up to 5 files (4 MB total)" disabled={sending || files.length >= MAX_ATTACHMENTS}
            onClick={() => picker.current.click()}>
            <Paperclip size={17} />
            <span className="hidden sm:inline">Attach</span>
          </Button>
          <span className="mr-auto text-xs text-subtle">
            <span className="hidden sm:inline">Shift + Enter for a new line · </span>
            {draft.length}/2000
          </span>
          <Button
            type="submit"
            size="sm"
            isLoading={sending}
            disabled={!canSend}
            rightIcon={<SendHorizontal size={16} />}
          >
            Send
          </Button>
        </div>
      </form>
      <ConfirmDialog
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        onConfirm={remove}
        isLoading={deleting}
        title="Delete message?"
        message="This message will be removed for everyone in the project."
      />
    </section>
  );
}
