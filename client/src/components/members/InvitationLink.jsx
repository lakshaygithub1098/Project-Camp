import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link2 } from 'lucide-react';
import { request } from '@/lib/http';
import { normalizeApiError } from '@/lib/api-error';
import { Button } from '@/components/ui';
import { formatDateTime } from '@/lib/format';

export function InvitationLink({ projectId }) {
  const [invite, setInvite] = useState(null);
  const [busy, setBusy] = useState(false);
  const url = invite ? window.location.origin + '/invite/' + invite.token : '';

  async function changeLink(method) {
    setBusy(true);
    try {
      const result = await request({ method, url: '/projects/' + projectId + '/invitation' });
      setInvite(result);
      if (method === 'DELETE') toast.success('Invitation revoked');
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Invitation copied');
    } catch {
      toast.error('Select the link and copy it manually.');
    }
  }

  return (
    <section className="mb-5 space-y-3 rounded-xl border border-border bg-surface p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
        <Link2 size={16} />
        Invite by link
      </h2>
      <p className="text-sm text-muted">
        Anyone with this link can join once as a member within 24 hours. Creating a new link
        replaces the previous one.
      </p>
      {invite && (
        <>
          <input
            aria-label="Invitation link"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="w-full rounded-lg border border-border bg-elevated p-2 text-sm text-fg"
          />
          <p className="text-xs text-muted">
            Expires {formatDateTime(invite.expiresAt)}. Copy it before leaving this page.
          </p>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {invite && (
          <Button size="sm" disabled={busy} onClick={copy}>
            Copy link
          </Button>
        )}
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => changeLink('POST')}
        >
          {invite ? 'Replace link' : 'Create link'}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => changeLink('DELETE')}>
          Revoke active link
        </Button>
      </div>
    </section>
  );
}
