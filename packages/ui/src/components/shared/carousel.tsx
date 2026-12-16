import type React from "react";
import {
	Children,
	isValidElement,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { cn } from "#lib/utils";

const SWIPE_THRESHOLD_PX = 50;

interface UseCarouselOptions {
	count: number;
	/** Delay before moving to the next slide. Omit to turn autoplay off. */
	autoplayMs?: number;
}

/**
 * Looping slide index with optional autoplay. Every navigation restarts the
 * autoplay delay. `cycle` changes on each navigation, so it can be used as a
 * key to restart progress animations.
 */
export function useCarousel({ count, autoplayMs }: UseCarouselOptions) {
	const [index, setIndex] = useState(0);
	const [cycle, setCycle] = useState(0);

	const goTo = useCallback(
		(target: number) => {
			if (count < 1) return;
			setIndex(((target % count) + count) % count);
			setCycle((value) => value + 1);
		},
		[count],
	);

	const next = useCallback(() => goTo(index + 1), [goTo, index]);
	const prev = useCallback(() => goTo(index - 1), [goTo, index]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: index and cycle restart the timer after every slide change
	useEffect(() => {
		if (!autoplayMs || count < 2) return;
		const timer = window.setTimeout(
			() => setIndex((value) => (value + 1) % count),
			autoplayMs,
		);
		return () => window.clearTimeout(timer);
	}, [autoplayMs, count, index, cycle]);

	return { index, cycle, goTo, next, prev };
}

interface CarouselTrackProps {
	index: number;
	onNext: () => void;
	onPrev: () => void;
	/** Space between slides in px. */
	gap?: number;
	className?: string;
	slideClassName?: string;
	children: React.ReactNode;
}

/** Horizontal slide track: shows the slide at `index` and handles swipe. */
export function CarouselTrack({
	index,
	onNext,
	onPrev,
	gap = 0,
	className,
	slideClassName,
	children,
}: CarouselTrackProps) {
	const startX = useRef<number | null>(null);
	const slides = Children.toArray(children);

	return (
		<div
			className={cn("touch-pan-y select-none overflow-hidden", className)}
			onPointerDown={(event) => {
				// Keep a nested track from also swiping its parent.
				event.stopPropagation();
				startX.current = event.clientX;
			}}
			onPointerUp={(event) => {
				if (startX.current === null) return;
				const deltaX = event.clientX - startX.current;
				startX.current = null;
				if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
				if (deltaX < 0) onNext();
				else onPrev();
			}}
			onPointerCancel={() => {
				startX.current = null;
			}}
			onDragStart={(event) => event.preventDefault()}
		>
			<div
				className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
				style={{
					gap,
					transform: `translateX(calc(${-index} * (100% + ${gap}px)))`,
				}}
			>
				{slides.map((slide, slideIndex) => (
					<div
						key={isValidElement(slide) && slide.key != null ? slide.key : slideIndex}
						className={cn("h-full w-full shrink-0", slideClassName)}
						aria-hidden={slideIndex !== index}
						inert={slideIndex !== index}
					>
						{slide}
					</div>
				))}
			</div>
		</div>
	);
}
