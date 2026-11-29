import type { SVGProps } from "react";

const Download = (props: SVGProps<SVGSVGElement>) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="24"
		height="24"
		viewBox="0 0 16 16"
		fill="none"
		{...props}
	>
		<path
			d="M2 11.3335C2 11.9535 2 12.2635 2.06815 12.5178C2.25309 13.208 2.79218 13.7471 3.48237 13.932C3.7367 14.0002 4.04669 14.0002 4.66667 14.0002H11.3333C11.9533 14.0002 12.2633 14.0002 12.5177 13.932C13.2078 13.7471 13.7469 13.208 13.9319 12.5178C14 12.2635 14 11.9535 14 11.3335"
			stroke="currentColor"
			strokeWidth="1.33"
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
		<path
			d="M11 7.66682C11 7.66682 8.79056 10.6668 7.99996 10.6668C7.20943 10.6668 5 7.66682 5 7.66682M7.99996 10.0001V2.00012"
			stroke="currentColor"
			strokeWidth="1.33"
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
	</svg>
);

export default Download;
