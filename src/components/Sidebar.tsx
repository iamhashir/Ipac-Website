import { Link, useLocation } from "@tanstack/react-router";
import {
	Building2,
	ChartNoAxesCombined,
	ClipboardList,
	Copy,
	FileText,
	LayoutDashboard,
	LogOut,
	Package,
	PanelLeftClose,
	PanelLeftOpen,
	Settings,
	ShoppingCart,
	Users,
} from "lucide-react";
import { motion } from "motion/react";
import { useId } from "react";
import { useAuth } from "../hooks/useAuth";
import { useSidebarResize } from "../hooks/useSidebarResize";
import { canAccessPage } from "../lib/access";
import { cn } from "../lib/cn";
import { SidebarTooltip, useSidebarTooltip } from "./SidebarTooltip";

const navItems = [
	{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
	{ to: "/my-orders", label: "My Orders", icon: ShoppingCart },
	{ to: "/orders", label: "Orders", icon: ShoppingCart },
	{ to: "/clients", label: "Clients", icon: Building2 },
	{ to: "/users", label: "Users", icon: Users },
	{ to: "/inventory", label: "Inventory", icon: Package },
	{ to: "/inventory-duplicates", label: "Variant Duplicates", icon: Copy },
	{ to: "/requests", label: "Requests", icon: ClipboardList },
	{ to: "/reports", label: "Reports", icon: FileText },
	{ to: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
	{ to: "/settings", label: "Settings", icon: Settings },
];

interface SidebarProps {
	collapsed: boolean;
	onCollapsedChange: (collapsed: boolean) => void;
}

export function Sidebar({ collapsed, onCollapsedChange }: SidebarProps) {
	const location = useLocation();
	const { profile, signOut } = useAuth();
	const sidebarId = useId();
	const navigationId = useId();
	const { isDragging, reduceMotion, widthStyle, labelStyle, separatorProps } =
		useSidebarResize(collapsed, onCollapsedChange);
	const tooltip = useSidebarTooltip(isDragging);

	const role = profile?.roles?.name ?? null;
	const visibleNavItems = navItems.filter((item) =>
		canAccessPage(role, item.to),
	);
	const displayName = profile?.full_name || "Admin";
	const displayRole = role || "User";
	const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";

	return (
		<>
			<motion.aside
				id={sidebarId}
				aria-label="Admin sidebar"
				data-state={collapsed ? "collapsed" : "expanded"}
				style={{ width: widthStyle }}
				className="flex h-full w-64 min-w-0 shrink-0 flex-col overflow-hidden border-r border-neutral-200 bg-white"
			>
				<div className="relative flex h-16 shrink-0 items-center overflow-hidden border-b border-neutral-200">
					{/* biome-ignore lint/a11y/useHeadingContent: The brand is only visible in the expanded sidebar. */}
					<motion.h1
						aria-hidden={collapsed}
						style={labelStyle}
						className="ml-6 mr-14 min-w-0 flex-1 truncate whitespace-nowrap text-xl font-bold text-neutral-900"
					>
						IPAC Admin
					</motion.h1>
					<motion.button
						type="button"
						aria-label={toggleLabel}
						aria-expanded={!collapsed}
						aria-controls={navigationId}
						{...tooltip.triggerProps(toggleLabel)}
						onClick={() => onCollapsedChange(!collapsed)}
						whileTap={reduceMotion ? undefined : { scale: 0.94 }}
						className="absolute right-3.5 flex size-10 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 motion-safe:transition-colors"
					>
						{collapsed ? (
							<PanelLeftOpen aria-hidden="true" className="size-5" />
						) : (
							<PanelLeftClose aria-hidden="true" className="size-5" />
						)}
					</motion.button>
				</div>

				<div
					className="flex shrink-0 items-center gap-3 overflow-hidden border-b border-neutral-100 px-4 py-4"
					{...tooltip.triggerProps(`${displayName} · ${displayRole}`)}
				>
					<div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-100">
						<span className="font-semibold text-primary-600">
							{displayName.charAt(0)}
						</span>
					</div>
					<motion.div
						aria-hidden={collapsed}
						style={labelStyle}
						className="min-w-0 flex-1 overflow-hidden whitespace-nowrap"
					>
						<p className="truncate text-sm font-medium text-neutral-900">
							{displayName}
						</p>
						<p className="truncate text-xs text-neutral-500">{displayRole}</p>
					</motion.div>
				</div>

				<nav
					id={navigationId}
					aria-label="Admin navigation"
					className="min-h-0 flex-1 space-y-1 overflow-x-hidden overflow-y-auto px-3 py-4"
				>
					{visibleNavItems.map((item) => {
						const isActive =
							location.pathname === item.to ||
							location.pathname.startsWith(`${item.to}/`);
						return (
							<Link
								key={item.to}
								to={item.to}
								aria-label={item.label}
								aria-current={isActive ? "page" : undefined}
								{...tooltip.triggerProps(item.label)}
								className={cn(
									"flex min-w-0 items-center gap-3 overflow-hidden whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 motion-safe:transition-colors",
									isActive
										? "bg-primary-50 text-primary-700"
										: "text-neutral-700 hover:bg-neutral-100",
								)}
							>
								<item.icon aria-hidden="true" className="size-5 shrink-0" />
								<motion.span
									aria-hidden="true"
									style={labelStyle}
									className="min-w-0 flex-1 truncate"
								>
									{item.label}
								</motion.span>
							</Link>
						);
					})}
				</nav>

				<div className="shrink-0 border-t border-neutral-200 p-3">
					<button
						type="button"
						aria-label="Sign Out"
						{...tooltip.triggerProps("Sign Out")}
						onClick={signOut}
						className="flex w-full min-w-0 items-center gap-3 overflow-hidden whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 motion-safe:transition-colors"
					>
						<LogOut aria-hidden="true" className="size-5 shrink-0" />
						<motion.span
							aria-hidden="true"
							style={labelStyle}
							className="min-w-0 flex-1 truncate text-left"
						>
							Sign Out
						</motion.span>
					</button>
				</div>
				{tooltip.active && (
					<SidebarTooltip
						key={tooltip.active.label}
						active={tooltip.active}
						id={tooltip.id}
						reducedMotion={reduceMotion}
					/>
				)}
			</motion.aside>
			<div
				role="separator"
				aria-label="Resize sidebar"
				aria-orientation="vertical"
				aria-controls={sidebarId}
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={collapsed ? 0 : 100}
				aria-valuetext={collapsed ? "Collapsed" : "Expanded"}
				tabIndex={0}
				data-dragging={isDragging}
				{...separatorProps}
				className="absolute inset-y-0 right-0 z-20 w-2.5 translate-x-1/2 cursor-col-resize touch-none select-none outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:bg-transparent hover:after:bg-primary-500 focus-visible:after:bg-primary-500 data-[dragging=true]:after:bg-primary-500"
			/>
		</>
	);
}
