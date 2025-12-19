import React, { useState } from 'react';
import { GitHubConfig } from '../hooks/useGitHub';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: GitHubConfig) => void;
  currentConfig: GitHubConfig;
}

const ConfigModal: React.FC<ConfigModalProps> = ({ isOpen, onClose, onSave, currentConfig }) => {
  const [config, setConfig] = useState<GitHubConfig>(currentConfig);

  const isTokenFromEnv = !!import.meta.env.VITE_GITHUB_TOKEN;

  const handleSave = () => {
    onSave(config);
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

export default ConfigModal;
