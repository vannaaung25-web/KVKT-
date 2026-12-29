import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { MemberHand } from '../types/kvkt';

export const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

export const DEFAULT_DRIVE_FOLDER_ID = '1aFf6Y1p4VGwXERFosSDq5Pr72YdUXI_M';
export const DEFAULT_DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DEFAULT_DRIVE_FOLDER_ID}`;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

// Strictly in-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

export interface DriveModelFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number | null;
  modifiedTime?: string;
  folderPath: string;
  ext: string;
  isSupported3D: boolean;
  inferredType?: 'Type-A' | 'Type-B' | 'Type-C' | 'Type-D';
  inferredHand?: MemberHand;
  targetFileId: string; // Resolves Drive shortcuts
}

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void,
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Drive access permission. Please try signing in again.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => cachedAccessToken;

export const clearDriveAccessToken = () => {
  cachedAccessToken = null;
};

export const logoutDrive = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export function extractDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) return idParamMatch[1];
  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) return trimmed;
  return null;
}

export function inferBuildingMeta(
  fileName: string,
  folderPath: string,
): { inferredType?: 'Type-A' | 'Type-B' | 'Type-C' | 'Type-D'; inferredHand?: MemberHand } {
  const combined = `${folderPath} ${fileName}`.toUpperCase();
  let inferredType: 'Type-A' | 'Type-B' | 'Type-C' | 'Type-D' | undefined;
  if (/TYPE[\s_-]*D\b|\bTD\b/.test(combined)) inferredType = 'Type-D';
  else if (/TYPE[\s_-]*C\b|\bTC\b/.test(combined)) inferredType = 'Type-C';
  else if (/TYPE[\s_-]*B\b|\bTB\b/.test(combined)) inferredType = 'Type-B';
  else if (/TYPE[\s_-]*A\b|\bTA\b/.test(combined)) inferredType = 'Type-A';

  let inferredHand: MemberHand | undefined;
  if (/\(\s*L\s*\)|[\s_-]L(?:[\s_.-]|$)|\bLEFT\b/.test(combined)) inferredHand = 'L';
  else if (/\(\s*R\s*\)|[\s_-]R(?:[\s_.-]|$)|\bRIGHT\b/.test(combined)) inferredHand = 'R';

  return { inferredType, inferredHand };
}

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  shortcutDetails?: {
    targetId?: string;
    targetMimeType?: string;
  };
}

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const SHORTCUT_MIME = 'application/vnd.google-apps.shortcut';
const SUPPORTED_3D_EXTS = new Set(['glb', 'gltf', 'obj']);

async function fetchFolderPage(accessToken: string, folderId: string): Promise<RawDriveFile[]> {
  const results: RawDriveFile[] = [];
  let pageToken: string | undefined;

  do {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const fields = encodeURIComponent(
      'nextPageToken,files(id,name,mimeType,size,modifiedTime,shortcutDetails(targetId,targetMimeType))',
    );
    const url =
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}` +
      `&pageSize=100&supportsAllDrives=true&includeItemsFromAllDrives=true` +
      `&orderBy=folder,name${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      let detail = `Google Drive request failed (${res.status}).`;
      if (res.status === 401) detail = 'Session expired. Please sign in with Google again.';
      else if (res.status === 403) detail = 'Access denied to this folder. Make sure your Google account has view access.';
      else if (res.status === 404) detail = 'Folder not found. Check the Drive folder link or sharing access.';
      throw new DriveApiError(detail, res.status);
    }

    const data = (await res.json()) as { files?: RawDriveFile[]; nextPageToken?: string };
    if (Array.isArray(data.files)) results.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken && results.length < 300);

  return results;
}

export async function listDriveFolderModels(
  accessToken: string,
  rootFolderId: string,
): Promise<DriveModelFile[]> {
  const collected: DriveModelFile[] = [];
  const visitedFolders = new Set<string>();

  const walk = async (folderId: string, folderPath: string, depth: number) => {
    if (depth > 4 || visitedFolders.has(folderId) || collected.length >= 200) return;
    visitedFolders.add(folderId);

    const entries = await fetchFolderPage(accessToken, folderId);
    for (const entry of entries) {
      const effectiveMime =
        entry.mimeType === SHORTCUT_MIME && entry.shortcutDetails?.targetMimeType
          ? entry.shortcutDetails.targetMimeType
          : entry.mimeType;
      const targetId =
        entry.mimeType === SHORTCUT_MIME && entry.shortcutDetails?.targetId
          ? entry.shortcutDetails.targetId
          : entry.id;

      if (effectiveMime === FOLDER_MIME) {
        const subPath = folderPath ? `${folderPath} / ${entry.name}` : entry.name;
        await walk(targetId, subPath, depth + 1);
      } else {
        const ext = entry.name.split('.').pop()?.toLowerCase() || '';
        const { inferredType, inferredHand } = inferBuildingMeta(entry.name, folderPath);
        collected.push({
          id: entry.id,
          targetFileId: targetId,
          name: entry.name,
          mimeType: effectiveMime,
          sizeBytes: entry.size ? parseInt(entry.size, 10) : null,
          modifiedTime: entry.modifiedTime,
          folderPath: folderPath || 'Root Folder',
          ext,
          isSupported3D: SUPPORTED_3D_EXTS.has(ext),
          inferredType,
          inferredHand,
        });
      }
    }
  };

  await walk(rootFolderId, '', 0);

  return collected.sort((a, b) => {
    if (a.isSupported3D !== b.isSupported3D) return a.isSupported3D ? -1 : 1;
    if (a.folderPath !== b.folderPath) return a.folderPath.localeCompare(b.folderPath);
    return a.name.localeCompare(b.name);
  });
}

export async function downloadDriveFileBlob(
  accessToken: string,
  fileId: string,
): Promise<Blob> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) {
      throw new DriveApiError('Session expired. Please sign in with Google again.', 401);
    }
    throw new DriveApiError(`Failed to download file from Google Drive (${res.status}).`, res.status);
  }
  return res.blob();
}

export function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
