
import type { NavItem, ToolbarSection, ToolbarSectionKey } from '@/contexts/navigation-context';
import {
  Home as HomeIcon,
  Mail,
  Contact as ContactIcon,
  ListChecks,
  CalendarDays,
  Briefcase,
  Workflow,
  KanbanSquare,
  FileText, // <--- Used for OneDrive Procedures
  BarChart3,
  Users,
  TrendingUp,
  TrendingDown,
  Repeat,
  ShieldAlert,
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
  { id: 'Analytics', title: 'Analytics' },
  { id: 'Resources', title: 'Resources' },
];

export const navigationData: Record<ToolbarSectionKey | 'Other' | 'Standalone' | 'Mail' | 'Agents' | 'Tickets', NavItem[]> = {
  'Reports': [
    { name: 'Advisory Fees', icon: BadgeDollarSign, href: '/reports/advisory-fees' },
    { name: 'Cash', icon: Wallet, href: '/reports/cash' },
  ],
  'CRM': [
    {
      name: "Home Office",
      href: "/CRM/home-office",
      icon: Briefcase,
    },
    {
      name: "Advisors",
      href: "/CRM/advisors",
      icon: ContactIcon,
    },

  ],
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
      name: 'Calendar',
      href: '/calendar',
      icon: CalendarDays
    },
    {
      name: 'OneDrive',
      href: '/resources/onedrive',
      icon: Cloud
    },
  ],
  'Calendar': [],
  'Analytics': [
    { name: 'Asset', icon: BarChart3, href: '/analytics/asset' },
    { name: 'Client', icon: Users, href: '/analytics/client' },
    { name: 'Financial', icon: TrendingUp, href: '/analytics/financial' },
    { name: 'Conversion', icon: Repeat, href: '/analytics/conversion' },
    { name: 'Compliance', icon: ShieldAlert, href: '/analytics/compliance' },
    { name: 'Contribution', icon: TrendingUp, href: '/analytics/contribution' },
  ],
  'Resources': [
    { name: 'Procedures', icon: FileText, href: '/resources/procedures' },
    { name: 'Documents', icon: FileStack, href: '/resources/documents' },
    { name: 'External', icon: Globe, href: '/resources/external' },
  ],
  'Agents': [
    { name: 'Advisory', icon: FileText, href: '/agents/advisory' },
    { name: 'Reminders', icon: ListChecks, href: '/agents/reminders' },
    { name: 'Margin', icon: TrendingDown, href: '/agents/margin' },
    { name: 'Morning Brief', icon: Sun, href: '/agents/morning-brief' },
    { name: 'Voice', icon: Mic, href: '/agents/voice' },
  ],
  'Other': [
    { name: 'Settings', icon: Settings, href: '/settings' },
  ],
  'Standalone': [
    { name: 'Dashboard', icon: LayoutGrid, href: '/dashboard' },

    { name: 'Alerts', icon: Bell, href: '/alerts' },
    { name: 'The Bullpen', icon: Megaphone, href: '/bullpen' },
    { name: 'Wall Street', icon: TrendingUp, href: '/wall-street' },
  ],
  'Tickets': [
    { name: 'Create Ticket', icon: PlusCircle, href: '/tickets/create' },
    { name: 'Inbox', icon: Inbox, href: '/tickets/home-office' }
  ],
  'Teams': [
    { name: 'Activity', icon: Activity, href: '/teams/activity' },
    { name: 'Chat', icon: MessageSquare, href: '/teams/chat' },
    { name: 'Calendar', icon: CalendarDays, href: '/teams/calendar' },
    { name: 'Calls', icon: Phone, href: '/teams/calls' },
  ]
};
