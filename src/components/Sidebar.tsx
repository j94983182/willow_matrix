// components/Sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown, ChevronUp, FileStack,
  ChevronRight,
  KanbanSquare,
} from "lucide-react";
import { navigationData } from "@/lib/navigation-data";
import { useNavigation, type NavItem } from "@/contexts/navigation-context";
import { useTicket } from "@/contexts/ticket-context";
import { cn } from "@/lib/utils";
import {
  DashboardIcon,
  MailIcon,
  TeamsIcon,
  CrmIcon,
  AnalyticsIcon,
  ResourcesIcon,
  AlertsIcon,
  TicketsIcon,
  WallStreetIcon,
  AgentsIcon,
  SettingsIcon,
} from "@/components/icons";

export type SectionKey = "reports" | "crm" | "analytics" | "resources" | "mail" | "agents";

const reportItems: NavItem[] = navigationData['Reports'];
const crmItems: NavItem[] = navigationData['CRM'];
const mailItems: NavItem[] = navigationData['Mail'];
const analyticsItems: NavItem[] = navigationData['Analytics'];
const resourceItems: NavItem[] = navigationData['Resources'];
const agentsItems: NavItem[] = navigationData['Agents'];

const ticketsItems: NavItem[] = navigationData['Tickets'];
const teamsItems: NavItem[] = navigationData['Teams'];

// Standalone items
const dashboardItem: NavItem = navigationData['Standalone'].find(item => item.name === 'Dashboard')!;

const alertsItem: NavItem = navigationData['Standalone'].find(item => item.name === 'Alerts')!;
// const ticketItem: NavItem = navigationData['Standalone'].find(item => item.name === 'Ticket')!;
const wallStreetItem: NavItem = navigationData['Standalone'].find(item => item.name === 'Wall Street')!;
const settingsItem: NavItem = navigationData['Other'][0];


function Row({ item, active, hiddenLabel, iconClassName }: { item: NavItem; active: boolean; hiddenLabel: boolean, iconClassName?: string }) {
  const Icon = item.icon ?? FileStack;
  return (
    <Link
      href={item.href}
      title={item.name}
      data-active={active}
      className={`nav-item flex items-center gap-3 rounded-xl py-2 text-sm transition w-full
        ${hiddenLabel ? 'justify-center px-0' : 'px-3'}
        ${active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"}`}
    >
      <Icon className={cn("h-6 w-6 shrink-0", iconClassName)} />
      {!hiddenLabel && <span className="truncate">{item.name}</span>}
    </Link>
  );
}

export default function Sidebar({
  collapsed,
  onExpandRequest,
  forceOpen,
  onForceOpenHandled,
}: {
  collapsed: boolean;
  onExpandRequest: (section: SectionKey) => void;
  forceOpen?: SectionKey | null;
  onForceOpenHandled?: () => void;
}) {
  const pathname = usePathname();

  const isReports = useMemo(() => pathname?.startsWith("/reports"), [pathname]);
  const isCRM = useMemo(() => pathname?.startsWith("/crm"), [pathname]);
  const isMail = useMemo(() => pathname?.startsWith("/mail") || pathname === "/calendar", [pathname]);

  const isAnalytics = useMemo(() => [
    "/analytics/asset", "/analytics/client", "/analytics/financial",
    "/analytics/conversion", "/analytics/compliance", "/analytics/contribution"
  ].some(p => pathname.startsWith(p)), [pathname]);

  const isResources = useMemo(() => pathname?.startsWith("/resources"), [pathname]);

  const isDashboard = useMemo(() => pathname === "/dashboard", [pathname]);

  const isAlerts = useMemo(() => pathname === "/alerts", [pathname]);

  const isTickets = useMemo(() => pathname?.startsWith("/tickets"), [pathname]);
  const isTeams = useMemo(() => pathname?.startsWith("/teams"), [pathname]);
  const isWallStreet = useMemo(() => pathname === "/wall-street", [pathname]);
  const isAgents = useMemo(() => pathname?.startsWith("/agents"), [pathname]);
  const isSettings = useMemo(() => pathname === "/settings", [pathname]);

  const { tickets } = useTicket();
  const hasNotifications = tickets.some(t =>
    (t.owner === "You" && (t.timerExpired || (t.status === "Awaiting Input" && !t.wasRead)))
  );


  const [openReports, setOpenReports] = useState(isReports);
  const [openCRM, setOpenCRM] = useState(isCRM);
  const [openMail, setOpenMail] = useState(isMail);
  const [openAnalytics, setOpenAnalytics] = useState(isAnalytics);
  const [openResources, setOpenResources] = useState(isResources);

  const [openAgents, setOpenAgents] = useState(isAgents);
  const [openTickets, setOpenTickets] = useState(isTickets);
  const [openTeams, setOpenTeams] = useState(isTeams);




  useEffect(() => setOpenReports(isReports), [isReports]);
  useEffect(() => setOpenCRM(isCRM), [isCRM]);
  useEffect(() => setOpenMail(isMail), [isMail]);
  useEffect(() => setOpenAnalytics(isAnalytics), [isAnalytics]);
  useEffect(() => setOpenResources(isResources), [isResources]);

  useEffect(() => setOpenAgents(isAgents), [isAgents]);
  useEffect(() => setOpenTickets(isTickets), [isTickets]);
  useEffect(() => setOpenTeams(isTeams), [isTeams]);


  // When parent asks to open a specific section (after expanding)
  useEffect(() => {
    if (!forceOpen) return;
    setOpenReports(forceOpen === "reports");
    setOpenCRM(forceOpen === "crm");
    setOpenMail(forceOpen === "mail");

    setOpenAnalytics(forceOpen === "analytics");
    setOpenResources(forceOpen === "resources");
    setOpenResources(forceOpen === "resources");
    setOpenAgents(forceOpen === "agents");
    // setOpenTeams(forceOpen === 'teams'); // if needed
    onForceOpenHandled?.();
  }, [forceOpen, onForceOpenHandled]);


  const Section = ({
    keyName,
    title,
    icon: Icon,
    open,
    setOpen,
    items,
    href,
    iconClassName,
    showNotification,
    isActive
  }: {
    keyName: SectionKey | "tickets" | "teams";
    title: string; icon: any; open: boolean; setOpen: (v: boolean) => void; items: NavItem[]; href?: string; iconClassName?: string;
    showNotification?: boolean;
    isActive?: boolean;
  }) => {
    if (!items) return null; // Guard against null/undefined items

    const onHeaderClick = () => {
      if (collapsed) {
        onExpandRequest(keyName as SectionKey); // Type assertion might need adjustment if "tickets" is not in SectionKey, but forceOpen logic above doesn't handle tickets yet. It's fine for now.
      } else {
        setOpen(!open);
      }
    };

    // Determine if the header should act as a link or a button
    const HeaderComponent = href && !items.length ? Link : 'button';
    const headerProps: any = href && !items.length ? { href } : { onClick: onHeaderClick };

    return (
      <div className="mb-1">
        <HeaderComponent
          {...headerProps}
          aria-expanded={items.length > 0 ? open : undefined}
          className={`flex w-full items-center rounded-xl py-2 text-left font-medium text-muted-foreground
         hover:bg-accent hover:text-accent-foreground ${collapsed ? 'px-0 justify-center' : 'px-3 justify-between'}`}
        >
          <span className="flex items-center gap-3">
            <div className="relative">
              <Icon className={cn("h-6 w-6 shrink-0", iconClassName)} />
              {showNotification && (
                <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-red-500 animate-pulse ring-2 ring-background" />
              )}
            </div>
            {!collapsed && title}
          </span>

          {!collapsed && (items.length > 0 || keyName === "teams") && (open ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />)}
        </HeaderComponent>
        {items.length > 0 && (
          <div className={`overflow-hidden transition-[max-height] duration-200 ease-in-out ${open && !collapsed ? "max-h-[500px]" : "max-h-0"}`}>
            <div className="mt-1 space-y-1 pl-2 pr-1">
              {items.map((it) => (
                <Row key={it.href} item={it} active={pathname === it.href} hiddenLabel={!!collapsed} />
              ))}
            </div>
          </div>
        )}
      </div>
    )
  };

  const StandaloneItem = ({ item, isActive, iconClassName, Icon }: { item: NavItem, isActive: boolean, iconClassName?: string, Icon?: any }) => {
    if (!item) return null; // Safety check
    const IconComponent = Icon || item.icon;
    if (!IconComponent) return null;
    return (
      <div className="mb-1">
        <Link
          href={item.href}
          title={item.name}
          data-active={isActive}
          className={`flex w-full items-center rounded-xl py-2 text-left font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground ${isActive ? 'bg-accent text-accent-foreground' : ''} ${collapsed ? 'justify-center px-0' : 'px-3'}`}
        >
          <span className="flex items-center gap-3">
            <IconComponent className={cn("h-6 w-6 shrink-0", iconClassName)} />
            {!collapsed && item.name}
          </span>
        </Link>
      </div>
    )
  };



  return (
    <div className="flex h-full w-full flex-col p-3 pt-2">
      {/* sections */}
      <div className="h-[calc(100%-60px)] overflow-y-auto">

        <StandaloneItem item={dashboardItem} isActive={isDashboard} iconClassName="text-emerald-500" Icon={DashboardIcon} />

        <Section keyName="mail" title="Mail" icon={MailIcon} open={openMail} setOpen={setOpenMail} items={mailItems} iconClassName="text-[hsl(var(--icon-color-1))]" isActive={isMail} />

        <Section keyName="teams" title="Teams" icon={TeamsIcon} open={openTeams} setOpen={setOpenTeams} items={teamsItems} href="/teams" iconClassName="text-indigo-400" isActive={isTeams} />

        {/* <StandaloneItem item={ticketItem} isActive={isTicket} iconClassName="text-[hsl(var(--icon-color-1))]" /> */}

        <Section keyName="crm" title="CRM" icon={CrmIcon} open={openCRM} setOpen={setOpenCRM} items={[]} href="/crm/home-office" iconClassName="text-teal-400" isActive={isCRM} />

        <Section keyName="analytics" title="Analytics" icon={AnalyticsIcon} open={openAnalytics} setOpen={setOpenAnalytics} items={analyticsItems} iconClassName="text-[hsl(var(--icon-color-2))]" isActive={isAnalytics} />

        <Section
          keyName="resources"
          title="Resources"
          icon={ResourcesIcon}
          open={openResources}
          setOpen={setOpenResources}
          items={resourceItems}
          iconClassName="text-yellow-500"
          isActive={isResources}
        />





        <StandaloneItem item={alertsItem} isActive={isAlerts} iconClassName="text-[hsl(var(--chart-5))]" Icon={AlertsIcon} />

        <Section
          keyName="tickets"
          title="Ticket"
          icon={TicketsIcon}
          open={openTickets}
          setOpen={setOpenTickets}
          items={ticketsItems}
          iconClassName="text-[hsl(var(--icon-color-1))]"
          showNotification={hasNotifications}
          isActive={isTickets}
        />


        <StandaloneItem item={wallStreetItem} isActive={isWallStreet} iconClassName="text-green-400" Icon={WallStreetIcon} />

        <Section
          keyName="agents"
          title="Agents"
          icon={AgentsIcon}
          open={openAgents}
          setOpen={setOpenAgents}
          items={agentsItems}
          isActive={isAgents}
        />

      </div>

      {/* footer — pinned at bottom */}
      <div className="mt-auto border-t border-border pt-3">
        <Link
          href="/settings"
          title="Settings"
          data-active={isSettings}
          className={`nav-item group flex items-center gap-3 rounded-xl py-2 text-sm transition
            ${collapsed ? 'justify-center px-0' : 'px-3'}
            ${isSettings ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"}`}
        >
          <SettingsIcon className="h-6 w-6 shrink-0" />
          {!collapsed && <span className="truncate">Settings</span>}
        </Link>
      </div>
    </div>
  );
}
