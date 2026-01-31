'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TipTapLink from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TipTapUnderline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import TipTapHighlight from '@tiptap/extension-highlight';
import { useParams, useRouter } from 'next/navigation';
import {
  Loader2, AlertCircle, Search, RefreshCw, Reply, ReplyAll, Forward,
  Archive, Trash2, Star, Paperclip, MoreHorizontal, Mail, MailOpen,
  Send, FileText, AlertOctagon, Inbox, Clock, Flag, CircleDot, X, Minus,
  CheckSquare, ArrowDownUp, Filter, CalendarDays, Plus, Eraser,
  FolderInput, Share2, Zap, CheckCheck, Tag, AlarmClock, ShieldCheck,
  Printer, Undo2, ChevronDown, ChevronLeft, ChevronRight, MailPlus, AlertTriangle, Save,
  Bold, Italic, Underline, Strikethrough, List, ListOrdered, Link, Image,
  AlignLeft, AlignCenter, AlignRight, Palette, Highlighter, Quote, Undo, Redo, Type
} from 'lucide-react';
import {
  format, isToday, isYesterday, isThisWeek, formatDistanceToNow,
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, addMonths, subMonths,
  isSameDay, isSameMonth, eachDayOfInterval
} from 'date-fns';
import { getGraphClient, SCOPES } from '@/lib/msal';

type Email = {
  id: string;
  subject: string;
  sender: { emailAddress: { name: string; address: string } };
  bodyPreview: string;
  body: { content: string; contentType: string };
  receivedDateTime: string;
  isRead: boolean;
  hasAttachments?: boolean;
  importance?: 'low' | 'normal' | 'high';
  flag?: { flagStatus: 'notFlagged' | 'flagged' | 'complete' };
};

// Mock emails for dev mode
const MOCK_EMAILS: Email[] = [
  {
    id: '1',
    subject: 'Q1 Strategy Deck - Final Review',
    sender: { emailAddress: { name: 'Sarah Chen', address: 'sarah.chen@company.com' } },
    bodyPreview: 'Hi team, please review the attached Q1 strategy deck before our meeting tomorrow. I\'ve incorporated all the feedback from last week\'s session...',
    body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px; color: #333;">
      <p>Hi team,</p>
      <p>Please review the attached Q1 strategy deck before our meeting tomorrow. I've incorporated all the feedback from last week's session and made the following changes:</p>
      <ul>
        <li>Updated revenue projections based on December actuals</li>
        <li>Added competitive analysis section (slides 12-15)</li>
        <li>Revised go-to-market timeline per James's suggestions</li>
        <li>Included new customer acquisition cost estimates</li>
      </ul>
      <p>Key discussion points for tomorrow:</p>
      <ol>
        <li>Budget allocation for Q1 campaigns</li>
        <li>Hiring plan adjustments</li>
        <li>Product roadmap dependencies</li>
      </ol>
      <p>Looking forward to your input!</p>
      <p>Best,<br/>Sarah</p>
    </div>`, contentType: 'html' },
    receivedDateTime: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    isRead: false,
    hasAttachments: true,
    importance: 'high',
    flag: { flagStatus: 'flagged' },
  },
  {
    id: '2',
    subject: 'Re: Design System Updates',
    sender: { emailAddress: { name: 'Marcus Webb', address: 'marcus.w@company.com' } },
    bodyPreview: 'The new component library is ready for testing. I\'ve pushed the changes to the staging environment and updated the Storybook docs...',
    body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px; color: #333;">
      <p>Hey,</p>
      <p>The new component library is ready for testing. I've pushed the changes to the staging environment and updated the Storybook docs.</p>
      <p>Here's what's new:</p>
      <ul>
        <li>Redesigned Button component with new variants</li>
        <li>New Modal component with animation support</li>
        <li>Updated color tokens for dark mode</li>
        <li>Fixed accessibility issues in form components</li>
      </ul>
      <p>Staging URL: <a href="#">https://staging.designsystem.company.com</a></p>
      <p>Let me know if you run into any issues.</p>
      <p>— Marcus</p>
    </div>`, contentType: 'html' },
    receivedDateTime: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    isRead: false,
    hasAttachments: false,
    importance: 'normal',
  },
  {
    id: '3',
    subject: 'Invoice #4821 - January Services',
    sender: { emailAddress: { name: 'Billing Team', address: 'billing@vendor.io' } },
    bodyPreview: 'Your invoice for January services is ready. Total amount: $12,450.00. Payment is due by February 15, 2025...',
    body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px; color: #333;">
      <p>Hello,</p>
      <p>Your invoice for January services is now available.</p>
      <table style="border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Invoice #</strong></td><td style="padding: 8px; border: 1px solid #ddd;">4821</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Amount</strong></td><td style="padding: 8px; border: 1px solid #ddd;">$12,450.00</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Due Date</strong></td><td style="padding: 8px; border: 1px solid #ddd;">February 15, 2025</td></tr>
      </table>
      <p>Please process at your earliest convenience.</p>
      <p>Thank you,<br/>Billing Team</p>
    </div>`, contentType: 'html' },
    receivedDateTime: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    isRead: true,
    hasAttachments: true,
    importance: 'normal',
  },
  {
    id: '4',
    subject: 'Team Standup Notes - Jan 29',
    sender: { emailAddress: { name: 'Alex Rivera', address: 'alex.r@company.com' } },
    bodyPreview: 'Here are the standup notes from today\'s meeting. Action items are highlighted below for each team member...',
    body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px; color: #333;">
      <p>Team,</p>
      <p>Here are the standup notes from today's meeting:</p>
      <h3>Updates</h3>
      <p><strong>Alex:</strong> Completed API migration, starting on auth refactor</p>
      <p><strong>Sarah:</strong> Q1 deck nearly done, meeting with stakeholders tomorrow</p>
      <p><strong>Marcus:</strong> Design system v2 deployed to staging</p>
      <p><strong>Jordan:</strong> Fixed 3 critical bugs, 2 remaining in backlog</p>
      <h3>Action Items</h3>
      <ul>
        <li>Alex — Share migration docs by EOD</li>
        <li>Sarah — Send calendar invite for stakeholder review</li>
        <li>Marcus — Write changelog for design system</li>
        <li>Jordan — Prioritize bug #892 for Friday release</li>
      </ul>
      <p>Next standup: Thursday 10am</p>
    </div>`, contentType: 'html' },
    receivedDateTime: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    isRead: true,
    hasAttachments: false,
    importance: 'normal',
  },
  {
    id: '5',
    subject: 'Welcome to the new workspace!',
    sender: { emailAddress: { name: 'IT Support', address: 'it@company.com' } },
    bodyPreview: 'Your new workspace has been set up. Here are your access credentials and setup instructions for the development environment...',
    body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px; color: #333;">
      <p>Welcome!</p>
      <p>Your new workspace has been provisioned. Here's everything you need to get started:</p>
      <h3>Access Details</h3>
      <ul>
        <li>VPN: vpn.company.com (use your SSO credentials)</li>
        <li>Git: git.company.com (SSH key has been added)</li>
        <li>CI/CD: jenkins.company.com</li>
      </ul>
      <h3>Setup Steps</h3>
      <ol>
        <li>Install the VPN client from the IT portal</li>
        <li>Clone the main repository</li>
        <li>Run the bootstrap script</li>
        <li>Verify access to staging environment</li>
      </ol>
      <p>If you have any issues, reach out to #it-help on Slack.</p>
      <p>— IT Support</p>
    </div>`, contentType: 'html' },
    receivedDateTime: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    isRead: true,
    hasAttachments: false,
    importance: 'normal',
  },
  {
    id: '6',
    subject: 'Quarterly All-Hands - Save the Date',
    sender: { emailAddress: { name: 'CEO Office', address: 'ceo@company.com' } },
    bodyPreview: 'Please mark your calendars for the Q1 All-Hands meeting on February 12th at 2pm EST. We\'ll be sharing exciting updates...',
    body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px; color: #333;">
      <p>Hi everyone,</p>
      <p>Please mark your calendars for our <strong>Q1 All-Hands Meeting</strong>:</p>
      <p style="font-size: 16px; padding: 12px; background: #f0f7ff; border-radius: 8px; margin: 16px 0;">
        📅 <strong>February 12, 2025</strong> at <strong>2:00 PM EST</strong><br/>
        📍 Main Auditorium + Virtual (Teams link to follow)
      </p>
      <p>Agenda highlights:</p>
      <ul>
        <li>Q4 results and Q1 outlook</li>
        <li>New product announcements</li>
        <li>Team recognition awards</li>
        <li>Open Q&A</li>
      </ul>
      <p>Looking forward to seeing you all there!</p>
    </div>`, contentType: 'html' },
    receivedDateTime: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    isRead: true,
    hasAttachments: false,
    importance: 'normal',
    flag: { flagStatus: 'flagged' },
  },
  {
    id: '7',
    subject: 'Re: Project Phoenix - Status Update',
    sender: { emailAddress: { name: 'Jordan Park', address: 'jordan.p@company.com' } },
    bodyPreview: 'Good news — the migration is 85% complete. We hit a minor snag with the legacy data format but found a workaround...',
    body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px; color: #333;">
      <p>Hey team,</p>
      <p>Good news — the migration is 85% complete! 🎉</p>
      <p>We hit a minor snag with the legacy data format but found a workaround. Here's the current status:</p>
      <ul>
        <li>✅ Database migration — complete</li>
        <li>✅ API endpoints — complete</li>
        <li>✅ Auth integration — complete</li>
        <li>🔄 Frontend migration — 70% (ETA: Friday)</li>
        <li>⏳ Testing & QA — starting next week</li>
      </ul>
      <p>On track for the Feb 20 launch. Will send another update Friday.</p>
      <p>Cheers,<br/>Jordan</p>
    </div>`, contentType: 'html' },
    receivedDateTime: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    isRead: true,
    hasAttachments: false,
    importance: 'normal',
  },
  {
    id: '8',
    subject: 'Your weekly digest',
    sender: { emailAddress: { name: 'Confluence', address: 'noreply@atlassian.com' } },
    bodyPreview: 'Here\'s a summary of what happened in your spaces this week. 12 pages were updated, 3 new pages were created...',
    body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px; color: #333;">
      <h2>Weekly Digest</h2>
      <p>Here's a summary of activity in your spaces this week:</p>
      <p><strong>12 pages updated</strong> · <strong>3 new pages</strong> · <strong>8 comments</strong></p>
      <h3>Most Active</h3>
      <ul>
        <li>Engineering Wiki — 5 updates</li>
        <li>Product Roadmap — 3 updates</li>
        <li>Design System Docs — 4 updates</li>
      </ul>
      <p><a href="#">View full digest →</a></p>
    </div>`, contentType: 'html' },
    receivedDateTime: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    isRead: true,
    hasAttachments: false,
    importance: 'low',
  },
];

const FOLDER_META: Record<string, { label: string; icon: React.ReactNode }> = {
  inbox: { label: 'Inbox', icon: <Inbox className="w-4 h-4" /> },
  drafts: { label: 'Drafts', icon: <FileText className="w-4 h-4" /> },
  sentitems: { label: 'Sent Items', icon: <Send className="w-4 h-4" /> },
  deleteditems: { label: 'Deleted Items', icon: <Trash2 className="w-4 h-4" /> },
  junkemail: { label: 'Junk Email', icon: <AlertOctagon className="w-4 h-4" /> },
  archive: { label: 'Archive', icon: <Archive className="w-4 h-4" /> },
};

function formatEmailDate(dateStr: string) {
  const date = new Date(dateStr);
  if (isToday(date)) return format(date, 'h:mm a');
  if (isYesterday(date)) return 'Yesterday';
  if (isThisWeek(date)) return format(date, 'EEE');
  return format(date, 'MMM d');
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const AVATAR_COLORS = [
  'bg-blue-600', 'bg-emerald-600', 'bg-violet-600', 'bg-amber-600',
  'bg-rose-600', 'bg-cyan-600', 'bg-indigo-600', 'bg-pink-600',
];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function RealOutlookPage() {
  const params = useParams();
  const router = useRouter();
  const folderName = params?.folder as string || 'inbox';

  const [emails, setEmails] = useState<Email[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [composeMode, setComposeMode] = useState<'reply' | 'replyAll' | 'forward' | 'new' | null>(null);
  const [composeTo, setComposeTo] = useState('');
  const [composeCc, setComposeCc] = useState('');
  const [composeBcc, setComposeBcc] = useState('');
  const [showBcc, setShowBcc] = useState(false);
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [, forceToolbarUpdate] = useState(0);

  const composeEditor = useEditor({
    extensions: [
      StarterKit,
      TipTapLink.configure({ openOnClick: false, HTMLAttributes: { class: 'text-primary underline' } }),
      Placeholder.configure({ placeholder: 'Write your message...' }),
      TipTapUnderline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            fontSize: {
              default: null,
              parseHTML: (element: HTMLElement) => element.style.fontSize || null,
              renderHTML: (attributes: Record<string, string>) => {
                if (!attributes.fontSize) return {};
                return { style: `font-size: ${attributes.fontSize}` };
              },
            },
          };
        },
      }),
      Color,
      FontFamily,
      TipTapHighlight.configure({ multicolor: true }),
    ],
    content: '',
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      setComposeBody(editor.getHTML());
      forceToolbarUpdate(n => n + 1);
    },
  });
  const [activeTab, setActiveTab] = useState('Home');
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number } | null>(null);
  const [morePos, setMorePos] = useState<{ top: number; left: number } | null>(null);
  const openCompose = (mode: 'reply' | 'replyAll' | 'forward') => {
    if (!selectedEmail) return;
    setComposeMode(mode);
    const sender = selectedEmail.sender?.emailAddress;
    if (mode === 'reply' || mode === 'replyAll') {
      setComposeTo(sender?.address || '');
      setComposeSubject(`Re: ${selectedEmail.subject?.replace(/^Re:\s*/i, '')}`);
    } else {
      setComposeTo('');
      setComposeSubject(`Fw: ${selectedEmail.subject?.replace(/^Fw:\s*/i, '')}`);
    }
    const date = format(new Date(selectedEmail.receivedDateTime), 'EEE, MMM d, yyyy h:mm a');
    const quotedHeader = `\n\n---\nFrom: ${sender?.name} <${sender?.address}>\nDate: ${date}\nSubject: ${selectedEmail.subject}\n\n`;
    const body = mode === 'forward' ? quotedHeader + (selectedEmail.bodyPreview || '') : '';
    setComposeBody(body);
    composeEditor?.commands.setContent(body);
    setTimeout(() => composeEditor?.commands.focus(), 100);
  };

  const closeCompose = () => {
    setComposeMode(null);
    setComposeTo('');
    setComposeCc('');
    setComposeBcc('');
    setShowBcc(false);
    setComposeSubject('');
    setComposeBody('');
    composeEditor?.commands.clearContent();
  };

  const handleSendCompose = () => {
    // In mock mode, just add to sent and close
    const newEmail: Email = {
      id: `sent-${Date.now()}`,
      subject: composeSubject,
      sender: { emailAddress: { name: 'You', address: 'you@company.com' } },
      bodyPreview: composeBody.slice(0, 120),
      body: { content: `<div style="font-family: Calibri, sans-serif; font-size: 14px;">${composeBody.replace(/\n/g, '<br/>')}</div>`, contentType: 'html' },
      receivedDateTime: new Date().toISOString(),
      isRead: true,
    };
    // Save to sent items
    try {
      const sent = JSON.parse(localStorage.getItem('mock_sent_emails') || '[]');
      sent.unshift(newEmail);
      localStorage.setItem('mock_sent_emails', JSON.stringify(sent));
    } catch {}
    closeCompose();
  };

  const handleDelete = () => {
    if (!selectedEmail) return;
    // Save to deleted items in localStorage
    try {
      const stored = JSON.parse(localStorage.getItem('mock_deleted_emails') || '[]');
      stored.unshift(selectedEmail);
      localStorage.setItem('mock_deleted_emails', JSON.stringify(stored));
    } catch {}
    // Remove from current list
    const remaining = emails.filter(e => e.id !== selectedEmail.id);
    setEmails(remaining);
    setSelectedEmail(remaining[0] || null);
    closeCompose();
  };

  const handleArchive = () => {
    if (!selectedEmail) return;
    try {
      const stored = JSON.parse(localStorage.getItem('mock_archived_emails') || '[]');
      stored.unshift(selectedEmail);
      localStorage.setItem('mock_archived_emails', JSON.stringify(stored));
    } catch {}
    const remaining = emails.filter(e => e.id !== selectedEmail.id);
    setEmails(remaining);
    setSelectedEmail(remaining[0] || null);
    closeCompose();
  };

  // Initialize with mock data immediately, then try Graph API in background
  useEffect(() => {
    // Load folder-specific mock data
    if (folderName === 'deleteditems') {
      try {
        const deleted = JSON.parse(localStorage.getItem('mock_deleted_emails') || '[]');
        setEmails(deleted);
        setSelectedEmail(deleted[0] || null);
      } catch {
        setEmails([]);
        setSelectedEmail(null);
      }
      setLoading(false);
      return;
    }
    if (folderName === 'archive') {
      try {
        const archived = JSON.parse(localStorage.getItem('mock_archived_emails') || '[]');
        setEmails(archived);
        setSelectedEmail(archived[0] || null);
      } catch {
        setEmails([]);
        setSelectedEmail(null);
      }
      setLoading(false);
      return;
    }
    if (folderName === 'sentitems') {
      try {
        const sent = JSON.parse(localStorage.getItem('mock_sent_emails') || '[]');
        setEmails(sent);
        setSelectedEmail(sent[0] || null);
      } catch {
        setEmails([]);
        setSelectedEmail(null);
      }
      setLoading(false);
      return;
    }
    if (folderName === 'drafts' || folderName === 'junkemail' || folderName === 'outbox') {
      setEmails([]);
      setSelectedEmail(null);
      setLoading(false);
      return;
    }
    setEmails(MOCK_EMAILS);
    setSelectedEmail(MOCK_EMAILS[0]);
    setLoading(false);

    // Attempt to fetch real data in background (won't block UI)
    (async () => {
      try {
        const graphClient = await getGraphClient(SCOPES.mail);

        const graphFolderId = folderName === 'sentitems' ? 'sentitems' :
                              folderName === 'deleteditems' ? 'deleteditems' :
                              folderName === 'junkemail' ? 'junkemail' :
                              folderName;

        const response = await graphClient
          .api(`/me/mailFolders/${graphFolderId}/messages`)
          .top(25)
          .select('id,subject,sender,bodyPreview,receivedDateTime,isRead,body,hasAttachments,importance,flag')
          .orderby('receivedDateTime DESC')
          .get();

        if (response.value?.length > 0) {
          setEmails(response.value);
          setSelectedEmail(response.value[0]);
        }
      } catch (err: any) {
        // Silently keep mock data
        console.log('Using mock mail data (Graph API unavailable)');
      }
    })();
  }, [folderName]);

  const filteredEmails = useMemo(() => {
    if (!searchQuery.trim()) return emails;
    const q = searchQuery.toLowerCase();
    return emails.filter(e =>
      e.subject?.toLowerCase().includes(q) ||
      e.sender?.emailAddress?.name?.toLowerCase().includes(q) ||
      e.bodyPreview?.toLowerCase().includes(q)
    );
  }, [emails, searchQuery]);

  const folderInfo = FOLDER_META[folderName] || { label: folderName, icon: <Mail className="w-4 h-4" /> };
  const unreadCount = emails.filter(e => !e.isRead).length;

  if (loading) {
    return (
      <div className="flex w-full items-center justify-center bg-background" style={{ height: "calc(100vh - var(--hh, 48px) - 1.5rem)" }}>
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="animate-spin h-5 w-5" />
          <span className="text-sm">Loading mail...</span>
        </div>
      </div>
    );
  }

  const ribbonTabs = ['Home', 'File', 'View', 'Help'] as const;

  const primaryActions = [
    { icon: MailPlus, label: 'New email', action: () => { setComposeMode('new'); setComposeTo(''); setComposeCc(''); setComposeBcc(''); setShowBcc(false); setComposeSubject(''); setComposeBody(''); composeEditor?.commands.clearContent(); }, iconColor: 'text-blue-500' },
    { icon: Trash2, label: 'Delete', action: handleDelete, danger: true, iconColor: 'text-red-500', submenu: [{ icon: Trash2, iconColor: 'text-red-500', label: 'Delete', action: handleDelete }, { icon: Minus, iconColor: 'text-slate-400', label: 'Stop ignoring', action: () => {} }] },
    { icon: Archive, label: 'Archive', action: handleArchive, iconColor: 'text-amber-500', disabledWhenComposing: true },
    { icon: AlertTriangle, label: 'Report', action: () => {}, iconColor: 'text-orange-500', submenu: [{ icon: AlertOctagon, iconColor: 'text-red-500', label: 'Report phishing', action: () => {} }, { icon: AlertTriangle, iconColor: 'text-orange-500', label: 'Report junk', action: () => {} }], disabledWhenComposing: true },
    { icon: Eraser, label: 'Sweep', action: () => {}, iconColor: 'text-violet-500', disabledWhenComposing: true },
    { icon: FolderInput, label: 'Move to', action: () => {}, iconColor: 'text-cyan-500', submenu: [{ icon: Archive, iconColor: 'text-amber-500', label: 'Archive', action: handleArchive }, { icon: Inbox, iconColor: 'text-blue-500', label: 'Inbox', action: () => {} }, { icon: Trash2, iconColor: 'text-red-500', label: 'Deleted Items', action: handleDelete }, { icon: Plus, iconColor: 'text-emerald-500', label: 'Create new folder', action: () => {} }, { icon: FolderInput, iconColor: 'text-cyan-500', label: 'Move to different folder', action: () => {} }], disabledWhenComposing: true },
    { icon: Reply, label: 'Reply', action: () => openCompose('reply'), iconColor: 'text-emerald-500', disabledWhenViewing: true },
    { icon: ReplyAll, label: 'Reply all', action: () => openCompose('replyAll'), iconColor: 'text-emerald-500', disabledWhenViewing: true },
    { icon: Forward, label: 'Forward', action: () => openCompose('forward'), iconColor: 'text-sky-500', disabledWhenComposing: true },
    { icon: Share2, label: 'Share to Teams', action: () => {}, iconColor: 'text-indigo-500', disabledWhenComposing: true },
  ];

  const overflowActions = [
    { icon: Zap, label: 'Quick steps', action: () => {}, iconColor: 'text-yellow-500' },
    { icon: CheckCheck, label: 'Mark all as read', action: () => setEmails(prev => prev.map(e => ({ ...e, isRead: true }))), iconColor: 'text-emerald-500' },
    { icon: Tag, label: 'Categorize', action: () => {}, iconColor: 'text-pink-500' },
    { icon: Flag, label: 'Flag', action: () => {}, iconColor: 'text-red-400' },
    { icon: AlarmClock, label: 'Snooze', action: () => {}, iconColor: 'text-amber-500' },
    { icon: ShieldCheck, label: 'Assign policy', action: () => {}, iconColor: 'text-teal-500' },
    { icon: Printer, label: 'Print', action: () => window.print(), iconColor: 'text-slate-400' },
    { icon: Undo2, label: 'Undo', action: () => {}, iconColor: 'text-blue-400' },
  ];

  return (
    <div
      className="flex flex-col w-full bg-background overflow-hidden -mx-6 -mb-6"
      style={{ height: "calc(100vh - var(--hh, 48px) - 1.5rem)" }}
    >
      {/* Outlook Ribbon Header */}
      <div className="shrink-0 bg-card mx-3 mt-3 rounded-t-xl overflow-visible relative z-10">
        {/* Tab Row */}
        <div className="flex items-center gap-0 px-4 pt-1.5">
          {ribbonTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-xs transition-colors ${
                activeTab === tab
                  ? 'text-foreground font-medium'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Action Row */}
        {activeTab === 'Home' && (
          <div className="flex items-center gap-0.5 px-3 py-1.5 overflow-x-auto">
            {primaryActions.map(({ icon: Icon, label, action, danger, iconColor, submenu, disabledWhenViewing, disabledWhenComposing }) => {
              const isDisabled = (disabledWhenViewing && selectedEmail && !composeMode) || (disabledWhenComposing && composeMode === 'new');
              return (
              <div key={label} className="relative">
                <div className="flex items-center">
                  <button
                    onClick={isDisabled ? undefined : action}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-l text-[11px] whitespace-nowrap transition-colors ${
                      isDisabled
                        ? 'opacity-30 cursor-not-allowed'
                        : danger
                          ? 'text-muted-foreground hover:text-red-500 hover:bg-red-500/10'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    } ${!submenu ? 'rounded-r' : ''}`}
                    title={label}
                    disabled={!!isDisabled}
                  >
                    <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
                    <span>{label}</span>
                  </button>
                  {submenu && (
                    <button
                      onClick={(e) => {
                        if (openDropdown === label) { setOpenDropdown(null); setDropdownPos(null); }
                        else {
                          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                          setDropdownPos({ top: rect.bottom + 4, left: rect.left });
                          setOpenDropdown(label);
                        }
                      }}
                      className={`px-0.5 py-1 rounded-r text-[11px] transition-colors ${
                        danger
                          ? 'text-muted-foreground hover:text-red-500 hover:bg-red-500/10'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                      }`}
                    >
                      <ChevronDown className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
                {submenu && openDropdown === label && dropdownPos && (
                  <>
                    <div className="fixed inset-0 z-[9998]" onClick={() => { setOpenDropdown(null); setDropdownPos(null); }} />
                    <div className="fixed z-[9999] bg-card rounded-lg shadow-lg py-1 min-w-[140px] border border-border" style={{ top: dropdownPos.top, left: dropdownPos.left }}>
                      {submenu.map((item) => {
                        const SubIcon = item.icon;
                        return (
                          <button
                            key={item.label}
                            onClick={() => { item.action(); setOpenDropdown(null); setDropdownPos(null); }}
                            className="flex items-center gap-2 w-full px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                          >
                            {SubIcon && <SubIcon className={`w-3.5 h-3.5 ${item.iconColor || ''}`} />}
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            );
            })}

            {/* Overflow chevron */}
            <div className="relative">
              <button
                onClick={(e) => {
                  if (showMoreActions) { setShowMoreActions(false); setMorePos(null); }
                  else {
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    setMorePos({ top: rect.bottom + 4, left: rect.right - 160 });
                    setShowMoreActions(true);
                  }
                }}
                className="flex items-center gap-1 px-2 py-1 rounded text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap"
              >
                <ChevronDown className={`w-3 h-3 transition-transform ${showMoreActions ? 'rotate-180' : ''}`} />
                <span>More</span>
              </button>
              {showMoreActions && morePos && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => { setShowMoreActions(false); setMorePos(null); }} />
                  <div className="fixed z-[9999] bg-card rounded-lg shadow-lg py-1 min-w-[160px] border border-border" style={{ top: morePos.top, left: morePos.left }}>
                    {overflowActions.map(({ icon: Icon, label, action, iconColor }) => (
                      <button
                        key={label}
                        onClick={() => { action(); setShowMoreActions(false); setMorePos(null); }}
                        className="flex items-center gap-2 w-full px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      >
                        <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'File' && (
          <div className="flex items-center gap-0.5 px-3 py-1.5">
            <span className="text-[11px] text-muted-foreground px-2 py-1">Account settings, export, and preferences.</span>
          </div>
        )}

        {activeTab === 'View' && (
          <div className="flex items-center gap-0.5 px-3 py-1.5">
            <button className="flex items-center gap-1.5 px-2 py-1 rounded text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap">
              <ArrowDownUp className="w-3.5 h-3.5 text-blue-400" />
              <span>Sort</span>
            </button>
            <button className="flex items-center gap-1.5 px-2 py-1 rounded text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap">
              <Filter className="w-3.5 h-3.5 text-emerald-400" />
              <span>Filter</span>
            </button>
            <button className="flex items-center gap-1.5 px-2 py-1 rounded text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap">
              <CalendarDays className="w-3.5 h-3.5 text-amber-400" />
              <span>By date</span>
            </button>
          </div>
        )}

        {activeTab === 'Help' && (
          <div className="flex items-center gap-0.5 px-3 py-1.5">
            <span className="text-[11px] text-muted-foreground px-2 py-1">Need help? Search for answers or browse support topics.</span>
          </div>
        )}
      </div>

      {/* Two-panel layout */}
      <div className="flex flex-1 gap-3 min-h-0 px-3 pb-3">
        {/* Email List Panel */}
        <div className="w-[420px] shrink-0 flex flex-col bg-card rounded-xl overflow-hidden">
        {/* Folder Header */}
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">{folderInfo.label}</h2>
              {unreadCount > 0 && (
                <span className="text-sm font-bold text-emerald-400">
                  {unreadCount}
                </span>
              )}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60" />
            <input
              placeholder="Search mail..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-sm bg-muted/50 rounded-lg outline-none border border-transparent focus:border-primary/30 focus:bg-muted/80 transition-all placeholder:text-muted-foreground/40"
            />
          </div>
        </div>

        {/* Email List */}
        <div className="flex-1 overflow-y-auto">
          {filteredEmails.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground/60 py-12">
              <Mail className="w-10 h-10 mb-3 opacity-40" />
              <p className="text-sm">{searchQuery ? 'No results found' : 'No messages'}</p>
            </div>
          ) : (
            filteredEmails.map((email, idx) => {
              const isSelected = selectedEmail?.id === email.id;
              const isFlagged = email.flag?.flagStatus === 'flagged';
              const isHighImportance = email.importance === 'high';

              return (
                <div
                  key={`${email.id}-${idx}`}
                  onClick={() => {
                    if (!email.isRead) {
                      const updated = { ...email, isRead: true };
                      setEmails(prev => prev.map(e => e.id === email.id ? updated : e));
                      setSelectedEmail(updated);
                    } else {
                      setSelectedEmail(email);
                    }
                  }}
                  className={`
                    relative px-4 py-3 cursor-pointer transition-all duration-100 border-l-[3px]
                    ${isSelected
                      ? 'bg-primary/8 border-l-emerald-500'
                      : 'border-l-transparent hover:bg-muted/40'
                    }
                    ${!email.isRead ? '' : 'opacity-80'}
                  `}
                >
                  <div className="flex gap-3">
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-full ${getAvatarColor(email.sender?.emailAddress?.name)} flex items-center justify-center shrink-0 mt-0.5`}>
                      <span className="text-[10px] font-bold text-white leading-none">
                        {getInitials(email.sender?.emailAddress?.name)}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className={`text-sm truncate ${!email.isRead ? 'font-semibold text-foreground' : 'text-foreground/80'}`}>
                          {email.sender?.emailAddress?.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground/60 whitespace-nowrap shrink-0">
                          {formatEmailDate(email.receivedDateTime)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mb-0.5">
                        {isHighImportance && <span className="text-red-500 text-[10px]">!</span>}
                        <span className={`text-[13px] truncate ${!email.isRead ? 'font-medium text-foreground' : 'text-foreground/70'}`}>
                          {email.subject || 'No Subject'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <p className="text-xs text-muted-foreground/50 truncate leading-relaxed">
                          {email.bodyPreview}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {email.hasAttachments && (
                            <Paperclip className="w-3 h-3 text-muted-foreground/40" />
                          )}
                          {isFlagged && (
                            <Flag className="w-3 h-3 text-amber-500/70" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Unread indicator */}
                  {!email.isRead && (
                    <div className="absolute left-[13px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Reading Pane */}
      <div className="flex-1 flex flex-col bg-card rounded-xl overflow-hidden min-w-0">
        {composeMode === 'new' ? (
          <div className="flex-1 flex flex-col min-h-0">
            {/* New Email Header */}
            <div className="flex items-center justify-between px-5 py-2.5 border-b border-white/[0.04]">
              <div className="flex items-center gap-2">
                <MailPlus className="w-4 h-4 text-blue-500" />
                <span className="text-sm font-medium text-foreground">New Message</span>
              </div>
              <button
                onClick={closeCompose}
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Discard"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* From / To / Cc / Bcc / Subject fields */}
            <div className="px-5 py-3 space-y-2 text-sm border-b border-white/[0.04]">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground/60 w-10 shrink-0">From:</span>
                <span className="text-sm text-foreground">me</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground/60 w-10 shrink-0">To:</span>
                <input
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/40"
                  placeholder=""
                  autoFocus
                />
                {!showBcc && (
                  <button
                    onClick={() => setShowBcc(true)}
                    className="text-[11px] text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  >
                    Bcc
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground/60 w-10 shrink-0">Cc:</span>
                <input
                  value={composeCc}
                  onChange={(e) => setComposeCc(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/40"
                  placeholder=""
                />
              </div>
              {showBcc && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground/60 w-10 shrink-0">Bcc:</span>
                  <input
                    value={composeBcc}
                    onChange={(e) => setComposeBcc(e.target.value)}
                    className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/40"
                    placeholder=""
                  />
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground/60 w-10 shrink-0">Subj:</span>
                <input
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/40"
                  placeholder=""
                />
              </div>
            </div>

            {/* Formatting Toolbar */}
            {composeEditor && (
              <div className="flex items-center gap-0.5 px-5 py-1.5 border-b border-white/[0.04] flex-wrap">
                {/* Undo / Redo */}
                <button onClick={() => { composeEditor.chain().focus().undo().run(); forceToolbarUpdate(n => n + 1); }} className="p-1.5 transition-colors text-muted-foreground hover:text-foreground" title="Undo"><Undo className="w-3.5 h-3.5" /></button>
                <button onClick={() => { composeEditor.chain().focus().redo().run(); forceToolbarUpdate(n => n + 1); }} className="p-1.5 transition-colors text-muted-foreground hover:text-foreground" title="Redo"><Redo className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-border/20 mx-1" />
                {/* Font family */}
                <select onChange={(e) => { composeEditor.chain().focus().setFontFamily(e.target.value).run(); forceToolbarUpdate(n => n + 1); }} className="text-[11px] bg-transparent text-muted-foreground outline-none cursor-pointer hover:text-foreground transition-colors px-1 py-1">
                  <option value="Calibri">Calibri</option>
                  <option value="Arial">Arial</option>
                  <option value="Times New Roman">Times New Roman</option>
                  <option value="Courier New">Courier New</option>
                  <option value="Georgia">Georgia</option>
                </select>
                {/* Font size */}
                <select onChange={(e) => { composeEditor.chain().focus().setMark('textStyle', { fontSize: e.target.value }).run(); forceToolbarUpdate(n => n + 1); }} className="text-[11px] bg-transparent text-muted-foreground outline-none cursor-pointer hover:text-foreground transition-colors px-1 py-1 w-12">
                  <option value="12px">12</option>
                  <option value="10px">10</option>
                  <option value="11px">11</option>
                  <option value="14px">14</option>
                  <option value="16px">16</option>
                  <option value="18px">18</option>
                  <option value="24px">24</option>
                  <option value="32px">32</option>
                </select>
                <div className="w-px h-4 bg-border/20 mx-1" />
                {/* Text formatting */}
                <button onClick={() => { composeEditor.chain().focus().toggleBold().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('bold') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Bold"><Bold className="w-3.5 h-3.5" /></button>
                <button onClick={() => { composeEditor.chain().focus().toggleItalic().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('italic') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Italic"><Italic className="w-3.5 h-3.5" /></button>
                <button onClick={() => { composeEditor.chain().focus().toggleUnderline().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('underline') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Underline"><Underline className="w-3.5 h-3.5" /></button>
                <button onClick={() => { composeEditor.chain().focus().toggleStrike().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('strike') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Strikethrough"><Strikethrough className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-border/20 mx-1" />
                {/* Text color */}
                <label className="p-1.5 transition-colors text-muted-foreground hover:text-foreground cursor-pointer relative" title="Text color">
                  <Palette className="w-3.5 h-3.5" />
                  <input type="color" className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" onChange={(e) => { composeEditor.chain().focus().setColor(e.target.value).run(); forceToolbarUpdate(n => n + 1); }} />
                </label>
                {/* Highlight */}
                <button onClick={() => { composeEditor.chain().focus().toggleHighlight().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('highlight') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Highlight"><Highlighter className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-border/20 mx-1" />
                {/* Lists */}
                <button onClick={() => { composeEditor.chain().focus().toggleBulletList().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('bulletList') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Bullet list"><List className="w-3.5 h-3.5" /></button>
                <button onClick={() => { composeEditor.chain().focus().toggleOrderedList().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('orderedList') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Numbered list"><ListOrdered className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-border/20 mx-1" />
                {/* Alignment */}
                <button onClick={() => { composeEditor.chain().focus().setTextAlign('left').run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive({ textAlign: 'left' }) ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Align left"><AlignLeft className="w-3.5 h-3.5" /></button>
                <button onClick={() => { composeEditor.chain().focus().setTextAlign('center').run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive({ textAlign: 'center' }) ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Align center"><AlignCenter className="w-3.5 h-3.5" /></button>
                <button onClick={() => { composeEditor.chain().focus().setTextAlign('right').run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive({ textAlign: 'right' }) ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Align right"><AlignRight className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-border/20 mx-1" />
                {/* Blockquote */}
                <button onClick={() => { composeEditor.chain().focus().toggleBlockquote().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('blockquote') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Blockquote"><Quote className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-border/20 mx-1" />
                {/* Link, Image, Attach */}
                <button onClick={() => { const url = window.prompt('Enter URL:'); if (url) { composeEditor.chain().focus().setLink({ href: url }).run(); forceToolbarUpdate(n => n + 1); } }} className={`p-1.5 transition-colors ${composeEditor.isActive('link') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Insert link"><Link className="w-3.5 h-3.5" /></button>
                <button onClick={() => { const url = window.prompt('Enter image URL:'); if (url) composeEditor.chain().focus().insertContent(`<img src="${url}" />`).run(); }} className="p-1.5 text-muted-foreground hover:text-foreground transition-colors" title="Insert image"><Image className="w-3.5 h-3.5" /></button>
                <button className="p-1.5 text-muted-foreground hover:text-foreground transition-colors" title="Attach file"><Paperclip className="w-3.5 h-3.5" /></button>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 min-h-0 px-5 py-3 overflow-y-auto prose prose-sm max-w-none dark:prose-invert prose-p:text-foreground prose-p:text-sm prose-p:leading-relaxed">
              <EditorContent editor={composeEditor} />
            </div>

            {/* Send bar */}
            <div className="flex items-center gap-2 px-5 py-2.5 border-t border-white/[0.04]">
              <button
                onClick={handleSendCompose}
                disabled={!composeTo.trim()}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className={`w-3.5 h-3.5 ${composeTo.trim() && composeSubject.trim() && composeBody.trim() ? 'text-emerald-400' : ''}`} />
                Send
              </button>
              <button
                onClick={closeCompose}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Save className="w-3.5 h-3.5 text-amber-400" />
                Draft
              </button>
              <button
                onClick={closeCompose}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                Delete
              </button>
            </div>
          </div>
        ) : selectedEmail ? (
          <>
            {/* Action Bar */}
            <div className="flex items-center justify-between px-5 py-2.5 border-b border-white/[0.04]">
              <div className="flex items-center gap-0.5">
                {[
                  { icon: Reply, label: 'Reply', mode: 'reply' as const, iconColor: 'text-emerald-500' },
                  { icon: ReplyAll, label: 'Reply All', mode: 'replyAll' as const, iconColor: 'text-emerald-500' },
                  { icon: Forward, label: 'Forward', mode: 'forward' as const, iconColor: 'text-sky-500' },
                ].map(({ icon: Icon, label, mode, iconColor }) => (
                  <button
                    key={label}
                    onClick={() => openCompose(mode)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                      composeMode === mode
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                    title={label}
                  >
                    <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
                    <span className="hidden lg:inline">{label}</span>
                  </button>
                ))}
                <div className="w-px h-4 bg-border/20 mx-1" />
                <button onClick={handleArchive} className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors" title="Archive">
                  <Archive className="w-3.5 h-3.5" />
                </button>
                <button onClick={handleDelete} className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-red-500 transition-colors" title="Delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <button className="hover:text-foreground transition-colors" title="Select messages">Select</button>
                <button className="hover:text-foreground transition-colors" title="Jump to date">Jump to</button>
                <button className="hover:text-foreground transition-colors" title="Filter messages">Filter</button>
                <button className="hover:text-foreground transition-colors" title="Sort by date">By date</button>
              </div>
            </div>

            {/* Email Header */}
            <div className="px-6 pt-5 pb-4 border-b border-white/[0.04]">
              <div className="flex items-start gap-1 mb-4">
                {selectedEmail.importance === 'high' && (
                  <span className="text-red-500 text-lg font-bold mr-1">!</span>
                )}
                <h1 className="text-lg font-semibold text-foreground leading-snug">
                  {selectedEmail.subject}
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full ${getAvatarColor(selectedEmail.sender?.emailAddress?.name)} flex items-center justify-center shrink-0`}>
                  <span className="text-xs font-bold text-white">
                    {getInitials(selectedEmail.sender?.emailAddress?.name)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {selectedEmail.sender?.emailAddress?.name}
                    </span>
                    <span className="text-xs text-muted-foreground/50">
                      &lt;{selectedEmail.sender?.emailAddress?.address}&gt;
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground/50 mt-0.5">
                    To: me
                  </div>
                </div>
                <div className="text-xs text-muted-foreground/50 shrink-0">
                  {format(new Date(selectedEmail.receivedDateTime), 'EEE, MMM d, yyyy h:mm a')}
                </div>
              </div>

              {selectedEmail.hasAttachments && (
                <div className="mt-3 flex items-center gap-2 px-3 py-2 bg-muted/30 rounded-lg">
                  <Paperclip className="w-3.5 h-3.5 text-muted-foreground/60" />
                  <span className="text-xs text-muted-foreground/60">Attachments</span>
                  <span className="text-xs text-primary/70 ml-auto cursor-pointer hover:text-primary">Download all</span>
                </div>
              )}
            </div>

            {/* Compose Panel */}
            {composeMode && (
              <div className="flex-1 flex flex-col border-b border-white/[0.04] min-h-0">
                {/* Compose Header */}
                <div className="flex items-center justify-between px-5 py-2 bg-muted/20">
                  <span className="text-xs font-medium text-foreground">
                    {composeMode === 'reply' ? 'Reply' : composeMode === 'replyAll' ? 'Reply All' : 'Forward'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={closeCompose}
                      className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      title="Discard"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* From / To / Cc / Bcc / Subject fields */}
                <div className="px-5 py-2 space-y-1.5 text-sm border-b border-white/[0.04]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground/60 w-10 shrink-0">From:</span>
                    <span className="text-sm text-foreground">me</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground/60 w-10 shrink-0">To:</span>
                    <input
                      value={composeTo}
                      onChange={(e) => setComposeTo(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/40"
                      placeholder=""
                    />
                    {!showBcc && (
                      <button
                        onClick={() => setShowBcc(true)}
                        className="text-[11px] text-muted-foreground hover:text-foreground transition-colors shrink-0"
                      >
                        Bcc
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground/60 w-10 shrink-0">Cc:</span>
                    <input
                      value={composeCc}
                      onChange={(e) => setComposeCc(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/40"
                      placeholder=""
                    />
                  </div>
                  {showBcc && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground/60 w-10 shrink-0">Bcc:</span>
                      <input
                        value={composeBcc}
                        onChange={(e) => setComposeBcc(e.target.value)}
                        className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/40"
                        placeholder=""
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground/60 w-10 shrink-0">Subj:</span>
                    <input
                      value={composeSubject}
                      onChange={(e) => setComposeSubject(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/40"
                      placeholder=""
                    />
                  </div>
                </div>

                {/* Formatting Toolbar */}
                {composeEditor && (
                  <div className="flex items-center gap-0.5 px-5 py-1.5 border-b border-white/[0.04] flex-wrap">
                    {/* Undo / Redo */}
                    <button onClick={() => { composeEditor.chain().focus().undo().run(); forceToolbarUpdate(n => n + 1); }} className="p-1.5 transition-colors text-muted-foreground hover:text-foreground" title="Undo"><Undo className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { composeEditor.chain().focus().redo().run(); forceToolbarUpdate(n => n + 1); }} className="p-1.5 transition-colors text-muted-foreground hover:text-foreground" title="Redo"><Redo className="w-3.5 h-3.5" /></button>
                    <div className="w-px h-4 bg-border/20 mx-1" />
                    {/* Font family */}
                    <select onChange={(e) => { composeEditor.chain().focus().setFontFamily(e.target.value).run(); forceToolbarUpdate(n => n + 1); }} className="text-[11px] bg-transparent text-muted-foreground outline-none cursor-pointer hover:text-foreground transition-colors px-1 py-1">
                      <option value="Calibri">Calibri</option>
                      <option value="Arial">Arial</option>
                      <option value="Times New Roman">Times New Roman</option>
                      <option value="Courier New">Courier New</option>
                      <option value="Georgia">Georgia</option>
                    </select>
                    {/* Font size */}
                    <select onChange={(e) => { composeEditor.chain().focus().setMark('textStyle', { fontSize: e.target.value }).run(); forceToolbarUpdate(n => n + 1); }} className="text-[11px] bg-transparent text-muted-foreground outline-none cursor-pointer hover:text-foreground transition-colors px-1 py-1 w-12">
                      <option value="12px">12</option>
                      <option value="10px">10</option>
                      <option value="11px">11</option>
                      <option value="14px">14</option>
                      <option value="16px">16</option>
                      <option value="18px">18</option>
                      <option value="24px">24</option>
                      <option value="32px">32</option>
                    </select>
                    <div className="w-px h-4 bg-border/20 mx-1" />
                    {/* Text formatting */}
                    <button onClick={() => { composeEditor.chain().focus().toggleBold().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('bold') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Bold"><Bold className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { composeEditor.chain().focus().toggleItalic().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('italic') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Italic"><Italic className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { composeEditor.chain().focus().toggleUnderline().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('underline') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Underline"><Underline className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { composeEditor.chain().focus().toggleStrike().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('strike') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Strikethrough"><Strikethrough className="w-3.5 h-3.5" /></button>
                    <div className="w-px h-4 bg-border/20 mx-1" />
                    {/* Text color */}
                    <label className="p-1.5 transition-colors text-muted-foreground hover:text-foreground cursor-pointer relative" title="Text color">
                      <Palette className="w-3.5 h-3.5" />
                      <input type="color" className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" onChange={(e) => { composeEditor.chain().focus().setColor(e.target.value).run(); forceToolbarUpdate(n => n + 1); }} />
                    </label>
                    {/* Highlight */}
                    <button onClick={() => { composeEditor.chain().focus().toggleHighlight().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('highlight') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Highlight"><Highlighter className="w-3.5 h-3.5" /></button>
                    <div className="w-px h-4 bg-border/20 mx-1" />
                    {/* Lists */}
                    <button onClick={() => { composeEditor.chain().focus().toggleBulletList().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('bulletList') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Bullet list"><List className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { composeEditor.chain().focus().toggleOrderedList().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('orderedList') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Numbered list"><ListOrdered className="w-3.5 h-3.5" /></button>
                    <div className="w-px h-4 bg-border/20 mx-1" />
                    {/* Alignment */}
                    <button onClick={() => { composeEditor.chain().focus().setTextAlign('left').run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive({ textAlign: 'left' }) ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Align left"><AlignLeft className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { composeEditor.chain().focus().setTextAlign('center').run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive({ textAlign: 'center' }) ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Align center"><AlignCenter className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { composeEditor.chain().focus().setTextAlign('right').run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive({ textAlign: 'right' }) ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Align right"><AlignRight className="w-3.5 h-3.5" /></button>
                    <div className="w-px h-4 bg-border/20 mx-1" />
                    {/* Blockquote */}
                    <button onClick={() => { composeEditor.chain().focus().toggleBlockquote().run(); forceToolbarUpdate(n => n + 1); }} className={`p-1.5 transition-colors ${composeEditor.isActive('blockquote') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Blockquote"><Quote className="w-3.5 h-3.5" /></button>
                    <div className="w-px h-4 bg-border/20 mx-1" />
                    {/* Link, Image, Attach */}
                    <button onClick={() => { const url = window.prompt('Enter URL:'); if (url) { composeEditor.chain().focus().setLink({ href: url }).run(); forceToolbarUpdate(n => n + 1); } }} className={`p-1.5 transition-colors ${composeEditor.isActive('link') ? 'text-emerald-400' : 'text-muted-foreground hover:text-foreground'}`} title="Insert link"><Link className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { const url = window.prompt('Enter image URL:'); if (url) composeEditor.chain().focus().insertContent(`<img src="${url}" />`).run(); }} className="p-1.5 text-muted-foreground hover:text-foreground transition-colors" title="Insert image"><Image className="w-3.5 h-3.5" /></button>
                    <button className="p-1.5 text-muted-foreground hover:text-foreground transition-colors" title="Attach file"><Paperclip className="w-3.5 h-3.5" /></button>
                  </div>
                )}

                {/* Body */}
                <div className="flex-1 min-h-0 px-5 py-3 overflow-y-auto prose prose-sm max-w-none dark:prose-invert prose-p:text-foreground prose-p:text-sm prose-p:leading-relaxed">
                  <EditorContent editor={composeEditor} />
                </div>

                {/* Send bar */}
                <div className="flex items-center gap-2 px-5 py-2.5">
                  <button
                    onClick={handleSendCompose}
                    disabled={!composeTo.trim()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Send className={`w-3.5 h-3.5 ${composeTo.trim() && composeSubject.trim() && composeBody.trim() ? 'text-emerald-400' : ''}`} />
                    Send
                  </button>
                  <button
                    onClick={closeCompose}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Save className="w-3.5 h-3.5 text-amber-400" />
                    Draft
                  </button>
                  <button
                    onClick={closeCompose}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    Delete
                  </button>
                </div>
              </div>
            )}

            {/* Email Body */}
            <div className={`${composeMode ? '' : 'flex-1'} overflow-y-auto px-6 py-5 ${composeMode ? 'max-h-[40%]' : ''}`}>
              <div
                className="prose prose-sm max-w-none dark:prose-invert
                  prose-p:text-foreground/80 prose-p:leading-relaxed prose-p:text-sm
                  prose-li:text-foreground/80 prose-li:text-sm
                  prose-headings:text-foreground prose-headings:font-semibold
                  prose-a:text-primary prose-a:no-underline hover:prose-a:underline
                  prose-strong:text-foreground prose-strong:font-semibold
                  prose-table:text-sm
                  prose-td:text-foreground/80 prose-th:text-foreground
                "
                dangerouslySetInnerHTML={{ __html: selectedEmail.body?.content || selectedEmail.bodyPreview }}
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/40">
            <MailOpen className="w-12 h-12 mb-3 opacity-30" />
            <p className="text-sm">Select a message to read</p>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
