'use client';

import { AlertTriangle, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

interface DeleteDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Called when the dialog should close */
  onOpenChange: (open: boolean) => void;
  /** Dialog title, e.g. "Delete Image" */
  title: string;
  /** Warning description shown in the dialog body */
  description: string;
  /** Called when the user confirms deletion */
  onConfirm: () => void;
  /** Whether a delete operation is in progress */
  deleting?: boolean;
}

export function DeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  onConfirm,
  deleting = false,
}: DeleteDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && !deleting) onOpenChange(false);
      }}
    >
      <DialogContent className="max-w-sm gap-0 border-border bg-card p-0">
        <DialogHeader className="border-b border-border px-4 py-3">
          <DialogTitle className="flex items-center gap-2 text-sm">
            <AlertTriangle size={14} className="text-destructive" />
            {title}
          </DialogTitle>
        </DialogHeader>
        <div className="px-4 py-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
        <DialogFooter className="border-t border-border px-4 py-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={onConfirm}
            disabled={deleting}
            className="gap-1.5"
          >
            {deleting ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Trash2 size={12} />
            )}
            Delete permanently
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
