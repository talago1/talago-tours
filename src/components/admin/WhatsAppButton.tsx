'use client';

import Link from 'next/link';
import type { ActiveQueueTicket } from '@/types/booking';
import { MessageSquare } from 'lucide-react';

interface WhatsAppButtonProps {
  ticket: ActiveQueueTicket;
}

/**
 * Legacy export kept for import compatibility; now routes to the internal
 * TALAGO Support Inbox instead of opening external WhatsApp links.
 */
export default function WhatsAppButton({ ticket }: WhatsAppButtonProps) {
  return (
    <Link
      href={`/admin/inbox?q=${encodeURIComponent(ticket.customerEmail || ticket.customerName || '')}`}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-600 text-white hover:bg-sky-500 transition-colors duration-200 dark:bg-[#00E5FF] dark:text-[#070F1E]"
      title="Open internal support chat"
    >
      <MessageSquare className="w-3.5 h-3.5" />
      Support Chat
    </Link>
  );
}
