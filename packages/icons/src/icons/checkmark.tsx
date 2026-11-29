import type { SVGProps } from "react";

const Checkmark = (props: SVGProps<SVGSVGElement>) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="16"
		height="16"
		viewBox="0 0 16 16"
		fill="none"
		stroke="none"
		{...props}
	>
		<path
			d="M11.3334 2.22513C10.3528 1.6579 9.21431 1.33325 8.00004 1.33325C4.31814 1.33325 1.33337 4.31802 1.33337 7.99992C1.33337 11.6818 4.31814 14.6666 8.00004 14.6666C11.6819 14.6666 14.6667 11.6818 14.6667 7.99992C14.6667 7.54332 14.6208 7.09738 14.5334 6.66658"
			stroke="currentColor"
			strokeWidth="1.33"
			strokeLinecap="round"
		/>
		<path
			d="M5.33337 8.33325C5.33337 8.33325 6.33337 8.33325 7.66671 10.6666C7.66671 10.6666 11.3726 4.55547 14.6667 3.33325"
			stroke="currentColor"
			strokeWidth="1.33"
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
	</svg>
);

export default Checkmark;
