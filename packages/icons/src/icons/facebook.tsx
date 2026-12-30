import type { SVGProps } from "react";

const Facebook = (props: SVGProps<SVGSVGElement>) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="24"
		height="24"
		viewBox="0 0 24 24"
		fill="none"
		{...props}
	>
		<circle cx="12" cy="12" r="10" fill="#0866FF" />
		<path
			d="M13.4 22V14.2H16L16.5 11.2H13.4V9.3C13.4 8.4 13.8 7.6 15.2 7.6H16.6V5C16.6 5 15.3 4.8 14.1 4.8C11.6 4.8 10 6.3 10 9V11.2H7.2V14.2H10V21.8C11.1 22 12.3 22.1 13.4 22Z"
			fill="white"
		/>
	</svg>
);

export default Facebook;
