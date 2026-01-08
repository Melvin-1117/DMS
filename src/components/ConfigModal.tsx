import React, { useState, useEffect, useRef } from 'react';
import { GitHubConfig } from '../hooks/useGitHub';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, X, Github, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: GitHubConfig) => void;
  onAdd: (config: GitHubConfig) => void;
  onRemove?: (id: string) => void;
  currentConfig: GitHubConfig | null;
  allConfigs: GitHubConfig[];
}

interface ConfigModalWrapperProps {
  config: GitHubConfig | null;
  configs: GitHubConfig[];
  onSave: (config: GitHubConfig) => void;
  onAdd: (config: GitHubConfig) => void;
  onRemove?: (id: string) => void;
  onClear?: () => void;
}

const ConfigModalBase: React.FC<ConfigModalProps> = ({ isOpen, onClose, onSave, onAdd, onRemove, currentConfig, allConfigs }) => {
  const [config, setConfig] = useState<GitHubConfig>(() => 
    currentConfig || { token: '', owner: '', repo: '', name: '' }
  );
  const [isAddingNew, setIsAddingNew] = useState(!currentConfig);
  const modalContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentConfig) {
      setConfig(currentConfig);
      setIsAddingNew(false);
    } else {
      setConfig({ token: '', owner: '', repo: '', name: '' });
      setIsAddingNew(true);
    }
  }, [currentConfig]);

  // Handle ESC key to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Handle click outside to close
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const isTokenFromEnv = !!import.meta.env.VITE_GITHUB_TOKEN;

  const handleSave = () => {
    const token = isTokenFromEnv ? (import.meta.env.VITE_GITHUB_TOKEN || '') : config.token.trim();
    
    const configToSave = {
      ...config,
      token: token,
      owner: config.owner.trim(),
      repo: config.repo.trim(),
      name: config.name?.trim() || `${config.owner.trim()}/${config.repo.trim()}`,
      id: config.id || `repo-${Date.now()}`,
    };
    
    if (isAddingNew) {
      onAdd(configToSave);
      // Clear form for adding another repo (keep token if not from env)
      setConfig({ 
        token: isTokenFromEnv ? '' : config.token, 
        owner: '', 
        repo: '', 
        name: '' 
      });
      setIsAddingNew(true);
    } else {
      onSave(configToSave);
      onClose();
    }
  };

  const handleAddNew = () => {
    const currentToken = isTokenFromEnv ? '' : (config.token || '');
    setConfig({ token: currentToken, owner: '', repo: '', name: '' });
    setIsAddingNew(true);
  };

  const handleEditRepo = (repo: GitHubConfig) => {
    setConfig(repo);
    setIsAddingNew(false);
    // Scroll to form
    modalContentRef.current?.querySelector('form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleRemove = (id: string) => {
    if (onRemove && window.confirm('Are you sure you want to remove this repository?')) {
      onRemove(id);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Backdrop with blur */}
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease-out' }} />
      
      {/* Modal Content */}
      <Card 
        ref={modalContentRef}
        className={cn(
          "relative w-full max-w-2xl max-h-[90vh] overflow-y-auto",
          "border-border/50 bg-card/95 backdrop-blur-sm",
          "shadow-2xl"
        )}
        style={{ animation: 'slideUp 0.3s ease-out' }}
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader className="border-b border-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
                <Github className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle id="modal-title" className="text-xl font-semibold tracking-tight">
                  Repository Configuration
                </CardTitle>
                <CardDescription className="mt-1">
                  {isAddingNew ? 'Add a new repository to monitor' : 'Edit repository settings'}
                </CardDescription>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 rounded-full hover:bg-secondary"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Existing Repositories List */}
          {allConfigs.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Label className="text-sm font-medium">Configured Repositories</Label>
                  <span className="text-xs text-muted-foreground">({allConfigs.length})</span>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleAddNew}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Repository
                </Button>
              </div>
              <div className="space-y-2">
                {allConfigs.map((repo) => (
                  <Card 
                    key={repo.id} 
                    className={cn(
                      "border-border/50 bg-secondary/30 hover:bg-secondary/50 transition-colors cursor-pointer",
                      !isAddingNew && currentConfig?.id === repo.id && "ring-2 ring-primary/50 bg-primary/5"
                    )}
                    onClick={() => handleEditRepo(repo)}
                  >
                    <div className="flex items-center justify-between p-3">
                      <div className="flex items-center gap-2 flex-1">
                        <Github className="h-4 w-4 text-muted-foreground" />
                        <span className="font-mono text-sm text-foreground">
                          {repo.name || `${repo.owner}/${repo.repo}`}
                        </span>
                        {!isAddingNew && currentConfig?.id === repo.id && (
                          <span className="text-xs text-primary ml-2">(Editing)</span>
                        )}
                      </div>
                      {onRemove && repo.id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemove(repo.id!);
                          }}
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          aria-label={`Remove ${repo.name || repo.repo}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Add Repository Button (when no repos exist) */}
          {allConfigs.length === 0 && (
            <div className="flex justify-center py-4">
              <Button
                variant="default"
                size="lg"
                onClick={handleAddNew}
                className="gap-2"
              >
                <Plus className="h-5 w-5" />
                Add Your First Repository
              </Button>
            </div>
          )}

          {/* Form Section */}
          <div className={cn("space-y-4 pt-2", allConfigs.length > 0 && "border-t border-border/50")}>
            {allConfigs.length > 0 && (
              <div className="flex items-center justify-between pb-2">
                <div>
                  <h3 className="text-sm font-semibold">
                    {isAddingNew ? 'Add New Repository' : 'Edit Repository'}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isAddingNew 
                      ? 'Fill in the details below to add a new repository' 
                      : 'Update the repository configuration'}
                  </p>
                </div>
                {!isAddingNew && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddNew}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Another
                  </Button>
                )}
              </div>
            )}
            {!isTokenFromEnv && (
              <div className="space-y-2">
                <Label htmlFor="token">GitHub Personal Access Token</Label>
                <Input
                  id="token"
                  type="password"
                  value={config.token}
                  onChange={(e) => setConfig({ ...config, token: e.target.value })}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  className="font-mono text-sm"
                />
                <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                  <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-destructive/90">
                    <strong>Security Warning:</strong> Tokens are stored in your browser's local storage. 
                    Do not share your token or use this on a public computer.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Display Name <span className="text-muted-foreground">(optional)</span></Label>
              <Input
                id="name"
                type="text"
                value={config.name || ''}
                onChange={(e) => setConfig({ ...config, name: e.target.value })}
                placeholder={`${config.owner || 'owner'}/${config.repo || 'repo'}`}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                A friendly name to identify this repository (defaults to owner/repo)
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="owner">Owner / Organization</Label>
                <Input
                  id="owner"
                  type="text"
                  value={config.owner}
                  onChange={(e) => setConfig({ ...config, owner: e.target.value })}
                  placeholder="username"
                  disabled={!!import.meta.env.VITE_GITHUB_OWNER}
                  className="font-mono"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="repo">Repository Name</Label>
                <Input
                  id="repo"
                  type="text"
                  value={config.repo}
                  onChange={(e) => setConfig({ ...config, repo: e.target.value })}
                  placeholder="repo-name"
                  disabled={!!import.meta.env.VITE_GITHUB_REPO}
                  className="font-mono"
                />
              </div>
            </div>
          </div>
        </CardContent>

        {/* Footer Actions */}
        <div className="border-t border-border/50 p-6 flex items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            {isAddingNew && allConfigs.length > 0 && (
              <span>Click "Add Repository" to save and continue adding more</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="min-w-[100px]"
            >
              {isAddingNew && allConfigs.length > 0 ? 'Done' : 'Cancel'}
            </Button>
            <Button
              onClick={handleSave}
              className="min-w-[140px]"
              disabled={(!config.token && !isTokenFromEnv) || !config.owner || !config.repo}
            >
              {isAddingNew ? (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Repository
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export const ConfigModal: React.FC<ConfigModalWrapperProps> = ({ config, configs, onSave, onAdd, onRemove, onClear }) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleSave = (newConfig: GitHubConfig) => {
    onSave(newConfig);
    setIsOpen(false);
  };

  const handleAdd = (newConfig: GitHubConfig) => {
    onAdd(newConfig);
    setIsOpen(false);
  };

  return (
    <>
      <Button
        variant={config ? "outline" : "default"}
        size="sm"
        onClick={() => setIsOpen(true)}
        className="gap-2"
      >
        <Plus className="h-4 w-4" />
        {config ? 'Manage Repos' : 'Get Started'}
      </Button>
      {config && onClear && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="ml-2"
        >
          Clear All
        </Button>
      )}
      <ConfigModalBase
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSave={handleSave}
        onAdd={handleAdd}
        onRemove={onRemove}
        currentConfig={config}
        allConfigs={configs}
      />
    </>
  );
};

export default ConfigModalBase;
