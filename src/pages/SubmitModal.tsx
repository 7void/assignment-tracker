import React, { useState } from 'react';
import { Modal } from '../components/Modal';
// Using a native input for file selection to avoid any wrapper quirks
import { Button } from '../components/Button';
import { getUploadUrl, putFile, recordSubmission } from '../api';
import { useAuth } from '../hooks/useAuth';

interface SubmitModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignmentId: string;
  onUploaded?: () => void;
}

export const SubmitModal: React.FC<SubmitModalProps> = ({ open, onOpenChange, assignmentId, onUploaded }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { userId, token, accessToken } = useAuth();

  const handleUpload = async () => {
  if (!file) return;
  if (!assignmentId) { setError('Missing assignment id'); return; }
    setUploading(true);
    setError(null);
    try {
      if (!token) throw new Error('Not authenticated');
      const folder = 'submissions';
      const filename = (file.name || '').trim() || `upload-${Date.now()}`;
      const mime = (file.type || '').trim() || 'application/octet-stream';

      // Debug logs for upload payload
      // eslint-disable-next-line no-console
      console.log('[SubmitModal] file object:', file);
      // eslint-disable-next-line no-console
      console.log('[SubmitModal] file.name:', file.name);
      // eslint-disable-next-line no-console
      console.log('[SubmitModal] file.type:', file.type);
      // eslint-disable-next-line no-console
      console.log('[SubmitModal] folder:', folder);
      // eslint-disable-next-line no-console
      console.log('[SubmitModal] filename:', filename);
      // eslint-disable-next-line no-console
      console.log('[SubmitModal] mime:', mime);
      // eslint-disable-next-line no-console
      console.log('[SubmitModal] getUploadUrl payload:', { folder, filename, mime });

      const { url: signedUrl, key } = await getUploadUrl(folder, filename, mime, token);
      await putFile(signedUrl, file);
      if (userId && accessToken) {
        // eslint-disable-next-line no-console
        console.log('[DEBUG] SubmitModal calling recordSubmission', { assignmentId, userId, key });
        await recordSubmission(accessToken, assignmentId, userId, key);
      }
      onOpenChange(false);
      setFile(null);
      onUploaded?.();
    } catch (e: any) {
      setError(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Submit Assignment"
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleUpload} disabled={!file || uploading}>{uploading ? 'Uploading...' : 'Upload'}</Button>
        </div>
      }
    >
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        <span>File</span>
        <input
          type="file"
          className="border rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300 text-sm"
          onChange={(e) => setFile(e.currentTarget.files?.[0] || null)}
        />
      </label>
      {error && <div className="text-red-600 text-sm">{error}</div>}
    </Modal>
  );
};
