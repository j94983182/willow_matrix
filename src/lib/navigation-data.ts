
import type { NavItem, ToolbarSection, ToolbarSectionKey } from '@/contexts/navigation-context';
import {
  Home as HomeIcon,
  Mail,
  Contact as ContactIcon,
  CalendarDays,
  Briefcase,
  Workflow,
  KanbanSquare,
  FileText, // <--- Used for OneDrive Procedures
  TrendingUp,
  TrendingDown,
  PieChart,
  Shapes,
  FlaskConical,
  LayoutGrid,
  LifeBuoy,
  Calculator,
  GraduationCap,
  Link as LinkIcon,
  Wallet,
  Banknote,
  Percent,
  BadgeDollarSign,
  FileStack,
  BookOpenText,
  Settings,
  Video,
  Terminal,
  TerminalSquare,
  Newspaper,
  Inbox,
  Send,
  Trash2,
  Archive,
  AlertOctagon,
  UploadCloud,
  Cloud,
  Globe, // <--- Used for External
  Brain,
  Bell,
  Bot,
  Megaphone,
  PlusCircle,
  Activity,
  MessageSquare,
  // Calendar is already imported as CalendarDays but let's check imports
  Phone,
  Sun,
  Mic,
} from "lucide-react";

export const toolbarSections: ToolbarSection[] = [
  { id: 'Reports', title: 'Reports' },
  { id: 'CRM', title: 'CRM' },
  { id: 'Resources', title: 'Resources' },
];

export const navigationData: Record<ToolbarSectionKey | 'Other' | 'Standalone' | 'Mail' | 'Agents' | 'Tickets', NavItem[]> = {
  'Reports': [
    { name: 'Advisory Fees', icon: BadgeDollarSign, href: '/reports/advisory-fees' },
    { name: 'Cash', icon: Wallet, href: '/reports/cash' },
  ],
  'CRM': [],
  'Mail': [
    {
      name: 'Inbox',
      href: '/mail/inbox',
      icon: Inbox
    },
    {
      name: 'Drafts',
      href: '/mail/drafts',
      icon: FileText
    },
    {
      name: 'Sent Items',
      href: '/mail/sentitems',
      icon: Send
    },
    {
      name: 'Deleted Items',
      href: '/mail/deleteditems',
      icon: Trash2
    },
    {
      name: 'Archive',
      href: '/mail/archive',
      icon: Archive
    },
    {
      name: 'Junk Email',
      href: '/mail/junkemail',
      icon: AlertOctagon
    },
    {
      name: 'Outbox',
      href: '/mail/outbox',
      icon: UploadCloud
    },
    {
      name: 'OneDrive',
      href: '/mail/onedrive',
      icon: Cloud
    },
  ],
  'Calendar': [],
  'Resources': [
    { name: 'Procedures', icon: FileText, href: '/resources/procedures' },
    { name: 'Documents', icon: FileStack, href: '/resources/documents' },
  ],
  'Agents': [
    { name: 'Advisory', icon: FileText, href: '/agents/advisory' },
    { name: 'Margin', icon: TrendingDown, href: '/agents/margin' },
    { name: 'Meeting Prep', icon: Sun, href: '/agents/morning-brief' },
    { name: 'Voice', icon: Mic, href: '/agents/voice' },
    { name: 'PDF', icon: Bot, href: '/agents/pdf' },
  ],
  'Other': [
    { name: 'Settings', icon: Settings, href: '/settings' },
  ],
  'Standalone': [
    { name: 'Dashboard', icon: LayoutGrid, href: '/dashboard' },

    { name: 'Alerts', icon: Bell, href: '/alerts' },
    { name: 'Wall Street', icon: TrendingUp, href: '/wall-street' },
  ],
  'Tickets': [
    { name: 'Create Ticket', icon: PlusCircle, href: '/tickets/create' },
    { name: 'Inbox', icon: Inbox, href: '/tickets/home-office' }
  ],
  'Teams': [
    { name: 'Activity', icon: Activity, href: '/teams/activity' },
    { name: 'Chat', icon: MessageSquare, href: '/teams/chat' },
    { name: 'Calls', icon: Phone, href: '/teams/calls' },
  ]
};
