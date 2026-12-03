import { Button, Typography } from "@package/ui";
import { type Scenario, scenarios } from "../../types/plan-constants.types";

export function ScenarioSelector({
	value,
	onChange,
}: {
	value: Scenario;
	onChange: (scenario: Scenario) => void;
}) {
	return (
		<div className="mb-4 flex flex-wrap gap-2 rounded-[12px] border border-gray-200 bg-white-base p-2">
			<Typography.T6 className="px-2 py-1 font-medium text-gray-500">
				Preview state
			</Typography.T6>
			{scenarios.map((item) => (
				<Button
					type="button"
					key={item.key}
					size="xs"
					variant={value === item.key ? "primary-shade" : "ghost"}
					className="h-auto rounded-md px-2 py-1 w-fit"
					onClick={() => onChange(item.key)}
				>
					{item.label}
				</Button>
			))}
		</div>
	);
}
