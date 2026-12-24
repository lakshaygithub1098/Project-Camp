import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from '@/lib/http';
import { queryKeys } from '@/lib/query-keys';
import { normalizeApiError } from '@/lib/api-error';
import { Button, Card, CardBody, PageLoader } from '@/components/ui';

export default function JoinProject() {
  const { token } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const post = (action) =>
    request({ method: 'POST', url: '/projects/invitations/' + action, data: { token } });
  const preview = useQuery({
    queryKey: ['invitation', token],
    queryFn: () => post('preview'),
    retry: false,
    gcTime: 0,
  });
  const join = useMutation({
    mutationFn: () => post('accept'),
    onSuccess: (project) => {
      client.invalidateQueries({ queryKey: queryKeys.projects.all });
      client.invalidateQueries({ queryKey: queryKeys.members.list(project._id) });
      navigate('/projects/' + project._id, { replace: true });
    },
  });
  if (preview.isLoading) return <PageLoader label="Checking invitation" />;
  const error = preview.error || join.error;
  const { project, alreadyMember } = preview.data ?? {};
  return (
    <Card className="mx-auto mt-10 max-w-lg">
      <CardBody className="space-y-4">
        <h1 className="text-xl font-semibold text-fg">Project invitation</h1>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {normalizeApiError(error).message}
          </p>
        ) : (
          <p className="break-words text-sm text-muted">
            {alreadyMember ? 'You already belong to' : 'Join as a member of'}{' '}
            <strong>{project.name}</strong>.
          </p>
        )}
        <div className="flex gap-3">
          {!error && (
            <Button
              isLoading={join.isPending}
              onClick={() =>
                alreadyMember ? navigate('/projects/' + project._id) : join.mutate()
              }
            >
              {alreadyMember ? 'Open project' : 'Join project'}
            </Button>
          )}
          <Button
            variant="secondary"
            disabled={join.isPending}
            onClick={() => navigate('/projects')}
          >
            Back to projects
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
