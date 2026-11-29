import type { SVGProps } from "react";

const More = (props: SVGProps<SVGSVGElement>) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="24"
		height="24"
		viewBox="0 0 15 2"
		fill="none"
		stroke="none"
		{...props}
	>
		<path
			d="M13.9583 0.625H0.625"
			stroke="currentColor"
			strokeWidth="1.25"
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
	</svg>
);

export default More;
