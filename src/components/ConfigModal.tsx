import { useState } from 'react';
import { Settings2, Key, User, FolderGit2, X, Eye, EyeOff } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GitHubConfig } from '@/lib/github';

interface ConfigModalProps {
  config: GitHubConfig | null;
  onSave: (config: GitHubConfig) => void;
  onClear: () => void;
}

export function ConfigModal({ config, onSave, onClear }: ConfigModalProps) {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState(config?.token || '');
  const [owner, setOwner] = useState(config?.owner || '');
  const [repo, setRepo] = useState(config?.repo || '');
  const [showToken, setShowToken] = useState(false);

  const handleSave = () => {
    if (token && owner && repo) {
      onSave({ token, owner, repo });
      setOpen(false);
    }
  };

  const handleClear = () => {
    onClear();
    setToken('');
    setOwner('');
    setRepo('');
  };

  const isValid = token.trim() && owner.trim() && repo.trim();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2 border-border/50 bg-secondary/50 hover:bg-secondary hover:border-primary/50"
        >
          <Settings2 className="h-4 w-4" />
          <span className="hidden sm:inline">Configure</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="border-border/50 bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-primary" />
            Repository Configuration
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Enter your GitHub credentials and repository details to monitor.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="token" className="flex items-center gap-2 text-sm">
              <Key className="h-4 w-4 text-muted-foreground" />
              Personal Access Token
            </Label>
            <div className="relative">
              <Input
                id="token"
                type={showToken ? 'text' : 'password'}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="ghp_xxxxxxxxxxxx"
                className="border-border/50 bg-background pr-10 font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Requires <code className="text-primary">repo</code> scope for private repos
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="owner" className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              Repository Owner
            </Label>
            <Input
              id="owner"
              type="text"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="username or organization"
              className="border-border/50 bg-background font-mono text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="repo" className="flex items-center gap-2 text-sm">
              <FolderGit2 className="h-4 w-4 text-muted-foreground" />
              Repository Name
            </Label>
            <Input
              id="repo"
              type="text"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="my-awesome-project"
              className="border-border/50 bg-background font-mono text-sm"
            />
          </div>
        </div>

        <div className="flex gap-3">
          {config && (
            <Button
              variant="outline"
              onClick={handleClear}
              className="border-destructive/30 text-destructive hover:bg-destructive/10"
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={!isValid}
            className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Save Configuration
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Your token is stored locally in your browser.
        </p>
      </DialogContent>
    </Dialog>
  );
}
