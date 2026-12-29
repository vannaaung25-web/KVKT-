import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Box,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FolderOpen,
  Loader2,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import {
  clearDriveAccessToken,
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_DRIVE_FOLDER_URL,
  downloadDriveFileBlob,
  DriveApiError,
  DriveModelFile,
  extractDriveFolderId,
  formatBytes,
  googleSignIn,
  initDriveAuth,
  listDriveFolderModels,
  logoutDrive,
} from '../lib/driveAuth';
import { GoogleSignInButton } from './GoogleSignInButton';
import { MemberHand } from '../types/kvkt';

export interface LoadedDriveModel {
  fileName: string;
  blob: Blob;
  inferredType?: 'Type-A' | 'Type-B' | 'Type-C' | 'Type-D';
  inferredHand?: MemberHand;
  requestId: number;
}

interface DriveModelsPanelProps {
  activeModelName: string | null;
  onLoadModel: (model: LoadedDriveModel) => void;
}

export const DriveModelsPanel: React.FC<DriveModelsPanelProps> = ({
  activeModelName,
  onLoadModel,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [folderInput, setFolderInput] = useState(DEFAULT_DRIVE_FOLDER_URL);
  const [activeFolderId, setActiveFolderId] = useState(DEFAULT_DRIVE_FOLDER_ID);
  const [files, setFiles] = useState<DriveModelFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [loadingFileId, setLoadingFileId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [hasFetched, setHasFetched] = useState(false);

  const fetchFiles = useCallback(async (accessToken: string, folderId: string) => {
    setIsLoadingFiles(true);
    setApiError(null);
    try {
      const list = await listDriveFolderModels(accessToken, folderId);
      setFiles(list);
      setHasFetched(true);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        clearDriveAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Your Google Drive session expired. Please sign in again.');
      } else {
        setApiError(err instanceof Error ? err.message : 'Unable to read Google Drive folder.');
      }
      setFiles([]);
      setHasFetched(true);
    } finally {
      setIsLoadingFiles(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!needsAuth && token && !hasFetched) {
      void fetchFiles(token, activeFolderId);
    }
  }, [needsAuth, token, activeFolderId, hasFetched, fetchFiles]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setApiError(null);
    try {
      const res = await googleSignIn();
      setUser(res.user);
      setToken(res.accessToken);
      setNeedsAuth(false);
      setHasFetched(false);
      await fetchFiles(res.accessToken, activeFolderId);
    } catch (err) {
      setAuthNotice(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.',
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutDrive();
    setUser(null);
    setToken(null);
    setFiles([]);
    setHasFetched(false);
    setNeedsAuth(true);
  };

  const handleApplyFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractDriveFolderId(folderInput);
    if (!id) {
      setApiError('Please paste a valid Google Drive folder URL or folder ID.');
      return;
    }
    setActiveFolderId(id);
    if (token) {
      void fetchFiles(token, id);
    }
  };

  const handleOpenFile = async (file: DriveModelFile) => {
    if (!token || !file.isSupported3D) return;
    setLoadingFileId(file.id);
    setApiError(null);
    try {
      const blob = await downloadDriveFileBlob(token, file.targetFileId);
      onLoadModel({
        fileName: file.name,
        blob,
        inferredType: file.inferredType,
        inferredHand: file.inferredHand,
        requestId: Date.now(),
      });
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        clearDriveAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Your Google Drive session expired. Please sign in again.');
      } else {
        setApiError(err instanceof Error ? err.message : `Failed to load ${file.name}.`);
      }
    } finally {
      setLoadingFileId(null);
    }
  };

  const supportedCount = files.filter((f) => f.isSupported3D).length;
  const unsupportedCount = files.length - supportedCount;

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121B29] overflow-hidden">
      {/* Compact Header */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <FolderOpen className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            Google Drive Models
          </span>
          {!needsAuth && user && (
            <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
              · {user.email || user.displayName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={`https://drive.google.com/drive/folders/${activeFolderId}`}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            Open Folder
            <ExternalLink className="h-3 w-3" />
          </a>
          {!needsAuth && token && (
            <button
              type="button"
              onClick={() => void fetchFiles(token, activeFolderId)}
              disabled={isLoadingFiles}
              className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-50"
              title="Refresh Drive folder"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
            </button>
          )}
          {!needsAuth && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
              title="Disconnect Google Drive"
            >
              <LogOut className="h-3 w-3" />
              <span className="hidden sm:inline">Disconnect</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white"
            aria-label={expanded ? 'Collapse Drive panel' : 'Expand Drive panel'}
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-4">
          {isCheckingAuth ? (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-2">
              <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
              Checking Google Drive connection...
            </div>
          ) : needsAuth ? (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1 max-w-2xl">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Connect Google Drive to load your shared 3D models
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Signing in grants read-only access to browse folder{' '}
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    {activeFolderId}
                  </span>{' '}
                  and stream your <span className="font-mono">.glb</span>,{' '}
                  <span className="font-mono">.gltf</span>, or{' '}
                  <span className="font-mono">.obj</span> models directly into the 3D viewer to
                  link and highlight each member against your plan.
                </p>
                {authNotice && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 pt-0.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {authNotice}
                  </p>
                )}
              </div>
              <GoogleSignInButton onClick={handleLogin} disabled={isLoggingIn} />
            </div>
          ) : (
            <div className="space-y-3">
              {/* Folder selector */}
              <form onSubmit={handleApplyFolder} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={folderInput}
                  onChange={(e) => setFolderInput(e.target.value)}
                  placeholder="Paste Google Drive folder URL or ID..."
                  className="flex-1 min-w-[220px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-[11px] font-mono text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isLoadingFiles}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  Scan Folder
                </button>
              </form>

              {apiError && (
                <div className="flex items-center justify-between gap-2 rounded-md border border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {apiError}
                  </span>
                  {token && (
                    <button
                      type="button"
                      onClick={() => void fetchFiles(token, activeFolderId)}
                      className="text-[11px] font-semibold underline shrink-0"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {isLoadingFiles ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="h-14 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/50 animate-pulse"
                    />
                  ))}
                </div>
              ) : files.length === 0 ? (
                <div className="rounded-md border border-dashed border-slate-300 dark:border-slate-700 px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  No files found in this Drive folder yet. Upload your exported{' '}
                  <span className="font-mono">.glb</span>, <span className="font-mono">.gltf</span>,
                  or <span className="font-mono">.obj</span> models to the folder and click refresh.
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {supportedCount} loadable 3D model{supportedCount === 1 ? '' : 's'}
                      {unsupportedCount > 0 ? ` · ${unsupportedCount} other file${unsupportedCount === 1 ? '' : 's'}` : ''}
                    </span>
                    <span className="font-mono">Folder {activeFolderId.slice(0, 10)}…</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[210px] overflow-y-auto pr-1">
                    {files.map((file) => {
                      const isActive = activeModelName === file.name;
                      const isBusy = loadingFileId === file.id;
                      return (
                        <div
                          key={file.id}
                          className={`rounded-md border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                            isActive
                              ? 'border-amber-500 bg-amber-500/10'
                              : file.isSupported3D
                              ? 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60'
                              : 'border-slate-200/70 dark:border-slate-800 opacity-70'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Box className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span
                                className="text-xs font-medium text-slate-900 dark:text-white truncate"
                                title={file.name}
                              >
                                {file.name}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                              <span className="uppercase">{file.ext || 'FILE'}</span>
                              <span>{formatBytes(file.sizeBytes)}</span>
                              {file.inferredType && (
                                <span className="text-amber-700 dark:text-amber-400">
                                  {file.inferredType}
                                  {file.inferredHand ? ` (${file.inferredHand})` : ''}
                                </span>
                              )}
                              {file.folderPath !== 'Root Folder' && (
                                <span className="truncate max-w-[120px]">{file.folderPath}</span>
                              )}
                            </div>
                          </div>

                          {file.isSupported3D ? (
                            <button
                              type="button"
                              onClick={() => void handleOpenFile(file)}
                              disabled={isBusy}
                              className={`shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                isActive
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-slate-900 text-white hover:bg-slate-700 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400'
                              } disabled:opacity-60`}
                            >
                              {isBusy ? (
                                <span className="inline-flex items-center gap-1">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  Loading
                                </span>
                              ) : isActive ? (
                                'Reload'
                              ) : (
                                'Load & Link'
                              )}
                            </button>
                          ) : (
                            <span
                              className="shrink-0 text-[10px] text-slate-400 font-medium whitespace-nowrap"
                              title={
                                file.ext === 'skp'
                                  ? 'Export SketchUp (.skp) as .glb or .obj to load in browser'
                                  : 'Unsupported 3D format'
                              }
                            >
                              {file.ext === 'skp' ? 'Export .GLB' : 'Info'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
