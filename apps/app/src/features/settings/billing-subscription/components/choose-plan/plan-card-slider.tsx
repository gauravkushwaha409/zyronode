import { useEffect, useRef, useState } from "react";

interface ThumbPosition {
	/** Thumb width as a fraction of the track. */
	size: number;
	/** Thumb offset as a fraction of the track. */
	offset: number;
}

/**
 * The plan cards in one horizontally scrolling row, with the slider bar under
 * it showing which part of the row is in view. The bar hides when every card
 * fits.
 */
export function PlanCardSlider({ children }: { children: React.ReactNode }) {
	const rowRef = useRef<HTMLDivElement>(null);
	const [thumb, setThumb] = useState<ThumbPosition | null>(null);

	useEffect(() => {
		const row = rowRef.current;
		if (!row) return;
		const update = () => {
			const { scrollWidth, clientWidth, scrollLeft } = row;
			if (scrollWidth <= clientWidth + 1) {
				setThumb(null);
				return;
			}
			setThumb({
				size: clientWidth / scrollWidth,
				offset: scrollLeft / scrollWidth,
			});
		};
		update();
		row.addEventListener("scroll", update, { passive: true });
		const observer = new ResizeObserver(update);
		observer.observe(row);
		for (const child of Array.from(row.children)) observer.observe(child);
		return () => {
			row.removeEventListener("scroll", update);
			observer.disconnect();
		};
	}, []);

	// Dragging (or clicking) the bar scrolls the row, so a mouse without a
	// horizontal wheel can still reach every card.
	function scrollToPointer(event: React.PointerEvent<HTMLDivElement>) {
		const row = rowRef.current;
		if (!row || !thumb) return;
		const track = event.currentTarget.getBoundingClientRect();
		const fraction = (event.clientX - track.left) / track.width - thumb.size / 2;
		row.scrollLeft = fraction * row.scrollWidth;
	}

	return (
		<div className="flex w-full flex-col gap-7">
			<div
				ref={rowRef}
				className="flex w-full snap-x gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
			>
				{children}
			</div>
			{thumb && (
				<div
					aria-hidden="true"
					className="relative h-2 w-full cursor-pointer touch-none overflow-hidden rounded-full bg-gray-100"
					onPointerDown={(event) => {
						event.currentTarget.setPointerCapture(event.pointerId);
						scrollToPointer(event);
					}}
					onPointerMove={(event) => {
						if (event.currentTarget.hasPointerCapture(event.pointerId)) {
							scrollToPointer(event);
						}
					}}
				>
					<div
						className="absolute inset-y-0 rounded-full bg-primary-200"
						style={{
							width: `${thumb.size * 100}%`,
							left: `${thumb.offset * 100}%`,
						}}
					/>
				</div>
			)}
		</div>
	);
}
