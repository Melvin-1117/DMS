import { GitCommit, User, FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Commit, formatRelativeTime, truncateMessage } from '@/lib/github';
import { cn } from '@/lib/utils';

interface CommitFeedProps {
  commits: Commit[];
  isLoading: boolean;
}

export function CommitFeed({ commits, isLoading }: CommitFeedProps) {
  if (isLoading && commits.length === 0) {
    return (
      <Card className="border-border/50 bg-card p-6">
        <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
          <GitCommit className="h-5 w-5 text-primary" />
          Recent Commits
        </h3>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-muted" />
                  <div className="h-3 w-1/2 rounded bg-muted" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  if (commits.length === 0) {
    return (
      <Card className="border-border/50 bg-card p-6">
        <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
          <GitCommit className="h-5 w-5 text-primary" />
          Recent Commits
        </h3>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <GitCommit className="mb-4 h-12 w-12 text-muted-foreground/50" />
          <p className="font-mono text-sm text-muted-foreground">
            No commits found
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-border/50 bg-card">
      <div className="p-6">
        <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold">
          <GitCommit className="h-5 w-5 text-primary" />
          Recent Commits
        </h3>
        
        <div className="space-y-1">
          {commits.map((commit, index) => (
            <a
              key={commit.sha}
              href={commit.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "group block rounded-lg p-3 transition-all hover:bg-secondary/50",
                "animate-fade-in"
              )}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-start gap-3">
                <Avatar className="h-8 w-8 border border-border">
                  {commit.author?.avatar_url ? (
                    <AvatarImage src={commit.author.avatar_url} alt={commit.commit.author.name} />
                  ) : null}
                  <AvatarFallback className="bg-muted text-xs">
                    <User className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm leading-snug text-foreground group-hover:text-primary transition-colors">
                    {truncateMessage(commit.commit.message)}
                  </p>
                  
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-xs text-muted-foreground">
                      {commit.commit.author.name}
                    </span>
                    <span className="text-xs text-muted-foreground/50">•</span>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(commit.commit.author.date)}
                    </span>
                    <span className="font-mono text-xs text-primary/70">
                      {commit.sha.substring(0, 7)}
                    </span>
                    <a
                      href={`${commit.html_url}/files`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1"
                    >
                      <Badge 
                        variant="outline" 
                        className="h-5 px-1.5 text-xs border-border/50 hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
                      >
                        <FileText className="h-3 w-3" />
                        <span className="hidden sm:inline">Files</span>
                      </Badge>
                    </a>
                  </div>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </Card>
  );
}
