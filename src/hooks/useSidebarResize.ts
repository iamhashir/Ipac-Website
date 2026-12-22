import {
	animate,
	useMotionValue,
	useReducedMotion,
	useTransform,
} from "motion/react";
import {
	type KeyboardEvent,
	type PointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";

const COLLAPSED_WIDTH = 4.5;
const EXPANDED_WIDTH = 16;
const SNAP_POINT = (COLLAPSED_WIDTH + EXPANDED_WIDTH) / 2;

interface Drag {
	pointerId: number;
	startX: number;
	startWidth: number;
	remPx: number;
}

function dragWidth(drag: Drag, clientX: number) {
	return Math.max(
		COLLAPSED_WIDTH,
		Math.min(
			EXPANDED_WIDTH,
			drag.startWidth + (clientX - drag.startX) / drag.remPx,
		),
	);
}

/** Track transient width outside React; commit only the selected snap point. */
export function useSidebarResize(
	collapsed: boolean,
	onCollapsedChange: (collapsed: boolean) => void,
) {
	const reduceMotion = useReducedMotion();
	const width = useMotionValue(collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH);
	const widthStyle = useTransform(width, (value) => `${value}rem`);
	const labelOpacity = useTransform(width, [COLLAPSED_WIDTH, 8, 13], [0, 0, 1]);
	const labelX = useTransform(
		width,
		[COLLAPSED_WIDTH, EXPANDED_WIDTH],
		[-6, 0],
	);
	const drag = useRef<Drag | null>(null);
	const [isDragging, setIsDragging] = useState(false);
	const separator = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (isDragging) return;
		const animation = animate(
			width,
			collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
			reduceMotion
				? { duration: 0 }
				: { type: "spring", stiffness: 420, damping: 42, mass: 0.75 },
		);
		return () => animation.stop();
	}, [collapsed, isDragging, reduceMotion, width]);

	function onPointerDown(event: PointerEvent<HTMLDivElement>) {
		if (!event.isPrimary || event.button !== 0 || drag.current) return;
		event.preventDefault();
		event.currentTarget.focus({ preventScroll: true });
		event.currentTarget.setPointerCapture?.(event.pointerId);
		width.stop();
		drag.current = {
			pointerId: event.pointerId,
			startX: event.clientX,
			startWidth: width.get(),
			remPx:
				Number.parseFloat(
					getComputedStyle(document.documentElement).fontSize,
				) || 16,
		};
		setIsDragging(true);
	}

	function onPointerMove(event: PointerEvent<HTMLDivElement>) {
		const current = drag.current;
		if (current?.pointerId !== event.pointerId) return;
		width.set(dragWidth(current, event.clientX));
	}

	function finishDrag(pointerId: number, clientX?: number) {
		const current = drag.current;
		if (current?.pointerId !== pointerId) return;
		drag.current = null;
		if (separator.current?.hasPointerCapture?.(pointerId)) {
			separator.current.releasePointerCapture(pointerId);
		}
		setIsDragging(false);
		if (clientX === undefined || clientX === current.startX) return;
		const nextWidth = dragWidth(current, clientX);
		width.set(nextWidth);
		const next = nextWidth <= SNAP_POINT;
		if (next !== collapsed) onCollapsedChange(next);
	}

	function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
		if (drag.current) {
			if (event.key === "Escape") {
				event.preventDefault();
				finishDrag(drag.current.pointerId);
			}
			return;
		}
		let next: boolean;
		switch (event.key) {
			case "ArrowLeft":
			case "Home":
				next = true;
				break;
			case "ArrowRight":
			case "End":
				next = false;
				break;
			case "Enter":
			case " ":
				next = !collapsed;
				break;
			default:
				return;
		}
		event.preventDefault();
		if (next !== collapsed) onCollapsedChange(next);
	}

	return {
		isDragging,
		reduceMotion,
		widthStyle,
		labelStyle: { opacity: labelOpacity, x: reduceMotion ? 0 : labelX },
		separatorProps: {
			ref: separator,
			onPointerDown,
			onPointerMove,
			onPointerUp: (event: PointerEvent<HTMLDivElement>) =>
				finishDrag(event.pointerId, event.clientX),
			onPointerCancel: (event: PointerEvent<HTMLDivElement>) =>
				finishDrag(event.pointerId),
			onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) =>
				finishDrag(event.pointerId),
			onKeyDown,
		},
	};
}
