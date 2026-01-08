import { CheckCircle2, XCircle, Clock, AlertTriangle, Rocket } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Deployment, formatRelativeTime } from '@/lib/github';
import { cn } from '@/lib/utils';

interface DeploymentCardProps {
  deployments: Deployment[];
  isLoading: boolean;
}

const deploymentStatusConfig = {
  success: {
    icon: CheckCircle2,
    text: 'Deployed',
    className: 'text-success border-success/30',
    bgClassName: 'bg-success/5',
  },
  failure: {
    icon: XCircle,
    text: 'Failed',
    className: 'text-destructive border-destructive/30',
    bgClassName: 'bg-destructive/5',
  },
  pending: {
    icon: Clock,
    text: 'Pending',
    className: 'text-primary border-primary/30',
    bgClassName: 'bg-primary/5',
  },
  in_progress: {
    icon: Clock,
    text: 'In Progress',
    className: 'text-primary border-primary/30',
    bgClassName: 'bg-primary/5',
  },
  queued: {
    icon: Clock,
    text: 'Queued',
    className: 'text-muted-foreground border-border',
    bgClassName: 'bg-muted/5',
  },
  waiting: {
    icon: Clock,
    text: 'Waiting',
    className: 'text-muted-foreground border-border',
    bgClassName: 'bg-muted/5',
  },
  cancelled: {
    icon: XCircle,
    text: 'Cancelled',
    className: 'text-destructive border-destructive/30',
    bgClassName: 'bg-destructive/5',
  },
};

export function DeploymentCard({ deployments, isLoading }: DeploymentCardProps) {
  if (isLoading && deployments.length === 0) {
    return (
      <Card className="border-border/50 bg-card p-6">
        <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
          <Rocket className="h-5 w-5 text-primary" />
          Active Deployments
        </h3>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 rounded bg-muted" />
            </div>
          ))}
        </div>
      </Card>
    );
  }

  if (deployments.length === 0) {
    return (
      <Card className="border-border/50 bg-card p-6">
        <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
          <Rocket className="h-5 w-5 text-primary" />
          Active Deployments
        </h3>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Rocket className="mb-4 h-12 w-12 text-muted-foreground/50" />
          <p className="font-mono text-sm text-muted-foreground">
            No active deployments
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-border/50 bg-card">
      <div className="p-6">
        <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
          <Rocket className="h-5 w-5 text-primary" />
          Active Deployments
        </h3>
        
        <div className="space-y-3">
          {deployments.map((deployment, index) => {
            const config = deploymentStatusConfig[deployment.state] || deploymentStatusConfig.pending;
            const Icon = config.icon;
            
            return (
              <a
                key={deployment.id}
                href={deployment.url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "group block rounded-lg border p-4 transition-all hover:bg-secondary/50",
                  config.className,
                  config.bgClassName,
                  "animate-fade-in"
                )}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className={cn("h-4 w-4", deployment.state === 'in_progress' && "animate-spin")} />
                      <Badge variant="outline" className="text-xs">
                        {deployment.environment}
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground">
                        {config.text}
                      </span>
                    </div>
                    
                    {deployment.description && (
                      <p className="font-mono text-sm text-foreground mb-1">
                        {deployment.description}
                      </p>
                    )}
                    
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        {deployment.ref}
                      </span>
                      <span className="text-xs text-muted-foreground/50">•</span>
                      <span className="font-mono text-xs text-primary/70">
                        {deployment.sha.substring(0, 7)}
                      </span>
                      <span className="text-xs text-muted-foreground/50">•</span>
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeTime(deployment.updated_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

