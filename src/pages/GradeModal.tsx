import React, { useState } from 'react';
import { Modal } from '../components/Modal';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { gradeSubmission } from '../api';

interface GradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accessToken: string;
  assignmentId: string;
  studentId: string;
  initialGrade?: number;
  initialFeedback?: string;
  onSaved?: () => void;
}

export const GradeModal: React.FC<GradeModalProps> = ({ open, onOpenChange, accessToken, assignmentId, studentId, initialGrade = 0, initialFeedback = '', onSaved }) => {
  const [grade, setGrade] = useState<number>(initialGrade);
  const [feedback, setFeedback] = useState<string>(initialFeedback);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
  await gradeSubmission(accessToken, assignmentId, studentId, grade, feedback);
      onOpenChange(false);
      onSaved?.();
    } catch (e: any) {
      setError(e.message || 'Failed to save grade');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`Grade Student ${studentId}`}
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Grade'}</Button>
        </div>
      }
    >
      <Input label="Grade" type="number" value={grade} onChange={(e) => setGrade(Number(e.target.value))} />
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        <span>Feedback</span>
        <textarea
          className="border rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300 text-sm"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
      </label>
      {error && <div className="text-red-600 text-sm">{error}</div>}
    </Modal>
  );
};
