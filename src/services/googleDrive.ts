export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  appProperties?: Record<string, string>;
}

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

const DRIVE_FILES_BASE = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3/files';

async function parseErrorResponse(res: Response): Promise<DriveApiError> {
  let msg = `Google Drive request failed (${res.status})`;
  try {
    const body = await res.json();
    if (body?.error?.message) {
      msg = body.error.message;
    }
  } catch {
    // Ignore JSON parse error
  }
  return new DriveApiError(msg, res.status);
}

export async function listDriveFiles(
  accessToken: string,
  options?: { query?: string; onlyFinCalc?: boolean; pageSize?: number }
): Promise<DriveFileItem[]> {
  const filters: string[] = ['trashed = false'];
  if (options?.onlyFinCalc) {
    filters.push("appProperties has { key='source' and value='fincalc' }");
  }
  if (options?.query && options.query.trim().length > 0) {
    const sanitized = options.query.trim().replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    filters.push(`name contains '${sanitized}'`);
  }

  const params = new URLSearchParams({
    q: filters.join(' and '),
    pageSize: String(options?.pageSize ?? 50),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink,appProperties)',
  });

  const res = await fetch(`${DRIVE_FILES_BASE}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files ?? [];
}

export async function uploadFileToDrive(
  accessToken: string,
  params: {
    name: string;
    mimeType: string;
    content: Blob;
    description?: string;
    isFinCalcReport?: boolean;
  }
): Promise<DriveFileItem> {
  const metadata: Record<string, unknown> = {
    name: params.name,
    mimeType: params.mimeType,
  };
  if (params.description) {
    metadata.description = params.description;
  }
  if (params.isFinCalcReport) {
    metadata.appProperties = { source: 'fincalc' };
  }

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', params.content);

  const queryParams = new URLSearchParams({
    uploadType: 'multipart',
    fields: 'id,name,mimeType,size,modifiedTime,webViewLink,appProperties',
  });

  const res = await fetch(`${DRIVE_UPLOAD_BASE}?${queryParams.toString()}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: form,
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return (await res.json()) as DriveFileItem;
}

export async function updateDriveFileContent(
  accessToken: string,
  fileId: string,
  content: Blob,
  mimeType: string
): Promise<DriveFileItem> {
  const queryParams = new URLSearchParams({
    uploadType: 'media',
    fields: 'id,name,mimeType,size,modifiedTime,webViewLink,appProperties',
  });

  const res = await fetch(`${DRIVE_UPLOAD_BASE}/${encodeURIComponent(fileId)}?${queryParams.toString()}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': mimeType,
    },
    body: content,
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return (await res.json()) as DriveFileItem;
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string
): Promise<DriveFileItem> {
  const queryParams = new URLSearchParams({
    fields: 'id,name,mimeType,size,modifiedTime,webViewLink,appProperties',
  });

  const res = await fetch(`${DRIVE_FILES_BASE}/${encodeURIComponent(fileId)}?${queryParams.toString()}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name: newName }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return (await res.json()) as DriveFileItem;
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(`${DRIVE_FILES_BASE}/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}

export async function downloadDriveFile(
  accessToken: string,
  file: DriveFileItem
): Promise<void> {
  const isGoogleWorkspaceDoc = file.mimeType.startsWith('application/vnd.google-apps.');
  let url = `${DRIVE_FILES_BASE}/${encodeURIComponent(file.id)}?alt=media`;
  let filename = file.name;

  if (isGoogleWorkspaceDoc) {
    const exportMime = 'application/pdf';
    url = `${DRIVE_FILES_BASE}/${encodeURIComponent(file.id)}/export?mimeType=${encodeURIComponent(exportMime)}`;
    if (!filename.toLowerCase().endsWith('.pdf')) {
      filename += '.pdf';
    }
  }

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
