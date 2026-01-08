import { CheckCircle2, XCircle, Clock, AlertTriangle, Settings2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { BuildStatus, WorkflowRun, calculateDuration } from '@/lib/github';
import { cn } from '@/lib/utils';

interface BuildStatusCardProps {
  status: BuildStatus | null;
  workflowRun: WorkflowRun | null;
  isLoading: boolean;
}

const statusConfig = {
  success: {
    icon: CheckCircle2,
    text: 'BUILD SUCCESS',
    emoji: '✅',
    className: 'text-success border-success/30 glow-success',
    bgClassName: 'bg-success/5',
  },
  failure: {
    icon: XCircle,
    text: 'BUILD FAILED',
    emoji: '❌',
    className: 'text-destructive border-destructive/30 glow-failure',
    bgClassName: 'bg-destructive/5',
  },
  cancelled: {
    icon: XCircle,
    text: 'BUILD CANCELLED',
    emoji: '❌',
    className: 'text-destructive border-destructive/30 glow-failure',
    bgClassName: 'bg-destructive/5',
  },
  pending: {
    icon: Clock,
    text: 'BUILD IN PROGRESS',
    emoji: '⏳',
    className: 'text-primary border-primary/30 glow-accent',
    bgClassName: 'bg-primary/5',
  },
  error: {
    icon: AlertTriangle,
    text: 'STATUS UNAVAILABLE',
    emoji: '⚠️',
    className: 'text-muted-foreground border-border',
    bgClassName: 'bg-muted/5',
  },
  config_error: {
    icon: Settings2,
    text: 'CONFIGURATION ERROR',
    emoji: '⚙️',
    className: 'text-destructive border-destructive/30',
    bgClassName: 'bg-destructive/5',
  },
  no_runs: {
    icon: Clock,
    text: 'NO WORKFLOW RUNS',
    emoji: '📭',
    className: 'text-muted-foreground border-border',
    bgClassName: 'bg-muted/5',
  },
};

export function BuildStatusCard({ status, workflowRun, isLoading }: BuildStatusCardProps) {
  const config = status ? statusConfig[status] : null;

  if (isLoading && !status) {
    return (
      <Card className="relative overflow-hidden border-border/50 bg-card p-8 md:p-12">
        <div className="flex flex-col items-center justify-center gap-4">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-muted border-t-primary" />
          <p className="font-mono text-sm text-muted-foreground">Fetching build status...</p>
        </div>
      </Card>
    );
  }

  if (!config) {
    return (
      <Card className="relative overflow-hidden border-border/50 bg-card p-8 md:p-12">
        <div className="flex flex-col items-center justify-center gap-4">
          <Settings2 className="h-16 w-16 text-muted-foreground" />
          <p className="font-mono text-sm text-muted-foreground">Configure repository to view status</p>
        </div>
      </Card>
    );
  }

  const Icon = config.icon;

  return (
    <Card 
      className={cn(
        "relative overflow-hidden border-2 transition-all duration-500",
        config.className,
        config.bgClassName,
        isLoading && "opacity-70"
      )}
    >
      <div className="p-8 md:p-12">
        <div className="flex flex-col items-center justify-center gap-6">
          <div className={cn(
            "relative",
            status === 'pending' && "animate-pulse-glow"
          )}>
            <Icon className="h-20 w-20 md:h-24 md:w-24" strokeWidth={1.5} />
          </div>
          
          <div className="text-center">
            <h2 className="font-mono text-2xl font-bold tracking-wider md:text-4xl">
              {config.text} {config.emoji}
            </h2>
            
            {workflowRun && (
              <div className="mt-4 space-y-2">
                <p className="font-mono text-sm text-muted-foreground">
                  Workflow: <span className="text-foreground">{workflowRun.name}</span>
                </p>
                <p className="font-mono text-sm text-muted-foreground">
                  Branch: <span className="text-primary">{workflowRun.head_branch}</span>
                </p>
                
                {/* Duration */}
                {workflowRun.created_at && (
                  <p className="font-mono text-sm text-muted-foreground">
                    Duration: <span className="text-foreground">
                      {calculateDuration(workflowRun.started_at || workflowRun.created_at, workflowRun.updated_at) || 'N/A'}
                    </span>
                  </p>
                )}

                {/* Job Breakdown */}
                {workflowRun.jobs && workflowRun.jobs.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-border/50">
                    <p className="font-mono text-xs text-muted-foreground mb-3 font-semibold">Jobs:</p>
                    <div className="space-y-2">
                      {workflowRun.jobs.map((job, idx) => {
                        const activeStep = job.steps?.find(
                          (step) => step.status === 'in_progress' || step.status === 'queued'
                        );
                        const completedSteps = job.steps?.filter((step) => step.status === 'completed').length || 0;
                        const totalSteps = job.steps?.length || 0;
                        const jobDuration = calculateDuration(job.started_at, job.completed_at);
                        
                        let jobStatusIcon = null;
                        let jobStatusColor = 'text-muted-foreground';
                        
                        if (job.status === 'completed') {
                          if (job.conclusion === 'success') {
                            jobStatusIcon = <CheckCircle2 className="h-4 w-4 text-success" />;
                            jobStatusColor = 'text-success';
                          } else if (job.conclusion === 'failure') {
                            jobStatusIcon = <XCircle className="h-4 w-4 text-destructive" />;
                            jobStatusColor = 'text-destructive';
                          } else {
                            jobStatusIcon = <Clock className="h-4 w-4 text-muted-foreground" />;
                          }
                        } else if (job.status === 'in_progress') {
                          jobStatusIcon = <Clock className="h-4 w-4 text-primary animate-spin" />;
                          jobStatusColor = 'text-primary';
                        }
                        
                        return (
                          <div key={idx} className="flex items-start justify-between gap-2 p-2 rounded bg-background/50">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {jobStatusIcon}
                                <p className={cn("font-mono text-xs font-medium", jobStatusColor)}>
                                  {job.name}
                                </p>
                              </div>
                              {activeStep && (
                                <p className="font-mono text-xs text-primary ml-6">
                                  Step {activeStep.number}/{totalSteps}: {activeStep.name}
                                </p>
                              )}
                              {!activeStep && completedSteps > 0 && (
                                <p className="font-mono text-xs text-muted-foreground ml-6">
                                  {completedSteps}/{totalSteps} steps completed
                                </p>
                              )}
                            </div>
                            {jobDuration && (
                              <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                                {jobDuration}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <a 
                  href={workflowRun.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-mono text-xs text-primary hover:underline mt-2"
                >
                  View on GitHub →
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Decorative gradient overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/20 to-transparent" />
    </Card>
  );
}
