import type { SVGProps } from "react";

const ProgressFrame = (props: SVGProps<SVGSVGElement>) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="180"
		height="11"
		viewBox="0 0 180 11"
		fill="none"
		{...props}
	>
		<g filter="url(#filter0_n_10292_200105)">
			<rect width="180" height="11" rx="4" fill="#7C3AED" />
		</g>
		<defs>
			<filter
				id="filter0_n_10292_200105"
				x="0"
				y="0"
				width="180"
				height="11"
				filterUnits="userSpaceOnUse"
				color-interpolation-filters="sRGB"
			>
				<feFlood flood-opacity="0" result="BackgroundImageFix" />
				<feBlend
					mode="normal"
					in="SourceGraphic"
					in2="BackgroundImageFix"
					result="shape"
				/>
				<feTurbulence
					type="fractalNoise"
					baseFrequency="0.25 0.25"
					stitchTiles="stitch"
					numOctaves="3"
					result="noise"
					seed="869"
				/>
				<feColorMatrix in="noise" type="luminanceToAlpha" result="alphaNoise" />
				<feComponentTransfer in="alphaNoise" result="coloredNoise1">
					<feFuncA
						type="discrete"
						tableValues="1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 "
					/>
				</feComponentTransfer>
				<feComposite
					operator="in"
					in2="shape"
					in="coloredNoise1"
					result="noise1Clipped"
				/>
				<feFlood flood-color="rgba(240, 225, 225, 0.25)" result="color1Flood" />
				<feComposite
					operator="in"
					in2="noise1Clipped"
					in="color1Flood"
					result="color1"
				/>
				<feMerge result="effect1_noise_10292_200105">
					<feMergeNode in="shape" />
					<feMergeNode in="color1" />
				</feMerge>
			</filter>
		</defs>
	</svg>
);

export default ProgressFrame;
