import { motion } from "motion/react";
import {
	type FocusEvent,
	type MouseEvent,
	useEffect,
	useId,
	useState,
} from "react";
import { createPortal } from "react-dom";

interface ActiveTooltip {
	label: string;
	anchor: HTMLElement;
}

function getPosition(anchor: HTMLElement) {
	const rect = anchor.getBoundingClientRect();
	const sidebar = anchor.closest("aside")?.getBoundingClientRect() ?? rect;
	const left = Math.min(
		sidebar.right + 8,
		Math.max(8, window.innerWidth - 128),
	);
	return {
		left,
		top: Math.max(
			24,
			Math.min(rect.top + rect.height / 2, window.innerHeight - 24),
		),
		maxWidth: Math.max(0, Math.min(256, window.innerWidth - left - 8)),
	};
}

/** One tooltip per sidebar; triggers retain their original DOM and layout. */
export function useSidebarTooltip(disabled = false) {
	const id = useId();
	const [stored, setActive] = useState<ActiveTooltip | null>(null);
	const active = disabled ? null : stored;
	const hide = () => setActive(null);

	useEffect(() => {
		if (disabled) setActive(null);
	}, [disabled]);

	useEffect(() => {
		if (!active) return;
		const dismiss = () => setActive(null);
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") dismiss();
		};

		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("scroll", dismiss, true);
		window.addEventListener("resize", dismiss);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("scroll", dismiss, true);
			window.removeEventListener("resize", dismiss);
		};
	}, [active]);

	function triggerProps(label: string) {
		return {
			"aria-describedby": active?.label === label ? id : undefined,
			onMouseEnter: (event: MouseEvent<HTMLElement>) => {
				if (!disabled) setActive({ label, anchor: event.currentTarget });
			},
			onMouseLeave: hide,
			onFocus: (event: FocusEvent<HTMLElement>) => {
				if (!disabled) setActive({ label, anchor: event.currentTarget });
			},
			onBlur: hide,
			onPointerDown: hide,
			onClickCapture: hide,
		};
	}

	return { active, id, triggerProps };
}

export function SidebarTooltip({
	active,
	id,
	reducedMotion,
}: {
	active: ActiveTooltip;
	id: string;
	reducedMotion: boolean | null;
}) {
	const [position, setPosition] = useState(() => getPosition(active.anchor));

	// Keep the label anchored as the existing sidebar width animation runs.
	useEffect(() => {
		const update = () => setPosition(getPosition(active.anchor));
		update();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(update);
		observer.observe(active.anchor.closest("aside") ?? active.anchor);
		return () => observer.disconnect();
	}, [active.anchor]);

	return createPortal(
		<span
			id={id}
			role="tooltip"
			className="pointer-events-none fixed z-[var(--z-modal-elevated)] -translate-y-1/2"
			style={position}
		>
			<motion.span
				initial={reducedMotion ? false : { opacity: 0, x: -3 }}
				animate={{ opacity: 1, x: 0 }}
				transition={{ duration: reducedMotion ? 0 : 0.08, ease: "easeOut" }}
				className="relative block rounded-lg bg-steel-800 px-3 py-1.5 break-words text-xs font-medium text-white shadow-lg before:absolute before:right-full before:top-1/2 before:size-2 before:translate-x-1/2 before:-translate-y-1/2 before:rotate-45 before:bg-steel-800"
			>
				{active.label}
			</motion.span>
		</span>,
		document.body,
	);
}
