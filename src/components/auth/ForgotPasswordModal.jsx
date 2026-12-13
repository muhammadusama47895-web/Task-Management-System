import { KeyRound } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';

/**
 * Password recovery information.
 * A self-service reset needs an email service to prove the requester owns the address; without one,
 * letting anyone set a new password for any email would allow account takeover. Until email delivery
 * is configured, an administrator resets passwords from Employees → Edit → "Reset password".
 */
export default function ForgotPasswordModal({ open, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Forgot your password?"
      description="Password resets are handled by your workspace administrator."
      size="sm"
      footer={<Button onClick={onClose}>Back to login</Button>}
    >
      <div className="flex gap-3 rounded-lg bg-blue-50 p-4 text-sm text-blue-900">
        <KeyRound className="h-5 w-5 shrink-0" />
        <div className="space-y-2">
          <p>Ask an administrator to set a new temporary password for you in <strong>Employees → Edit → Reset password</strong>.</p>
          <p className="text-xs text-blue-800">You can then sign in and choose your own password in Settings.</p>
        </div>
      </div>
    </Modal>
  );
}
