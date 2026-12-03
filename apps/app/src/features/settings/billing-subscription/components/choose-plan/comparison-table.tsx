import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
	Icon,
	Typography,
} from "@package/ui";
import { useMemo } from "react";
import { groupPlansByTier, planTierKey } from "../../helpers/plan-tier";
import type { BillingPlan, BillingPlanLimit } from "../../types/plan.types";
import { formatPlanPrice } from "./plan-card";

type FeatureRow = {
	feature: string;
	values: string[];
};

type AccordionSection = {
	key: string;
	title: string;
	data: FeatureRow[];
};

// Tier order of the `values` arrays in `accordionSectionsData`. These rows
// are marketing copy the /plans API does not return, so they cannot be
// derived; plan limits (agents, storage, teams) come from the API instead.
// A row's optional fourth value is the built-in Enterprise plan's; other
// contact-sales plans show "Contact sales".
const STATIC_VALUE_TIERS = ["free", "starter", "business"] as const;
const ENTERPRISE_TIER = "enterprise";
// Placeholder row whose values are the plans' own prices (per the chosen
// billing interval), not static copy.
const FINAL_PRICE_ROW = "Final price";

const CONTACT_SALES = "Contact sales";
const NOT_AVAILABLE = "—";

const LIMIT_LABELS: Record<string, string> = {
	agents: "Agents Included",
	storage_gb: "Storage",
	storage_mb: "Storage",
	teams: "Teams",
	tickets: "Tickets",
	roles: "Roles",
	invitations: "Invitations",
};

const LIMIT_UNITS: Record<string, string> = {
	storage_gb: "GB",
	storage_mb: "MB",
};

function limitLabel(featureKey: string) {
	return (
		LIMIT_LABELS[featureKey] ??
		featureKey
			.split("_")
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(" ")
	);
}

function formatLimit(featureKey: string, limit?: BillingPlanLimit) {
	if (!limit) return NOT_AVAILABLE;
	if (limit.is_unlimited) return "Unlimited";
	if (limit.limit_value === null) return NOT_AVAILABLE;
	const unit = LIMIT_UNITS[featureKey];
	const value = limit.limit_value?.toLocaleString();
	return unit ? `${value} ${unit}` : value;
}

// One column per plan tier (monthly/annual variants share limits), labelled
// with the API's own plan name; the row of the chosen interval when it has one.
function toTierColumns(
	plans: BillingPlan[],
	interval?: BillingPlan["interval"],
) {
	return groupPlansByTier(plans).flatMap((tier) => {
		const plan = tier.plans.find((p) => p.interval === interval) ?? tier.plans[0];
		return plan ? [plan] : [];
	});
}

function finalPriceFor(plan: BillingPlan) {
	if (plan.is_contact_sales) return CONTACT_SALES;
	return formatPlanPrice(plan.price, plan.currency);
}

function buildLimitsSection(columns: BillingPlan[]): AccordionSection | null {
	const featureKeys = [
		...new Set(columns.flatMap((plan) => plan.limits.map((l) => l.feature_key))),
	];
	if (featureKeys.length === 0) return null;
	return {
		key: "plan-limits",
		title: "Plan Limits",
		data: featureKeys.map((featureKey) => ({
			feature: limitLabel(featureKey),
			values: columns.map((plan) =>
				plan.is_contact_sales
					? CONTACT_SALES
					: formatLimit(
							featureKey,
							plan.limits.find((l) => l.feature_key === featureKey),
						),
			),
		})),
	};
}

function staticValueFor(row: FeatureRow, plan: BillingPlan) {
	if (row.feature === FINAL_PRICE_ROW) return finalPriceFor(plan);
	if (plan.is_contact_sales) {
		return planTierKey(plan) === ENTERPRISE_TIER && row.values[3]
			? row.values[3]
			: CONTACT_SALES;
	}
	const idx = STATIC_VALUE_TIERS.indexOf(
		planTierKey(plan) as (typeof STATIC_VALUE_TIERS)[number],
	);
	return idx >= 0 ? (row.values[idx] ?? NOT_AVAILABLE) : NOT_AVAILABLE;
}

const accordionSectionsData: AccordionSection[] = [
	{
		key: "inbox-chat",
		title: "Inbox & Chat",
		data: [
			{ feature: FINAL_PRICE_ROW, values: [] },
			{ feature: "Live chat widget", values: ["true", "true", "true", "true"] },
			{ feature: "Message send", values: ["true", "true", "true", "true"] },
			{ feature: "Message receive", values: ["true", "true", "true", "true"] },
			{ feature: "Typing indicator", values: ["true", "true", "true", "true"] },
			{ feature: "Message edit", values: ["false", "true", "true", "true"] },
			{ feature: "Message delete", values: ["false", "true", "true", "true"] },
			{ feature: "File sharing", values: ["false", "true", "true", "true"] },
			{ feature: "Voice messages", values: ["false", "true", "true", "true"] },
			{
				feature: "Conversation logs",
				values: ["30 days", "unlimited", "unlimited", "unlimited"],
			},
			{
				feature: "Agent assignment",
				values: ["false", "true", "true", "true"],
			},
			{
				feature: "Canned response suggestions",
				values: ["false", "true", "true", "true"],
			},
			{ feature: "Agent rating", values: ["true", "true", "true", "true"] },
			{
				feature: "Chat takeover",
				values: ["false", "only leaders", "true", "true"],
			},
			{ feature: "IP banning", values: ["false", "true", "true", "true"] },
			{
				feature: "Real-time notification",
				values: ["true", "true", "true", "true"],
			},
			{
				feature: "Conversations transcript",
				values: ["false", "false", "true", "true"],
			},
			{
				feature: "Conversations included",
				values: ["100", "2000", "custom", "custom"],
			},
			{
				feature: "Live video call",
				values: ["false", "false", "true", "true"],
			},
			{
				feature: "Missed chat reports",
				values: ["false", "false", "true", "true"],
			},
			{
				feature: "Feedback & reviews",
				values: ["false", "false", "true", "true"],
			},
			{ feature: "Send emoji", values: ["true", "true", "true", "true"] },
			{ feature: "Send Gifs", values: ["false", "true", "true", "true"] },
		],
	},
	{
		key: "visitors-analytics",
		title: "Visitors & Analytics",
		data: [
			{
				feature: "Basic Visitors Info",
				values: ["true", "false", "false"],
			},
			{
				feature: "Advance Visitor Info",
				values: ["false", "true", "false"],
			},
			{
				feature: "Advanced Visitor Information",
				values: ["false", "false", "true"],
			},
			{
				feature: "Traffic Tracking Limit",
				values: ["25 Visitors", "100 Visitors", "Unlimited"],
			},
			{
				feature: "Basic Analytics Dashboard",
				values: ["false", "true", "false"],
			},
			{
				feature: "Advanced Analytics",
				values: ["false", "false", "true"],
			},
			{
				feature: "Prebuilt Analytics",
				values: ["false", "false", "true"],
			},
			{
				feature: "Live Geo-location Map",
				values: ["false", "false", "true"],
			},
			{
				feature: "Custom Reports",
				values: ["false", "false", "true"],
			},
			{ feature: "Data Export", values: ["false", "false", "true"] },
			{ feature: "API Analytics", values: ["false", "false", "true"] },
			{
				feature: "Custom Dashboards",
				values: ["false", "false", "true"],
			},
		],
	},
	{
		key: "agents-teams",
		title: "Agents & Teams",
		data: [
			{
				feature: "Roles & Permissions",
				values: ["false", "true", "true"],
			},
			{
				feature: "Team Invitations",
				values: ["false", "true", "true"],
			},
			{
				feature: "Staff Scheduling",
				values: ["false", "true", "true"],
			},
			{ feature: "Agent Activity", values: ["false", "true", "true"] },
			{
				feature: "Agent Performance",
				values: ["false", "false", "true"],
			},
			{
				feature: "Agent's Photo In Chat Widget",
				values: ["false", "true", "true"],
			},
		],
	},
	{
		key: "customization-appearance",
		title: "Customization & Appearance",
		data: [
			{
				feature: "Basic Chatbot Styling",
				values: ["true", "false", "false"],
			},
			{
				feature: "Advance Chatbox Customization",
				values: ["false", "true", "false"],
			},
			{
				feature: "Advanced Appearance Settings",
				values: ["false", "true", "true"],
			},
			{ feature: "Dark Mode", values: ["false", "true", "true"] },
			{
				feature: "Custom Logo",
				values: ["false", "true", "true"],
			},
			{
				feature: "Multi-brand Customization",
				values: ["false", "true", "true"],
			},
			{
				feature: "Live Editor (Real-time preview)",
				values: ["false", "true", "true"],
			},
			{
				feature: "Chat Widget Translations",
				values: ["Pre-Defined", "Custom", "Custom"],
			},
			{
				feature: "Language Selection",
				values: ["false", "true", "true"],
			},
			{
				feature: "Text written from Right to Left",
				values: ["false", "true", "true"],
			},
		],
	},
	{
		key: "integrations",
		title: "Integrations",
		data: [
			{
				feature: "Slack Integration",
				values: ["false", "true", "true"],
			},
			{
				feature: "Telegram, Discord, Messenger, Instagram, WhatsApp",
				values: ["false", "true", "true"],
			},
			{
				feature: "Shopify Integration",
				values: ["false", "true", "true"],
			},
			{
				feature: "Contact Form to Inbox",
				values: ["false", "true", "true"],
			},
			{
				feature: "Google Analytics Integration",
				values: ["false", "true", "true"],
			},
			{
				feature: "CRM Integrations (Zoho, Pipedrive, etc.)",
				values: ["false", "true", "true"],
			},
			{
				feature: "Custom API Integrations",
				values: ["false", "false", "true"],
			},
		],
	},
	{
		key: "ai-features",
		title: "AI Features",
		data: [
			{
				feature: "AI Chatbot",
				values: ["false", "true", "true"],
			},
			{
				feature: "Knowledge Base Training",
				values: ["false", "true", "true"],
			},
			{
				feature: "AI Reply Assistant",
				values: ["false", "true", "true"],
			},
			{
				feature: "Smart Responses",
				values: ["false", "true", "true"],
			},
			{
				feature: "Internal AI Copilot",
				values: ["false", "true", "true"],
			},
			{ feature: "Voice-to-Text", values: ["false", "true", "true"] },
			{
				feature: "Multilingual AI",
				values: ["false", "true", "true"],
			},
			{
				feature: "AI Writing Assistant",
				values: ["false", "true", "true"],
			},
			{
				feature: "Advanced AI Automation",
				values: ["false", "false", "true"],
			},
			{
				feature: "MCP Server (Model Context Protocol)",
				values: ["false", "false", "true"],
			},
			{
				feature: "AI-Powered Site Search",
				values: ["false", "false", "true"],
			},
			{
				feature: "AI Inbox Spam Filter",
				values: ["false", "false", "true"],
			},
			{
				feature: "Auto-tagging of Conversations",
				values: ["false", "false", "true"],
			},
			{
				feature: "Conversation Summary",
				values: ["false", "false", "true"],
			},
		],
	},
	{
		key: "ticketing",
		title: "Ticketing",
		data: [
			{
				feature: "Limited Ticket Management",
				values: ["false", "5 Tickets", "Unlimited"],
			},
			{
				feature: "Ticket Status Tracking",
				values: ["false", "true", "true"],
			},
			{
				feature: "SLA & Priorities",
				values: ["false", "true", "true"],
			},
			{ feature: "Kanban View", values: ["false", "true", "true"] },
			{ feature: "Ticket History", values: ["false", "true", "true"] },
			{ feature: "Ticket Merge", values: ["false", "true", "true"] },
			{
				feature: "Email-to-Ticket",
				values: ["false", "true", "true"],
			},
			{
				feature: "Advanced Ticket Automation",
				values: ["false", "false", "true"],
			},
		],
	},
	{
		key: "automation-triggers",
		title: "Automation & Triggers",
		data: [
			{
				feature: "Basic Trigger",
				values: ["false", "true", "true"],
			},
			{
				feature: "Scroll Based Trigger",
				values: ["false", "true", "true"],
			},
			{
				feature: "URL Based Trigger",
				values: ["false", "true", "true"],
			},
			{
				feature: "Advanced Conditions (AND/OR logic)",
				values: ["false", "true", "true"],
			},
			{
				feature: "Campaign Scheduling",
				values: ["false", "true", "true"],
			},
			{
				feature: "Audience Targeting",
				values: ["false", "true", "true"],
			},
			{ feature: "Live Preview", values: ["false", "true", "true"] },
		],
	},
	{
		key: "workspace-management",
		title: "Workspace Management",
		data: [
			{
				feature: "Workspace Management",
				values: ["true", "false", "false"],
			},
			{
				feature: "Unlimited Workspace Management",
				values: ["false", "true", "true"],
			},
			{
				feature: "Email Capture",
				values: ["false", "true", "true"],
			},
			{
				feature: "File Permission",
				values: ["false", "true", "true"],
			},
			{
				feature: "Voice Permission",
				values: ["false", "true", "true"],
			},
		],
	},
	{
		key: "security-compliance",
		title: "Security & Compliance",
		data: [
			{
				feature: "2FA Included",
				values: ["true", "true", "true"],
			},
			{
				feature: "TLS Encryption",
				values: ["true", "true", "true"],
			},
			{
				feature: "GDPR Compliance",
				values: ["true", "true", "true"],
			},
			{
				feature: "EU-Hosted",
				values: ["false", "true", "true"],
			},
			{
				feature: "Anti-Spam Protection",
				values: ["false", "true", "true"],
			},
			{
				feature: "Accessibility Compliance",
				values: ["false", "true", "true"],
			},
			{
				feature: "Credit Card Masking",
				values: ["false", "true", "true"],
			},
			{
				feature: "Data Processing Agreement (DPA)",
				values: ["false", "false", "true"],
			},
			{
				feature: "Data Replication",
				values: ["false", "false", "true"],
			},
			{
				feature: "Node Monitoring",
				values: ["false", "false", "true"],
			},
			{
				feature: "Status Page Customization",
				values: ["false", "false", "true"],
			},
			{
				feature: "Status Page Notifications and Announcements",
				values: ["false", "false", "true"],
			},
		],
	},
	{
		key: "support",
		title: "Support",
		data: [
			{
				feature: "Support Over Email",
				values: ["true", "true", "true"],
			},
			{
				feature: "24/7/365 Support",
				values: ["true", "true", "true"],
			},
			{ feature: "Help Center", values: ["true", "true", "true"] },
		],
	},
];

function CellValue({ val }: { val: string }) {
	if (val === "true") {
		return <Icon name="tick" className="h-4 w-4 text-primary-600" />;
	}
	if (val === "false") {
		return <Icon name="close" className="h-4 w-4 text-alert-500" />;
	}
	return <span className="text-sm font-medium text-gray-700">{val}</span>;
}

type CompareFeaturesProps = {
	plans: BillingPlan[];
	/** The billing interval picked above the cards (prices follow it). */
	interval?: BillingPlan["interval"];
};

export function CompareFeatures({ plans, interval }: CompareFeaturesProps) {
	const columns = useMemo(
		() => toTierColumns(plans, interval),
		[plans, interval],
	);

	const sections = useMemo(() => {
		const limitsSection = buildLimitsSection(columns);
		const staticSections = accordionSectionsData.map((section) => ({
			...section,
			data: section.data.map((row) => ({
				feature: row.feature,
				values: columns.map((plan) => staticValueFor(row, plan)),
			})),
		}));
		// Inbox & Chat first (open by default), as in the design.
		const [inboxChat, ...rest] = staticSections;
		if (!inboxChat) return limitsSection ? [limitsSection] : [];
		return limitsSection ? [inboxChat, limitsSection, ...rest] : staticSections;
	}, [columns]);

	if (columns.length === 0) return null;

	const defaultAccordionKey = sections[0]?.key ?? "";
	const gridTemplateColumns = `minmax(250px,1.5fr) repeat(${columns.length},minmax(130px,1fr))`;

	return (
		<div className="mt-6 w-full">
			<Typography.T1 weight="semibold" className="text-gray-950 mb-5">
				Compare Features
			</Typography.T1>
			<div className="hidden lg:block w-full border border-gray-300 rounded-[6px] overflow-hidden">
				<div className="flex flex-col">
					<div
						className="grid border-b border-gray-200 bg-primary-100"
						style={{ gridTemplateColumns }}
					>
						<div className="flex items-center justify-start px-4 py-3 h-10">
							<span className="font-semibold text-gray-950 text-base">Features</span>
						</div>
						{columns.map((plan) => (
							<div
								key={plan.uuid}
								className="px-4 py-3 text-center flex flex-col items-center justify-center h-10"
							>
								<Typography.T3 weight="semibold" className="text-gray-950">
									{plan.name}
								</Typography.T3>
							</div>
						))}
					</div>

					<Accordion
						type="multiple"
						defaultValue={defaultAccordionKey ? [defaultAccordionKey] : []}
						className="w-full"
					>
						{sections.map((section) => (
							<AccordionItem
								key={section.key}
								value={section.key}
								className="border-b border-gray-200 last:border-b-0 "
							>
								<AccordionTrigger className="group px-4 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer hover:no-underline h-[52px]">
									<Typography.T3 weight="semibold" className="text-primary-500">
										{section.title}
									</Typography.T3>
								</AccordionTrigger>
								<AccordionContent className="p-0">
									{section.data.map((row) => (
										<div
											key={row.feature}
											className="grid border-b border-gray-200 last:border-b-0 bg-white-base h-[52px] transition-colors"
											style={{ gridTemplateColumns }}
										>
											<div className="px-4 py-3 flex items-center">
												<span className="text-sm text-gray-600">{row.feature}</span>
											</div>
											{row.values.map((val, idx) => (
												<div
													key={columns[idx]?.uuid ?? idx}
													className="px-4 py-3 flex items-center justify-center"
												>
													<CellValue val={val} />
												</div>
											))}
										</div>
									))}
								</AccordionContent>
							</AccordionItem>
						))}
					</Accordion>
				</div>
			</div>
		</div>
	);
}

export function ComparisonTableSection(props: CompareFeaturesProps) {
	return <CompareFeatures {...props} />;
}
