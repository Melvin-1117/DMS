import React, { useState, useEffect } from 'react';
import { GitHubConfig } from '../hooks/useGitHub';
import { Button } from '@/components/ui/button';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: GitHubConfig) => void;
  currentConfig: GitHubConfig;
}

interface ConfigModalWrapperProps {
  config: GitHubConfig | null;
  onSave: (config: GitHubConfig) => void;
  onClear?: () => void;
}

const ConfigModalBase: React.FC<ConfigModalProps> = ({ isOpen, onClose, onSave, currentConfig }) => {
  const [config, setConfig] = useState<GitHubConfig>(currentConfig);

  useEffect(() => {
    setConfig(currentConfig);
  }, [currentConfig]);

  const isTokenFromEnv = !!import.meta.env.VITE_GITHUB_TOKEN;

  const handleSave = () => {
    onSave({
      token: config.token.trim(),
      owner: config.owner.trim(),
      repo: config.repo.trim(),
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h2>Configuration</h2>
        <p>Enter your GitHub repository details.</p>
        
        {!isTokenFromEnv && (
          <div className="form-group">
            <label htmlFor="token">GitHub Personal Access Token</label>
            <input
              id="token"
              type="password"
              value={config.token}
              onChange={(e) => setConfig({ ...config, token: e.target.value })}
            />
            <div className="security-warning">
              <strong>Security Warning:</strong> Tokens entered here are stored in your browser's local storage. Do not share your token or use this on a public computer.
            </div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="owner">Owner</label>
          <input
            id="owner"
            type="text"
            value={config.owner}
            onChange={(e) => setConfig({ ...config, owner: e.target.value })}
            disabled={!!import.meta.env.VITE_GITHUB_OWNER}
          />
        </div>

        <div className="form-group">
          <label htmlFor="repo">Repository</label>
          <input
            id="repo"
            type="text"
            value={config.repo}
            onChange={(e) => setConfig({ ...config, repo: e.target.value })}
            disabled={!!import.meta.env.VITE_GITHUB_REPO}
          />
        </div>

        <div className="modal-actions">
          <button onClick={onClose}>Cancel</button>
          <button onClick={handleSave}>Save</button>
        </div>
      </div>
    </div>
  );
};

export const ConfigModal: React.FC<ConfigModalWrapperProps> = ({ config, onSave, onClear }) => {
  const [isOpen, setIsOpen] = useState(false);
  const defaultConfig: GitHubConfig = {
    token: config?.token || '',
    owner: config?.owner || '',
    repo: config?.repo || '',
  };

  const handleSave = (newConfig: GitHubConfig) => {
    onSave(newConfig);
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
        {config ? 'Configure' : 'Get Started'}
      </Button>
      {config && onClear && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="ml-2"
        >
          Clear
        </Button>
      )}
      <ConfigModalBase
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSave={handleSave}
        currentConfig={defaultConfig}
      />
    </>
  );
};

export default ConfigModalBase;
