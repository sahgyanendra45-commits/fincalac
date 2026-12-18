import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteDriveFile,
  downloadDriveFile,
  DriveApiError,
  listDriveFiles,
  renameDriveFile,
  uploadFileToDrive,
  type DriveFileItem,
} from '../services/googleDrive';
import { GoogleSignInButton } from './GoogleSignInButton';
import { ConfirmDialog } from './ConfirmDialog';

interface GoogleDriveWorkspaceProps {
  isCheckingAuth: boolean;
  needsAuth: boolean;
  user: User | null;
  accessToken: string | null;
  isSigningIn: boolean;
  authNotice: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSessionExpired: () => void;
}

type FilterMode = 'fincalc' | 'all';

type PendingMutation =
  | { type: 'delete'; file: DriveFileItem }
  | { type: 'rename'; file: DriveFileItem; newName: string }
  | null;

function formatBytes(sizeStr?: string): string {
  if (!sizeStr) return '—';
  const bytes = parseInt(sizeStr, 10);
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const GoogleDriveWorkspace: React.FC<GoogleDriveWorkspaceProps> = ({
  isCheckingAuth,
  needsAuth,
  user,
  accessToken,
  isSigningIn,
  authNotice,
  onSignIn,
  onSignOut,
  onSessionExpired,
}) => {
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [uploading, setUploading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [editingFile, setEditingFile] = useState<DriveFileItem | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>('');
  const [pendingMutation, setPendingMutation] = useState<PendingMutation>(null);
  const [isMutating, setIsMutating] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchFiles = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const items = await listDriveFiles(accessToken, {
        query: searchQuery,
        onlyFinCalc: filterMode === 'fincalc',
        pageSize: 50,
      });
      setFiles(items);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        onSessionExpired();
        setErrorMsg('Your Google Drive session expired. Please sign in again.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load Google Drive files.');
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken, searchQuery, filterMode, onSessionExpired]);

  useEffect(() => {
    if (!needsAuth && accessToken) {
      void fetchFiles();
    } else {
      setFiles([]);
    }
  }, [needsAuth, accessToken, fetchFiles]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected || !accessToken) return;
    setUploading(true);
    setErrorMsg(null);
    setStatusMessage(null);
    try {
      await uploadFileToDrive(accessToken, {
        name: selected.name,
        mimeType: selected.type || 'application/octet-stream',
        content: selected,
        isFinCalcReport: false,
      });
      setStatusMessage(`Uploaded "${selected.name}" to Google Drive.`);
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        onSessionExpired();
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDownload = async (file: DriveFileItem) => {
    if (!accessToken) return;
    setErrorMsg(null);
    try {
      await downloadDriveFile(accessToken, file);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        onSessionExpired();
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Download failed.');
      }
    }
  };

  const handleConfirmMutation = async () => {
    if (!pendingMutation || !accessToken) return;
    setIsMutating(true);
    setErrorMsg(null);
    setStatusMessage(null);
    try {
      if (pendingMutation.type === 'delete') {
        await deleteDriveFile(accessToken, pendingMutation.file.id);
        setStatusMessage(`Deleted "${pendingMutation.file.name}" from Google Drive.`);
      } else if (pendingMutation.type === 'rename') {
        await renameDriveFile(accessToken, pendingMutation.file.id, pendingMutation.newName);
        setStatusMessage(
          `Renamed "${pendingMutation.file.name}" to "${pendingMutation.newName}".`
        );
      }
      setPendingMutation(null);
      setEditingFile(null);
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        setPendingMutation(null);
        onSessionExpired();
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Operation failed.');
      }
    } finally {
      setIsMutating(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <section className="py-16 flex flex-col items-center justify-center gap-4">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-on-surface-variant">Checking Google Drive connection...</p>
      </section>
    );
  }

  if (needsAuth || !accessToken) {
    return (
      <section aria-labelledby="drive-connect-heading">
        <div className="mb-6">
          <h1
            id="drive-connect-heading"
            className="font-display text-[32px] leading-[40px] font-semibold text-primary mb-1 text-balance"
          >
            Google Drive
          </h1>
          <p className="text-base text-on-surface-variant text-pretty">
            Save financial reports and manage your calculation files in Google Drive.
          </p>
        </div>

        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border-t-4 border-t-secondary border-x border-b border-surface-variant p-8 md:p-12 max-w-2xl">
          <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary mb-6">
            <HardDrive className="w-6 h-6" />
          </div>

          <h2 className="font-display text-2xl font-semibold text-primary mb-3">
            Connect Google Drive to FinCalc
          </h2>
          <p className="text-base text-on-surface-variant leading-relaxed mb-6">
            Sign in with your Google account to access Google Drive directly from FinCalc. Once
            connected, you can:
          </p>

          <ul className="space-y-2.5 text-sm text-on-surface mb-8">
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-2 shrink-0" />
              <span>Save PDF calculation reports directly from any calculator into Google Drive</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-2 shrink-0" />
              <span>Browse, search, upload, and download your Google Drive files</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-2 shrink-0" />
              <span>Rename or delete files with explicit confirmation safeguards</span>
            </li>
          </ul>

          {authNotice && (
            <div
              role="alert"
              className="mb-6 p-3.5 rounded-lg bg-error-container text-on-error-container text-sm font-medium"
            >
              {authNotice}
            </div>
          )}

          <GoogleSignInButton onClick={onSignIn} disabled={isSigningIn} />
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="drive-heading" className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1
            id="drive-heading"
            className="font-display text-[32px] leading-[40px] font-semibold text-primary mb-1 text-balance"
          >
            Google Drive
          </h1>
          <p className="text-sm text-on-surface-variant">
            Connected as <span className="font-semibold text-primary">{user?.email || user?.displayName || 'Google User'}</span>
            <span aria-hidden="true"> · </span>
            <button
              type="button"
              onClick={onSignOut}
              className="text-secondary hover:underline font-medium"
            >
              Sign out
            </button>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileUpload}
            className="hidden"
            aria-label="Upload file to Google Drive"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 bg-primary text-on-primary text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-primary-container transition-colors shadow-xs whitespace-nowrap disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
          </button>
          <button
            type="button"
            onClick={() => void fetchFiles()}
            disabled={loading}
            aria-label="Refresh Google Drive files"
            className="p-2.5 border border-outline-variant text-primary rounded-lg hover:bg-surface-container transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Feedback & Errors */}
      {statusMessage && (
        <div
          role="status"
          className="px-4 py-3 rounded-lg bg-secondary-container/30 text-secondary text-sm font-medium border border-secondary/20"
        >
          {statusMessage}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg bg-error-container text-on-error-container text-sm font-medium flex items-center justify-between gap-4"
        >
          <span>{errorMsg}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchFiles()}
              className="px-3 py-1 rounded bg-white/80 text-on-error-container text-xs font-semibold hover:bg-white"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="px-3 py-1 rounded bg-on-error-container text-white text-xs font-semibold"
            >
              Re-authorize
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files in Google Drive..."
            aria-label="Search files in Google Drive"
            className="w-full h-10 pl-10 pr-4 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-sm text-on-surface outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-container rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              filterMode === 'all'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            All Drive Files
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('fincalc')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              filterMode === 'fincalc'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            FinCalc Reports
          </button>
        </div>
      </div>

      {/* File List */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant overflow-hidden">
        {loading ? (
          <div className="divide-y divide-surface-variant">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-surface-container" />
                  <div className="space-y-2 flex-1 max-w-xs">
                    <div className="h-3.5 bg-surface-container rounded w-3/4" />
                    <div className="h-2.5 bg-surface-container rounded w-1/3" />
                  </div>
                </div>
                <div className="h-3 bg-surface-container rounded w-20" />
              </div>
            ))}
          </div>
        ) : files.length === 0 ? (
          <div className="px-6 py-14 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-on-surface-variant mb-4">
              <Cloud className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-primary mb-1">
              {filterMode === 'fincalc'
                ? 'No saved FinCalc reports yet'
                : 'No matching files found in Google Drive'}
            </h3>
            <p className="text-sm text-on-surface-variant max-w-md mb-6">
              {filterMode === 'fincalc'
                ? 'Use "Save to Drive" on any calculator screen to store a PDF report directly in your Google Drive.'
                : 'Upload a file or clear your search filter to see items in your Google Drive.'}
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Upload First File</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface text-xs font-semibold text-on-surface-variant border-b border-surface-variant">
                <tr>
                  <th className="py-3 px-6">Name</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Modified</th>
                  <th className="py-3 px-4 text-right hidden md:table-cell">Size</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-variant">
                {files.map((file) => {
                  const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                  const isEditing = editingFile?.id === file.id;
                  return (
                    <tr key={file.id} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-surface-container text-primary flex items-center justify-center shrink-0">
                            {isFolder ? (
                              <FolderOpen className="w-4 h-4" />
                            ) : (
                              <FileText className="w-4 h-4" />
                            )}
                          </span>
                          {isEditing ? (
                            <form
                              className="flex items-center gap-2 flex-1 max-w-sm"
                              onSubmit={(e) => {
                                e.preventDefault();
                                const trimmed = renameDraft.trim();
                                if (!trimmed || trimmed === file.name) {
                                  setEditingFile(null);
                                  return;
                                }
                                setPendingMutation({
                                  type: 'rename',
                                  file,
                                  newName: trimmed,
                                });
                              }}
                            >
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                autoFocus
                                className="flex-1 h-8 px-2.5 rounded border border-primary bg-white text-sm text-on-surface outline-none"
                              />
                              <button
                                type="submit"
                                className="px-2.5 py-1 rounded bg-primary text-on-primary text-xs font-semibold whitespace-nowrap"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingFile(null)}
                                className="px-2 py-1 rounded border border-outline-variant text-xs font-medium text-on-surface-variant whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <div className="min-w-0">
                              <p className="font-medium text-on-surface truncate max-w-[220px] sm:max-w-sm">
                                {file.name}
                              </p>
                              <p className="text-xs text-on-surface-variant sm:hidden tabular-nums">
                                {formatDate(file.modifiedTime)}
                              </p>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface-variant hidden sm:table-cell tabular-nums whitespace-nowrap">
                        {formatDate(file.modifiedTime)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-on-surface-variant hidden md:table-cell tabular-nums whitespace-nowrap">
                        {formatBytes(file.size)}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {!isFolder && (
                            <button
                              type="button"
                              onClick={() => void handleDownload(file)}
                              title="Download file"
                              aria-label={`Download ${file.name}`}
                              className="p-2 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          )}
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open in Google Drive"
                              aria-label={`Open ${file.name} in Google Drive`}
                              className="p-2 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFile(file);
                              setRenameDraft(file.name);
                            }}
                            title="Rename file"
                            aria-label={`Rename ${file.name}`}
                            className="p-2 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingMutation({ type: 'delete', file })}
                            title="Delete file"
                            aria-label={`Delete ${file.name}`}
                            className="p-2 rounded-md text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mandatory User Confirmation Dialog for Delete / Rename */}
      <ConfirmDialog
        open={pendingMutation !== null}
        title={
          pendingMutation?.type === 'delete'
            ? 'Delete file from Google Drive?'
            : 'Rename file in Google Drive?'
        }
        description={
          pendingMutation?.type === 'delete'
            ? `Are you sure you want to delete "${pendingMutation.file.name}" from your Google Drive? This action cannot be undone.`
            : pendingMutation?.type === 'rename'
              ? `Confirm renaming "${pendingMutation.file.name}" to "${pendingMutation.newName}" in your Google Drive.`
              : ''
        }
        confirmLabel={pendingMutation?.type === 'delete' ? 'Delete File' : 'Confirm Rename'}
        destructive={pendingMutation?.type === 'delete'}
        isBusy={isMutating}
        onConfirm={() => void handleConfirmMutation()}
        onCancel={() => {
          if (!isMutating) setPendingMutation(null);
        }}
      />
    </section>
  );
};
