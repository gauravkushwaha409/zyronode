import type React from "react";
import { cn } from "#lib/utils";
import { CarouselTrack, useCarousel } from "./carousel";

interface SlideData {
	image?: string;
	imageAlt?: string;
	imageClassName?: string;
	content?: React.ReactNode;
}

interface OnboardingSliderProps {
	slides: SlideData[];
	dotPosition?: "top" | "bottom";
}

export const OnboardingSlider = ({
	slides,
	dotPosition = "top",
}: OnboardingSliderProps) => {
	const { index, goTo, next, prev } = useCarousel({
		count: slides.length,
		autoplayMs: 5000,
	});

	if (!slides.length) return null;

	const renderDots = () => {
		if (slides.length <= 1) return null;

		return (
			<div
				className={cn(
					"flex shrink-0 justify-center gap-2",
					dotPosition === "top" ? "pb-4" : "pt-4",
				)}
			>
				{slides.map((_, slideIndex) => {
					const isActive = index === slideIndex;
					return (
						<button
							// biome-ignore lint/suspicious/noArrayIndexKey: slides have no id and their order never changes
							key={slideIndex}
							type="button"
							onClick={() => goTo(slideIndex)}
							className={cn(
								"relative overflow-hidden rounded-[6px] transition-all duration-300 ease-in-out cursor-pointer",
								isActive
									? "h-2 w-8 loader 2xl:h-2.5 2xl:w-10"
									: "h-2 w-4 bg-primary-200 backdrop-blur-[10px] 2xl:h-2.5 2xl:w-5",
							)}
							aria-label={`Go to slide ${slideIndex + 1}`}
						/>
					);
				})}
			</div>
		);
	};

	return (
		<div className="flex h-full w-full flex-col overflow-hidden">
			{dotPosition === "top" && renderDots()}

			<div className="relative flex-1 min-h-0">
				<CarouselTrack
					index={index}
					onNext={next}
					onPrev={prev}
					className="h-full w-full"
				>
					{slides.map((slide, slideIndex) =>
						slide.content ? (
							// biome-ignore lint/suspicious/noArrayIndexKey: slides have no id and their order never changes
							<div key={slideIndex} className="h-full">
								{slide.content}
							</div>
						) : (
							<img
								// biome-ignore lint/suspicious/noArrayIndexKey: slides have no id and their order never changes
								key={slideIndex}
								src={slide.image}
								alt={slide.imageAlt}
								className={cn("h-full w-full object-cover", slide.imageClassName)}
							/>
						),
					)}
				</CarouselTrack>
			</div>

			{dotPosition === "bottom" && renderDots()}
		</div>
	);
};
